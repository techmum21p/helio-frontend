export interface MunicipalitySummary {
  municipality_id: number;
  name: string;
  province: string;
  region: string;
  lat: number | null;
  lon: number | null;
  population: number | null;
  income_class: string | null;
  geo_score: number | null;
  final_score: number | null;
  web_score: number | null;
  tier: string | null;
  assessment: string | null;
  opportunities: string[];
  risks: string[];
  solar_irradiance: number | null;
  solar_yield_kwh: number | null;
  pop_density: number | null;
}

export interface GeoBreakdown {
  solar_irradiance: number | null;
  solar_norm: number | null;
  income_class: string | null;
  income_score: number | null;
  income_norm: number | null;
  pop_density: number | null;
  pop_density_norm: number | null;
  geo_score: number | null;
}

export interface WebBreakdown {
  weights: Record<string, number>;
  business_count: number | null;
  business_density: number | null;
  avg_price_level: number | null;
  price_signal: number | null;
  avg_rating: number | null;
  rating_signal: number | null;
  commercial_anchors: number | null;
  anchor_signal: number | null;
  web_score: number | null;
}

export interface ScoreBreakdown {
  weights: Record<string, number>;
  geo: GeoBreakdown;
  web: WebBreakdown | null;
  final_weights: Record<string, number>;
  final_score: number | null;
}

export interface ProvinceReport {
  slug: string | null;
  province: string;
  markdown: string;
  created_at: string | null;
  file_path: string | null;
  available: boolean;
  stale: boolean;
  message: string | null;
}

export interface ChatMessage {
  role: string;
  content: string;
}

export interface ChatRequest {
  message: string;
  conversation_id: string;
}

export interface ChatResponse {
  reply: string;
  history: ChatMessage[];
}

export interface ChatHistoryResponse {
  history: ChatMessage[];
}

export interface ConversationSummary {
  conversation_id: string;
  title: string;
  last_message_at: string | null;
  message_count: number;
}

export interface ChatSummariesResponse {
  conversations: ConversationSummary[];
}

export interface AdminReportRow {
  province: string;
  available: boolean;
  created_at: string | null;
  stale: boolean;
}

export type RefreshState = "idle" | "running" | "done" | "failed";

export interface RefreshStatus {
  state: RefreshState;
  started_at: string | null;
  finished_at: string | null;
  error: string | null;
}

export interface Me {
  user_id: string;
  email: string | null;
  is_anonymous: boolean;
  is_admin: boolean;
  used: number;
  limit: number | null;
  remaining: number | null;
}

export interface AdminUserRow {
  user_id: string;
  email: string | null;
  is_anonymous: boolean;
  first_seen: string;
  last_seen: string;
  last_ip: string | null;
  used_today: number;
  used_total: number;
}

export interface AdminUsage {
  users: AdminUserRow[];
  visitors: { day: string; visitors: number }[];
}

export interface AdminPurgeResult {
  guest_ips: number;
  ip_usage: number;
  visits: number;
  chat_messages: number;
  conversations: number;
}
