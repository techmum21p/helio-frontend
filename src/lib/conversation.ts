// The current conversation id for this browser. The list of past
// conversations comes from the server (POST /chat/summaries, scoped to the
// signed-in user), so only the current id lives in localStorage.
const STORAGE_KEY = "helio:conversationId";

export function getConversationId(): string {
  if (typeof window === "undefined") return crypto.randomUUID();
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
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
  return id;
}

// Make `id` the current conversation (used when reopening a past chat).
export function setConversationId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // localStorage unavailable — the in-memory selection still works this session
  }
}
