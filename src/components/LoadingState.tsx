const SHIMMER_ROWS = 8;

export default function LoadingState() {
  return (
    <div className="flex h-full">
      <div className="flex w-full flex-col gap-2 p-4">
        {Array.from({ length: SHIMMER_ROWS }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded bg-neutral-200" />
        ))}
      </div>
      <div className="relative flex-1">
        <div className="absolute inset-0 bg-black/5" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="rounded border bg-white px-3 py-1.5 text-[13px] text-gray-500 shadow-sm"
            style={{ borderColor: "var(--color-hairline)" }}
          >
            Loading municipalities…
          </span>
        </div>
      </div>
    </div>
  );
}

export function ChatBarDisabled() {
  return (
    <div
      className="fixed bottom-0 left-[352px] right-0 z-40 flex h-11 items-center justify-between border-t bg-white px-4 opacity-45 pointer-events-none"
      style={{ borderColor: "var(--color-hairline)" }}
    >
      <div className="flex items-center gap-2">
        <span style={{ color: "#2f5a40" }}>★</span>
        <span className="font-semibold" style={{ color: "#2f5a40", fontWeight: 600 }}>
          Ask Helio
        </span>
        <span className="text-[13px] text-gray-500">Ask about solar opportunities…</span>
      </div>
      <span className="text-gray-500">⌃</span>
    </div>
  );
}
