"use client";

import type { ConversationSummary } from "@/lib/types";

interface ConversationHistoryListProps {
  conversations: ConversationSummary[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  activeId: string;
  onSelect: (id: string) => void;
}

// Backend timestamps are naive UTC ("2026-11-27 04:36:40[.ffffff]"); treat them
// as UTC unless they already carry an offset.
function formatWhen(ts: string | null): string {
  if (!ts) return "";
  const iso = ts.replace(" ", "T");
  const d = new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.round((Date.now() - d.getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function ConversationHistoryList({
  conversations,
  isLoading,
  isError,
  onRetry,
  activeId,
  onSelect,
}: ConversationHistoryListProps) {
  const rows = conversations ?? [];
  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 print:hidden" aria-label="Past chats">
      {isLoading && <p className="text-[13px] text-gray-500">Loading past chats…</p>}

      {isError && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-red-600">Couldn&apos;t load past chats.</p>
          <button
            type="button"
            onClick={onRetry}
            className="text-[12px] font-medium"
            style={{ color: "var(--color-accent-deep)" }}
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && rows.length === 0 && (
        <p className="text-[13px] text-gray-500">No past chats yet.</p>
      )}

      {!isError && rows.length > 0 && (
        <ul className="space-y-1">
          {rows.map((c) => {
            const active = c.conversation_id === activeId;
            return (
              <li key={c.conversation_id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.conversation_id)}
                  aria-current={active ? "true" : undefined}
                  className="flex w-full flex-col items-start rounded border px-3 py-2 text-left"
                  style={{
                    borderColor: active ? "var(--color-accent)" : "var(--color-hairline)",
                    background: active ? "var(--color-neutral-100, #f5f5f4)" : undefined,
                  }}
                >
                  <span className="text-[14px] font-medium">{c.title}</span>
                  <span className="text-[11px] text-gray-500">
                    {c.message_count} {c.message_count === 1 ? "message" : "messages"}
                    {formatWhen(c.last_message_at) && ` · ${formatWhen(c.last_message_at)}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
