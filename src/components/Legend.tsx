import { TIER_FILL, TIER_LABEL, TIER_THRESHOLD_LABEL, type Tier } from "@/lib/tiers";

const TIERS: Tier[] = ["high", "medium", "low", "unscored"];

export default function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {TIERS.map((tier) => (
        <span key={tier} className="inline-flex items-center gap-1.5 text-[10px] leading-none sm:text-[11px]">
          <span
            className="inline-block rounded-full"
            style={{ width: 9, height: 9, backgroundColor: TIER_FILL[tier] }}
          />
          <span className="text-neutral-600">
            {TIER_LABEL[tier]}
            {TIER_THRESHOLD_LABEL[tier] !== TIER_LABEL[tier] ? ` ${TIER_THRESHOLD_LABEL[tier]}` : ""}
          </span>
        </span>
      ))}
    </div>
  );
}
