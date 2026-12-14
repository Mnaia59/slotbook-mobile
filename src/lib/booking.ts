import { supabase } from "./supabase";
import type { BusyRange, DayHours } from "./slots";

export const SLUG = "bright-minds";
export const WEB_BOOKING_URL = `https://slotbook-demo.lovable.app/book/${SLUG}`;

/** Web booking link that carries the choice made in the app (the web page checks it again). */
export function webBookingUrl(serviceId: string, date: string, time: string) {
  const q = new URLSearchParams({ service: serviceId, date, time });
  return `${WEB_BOOKING_URL}?${q.toString()}`;
}
export const DAYS_AHEAD = 14;

export type Service = { id: string; name: string; duration_min: number; price_cents: number; deposit_cents: number };
export type BusinessData = {
  name: string; timeZone: string; currency: string;
  services: Service[]; hours: DayHours[]; daysOff: string[];
};

/** Same public reads as the web booking page (RLS allows only these columns/tables to anon). */
export async function loadBusiness(): Promise<BusinessData> {
  const { data: biz, error } = await supabase.from("businesses")
    .select("id, name, slug, time_zone, currency").eq("slug", SLUG).maybeSingle();
  if (error || !biz) throw new Error("Could not load the booking page");
  const [services, hours, off] = await Promise.all([
    supabase.from("services").select("id, name, duration_min, price_cents, deposit_cents")
      .eq("business_id", biz.id).eq("active", true).order("created_at"),
    supabase.from("weekly_hours").select("day, is_open, start_time, end_time").eq("business_id", biz.id),
    supabase.from("days_off").select("day").eq("business_id", biz.id),
  ]);
  if (services.error || hours.error || off.error) throw new Error("Could not load the booking page");
  return {
    name: biz.name, timeZone: biz.time_zone, currency: biz.currency,
    services: services.data as Service[],
    hours: hours.data.map((h: any): DayHours => ({ day: h.day, isOpen: h.is_open, start: h.start_time.slice(0, 5), end: h.end_time.slice(0, 5) })),
    daysOff: off.data.map((d: any) => d.day),
  };
}

/** Busy times come from a database function that never returns customer details. */
export async function loadBusy(): Promise<BusyRange[]> {
  const from = new Date(Date.now() - 864e5);
  const to = new Date(Date.now() + (DAYS_AHEAD + 2) * 864e5);
  const { data, error } = await supabase.rpc("get_busy_ranges", { p_slug: SLUG, p_from: from.toISOString(), p_to: to.toISOString() });
  if (error) throw new Error("Could not load free times");
  return (data ?? []).map((r: any) => ({ start: new Date(r.starts_at), end: new Date(r.ends_at) }));
}

export function money(cents: number, currency = "gbp") {
  const symbols: Record<string, string> = { gbp: "£", usd: "$", eur: "€" };
  const s = symbols[currency.toLowerCase()];
  const v = (cents / 100).toFixed(2);
  return s ? `${s}${v}` : `${v} ${currency.toUpperCase()}`;
}
