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
