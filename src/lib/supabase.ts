import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";

// Public values only (same as the SlotBook web app). Data is protected by Row Level Security.
// Never put a secret key in a mobile app: anyone can unpack the APK.
const SUPABASE_URL = "https://msmxhxsrdgnhjbalppli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_zm8b19RnQBd0Gaf3IyxPag_8NBCZe_e";

// Read-only public client: no login in this demo, so no session storage.
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
