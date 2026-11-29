"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/icons";
import { useAdminGate } from "./useAdminGate";
import {
  ApiError,
  getAdminReports,
  getReportRefreshStatus,
  startReportRefresh,
} from "@/lib/api";
import type { AdminReportRow, RefreshStatus } from "@/lib/types";

const POLL_MS = 3000;

// One object per signed-in user id. Requests capture the session they started
// under and drop their result if it is no longer current (user changed, or the
// session lost admin via a 401/404), so stale responses never write state or
// start new polling.
type Session = { userId: string };

type JobView =
  | { kind: "status"; status: RefreshStatus }
  | { kind: "error"; message: string };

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

export default function AdminReports() {
  const gate = useAdminGate();
  if (gate.status === "loading") return null;
  if (gate.status === "error") {
    return <p className="p-8 text-[13px] text-red-700">{gate.message}</p>;
  }
  return <ReportsConsole key={gate.userId} userId={gate.userId} />;
}

function ReportsConsole({ userId }: { userId: string }) {
  const [lostAdmin, setLostAdmin] = useState(false);
  const [rows, setRows] = useState<AdminReportRow[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Record<string, JobView>>({});

  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const alive = useRef(true);
  const sessionRef = useRef<Session | null>(null);
  const isStale = (session: Session) => !alive.current || sessionRef.current !== session;

  useEffect(() => {
    alive.current = true;
    sessionRef.current = { userId };
    const pending = timers.current;
    return () => {
      alive.current = false;
      sessionRef.current = null;
      pending.forEach((t) => clearTimeout(t));
      pending.clear();
    };
  }, [userId]);

  // 401/404 mid-use means the session lost admin: drop everything in flight
  // and fall through to the 404 page.
  const handleAuthFailure = useCallback(() => {
    sessionRef.current = null;
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
    setLostAdmin(true);
  }, []);

  const isAuthError = (err: unknown) =>
    err instanceof ApiError && (err.status === 401 || err.status === 404);

  const loadList = useCallback(
    async (session: Session) => {
      try {
        const data = await getAdminReports();
        if (isStale(session)) return;
        setRows(data);
        setListError(null);
      } catch (err) {
        if (isStale(session)) return;
        if (isAuthError(err)) handleAuthFailure();
        else setListError(err instanceof Error ? err.message : "Failed to load reports");
      }
    },
    [handleAuthFailure],
  );

  useEffect(() => {
    if (sessionRef.current) void loadList(sessionRef.current);
  }, [loadList]);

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
      const status = await getReportRefreshStatus(province);
      if (isStale(session)) return;
      applyStatus(province, status, session);
    } catch (err) {
      if (isStale(session)) return;
      if (isAuthError(err)) handleAuthFailure();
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
      const status = await startReportRefresh(province);
      if (isStale(session)) return;
      applyStatus(province, status, session);
    } catch (err) {
      if (isStale(session)) return;
      if (isAuthError(err)) handleAuthFailure();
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

  if (lostAdmin) notFound();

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
          <Link href="/admin" className="underline-offset-4 hover:underline">
            Usage console
          </Link>
          <Link href="/" className="underline-offset-4 hover:underline">
            Back to atlas
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 py-8">
        {listError ? (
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
