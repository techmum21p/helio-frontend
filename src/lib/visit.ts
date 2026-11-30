import { postVisit } from "@/lib/api";

const VISITOR_KEY = "helio:visitorId";
const LAST_DAY_KEY = "helio:lastVisitDay";

let inFlight: Promise<void> | null = null;

async function run(): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const today = new Date().toISOString().slice(0, 10);
    if (window.localStorage.getItem(LAST_DAY_KEY) === today) return;
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    await postVisit(id);
    window.localStorage.setItem(LAST_DAY_KEY, today);
  } catch {
    // Best-effort analytics: never affect the app.
  }
}

/** Anonymous once-per-UTC-day visit ping. Never throws or rejects. */
export function pingVisit(): Promise<void> {
  if (!inFlight) {
    inFlight = run().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}
