"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useQueryClient } from "@tanstack/react-query";
import { useChatHistory, useConversationSummaries, useMe } from "@/lib/hooks";
import { ApiError, streamChat } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePrint, filenameSafe } from "@/lib/usePrint";
import {
  getConversationId,
  resetConversationId,
  setConversationId as persistConversationId,
} from "@/lib/conversation";
import ConversationHistoryList from "./ConversationHistoryList";
import ChatAuthPrompt, { type ChatAuthVariant } from "./ChatAuthPrompt";
import { useResizable } from "@/hooks/useResizable";
import type { ChatMessage, MunicipalitySummary } from "@/lib/types";

export interface ChatDrawerProps {
  open: boolean;
  onToggle: () => void;
  compareIds: number[];
  municipalities: MunicipalitySummary[]; // for building the "Compare X, Y" chip label and name-matching hints
  province: string | null; // for the exported PDF's filename
  sidebarWidth: number; // kept in sync with the <aside>'s resizable width
}

function chatExportFilename(province: string | null): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${filenameSafe(province ?? "Philippines")}_Helio_Chat_${stamp}`;
}

const PRINT_TARGET_ID = "chat-drawer";

const SUGGESTIONS = [
  "Top opportunities in Cebu",
  "Compare high-tier municipalities",
  "What drives the geo score?",
  "Municipalities with low web presence",
];

function splitSources(content: string): { body: string; sources: string | null } {
  const lines = content.split("\n");
  const sourceIdx = lines.findIndex((line) => /^sources:/i.test(line.trim()));
  if (sourceIdx === -1) return { body: content, sources: null };
  const sources = lines[sourceIdx];
  const rest = lines.filter((_, i) => i !== sourceIdx).join("\n").trim();
  return { body: rest, sources };
}

function compareNames(municipalities: MunicipalitySummary[], compareIds: number[]): string[] {
  return compareIds
    .map((id) => municipalities.find((m) => m.municipality_id === id)?.name)
    .filter((n): n is string => Boolean(n));
}

// Chip label only — truncated for display. The actual message sent to the
// backend must list every name (see sendMessage's onClick below); Helio
// can't resolve a truncated "+N more" placeholder.
function compareLabel(names: string[]): string {
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")}, +${names.length - 2} more`;
}

const TOOL_LABELS: Record<string, string> = {
  get_top_municipalities: "Looking up top municipalities…",
  get_municipality_profile: "Checking municipality details…",
  compare_municipalities: "Comparing municipalities…",
  search_kb: "Searching the knowledge base…",
  run_sql_query: "Querying the database…",
};

function toolStatusLabel(tool: string): string {
  return TOOL_LABELS[tool] ?? "Working on it…";
}

type LimitVariant = Exclude<ChatAuthVariant, "signed_out">;

function limitVariantOf(code: string | null, isAnonymous: boolean): LimitVariant {
  if (code === "guest_limit" || code === "ip_limit" || code === "daily_limit") return code;
  return isAnonymous ? "guest_limit" : "daily_limit";
}

// Query families whose data belongs to one signed-in user (keyed
// [family, userId, ...] in lib/hooks.ts).
const USER_SCOPED_QUERIES = new Set(["me", "chat-history", "conversation-summaries"]);

// Chat state belongs to whoever is signed in. When that changes (sign-out, a
// different user signing in) the inner drawer is remounted via `key`, which
// drops msgs/stream state, and the previous user's cached chat queries are
// removed, so one user's chat never shows for another. The initial
// null -> user transition on page load (session restore) keeps the stored
// conversation id; any change away from a real user starts a fresh one.
export default function ChatDrawer(props: ChatDrawerProps) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const queryClient = useQueryClient();
  const [owner, setOwner] = useState(userId);
  if (owner !== userId) {
    setOwner(userId);
    // Idempotent: the remounted drawer reads whatever id is stored now.
    if (owner !== null) resetConversationId();
  }

  useEffect(() => {
    queryClient.removeQueries({
      predicate: (q) =>
        USER_SCOPED_QUERIES.has(String(q.queryKey[0])) && (q.queryKey[1] ?? null) !== userId,
    });
  }, [queryClient, userId]);

  return <ChatDrawerInner key={userId ?? "signed-out"} {...props} />;
}

function ChatDrawerInner({ open, onToggle, compareIds, municipalities, province, sidebarWidth }: ChatDrawerProps) {
  const { session, loading: authLoading, isAnonymous } = useAuth();
  const queryClient = useQueryClient();
  const me = useMe();
  // Set from a 429 (limit) or 401 (session no longer accepted) on send, with
  // when (ms) and, for a 401, under which access token. Each goes stale (see
  // promptVariant below) once a later /me fetch, or a new token, says
  // otherwise, e.g. after a guest links their email in another tab.
  const [limitHit, setLimitHit] = useState<{ variant: LimitVariant; at: number } | null>(null);
  const [authRejected, setAuthRejected] = useState<{ token: string | null; at: number } | null>(
    null,
  );
  const accessToken = session?.access_token ?? null;
  // A new token (refresh, or an upgrade signed in elsewhere) can change what
  // /me reports; refetch it while a limit/sign-in prompt is up.
  const prevToken = useRef(accessToken);
  const promptUp = limitHit != null || authRejected != null;
  useEffect(() => {
    if (prevToken.current === accessToken) return;
    prevToken.current = accessToken;
    if (promptUp) void queryClient.invalidateQueries({ queryKey: ["me"] });
  }, [accessToken, promptUp, queryClient]);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [conversationId, setConversationId] = useState(() => getConversationId());
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Auto-scroll: follow new content only while the user is at (or near) the
  // bottom, so scrolling up to re-read isn't yanked back down mid-stream.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottom = useRef(true);
  const history = useChatHistory(conversationId);
  const [historyOpen, setHistoryOpen] = useState(false);
  // Refetches every time the panel opens (staleTime 0, enabled toggles on).
  const summaries = useConversationSummaries(historyOpen);
  const shown = msgs.length > 0 ? msgs : (history.data?.history ?? []);
  const print = usePrint(PRINT_TARGET_ID, () => chatExportFilename(province));
  const { size: chatHeight, startDrag: startChatDrag } = useResizable({
    axis: "y",
    defaultSize: 365,
    min: 200,
    max: 700,
    storageKey: "helio:chatHeight",
    invert: true, // dragging the top edge up should grow the drawer
  });

  // Bumped on "New chat" so a reply that was still in flight can't land
  // late and repopulate a conversation the user already cleared.
  const chatGeneration = useRef(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [shown.length, streamText, toolStatus, sending, historyOpen, open]);

  function onMessagesScroll() {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function clearStreamState() {
    setSending(false);
    setSendFailed(false);
    setStreamText("");
    setToolStatus(null);
  }

  // Cancels any in-flight stream (nothing is persisted server-side on abort).
  function abortStream() {
    abortRef.current?.abort();
    abortRef.current = null;
    clearStreamState();
  }

  function newChat() {
    abortStream();
    chatGeneration.current += 1;
    setConversationId(resetConversationId());
    setMsgs([]);
    setChatInput("");
    setHistoryOpen(false);
  }

  // Abort a reply still streaming when the drawer unmounts (e.g. the
  // signed-in user changed and the drawer is remounted for the new one).
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  function toggleHistory() {
    setHistoryOpen((v) => !v);
  }

  function selectConversation(id: string) {
    setHistoryOpen(false);
    if (id === conversationId) return;
    abortStream();
    // Same guard "New chat" uses: a reply still in flight for the previous
    // conversation must not land in the one being opened.
    chatGeneration.current += 1;
    persistConversationId(id);
    setConversationId(id);
    setMsgs([]);
    setChatInput("");
  }

  // `retry` is set only for the automatic resend into a fresh conversation
  // after a 403 (the stored id belonged to a different sign-in).
  function sendMessage(text: string, retry?: { conversationId: string }) {
    const message = text.trim();
    if (!message || !session) return;
    // After reopening a past chat msgs is [] and the thread comes from the
    // history query; keep it on screen while the reply is pending.
    stickToBottom.current = true; // sending always jumps to the newest content
    const priorHistory = retry ? [] : msgs.length > 0 ? msgs : (history.data?.history ?? []);
    const sentConversationId = retry?.conversationId ?? conversationId;
    const sentToken = session.access_token;
    // Keep storage in step with the conversation actually in use, so a reload
    // reopens this chat.
    persistConversationId(sentConversationId);
    const generation = chatGeneration.current;
    setHistoryOpen(false);
    setMsgs([...priorHistory, { role: "user", content: message }]);
    setChatInput("");
    const controller = new AbortController();
    abortRef.current = controller;
    setSending(true);
    setSendFailed(false);
    setStreamText("");
    setToolStatus(null);
    const live = () => chatGeneration.current === generation && abortRef.current === controller;
    // Undo the optimistic user message and put the text back in the input so
    // nothing is lost. Returns false if this send is no longer current.
    const restore = (): boolean => {
      if (!live()) return false;
      setMsgs(priorHistory);
      clearStreamState();
      setChatInput(message);
      abortRef.current = null;
      return true;
    };
    const refreshMe = () => queryClient.invalidateQueries({ queryKey: ["me"] });
    const fail = () => {
      // The message may have been accepted (and counted) before the failure.
      refreshMe();
      if (restore()) setSendFailed(true);
    };
    streamChat(
      { message, conversation_id: sentConversationId },
      {
        onStatus: (tool) => {
          if (!live()) return;
          setStreamText(""); // text before a tool call is provisional
          setToolStatus(tool ? toolStatusLabel(tool) : null);
        },
        onDelta: (text) => {
          if (!live()) return;
          setToolStatus(null);
          setStreamText((t) => t + text);
        },
        onDone: (hist) => {
          refreshMe();
          if (!live()) return;
          setMsgs(hist);
          clearStreamState();
          abortRef.current = null;
        },
        onError: fail,
      },
      controller.signal,
    )
      .then(() => {
        // Stream closed without done/error: still live means it never finished.
        fail();
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof ApiError) {
          // Rejected before the stream started: the message was not counted.
          if (err.status === 429) {
            if (restore())
              setLimitHit({ variant: limitVariantOf(err.code, isAnonymous), at: Date.now() });
            refreshMe();
            return;
          }
          if (err.status === 401) {
            if (restore()) setAuthRejected({ token: sentToken, at: Date.now() });
            return;
          }
          if (err.status === 403 && err.code === "forbidden_conversation" && !retry && live()) {
            // The stored conversation belongs to another sign-in: start a new
            // one and resend there.
            abortRef.current = null;
            chatGeneration.current += 1;
            const fresh = resetConversationId();
            setConversationId(fresh);
            sendMessage(message, { conversationId: fresh });
            return;
          }
        }
        fail();
      });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(chatInput);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage(chatInput);
    }
  }

  // Which prompt (if any) replaces the input row. While the session is still
  // being restored, show the (disabled) input rather than flashing a prompt.
  const meData = me.data;
  const meLimit: LimitVariant | null =
    meData && !meData.is_admin && meData.remaining === 0
      ? meData.is_anonymous
        ? "guest_limit"
        : "daily_limit"
      : null;
  // /me data newer than the event: does it still back the prompt?
  const meAfter = (at: number) => (meData && me.dataUpdatedAt > at ? meData : null);
  const meNow = limitHit ? meAfter(limitHit.at) : null;
  const limitStale =
    meNow != null &&
    (meNow.is_admin ||
      (limitHit?.variant === "ip_limit"
        ? // /me can't see the per-IP cap; it only stops applying off guest.
          !meNow.is_anonymous
        : meNow.remaining == null || meNow.remaining > 0));
  const limitVariant = limitHit && !limitStale ? limitHit.variant : null;
  const authStillRejected =
    authRejected != null &&
    authRejected.token === accessToken &&
    meAfter(authRejected.at) == null;
  const promptVariant: ChatAuthVariant | null = authLoading
    ? null
    : !session || authStillRejected
      ? "signed_out"
      : (limitVariant ?? meLimit);
  const canChat = !authLoading && session != null && promptVariant == null;
  const remaining =
    canChat && meData && !meData.is_admin && meData.remaining != null ? meData.remaining : null;

  const hasCompare = compareIds.length >= 2;
  const hint = hasCompare
    ? `Compare ${compareIds.length} municipalities?`
    : "Ask about solar opportunities…";

  if (typeof document === "undefined") return null;

  if (!open) {
    return createPortal(
      <div
        id="chat-drawer"
        data-print-root="chat-drawer"
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onToggle();
        }}
        className="fixed bottom-0 right-0 z-40 flex h-11 cursor-pointer items-center justify-between border-t bg-white px-4"
        style={{ left: sidebarWidth, borderColor: "var(--color-hairline)" }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: "#2f5a40" }}>★</span>
          <span className="font-semibold" style={{ color: "#2f5a40", fontWeight: 600 }}>
            Ask Helio
          </span>
          <span className="text-[13px] text-gray-500">{hint}</span>
        </div>
        <span className="text-gray-500">⌃</span>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      id="chat-drawer"
      data-print-root="chat-drawer"
      className="fixed bottom-0 right-0 z-40 flex flex-col bg-white"
      style={{
        left: sidebarWidth,
        height: chatHeight,
        borderTop: "2px solid var(--color-panel-dark)",
      }}
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize chat"
        onPointerDown={startChatDrag}
        className="absolute -top-1 left-0 right-0 z-10 h-2 cursor-row-resize touch-none print:hidden"
      />
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-4 py-2"
        style={{ borderColor: "var(--color-hairline)" }}
      >
        <div>
          <span className="font-semibold" style={{ color: "#2f5a40", fontWeight: 600 }}>
            Ask Helio
          </span>
          <p className="text-[11px] text-gray-500">
            Answers cite cached scores only — no live fetches
          </p>
        </div>
        <div className="flex items-center gap-3 print:hidden">
          {session && (
            <button
              type="button"
              onClick={toggleHistory}
              aria-expanded={historyOpen}
              className="text-[12px] font-medium"
              style={{ color: "var(--color-accent-deep)" }}
            >
              History
            </button>
          )}
          {shown.length > 0 && (
            <button
              type="button"
              onClick={newChat}
              className="text-[12px] font-medium"
              style={{ color: "var(--color-accent-deep)" }}
            >
              New chat
            </button>
          )}
          {shown.length > 0 && !historyOpen && (
            <button
              type="button"
              onClick={print}
              className="text-[12px] font-medium"
              style={{ color: "var(--color-accent-deep)" }}
            >
              Export PDF
            </button>
          )}
          <button type="button" onClick={onToggle} className="text-gray-500" aria-label="Collapse chat">
            ⌄
          </button>
        </div>
      </div>

      {historyOpen && (
        <ConversationHistoryList
          conversations={summaries.data?.conversations}
          isLoading={summaries.isLoading}
          isError={summaries.isError}
          onRetry={() => summaries.refetch()}
          activeId={conversationId}
          onSelect={selectConversation}
        />
      )}

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={onMessagesScroll}
        className={historyOpen ? "hidden" : "flex-1 space-y-3 overflow-y-auto px-4 py-3"}
      >
        {shown.length === 0 && canChat && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setChatInput(s)}
                className="rounded-full border px-3 py-1 text-[12px]"
                style={{ borderColor: "var(--color-hairline)" }}
              >
                {s}
              </button>
            ))}
            {hasCompare && (
              <button
                type="button"
                onClick={() => sendMessage(`Compare ${compareNames(municipalities, compareIds).join(", ")}`)}
                className="rounded-full border px-3 py-1 text-[12px] font-medium"
                style={{ borderColor: "var(--color-accent)", color: "var(--color-accent-deep)" }}
              >
                Compare {compareLabel(compareNames(municipalities, compareIds))}
              </button>
            )}
          </div>
        )}

        {shown.map((msg, i) => {
          if (msg.role === "user") {
            return (
              <div key={i} className="flex justify-end">
                <div
                  className="rounded border px-3 py-1.5 text-[14.5px]"
                  style={{ maxWidth: "52%", background: "var(--color-neutral-100, #f5f5f4)", borderColor: "var(--color-hairline)" }}
                >
                  {msg.content}
                </div>
              </div>
            );
          }
          const { body, sources } = splitSources(msg.content);
          return (
            <div key={i} className="flex flex-col items-start">
              <span
                className="text-[10px] font-semibold uppercase tracking-wide"
                style={{ color: "var(--color-accent-deep)", fontVariant: "small-caps" }}
              >
                HELIO
              </span>
              <div className="prose prose-sm max-w-none text-[14.5px] leading-normal">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
              </div>
              {sources && <p className="mt-1 text-[11px] text-gray-500">{sources}</p>}
            </div>
          );
        })}

        {sending && streamText && (
          <div className="flex flex-col items-start">
            <span
              className="text-[10px] font-semibold uppercase tracking-wide"
              style={{ color: "var(--color-accent-deep)", fontVariant: "small-caps" }}
            >
              HELIO
            </span>
            <div className="prose prose-sm max-w-none text-[14.5px] leading-normal">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamText}</ReactMarkdown>
            </div>
          </div>
        )}
        {sending && !streamText && (
          <div className="flex items-center gap-2 text-[12px] text-gray-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-gray-400" />
            {toolStatus ?? "Thinking…"}
          </div>
        )}
        {sending && streamText && toolStatus && (
          <div className="text-[12px] text-gray-500">{toolStatus}</div>
        )}
        {sendFailed && <p className="text-sm text-red-600">Failed to send — try again.</p>}
      </div>

      {/* Input row (or the sign-in / limit prompt that replaces it) */}
      {promptVariant ? (
        <ChatAuthPrompt variant={promptVariant} />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t px-4 py-2 print:hidden"
          style={{ borderColor: "var(--color-hairline)" }}
        >
          <input
            className="flex-1 rounded border px-2 py-1.5 text-sm"
            style={{ borderColor: "var(--color-hairline)" }}
            placeholder="Ask about any municipality…"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending || !canChat}
          />
          {remaining != null && (
            <span className="whitespace-nowrap text-[11px] text-gray-500" aria-live="polite">
              {remaining} {remaining === 1 ? "message" : "messages"} left
            </span>
          )}
          <button
            type="submit"
            className="rounded border px-3 py-1.5 text-sm font-medium disabled:opacity-50"
            style={{ borderColor: "var(--color-accent)", color: "var(--color-accent-deep)" }}
            disabled={sending || !canChat || !chatInput.trim()}
          >
            Send
          </button>
        </form>
      )}
    </div>,
    document.body
  );
}
