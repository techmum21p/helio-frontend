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

/** Normalizes the backend's stored tier ("HIGH"/"MEDIUM"/"LOW") — the backend
 * (app/services/synthesis.py::tier_of) is the single source of truth for
 * classifying final_score into a tier; the frontend never recomputes it. */
export function tierOf(tier: string | null): Tier {
  const normalized = tier?.toLowerCase();
  if (normalized === "high" || normalized === "medium" || normalized === "low") {
    return normalized;
  }
  return "unscored";
}
