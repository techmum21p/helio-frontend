import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

// Lazy and non-throwing: returns null when the env vars are missing or the
// client can't be built, so the open app (map, reports) keeps working.
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    client = null;
    return client;
  }
  try {
    client = createClient(url, key);
  } catch {
    client = null;
  }
  return client;
}
