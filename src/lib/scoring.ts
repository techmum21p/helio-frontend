import type { MunicipalitySummary } from "./types";
import { TIER_FILL, tierOf } from "./tiers";

export { tierOf } from "./tiers";
export type { Tier } from "./tiers";

export function colorOf(m: Pick<MunicipalitySummary, "final_score">): string {
  return TIER_FILL[tierOf(m.final_score)];
}
