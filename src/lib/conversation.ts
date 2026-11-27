const STORAGE_KEY = "helio:conversationId";
// Every conversation this browser has started or opened, newest first. Only
// ids live here; titles/dates come from the backend (POST /chat/summaries).
const LIST_KEY = "helio:conversationIds";
const MAX_KNOWN_IDS = 50; // keep in sync with ChatSummariesRequest (backend/app/models/chat.py)

function readList(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((x): x is string => typeof x === "string" && x.length > 0);
    // Dedupe and cap so a hand-edited/oversized list can never exceed the
    // backend's 50-id limit (which would 422 History permanently).
    return [...new Set(ids)].slice(0, MAX_KNOWN_IDS);
  } catch {
    // localStorage unavailable or value not valid JSON — treat as empty
    return [];
  }
}

function writeList(ids: string[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(ids.slice(0, MAX_KNOWN_IDS)));
  } catch {
    // localStorage unavailable (private mode, quota) — history just won't persist
  }
}

function remember(id: string): void {
  writeList([id, ...readList().filter((x) => x !== id)]);
}

export function getConversationId(): string {
  if (typeof window === "undefined") return crypto.randomUUID();
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) {
      remember(existing); // existing browsers: make the current chat appear in History
      return existing;
    }
    const id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
    remember(id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function resetConversationId(): string {
  const id = crypto.randomUUID();
  if (typeof window === "undefined") return id;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // localStorage unavailable (private mode, SSR) — id still returned, just not persisted
  }
  remember(id);
  return id;
}

// Make `id` the current conversation (used when reopening a past chat).
export function setConversationId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // localStorage unavailable — the in-memory selection still works this session
  }
  remember(id);
}

// Re-add a conversation to the history list once the server has stored a
// message for it (a pruned or other-tab chat must reappear). Does not change
// the current-conversation key.
export function rememberConversationId(id: string): void {
  remember(id);
}

export function getKnownConversationIds(): string[] {
  return readList();
}

// Drop ids the server reported as having no messages. Callers must never
// pass the current conversation's id (see useConversationSummaries).
export function pruneConversationIds(deadIds: string[]): void {
  if (deadIds.length === 0) return;
  const dead = new Set(deadIds);
  writeList(readList().filter((id) => !dead.has(id)));
}
