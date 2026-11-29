"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { cormorantGaramond } from "@/lib/fonts";
import { Logo } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { safeReturnTo } from "@/lib/return-to";

const FEATURES = [
  {
    label: "SCORE",
    body: "Solar Opportunity Scores blend irradiance, income, and density with live commercial signals — tiered High, Medium, Low.",
  },
  {
    label: "EXPLORE",
    body: "Point at any dot on the map, filter by province, and drill from region to municipality to the full score breakdown.",
  },
  {
    label: "ASK",
    body: "Chat with Helio to compare municipalities, explain a rating, or pull a downloadable province report.",
  },
];

const BTN =
  "flex w-full items-center justify-center rounded-[4px] border py-3 text-sm font-medium disabled:opacity-50";
const BTN_STYLE = {
  borderColor: "var(--color-accent)",
  color: "var(--color-accent-deep)",
};

function errorMessage(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.";
}

function LoginForm() {
  const router = useRouter();
  const returnTo = safeReturnTo(useSearchParams().get("returnTo"));
  const { session, loading, isAnonymous, signInAsGuest, sendMagicLink, linkEmail, signOut } =
    useAuth();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signedInEmail = session && !isAnonymous ? (session.user.email ?? "your account") : null;

  async function run(fn: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  function handleGuest() {
    if (session && isAnonymous) {
      router.replace(returnTo);
      return;
    }
    void run(async () => {
      await signInAsGuest();
      router.replace(returnTo);
    });
  }

  // A guest adding an email keeps their user_id (and chat history): link the
  // email to the guest account. linkEmail falls back to a sign-in link when
  // the email already has an account. Otherwise, a plain sign-in link.
  const sendEmailLink = (target: string) =>
    session && isAnonymous ? linkEmail(target, returnTo) : sendMagicLink(target, returnTo);

  function handleEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = email.trim();
    if (!target) return;
    void run(async () => {
      await sendEmailLink(target);
      setSentTo(target);
    });
  }

  function handleSignOut() {
    void run(async () => {
      await signOut();
    });
  }

  return (
    <div className="flex w-[360px] max-w-full flex-col">
      <h2 className="m-0 mb-1 text-[26px] font-medium">Sign in</h2>
      <p className="m-0 mb-7 text-[13px] text-neutral-600">
        Guests get 5 free chat messages. The whole atlas is open without signing in.
      </p>

      {loading ? (
        <p className="m-0 text-[13px] text-neutral-600">Loading…</p>
      ) : signedInEmail ? (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm">
            Signed in as <strong>{signedInEmail}</strong>
          </p>
          <button
            type="button"
            className={BTN}
            style={BTN_STYLE}
            onClick={() => router.replace(returnTo)}
          >
            Continue
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={handleSignOut}
            className="text-xs text-neutral-700 underline underline-offset-4 disabled:opacity-50"
          >
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : sentTo ? (
        <div className="flex flex-col gap-3">
          <h3 className="m-0 text-lg font-medium">Check your inbox</h3>
          <p className="m-0 text-[13px] leading-[1.6] text-neutral-600">
            We sent a link to <strong>{sentTo}</strong>. Open it on this device to
            continue.
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() => void run(() => sendEmailLink(sentTo))}
            className={BTN}
            style={BTN_STYLE}
          >
            {pending ? "Sending…" : "Resend link"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setError(null);
            }}
            className="text-xs text-neutral-700 underline underline-offset-4"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={handleGuest}
            className={BTN}
            style={BTN_STYLE}
          >
            {pending ? "Please wait…" : "Continue as guest"}
          </button>

          <div className="my-6 h-px" style={{ background: "var(--color-hairline)" }} />

          <form onSubmit={handleEmail} className="flex flex-col">
            <label
              htmlFor="login-email"
              className="mb-1.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mb-4 w-full rounded-[4px] border border-[var(--color-hairline)] bg-transparent px-3.5 py-[11px] text-sm"
              style={{ color: "var(--color-text)" }}
            />
            <button type="submit" disabled={pending || !email.trim()} className={BTN} style={BTN_STYLE}>
              {pending ? "Sending…" : "Email me a sign-in link"}
            </button>
          </form>
        </>
      )}

      {error && (
        <p role="alert" className="m-0 mt-4 text-xs" style={{ color: "#b3261e" }}>
          {error}
        </p>
      )}

      <div className="my-7 h-px" style={{ background: "var(--color-hairline)" }} />

      <p className="m-0 text-xs text-neutral-600">
        <Link href="/" className="underline underline-offset-4">
          Back to the atlas
        </Link>
      </p>
      <p className="m-0 mt-2 text-xs text-neutral-600">
        By continuing you agree to our{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy notice
        </Link>
        .
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      className="flex min-h-screen flex-col min-[900px]:flex-row"
      style={{ color: "var(--color-text)" }}
    >
      {/* Left panel */}
      <div
        className="flex flex-col justify-between gap-10 px-7 py-14 min-[900px]:w-[44%] min-[900px]:min-w-[420px]"
        style={{ background: "var(--color-panel-dark)", color: "#eceae5" }}
      >
        <div>
          <div className="flex items-center gap-3">
            <Logo width={30} height={30} />
            <p className="m-0 text-[30px] font-medium tracking-[0.06em]">HELIO</p>
          </div>
          <p
            className="mt-1.5 text-[11px] tracking-[0.2em] uppercase"
            style={{ color: "var(--color-accent)" }}
          >
            Solar Opportunity Atlas — Philippines
          </p>
        </div>

        <div className="flex max-w-[400px] flex-col gap-7">
          <p
            className={cormorantGaramond.className}
            style={{
              fontSize: "23px",
              lineHeight: 1.5,
              color: "var(--color-tagline-yellow)",
              margin: 0,
            }}
          >
            Find where rooftop solar makes sense — every municipality in the
            Philippines, scored and mapped.
          </p>
          <div className="h-px" style={{ background: "rgba(236,234,229,.18)" }} />
          <div className="flex flex-col gap-4.5">
            {FEATURES.map((f) => (
              <div key={f.label} className="flex gap-3.5">
                <span
                  className="w-[66px] flex-none pt-0.5 text-[11px] tracking-[0.12em]"
                  style={{ color: "var(--color-accent)" }}
                >
                  {f.label}
                </span>
                <p
                  className="m-0 text-[13px] leading-[1.6]"
                  style={{ color: "rgba(236,234,229,.8)" }}
                >
                  {f.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="m-0 text-[10px]" style={{ color: "rgba(236,234,229,.45)" }}>
          Geometry © Natural Earth · Helio v0.4 ·{" "}
          <Link href="/about" className="underline underline-offset-4">
            About Helio
          </Link>
        </p>
      </div>

      {/* Right form */}
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
