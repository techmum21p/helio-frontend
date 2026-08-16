import { TIER_LABEL, TIER_TEXT, tierOf } from "@/lib/tiers";

export default function TierTag({ finalScore }: { finalScore: number | null }) {
  const tier = tierOf(finalScore);
  return (
    <span
      className="inline-block rounded-[2px] border px-2 py-0.5 text-[9.5px] uppercase tracking-wider"
      style={{ borderColor: TIER_TEXT[tier], color: TIER_TEXT[tier] }}
    >
      {TIER_LABEL[tier]}
    </span>
  );
}
