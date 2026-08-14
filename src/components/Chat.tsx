"use client";

import { useState, type FormEvent } from "react";
import { useChat } from "@/lib/hooks";
import type { ChatMessage } from "@/lib/types";

export default function Chat() {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const chat = useChat();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message) return;
    const priorHistory = history;
    setHistory([...priorHistory, { role: "user", content: message }]);
    setInput("");
    chat.mutate(
      { message, history: priorHistory },
      {
        onSuccess: (res) => setHistory(res.history),
        onError: () => setHistory(priorHistory),
      }
    );
  }

  return (
    <div className="flex h-full flex-col">
      <h3 className="mb-2 text-lg font-semibold">💬 Ask Helio</h3>
      <div className="flex-1 space-y-2 overflow-auto rounded border p-2">
        {history.map((msg, i) => (
          <div
            key={i}
            className={`rounded p-2 text-sm ${msg.role === "user" ? "bg-blue-50 text-right" : "bg-gray-50"}`}
          >
            {msg.content}
          </div>
        ))}
        {chat.isPending && <p className="text-sm text-gray-500">Thinking…</p>}
        {chat.isError && (
          <p className="text-sm text-red-600">Failed to send — try again.</p>
        )}
      </div>
      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          className="flex-1 rounded border px-2 py-1 text-sm"
          placeholder="Ask about any municipality…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={chat.isPending}
        />
        <button
          type="submit"
          className="rounded bg-gray-800 px-3 py-1 text-sm text-white disabled:opacity-50"
          disabled={chat.isPending || !input.trim()}
        >
          Send
        </button>
      </form>
    </div>
  );
}
