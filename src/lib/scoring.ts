import type { MunicipalitySummary } from "./types";

export type Tier = "high" | "medium" | "low" | "unscored";

export const TIER_COLORS: Record<Tier, string> = {
  high: "#1a9850",
  medium: "#f39c12",
  low: "#d73027",
  unscored: "#999999",
};

export const TIER_LABELS: Record<Tier, string> = {
  high: "High (≥0.65)",
  medium: "Medium (0.35–0.64)",
  low: "Low (<0.35)",
  unscored: "Not yet fully assessed",
};

export function tierOf(m: Pick<MunicipalitySummary, "final_score">): Tier {
  if (m.final_score == null) return "unscored";
  if (m.final_score >= 0.65) return "high";
  if (m.final_score >= 0.35) return "medium";
  return "low";
}

export function colorOf(m: Pick<MunicipalitySummary, "final_score">): string {
  return TIER_COLORS[tierOf(m)];
}
