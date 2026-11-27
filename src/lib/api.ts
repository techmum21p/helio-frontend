import type {
  MunicipalitySummary,
  ScoreBreakdown,
  ProvinceReport,
  ChatRequest,
  ChatResponse,
  ChatHistoryResponse,
  ChatSummariesResponse,
} from "./types";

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
