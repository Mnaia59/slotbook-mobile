import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { addDays, dateInZone, freeSlots, isOpenOn, type BusyRange } from "./src/lib/slots";
import { DAYS_AHEAD, loadBusiness, loadBusy, money, webBookingUrl, type BusinessData } from "./src/lib/booking";

const C = { teal: "#0B5F55", tealSoft: "#E2F1EC", bg: "#F2EFE9", card: "#FFFFFF", ink: "#14201E", muted: "#6B7672", line: "#DDD8CF", orange: "#F08150" };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={s.screen} edges={["top", "bottom"]}>
        <Booking />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Booking() {
  const [biz, setBiz] = useState<BusinessData | null>(null);
  const [busy, setBusy] = useState<BusyRange[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [b, bz] = await Promise.all([loadBusiness(), loadBusy()]);
      setBiz(b); setBusy(bz);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const tz = biz?.timeZone ?? "UTC";
  const days = useMemo(() => {
    if (!biz) return [];
    const today = dateInZone(new Date(), tz);
    return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  }, [biz, tz]);

  const service = biz?.services.find((x) => x.id === serviceId);
  const slots = biz && service && date
    ? freeSlots({ date, timeZone: tz, hours: biz.hours, daysOff: biz.daysOff, durationMin: service.duration_min, busy, now: new Date() })
    : [];
  const selected = slots.find((x) => x.time === time);

  if (loading && !biz) return <Center><ActivityIndicator color={C.teal} size="large" /><Text style={s.muted}>Loading free times…</Text></Center>;
  if (error && !biz) return (
    <Center>
      <Text style={s.h2}>Could not load</Text>
      <Text style={s.muted}>{error}. Check your internet and try again.</Text>
      <Pressable style={[s.btn, { marginTop: 16 }]} onPress={load}><Text style={s.btnText}>Try again</Text></Pressable>
    </Center>
  );
  if (!biz) return null;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.teal} />}>
        <View style={s.topRow}>
          <Text style={s.logo}>SlotBook</Text>
          <Text style={s.badge}>PRACTICE DEMO</Text>
        </View>
        <Text style={s.muted}>Book an appointment with</Text>
        <Text style={s.h1}>{biz.name}</Text>

        <Section n={1} title="Choose a service">
          {biz.services.map((sv) => {
            const on = sv.id === serviceId;
            return (
              <Pressable key={sv.id} accessibilityRole="button" accessibilityState={{ selected: on }}
                onPress={() => { setServiceId(sv.id); setTime(""); }} style={[s.service, on && s.serviceOn]}>
                <Text style={s.serviceName}>{sv.name}</Text>
                <Text style={s.muted}>{sv.duration_min} min · {money(sv.price_cents, biz.currency)}</Text>
              </Pressable>
            );
          })}
        </Section>

        <Section n={2} title="Pick a date">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d) => {
              const open = isOpenOn(d, biz.hours, biz.daysOff);
              const on = d === date;
              const dt = new Date(d + "T12:00:00Z");
              return (
                <Pressable key={d} disabled={!open} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !open }}
                  onPress={() => { setDate(d); setTime(""); }} style={[s.day, on && s.dayOn, !open && s.dayOff]}>
                  <Text style={[s.dayTxt, on && s.onTxt, !open && s.offTxt]}>{dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</Text>
                  <Text style={[s.dayNum, on && s.onTxt, !open && s.offTxt]}>{dt.getUTCDate()}</Text>
                  <Text style={[s.dayTxt, on && s.onTxt, !open && s.offTxt]}>{dt.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Section>

        <Section n={3} title="Pick a time">
          {!service || !date ? <Text style={s.muted}>Choose a service and a date first.</Text>
            : slots.length === 0 ? <Text style={s.muted}>No free times on this day. Try another date.</Text>
            : (
              <View style={s.grid}>
                {slots.map((sl) => {
                  const on = sl.time === time;
                  return (
                    <Pressable key={sl.time} accessibilityRole="button" accessibilityState={{ selected: on }}
                      onPress={() => setTime(sl.time)} style={[s.time, on && s.dayOn]}>
                      <Text style={[s.timeTxt, on && s.onTxt]}>{sl.time}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          <Text style={[s.muted, { marginTop: 10, fontSize: 12 }]}>Times are in {tz}. Pull down to refresh.</Text>
        </Section>
      </ScrollView>

      <View style={s.bar}>
        <View style={{ flex: 1 }}>
          <Text style={s.muted} numberOfLines={1}>{service ? `${service.name}${selected ? ` · ${date.slice(8)}/${date.slice(5, 7)} at ${selected.time}` : ""}` : "No service selected"}</Text>
          <Text style={s.deposit}>Deposit {money(service?.deposit_cents ?? 0, biz.currency)}</Text>
        </View>
        <Pressable disabled={!selected} onPress={() => { if (selected) Linking.openURL(webBookingUrl(serviceId, date, selected.time)); }} style={[s.pay, !selected && { opacity: 0.45 }]}>
          <Text style={s.payTxt}>Pay on web</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={s.card}>
      <View style={s.cardHead}>
        <View style={s.num}><Text style={s.numTxt}>{n}</Text></View>
        <Text style={s.h2}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const Center = ({ children }: { children: React.ReactNode }) => <View style={s.center}>{children}</View>;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: 18, paddingBottom: 120, gap: 14 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  logo: { fontSize: 20, fontWeight: "800", color: C.teal },
  badge: { fontSize: 11, fontWeight: "700", color: C.teal, backgroundColor: C.tealSoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  h1: { fontSize: 26, fontWeight: "800", color: C.ink, marginTop: -8 },
  h2: { fontSize: 17, fontWeight: "700", color: C.ink },
  muted: { color: C.muted, fontSize: 14 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line, gap: 12 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.teal, alignItems: "center", justifyContent: "center" },
  numTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },
  service: { borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, gap: 4 },
  serviceOn: { backgroundColor: C.tealSoft, borderColor: C.teal },
  serviceName: { fontSize: 16, fontWeight: "700", color: C.ink },
  day: { width: 62, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: "center", gap: 2 },
  dayOn: { backgroundColor: C.teal, borderColor: C.teal },
  dayOff: { opacity: 0.4 },
  dayTxt: { fontSize: 12, color: C.ink },
  dayNum: { fontSize: 18, fontWeight: "800", color: C.ink },
  onTxt: { color: "#fff" },
  offTxt: { color: C.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  time: { width: "31%", paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: "center" },
  timeTxt: { fontSize: 15, fontWeight: "600", color: C.ink },
  bar: { position: "absolute", left: 12, right: 12, bottom: 12, backgroundColor: C.card, borderRadius: 20, padding: 14, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: C.line, elevation: 6 },
  deposit: { fontSize: 20, fontWeight: "800", color: C.ink },
  pay: { backgroundColor: C.orange, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  payTxt: { color: C.ink, fontWeight: "700" },
  btn: { backgroundColor: C.teal, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: "#fff", fontWeight: "700" },
});
