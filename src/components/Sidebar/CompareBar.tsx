export interface CompareBarProps {
  compareIds: number[];
  onClear: () => void;
  onOpenCompare: () => void;
}

export default function CompareBar({ compareIds, onClear, onOpenCompare }: CompareBarProps) {
  if (compareIds.length === 0) return null;

  return (
    <div
      className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-white px-3 py-2.5"
      style={{ borderColor: "var(--color-hairline)" }}
    >
      <span className="text-[12px] text-gray-600">
        {compareIds.length} municipalit{compareIds.length === 1 ? "y" : "ies"} selected
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClear}
          className="text-[12px] text-gray-500 hover:underline"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onOpenCompare}
          className="rounded border px-3 py-1 text-[12px] font-medium"
          style={{ borderColor: "var(--color-accent)", color: "var(--color-accent-deep)" }}
        >
          Compare
        </button>
      </div>
    </div>
  );
}
