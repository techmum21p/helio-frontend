"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Logo } from "@/components/icons";
import {
  AdminAuthError,
  getAdminReports,
  getReportRefreshStatus,
  startReportRefresh,
} from "@/lib/api";
import type { AdminReportRow, RefreshStatus } from "@/lib/types";

const TOKEN_KEY = "helio_admin_token";
const POLL_MS = 3000;

// One object per token entry. Requests capture the session they started under
// and drop their result if it is no longer current (token forgotten, rejected
// or replaced, even by the same string), so stale responses never write state
// or start new polling.
type Session = { token: string };

type JobView =
  | { kind: "status"; status: RefreshStatus }
  | { kind: "error"; message: string };

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // localStorage unavailable (private mode)
  }
}

function writeStoredToken(token: string | null) {
  try {
    if (token === null) window.localStorage.removeItem(TOKEN_KEY);
    else window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // localStorage unavailable — token just lives for this page view
  }
}

// The backend sends naive UTC timestamps like "2026-10-10 01:59:59[.ffffff]";
// `new Date()` would read those as local time, so make them explicit ISO UTC.
// Strings that already carry a "T", "Z" or offset are left alone.
function parseUtc(value: string): Date {
  const naive = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/;
  return new Date(naive.test(value) ? `${value.replace(" ", "T")}Z` : value);
}

function formatAge(createdAt: string | null): string {
  if (!createdAt) return "none";
  const then = parseUtc(createdAt);
  if (Number.isNaN(then.getTime())) return createdAt;
  const days = Math.floor((Date.now() - then.getTime()) / 86_400_000);
  const rel =
    days <= 0 ? "today" : days === 1 ? "1 day ago" : `${days} days ago`;
  return `${then.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })} (${rel})`;
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="rounded border px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide"
      style={{ borderColor: color, color }}
    >
      {label}
    </span>
  );
}

function TokenPrompt({
  message,
  onSubmit,
}: {
  message: string | null;
  onSubmit: (token: string) => void;
}) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) onSubmit(trimmed);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-16 flex w-full max-w-sm flex-col gap-3 rounded border bg-white p-6"
      style={{ borderColor: "var(--color-hairline)" }}
    >
      <label htmlFor="admin-token" className="text-[13px] font-medium">
        Admin token
      </label>
      <input
        id="admin-token"
        type="password"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="rounded border px-3 py-2 text-[14px] outline-none focus:border-neutral-500"
        style={{ borderColor: "var(--color-hairline)" }}
        autoFocus
      />
      {message && <p className="text-[13px] text-red-700">{message}</p>}
      <button
        type="submit"
        disabled={!value.trim()}
        className="rounded px-3 py-2 text-[13px] font-medium text-white disabled:opacity-50"
        style={{ background: "var(--color-accent)" }}
      >
        Continue
      </button>
    </form>
  );
}

export default function AdminReports() {
  // undefined = not yet read from localStorage (pre-mount); null = no token.
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminReportRow[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Record<string, JobView>>({});

  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const alive = useRef(true);
  const sessionRef = useRef<Session | null>(null);
  const isStale = (session: Session) => !alive.current || sessionRef.current !== session;

  function startSession(tok: string | null) {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
    sessionRef.current = tok ? { token: tok } : null;
    setRows(null);
    setJobs({});
    setToken(tok);
  }

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      pending.forEach((t) => clearTimeout(t));
      pending.clear();
    };
  }, []);

  useEffect(() => {
    // Reading localStorage must happen after mount: this page is statically
    // exported, so the prerendered HTML has no access to it.
    const stored = readStoredToken();
    sessionRef.current = stored ? { token: stored } : null;
    setToken(stored);
  }, []);

  const handleAuthFailure = useCallback((err: AdminAuthError) => {
    writeStoredToken(null);
    setAuthMessage(
      err.status === 404
        ? "Admin is not enabled on this server."
        : "That token was rejected. Try again.",
    );
    startSession(null);
  }, []);

  const loadList = useCallback(
    async (session: Session) => {
      try {
        const data = await getAdminReports(session.token);
        if (isStale(session)) return;
        setRows(data);
        setListError(null);
      } catch (err) {
        if (isStale(session)) return;
        if (err instanceof AdminAuthError) handleAuthFailure(err);
        else setListError(err instanceof Error ? err.message : "Failed to load reports");
      }
    },
    [handleAuthFailure],
  );

  useEffect(() => {
    if (token && sessionRef.current) void loadList(sessionRef.current);
  }, [token, loadList]);

  function handleTokenSubmit(value: string) {
    writeStoredToken(value);
    setAuthMessage(null);
    setListError(null);
    startSession(value);
  }

  function handleForget() {
    writeStoredToken(null);
    setAuthMessage(null);
    startSession(null);
  }

  // applyStatus/poll are plain functions (not hooks): they only run from
  // click handlers and timers, and only touch stable callbacks, setters and refs.
  function applyStatus(province: string, status: RefreshStatus, session: Session) {
    setJobs((prev) => ({ ...prev, [province]: { kind: "status", status } }));
    if (status.state === "running") {
      const t = setTimeout(() => {
        timers.current.delete(province);
        void poll(province, session);
      }, POLL_MS);
      timers.current.set(province, t);
    } else if (status.state === "done") {
      void loadList(session);
    }
  }

  async function poll(province: string, session: Session) {
    try {
      const status = await getReportRefreshStatus(province, session.token);
      if (isStale(session)) return;
      applyStatus(province, status, session);
    } catch (err) {
      if (isStale(session)) return;
      if (err instanceof AdminAuthError) handleAuthFailure(err);
      else
        setJobs((prev) => ({
          ...prev,
          [province]: {
            kind: "error",
            message: err instanceof Error ? err.message : "Status check failed",
          },
        }));
    }
  }

  async function handleRefresh(province: string) {
    const session = sessionRef.current;
    if (!session) return;
    const existing = timers.current.get(province);
    if (existing) {
      clearTimeout(existing);
      timers.current.delete(province);
    }
    setJobs((prev) => ({
      ...prev,
      [province]: {
        kind: "status",
        status: { state: "running", started_at: null, finished_at: null, error: null },
      },
    }));
    try {
      const status = await startReportRefresh(province, session.token);
      if (isStale(session)) return;
      applyStatus(province, status, session);
    } catch (err) {
      if (isStale(session)) return;
      if (err instanceof AdminAuthError) handleAuthFailure(err);
      else
        setJobs((prev) => ({
          ...prev,
          [province]: {
            kind: "error",
            message: err instanceof Error ? err.message : "Refresh failed to start",
          },
        }));
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <header
        className="flex items-center justify-between bg-white px-5"
        style={{ height: 56, borderBottom: "1px solid var(--color-hairline)" }}
      >
        <div className="flex items-center gap-3">
          <Logo width={26} height={26} />
          <div className="text-xl font-medium tracking-wide">HELIO</div>
          <div className="text-[15px] text-neutral-500">Province reports</div>
        </div>
        <div className="flex items-center gap-5 text-[13px] text-neutral-600">
          {token && (
            <button
              type="button"
              onClick={handleForget}
              className="underline-offset-4 hover:underline"
            >
              Forget token
            </button>
          )}
          <Link href="/" className="underline-offset-4 hover:underline">
            Back to atlas
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 py-8">
        {token === undefined ? null : token === null ? (
          <TokenPrompt message={authMessage} onSubmit={handleTokenSubmit} />
        ) : listError ? (
          <div className="flex items-center gap-3 text-[13px] text-red-700">
            <span>Could not load reports: {listError}</span>
            <button
              type="button"
              onClick={() => {
                if (sessionRef.current) void loadList(sessionRef.current);
              }}
              className="rounded border px-2 py-1 text-neutral-700"
              style={{ borderColor: "var(--color-hairline)" }}
            >
              Retry
            </button>
          </div>
        ) : rows === null ? (
          <p className="text-[13px] text-neutral-500">Loading provinces…</p>
        ) : rows.length === 0 ? (
          <p className="text-[13px] text-neutral-500">No provinces found.</p>
        ) : (
          <table
            className="w-full border-collapse rounded border bg-white text-[13px]"
            style={{ borderColor: "var(--color-hairline)" }}
          >
            <thead>
              <tr
                className="text-left text-[11px] uppercase tracking-wide text-neutral-500"
                style={{ borderBottom: "1px solid var(--color-hairline)" }}
              >
                <th className="px-3 py-2 font-medium">Province</th>
                <th className="px-3 py-2 font-medium">Report age</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const job = jobs[row.province];
                const running = job?.kind === "status" && job.status.state === "running";
                return (
                  <tr
                    key={row.province}
                    style={{ borderBottom: "1px solid var(--color-hairline)" }}
                  >
                    <td className="px-3 py-2">{row.province}</td>
                    <td className="px-3 py-2 text-neutral-600">
                      {formatAge(row.available ? row.created_at : null)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!row.available && <Badge label="no report" color="#737373" />}
                        {row.available && row.stale && (
                          <Badge label="stale" color="var(--color-accent-deep)" />
                        )}
                        <JobStatus job={job} />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => void handleRefresh(row.province)}
                        disabled={running}
                        className="rounded border px-2.5 py-1 text-[12px] text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                        style={{ borderColor: "var(--color-hairline)" }}
                      >
                        {running ? "Refreshing…" : "Refresh"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}

function JobStatus({ job }: { job: JobView | undefined }) {
  if (!job) return null;
  if (job.kind === "error") {
    return <span className="text-[12px] text-red-700">{job.message}</span>;
  }
  const { state, error } = job.status;
  if (state === "running") {
    return (
      <span className="flex items-center gap-1.5 text-[12px] text-neutral-600">
        <span
          className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-neutral-300"
          style={{ borderTopColor: "var(--color-accent)" }}
          aria-hidden
        />
        Generating report…
      </span>
    );
  }
  if (state === "done") {
    return <span className="text-[12px] text-green-700">Refreshed</span>;
  }
  if (state === "failed") {
    return (
      <span className="text-[12px] text-red-700">Failed: {error ?? "unknown error"}</span>
    );
  }
  return null;
}
