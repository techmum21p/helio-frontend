import type {
  MunicipalitySummary,
  ScoreBreakdown,
  ProvinceReport,
  ChatRequest,
  ChatMessage,
  ChatResponse,
  ChatHistoryResponse,
  ChatSummariesResponse,
  AdminReportRow,
  RefreshStatus,
  Me,
  AdminUsage,
  AdminPurgeResult,
} from "./types";
import { createSseParser } from "./sse";
import { getAccessToken } from "./auth";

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

export class ApiError extends Error {
  status: number;
  code: string | null;
  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function toApiError(res: Response, label: string): Promise<ApiError> {
  let code: string | null = null;
  let message = `${label} failed: ${res.status}`;
  try {
    const body = (await res.json()) as { detail?: unknown };
    const d = body?.detail;
    if (typeof d === "string") {
      message = d;
    } else if (d && typeof d === "object") {
      const o = d as { code?: unknown; message?: unknown };
      if (typeof o.code === "string") code = o.code;
      if (typeof o.message === "string") message = o.message;
    }
  } catch {
    // non-JSON body — keep the generic message
  }
  return new ApiError(res.status, code, message);
}

async function authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    throw await toApiError(res, `${init.method ?? "GET"} ${path}`);
  }
  return res;
}

async function authedJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await authedFetch(path, init);
  return res.json() as Promise<T>;
}

function jsonPost(payload: unknown, signal?: AbortSignal): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  };
}

export function postChat(payload: ChatRequest): Promise<ChatResponse> {
  return authedJson("/chat", jsonPost(payload));
}

export function getChatHistory(conversationId: string): Promise<ChatHistoryResponse> {
  return authedJson(`/chat/${encodeURIComponent(conversationId)}`);
}

export function fetchConversationSummaries(): Promise<ChatSummariesResponse> {
  return authedJson("/chat/summaries", { method: "POST" });
}

export function getMe(): Promise<Me> {
  return authedJson("/me");
}

export async function postVisit(visitorId: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitor_id: visitorId }),
  });
  if (!res.ok) throw await toApiError(res, "POST /visit");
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
  // Limit/ownership/auth failures arrive as plain JSON with a non-2xx status
  // before any SSE, so authedFetch rejects with ApiError.
  const res = await authedFetch("/chat/stream", jsonPost(payload, signal));
  if (!res.body) {
    handlers.onError("POST /chat/stream failed: empty response");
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

// --- Admin ----------------------------------------------------------------
// Admin routes require an admin user's bearer token; non-admins get 404.

export function getAdminReports(): Promise<AdminReportRow[]> {
  return authedJson("/admin/reports");
}

export function startReportRefresh(province: string): Promise<RefreshStatus> {
  return authedJson(`/admin/provinces/${encodeURIComponent(province)}/report/refresh`, {
    method: "POST",
  });
}

export function getReportRefreshStatus(province: string): Promise<RefreshStatus> {
  return authedJson(`/admin/provinces/${encodeURIComponent(province)}/report/refresh`);
}

export function getAdminUsage(): Promise<AdminUsage> {
  return authedJson("/admin/usage");
}

export function postAdminPurge(): Promise<AdminPurgeResult> {
  return authedJson("/admin/purge", { method: "POST" });
}
