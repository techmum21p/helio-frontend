import type {
  MunicipalitySummary,
  ScoreBreakdown,
  ProvinceReport,
  ChatRequest,
  ChatMessage,
  ChatResponse,
  ChatHistoryResponse,
  ChatSummariesResponse,
} from "./types";
import { createSseParser } from "./sse";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`GET ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function getMunicipalities(province?: string): Promise<MunicipalitySummary[]> {
  const query = province ? `?province=${encodeURIComponent(province)}` : "";
  return getJson(`/municipalities${query}`);
}

export function getMunicipality(id: number): Promise<MunicipalitySummary> {
  return getJson(`/municipalities/${id}`);
}

export function getScoreBreakdown(id: number): Promise<ScoreBreakdown> {
  return getJson(`/municipalities/${id}/score-breakdown`);
}

export function getProvinceReport(province: string): Promise<ProvinceReport> {
  return getJson(`/provinces/${encodeURIComponent(province)}/report`);
}

export function getProvinceReportDownloadUrl(province: string): string {
  return `${API_BASE_URL}/provinces/${encodeURIComponent(province)}/report/download`;
}

export async function postChat(payload: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`POST /chat failed: ${res.status}`);
  }
  return res.json() as Promise<ChatResponse>;
}

export function getChatHistory(conversationId: string): Promise<ChatHistoryResponse> {
  return getJson(`/chat/${encodeURIComponent(conversationId)}`);
}

export async function fetchConversationSummaries(ids: string[]): Promise<ChatSummariesResponse> {
  const res = await fetch(`${API_BASE_URL}/chat/summaries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversation_ids: ids }),
  });
  if (!res.ok) {
    throw new Error(`POST /chat/summaries failed: ${res.status}`);
  }
  return res.json() as Promise<ChatSummariesResponse>;
}

export interface StreamHandlers {
  onStatus: (tool: string | null) => void;
  onDelta: (text: string) => void;
  onDone: (history: ChatMessage[]) => void;
  onError: (message: string) => void;
}

export async function streamChat(
  payload: ChatRequest,
  handlers: StreamHandlers,
  signal: AbortSignal,
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok || !res.body) {
    handlers.onError(`POST /chat/stream failed: ${res.status}`);
    return;
  }
  let terminal = false;
  const feed = createSseParser((event, data) => {
    if (!data || typeof data !== "object") return;
    const d = data as Record<string, unknown>;
    if (event === "status") handlers.onStatus((d.tool as string | null) ?? null);
    else if (event === "delta") handlers.onDelta(String(d.text ?? ""));
    else if (event === "done") {
      terminal = true;
      handlers.onDone((d.history as ChatMessage[]) ?? []);
    } else if (event === "error") {
      terminal = true;
      handlers.onError(String(d.message ?? "Chat failed"));
    }
  });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    feed(decoder.decode(value, { stream: true }));
  }
  if (!terminal) handlers.onError("Stream ended unexpectedly");
}
