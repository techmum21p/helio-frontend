"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

export type ChatAuthVariant = "signed_out" | "guest_limit" | "ip_limit" | "daily_limit";

interface ChatAuthPromptProps {
  variant: ChatAuthVariant;
}

// The chat lives on the main page, so magic links bring the user back there.
const RETURN_TO = "/";

const LINK_STYLE = { color: "var(--color-accent-deep)" };
const BTN =
  "rounded border px-3 py-1.5 text-sm font-medium disabled:opacity-50";
const BTN_STYLE = { borderColor: "var(--color-accent)", color: "var(--color-accent-deep)" };

function errorMessage(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.";
}

function GuestButton() {
  const { signInAsGuest } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      await signInAsGuest();
    } catch (e) {
      setError(errorMessage(e));
      setPending(false);
    }
    // On success the session changes and the drawer swaps this prompt out.
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleClick} disabled={pending} className={BTN} style={BTN_STYLE}>
          {pending ? "Please wait…" : "Continue as guest"}
        </button>
        <Link href={`/login?returnTo=${RETURN_TO}`} className="text-[13px] font-medium underline underline-offset-4" style={LINK_STYLE}>
          Sign in with email
        </Link>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function LinkEmailForm() {
  const { linkEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const target = email.trim();
    if (!target) return;
    setPending(true);
    setError(null);
    try {
      await linkEmail(target, RETURN_TO);
      setSentTo(target);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[13px]">
          Check your inbox — we sent a link to <strong>{sentTo}</strong>. Open it on this device to keep chatting.
        </p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="text-[12px] font-medium underline underline-offset-4"
          style={LINK_STYLE}
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <input
          type="email"
          required
          autoComplete="email"
          aria-label="Email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 rounded border px-2 py-1.5 text-sm"
          style={{ borderColor: "var(--color-hairline)" }}
        />
        <button type="submit" disabled={pending || !email.trim()} className={BTN} style={BTN_STYLE}>
          {pending ? "Sending…" : "Email me a link"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}

export default function ChatAuthPrompt({ variant }: ChatAuthPromptProps) {
  return (
    <div
      className="flex flex-col gap-2 border-t px-4 py-2 print:hidden"
      style={{ borderColor: "var(--color-hairline)" }}
      role="status"
    >
      {variant === "signed_out" && (
        <>
          <p className="text-[13px] text-gray-600">
            Sign in to chat with Helio. Guests get 5 free messages.
          </p>
          <GuestButton />
        </>
      )}
      {variant === "guest_limit" && (
        <>
          <p className="text-[13px] text-gray-600">
            You&apos;ve used your free messages. Add your email to keep chatting.
          </p>
          <LinkEmailForm />
        </>
      )}
      {variant === "ip_limit" && (
        <>
          <p className="text-[13px] text-gray-600">
            Guest messages from this network are used up for today. Add your email to keep chatting.
          </p>
          <LinkEmailForm />
        </>
      )}
      {variant === "daily_limit" && (
        <p className="text-[13px] text-gray-600">Daily limit reached, come back tomorrow.</p>
      )}
    </div>
  );
}
