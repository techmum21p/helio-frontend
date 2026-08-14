import { TIER_COLORS, TIER_LABELS, type Tier } from "@/lib/scoring";

export default function Legend() {
  const tiers = Object.keys(TIER_LABELS) as Tier[];
  return (
    <div className="mb-2 flex flex-wrap items-center gap-4 text-sm">
      <span className="font-medium">Solar Opportunity Score:</span>
      {tiers.map((tier) => (
        <span key={tier} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: TIER_COLORS[tier] }}
          />
          {TIER_LABELS[tier]}
        </span>
      ))}
    </div>
  );
}
