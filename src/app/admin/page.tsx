"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Logo } from "@/components/icons";
import { useAdminGate } from "@/components/Admin/useAdminGate";
import { useAuth } from "@/lib/auth";
import { ApiError, getAdminUsage, postAdminPurge } from "@/lib/api";
import type { AdminUsage, AdminUserRow } from "@/lib/types";

const GRID_COLS = "grid-cols-[1.8fr_1.2fr_.7fr_.7fr_1fr]";

// Backend timestamps are UTC, sometimes naive ("2026-10-10 01:59:59").
function parseUtc(value: string): Date {
  const naive = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/;
  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/;
  if (naive.test(value)) return new Date(`${value.replace(" ", "T")}Z`);
  if (iso.test(value)) return new Date(`${value}Z`);
  return new Date(value);
}

function formatWhen(value: string): string {
  const d = parseUtc(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 401/404 means the session lost admin: treat as not-admin.
function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 404);
}

function sortUsers(users: AdminUserRow[]): AdminUserRow[] {
  return [...users].sort(
    (a, b) => parseUtc(b.last_seen).getTime() - parseUtc(a.last_seen).getTime(),
  );
}

interface StatCard {
  label: string;
  value: string;
  footnote: string;
}

function buildStats(data: AdminUsage): StatCard[] {
  const registered = data.users.filter((u) => !u.is_anonymous).length;
  const guests = data.users.length - registered;
  const messagesToday = data.users.reduce((n, u) => n + u.used_today, 0);
  const todayUtc = new Date().toISOString().slice(0, 10);
  const visitorsToday = data.visitors.find((v) => v.day === todayUtc)?.visitors ?? 0;
  return [
    { label: "Registered users", value: String(registered), footnote: "signed in with email" },
    { label: "Guests", value: String(guests), footnote: "anonymous sessions" },
    { label: "Messages today", value: String(messagesToday), footnote: "across all users" },
    {
      label: "Visitors today",
      value: String(visitorsToday),
      footnote: `UTC day ${todayUtc}`,
    },
  ];
}

function UsageBody({ data }: { data: AdminUsage }) {
  const users = sortUsers(data.users);
  return (
    <>
      <div className="mb-8 grid grid-cols-1 gap-5 min-[561px]:grid-cols-2 min-[900px]:grid-cols-4">
        {buildStats(data).map((s) => (
          <div
            key={s.label}
            className="rounded-[4px] border px-5 py-4"
            style={{ borderColor: "var(--color-hairline)" }}
          >
            <p className="m-0 mb-1.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
              {s.label}
            </p>
            <p className="m-0 text-[30px] font-medium tabular-nums">{s.value}</p>
            <p className="mt-1 mb-0 text-[11px] text-neutral-600">{s.footnote}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <div
          className="min-w-[720px] rounded-[4px] border"
          style={{ borderColor: "var(--color-hairline)", background: "var(--color-bg)" }}
        >
          <div
            className={`grid ${GRID_COLS} gap-3 border-b px-5 py-3 text-[9.5px] tracking-[0.12em] text-neutral-600 uppercase`}
            style={{ borderColor: "var(--color-hairline)" }}
          >
            <span>User</span>
            <span>Last seen</span>
            <span className="text-right">Today</span>
            <span className="text-right">Total</span>
            <span>Last IP</span>
          </div>
          {users.length === 0 ? (
            <p className="m-0 px-5 py-4 text-[13px] text-neutral-600">No users yet.</p>
          ) : (
            users.map((u, i) => (
              <div
                key={u.user_id}
                className={`grid ${GRID_COLS} items-center gap-3 px-5 py-3.5 text-[13px] hover:bg-neutral-100 ${
                  i < users.length - 1 ? "border-b" : ""
                }`}
                style={{ borderColor: "var(--color-hairline)" }}
              >
                <span className="truncate font-medium">
                  {u.is_anonymous ? "Guest" : (u.email ?? "Unknown")}
                </span>
                <span>{formatWhen(u.last_seen)}</span>
                <span className="text-right tabular-nums">{u.used_today}</span>
                <span className="text-right tabular-nums">{u.used_total}</span>
                <span className="text-neutral-700">
                  {u.is_anonymous ? (u.last_ip ?? "—") : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <h3 className="mt-10 mb-3 text-[15px] font-medium">Visitors per day</h3>
      {data.visitors.length === 0 ? (
        <p className="m-0 text-[13px] text-neutral-600">No visits recorded.</p>
      ) : (
        <ul
          className="m-0 max-w-sm list-none rounded-[4px] border p-0"
          style={{ borderColor: "var(--color-hairline)" }}
        >
          {data.visitors.map((v, i) => (
            <li
              key={v.day}
              className={`flex justify-between px-5 py-2 text-[13px] ${
                i < data.visitors.length - 1 ? "border-b" : ""
              }`}
              style={{ borderColor: "var(--color-hairline)" }}
            >
              <span>{v.day}</span>
              <span className="tabular-nums">{v.visitors}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PurgeControl({ onPurged }: { onPurged: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const purge = useMutation({
    mutationFn: postAdminPurge,
    onSuccess: onPurged,
    onSettled: () => setConfirming(false),
  });
  if (isAuthError(purge.error)) notFound();
  const btn = "rounded border px-3 py-1.5 text-[12px] disabled:opacity-50";
  const border = { borderColor: "var(--color-hairline)" };

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center gap-3">
        {confirming ? (
          <>
            <span className="text-[13px] text-neutral-700">
              Delete guest IPs, IP usage and visits older than 90 days?
            </span>
            <button
              type="button"
              onClick={() => purge.mutate()}
              disabled={purge.isPending}
              className={`${btn} text-white`}
              style={{ background: "#9b2c2c", borderColor: "#9b2c2c" }}
            >
              {purge.isPending ? "Purging…" : "Confirm purge"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={purge.isPending}
              className={`${btn} text-neutral-700`}
              style={border}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              purge.reset();
              setConfirming(true);
            }}
            className={`${btn} text-neutral-700 hover:bg-neutral-50`}
            style={border}
          >
            Purge records older than 90 days
          </button>
        )}
      </div>
      {purge.isSuccess && (
        <p className="mt-2 mb-0 text-[12px] text-green-700">
          Purged {purge.data.guest_ips} guest IPs, {purge.data.ip_usage} IP usage
          rows, {purge.data.visits} visits, {purge.data.chat_messages} chat
          messages, {purge.data.conversations} conversations.
        </p>
      )}
      {purge.isError && (
        <p className="mt-2 mb-0 text-[12px] text-red-700">
          Purge failed: {purge.error.message}
        </p>
      )}
    </div>
  );
}

function Console({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const usage = useQuery({
    queryKey: ["admin-usage", userId],
    queryFn: getAdminUsage,
    retry: false,
  });
  if (isAuthError(usage.error)) notFound();

  return (
    <div className="mx-auto w-full max-w-[1150px] flex-1 px-8 py-8">
      <h2 className="m-0 mb-1 text-2xl font-medium">Who&apos;s using Helio</h2>
      <p className="m-0 mb-6 text-[13px] text-neutral-600">Last 30 days</p>
      {usage.isPending ? (
        <p className="text-[13px] text-neutral-500">Loading usage…</p>
      ) : usage.isError ? (
        <div className="flex items-center gap-3 text-[13px] text-red-700">
          <span>Could not load usage: {usage.error.message}</span>
          <button
            type="button"
            onClick={() => void usage.refetch()}
            className="rounded border px-2 py-1 text-neutral-700"
            style={{ borderColor: "var(--color-hairline)" }}
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <UsageBody data={usage.data} />
          <PurgeControl
            onPurged={() =>
              void queryClient.invalidateQueries({ queryKey: ["admin-usage", userId] })
            }
          />
        </>
      )}
    </div>
  );
}

export default function AdminPage() {
  const gate = useAdminGate();
  const { signOut } = useAuth();
  const router = useRouter();

  if (gate.status === "loading") return null;
  if (gate.status === "error") {
    return <p className="p-8 text-[13px] text-red-700">{gate.message}</p>;
  }

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <div className="flex min-h-screen flex-col" style={{ color: "var(--color-text)" }}>
      <div
        className="flex h-14 flex-none items-center justify-between border-b px-8"
        style={{
          borderColor: "var(--color-hairline)",
          background: "var(--color-bg)",
        }}
      >
        <div className="flex items-baseline gap-3.5">
          <span className="inline-flex items-center gap-2.5">
            <Logo width={22} height={22} />
            <span className="text-[22px] font-medium tracking-[0.04em]">HELIO</span>
          </span>
          <span className="text-[10.5px] tracking-[0.16em] text-neutral-600 uppercase">
            Usage console
          </span>
        </div>
        <div className="flex items-center gap-5">
          <Link
            href="/admin/reports"
            className="text-xs whitespace-nowrap text-neutral-700 underline underline-offset-4"
          >
            Province reports
          </Link>
          <Link
            href="/"
            className="text-xs whitespace-nowrap underline underline-offset-4"
            style={{ color: "var(--color-accent-deep)" }}
          >
            Open the atlas
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="text-xs whitespace-nowrap text-neutral-700 underline underline-offset-4"
          >
            Sign out
          </button>
        </div>
      </div>
      <Console userId={gate.userId} />
    </div>
  );
}
