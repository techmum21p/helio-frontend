export type Tier = "high" | "medium" | "low" | "unscored";

export const TIER_FILL: Record<Tier, string> = {
  high: "#3f7050",
  medium: "#b68235",
  low: "#a34a3c",
  unscored: "#bab6b6",
};

export const TIER_TEXT: Record<Tier, string> = {
  high: "#2f5a40",
  medium: "#7d5411",
  low: "#83392d",
  unscored: "#bab6b6",
};

export const TIER_LABEL: Record<Tier, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
  unscored: "Not yet assessed",
};

export const TIER_THRESHOLD_LABEL: Record<Tier, string> = {
  high: "≥ 0.65",
  medium: "0.35–0.64",
  low: "< 0.35",
  unscored: "Not yet assessed",
};

export function tierOf(finalScore: number | null): Tier {
  if (finalScore == null) return "unscored";
  if (finalScore >= 0.65) return "high";
  if (finalScore >= 0.35) return "medium";
  return "low";
}
