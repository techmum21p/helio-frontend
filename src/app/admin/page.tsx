"use client";

import Link from "next/link";
import { Logo } from "@/components/icons";

type Role = "ADMIN" | "ANALYST" | "VIEWER";

const ROLE_COLOR: Record<Role, string> = {
  ADMIN: "#2f5a40",
  ANALYST: "var(--color-accent-deep)",
  VIEWER: "#737373",
};

interface StatCard {
  label: string;
  value: string;
  footnote: string;
  footnoteColor?: string;
}

const STATS: StatCard[] = [
  { label: "Active users", value: "12", footnote: "+2 this month" },
  { label: "Sessions this week", value: "84", footnote: "61% of registered" },
  { label: "Queries this week", value: "341", footnote: "median 9 per active user" },
  { label: "Provinces covered", value: "18", footnote: "Cebu most requested" },
];

interface UserRow {
  name: string;
  email: string;
  role: Role;
  province: string;
  lastActive: string;
  sessions: number;
  queries: number;
}

const USERS: UserRow[] = [
  {
    name: "Amara Villanueva",
    email: "amara@suncore.ph",
    role: "ADMIN",
    province: "Cebu",
    lastActive: "Today, 08:54",
    sessions: 31,
    queries: 88,
  },
  {
    name: "Miguel Santos",
    email: "m.santos@suncore.ph",
    role: "ANALYST",
    province: "Palawan",
    lastActive: "Today, 08:12",
    sessions: 24,
    queries: 67,
  },
  {
    name: "Katrina Uy",
    email: "katrina.uy@brightgrid.co",
    role: "ANALYST",
    province: "Bohol",
    lastActive: "Yesterday",
    sessions: 19,
    queries: 54,
  },
  {
    name: "Paolo Reyes",
    email: "paolo@islandvolt.ph",
    role: "VIEWER",
    province: "Cebu",
    lastActive: "Yesterday",
    sessions: 12,
    queries: 23,
  },
  {
    name: "Grace Dimaculangan",
    email: "grace.d@brightgrid.co",
    role: "ANALYST",
    province: "Batangas",
    lastActive: "Aug 14",
    sessions: 15,
    queries: 41,
  },
  {
    name: "Jerome Tan",
    email: "jerome@suncore.ph",
    role: "VIEWER",
    province: "Davao del Sur",
    lastActive: "Aug 13",
    sessions: 8,
    queries: 17,
  },
];

const GRID_COLS = "grid-cols-[1.4fr_1.8fr_.8fr_1fr_1fr_.6fr_.6fr]";

function RoleTag({ role }: { role: Role }) {
  return (
    <span
      className="inline-block justify-self-start rounded-[2px] border px-2 py-0.5 text-[10px] tracking-[0.1em]"
      style={{ borderColor: ROLE_COLOR[role], color: ROLE_COLOR[role] }}
    >
      {role}
    </span>
  );
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col" style={{ color: "var(--color-text)" }}>
      {/* Header */}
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
            href="/"
            className="text-xs whitespace-nowrap underline underline-offset-4"
            style={{ color: "var(--color-accent-deep)" }}
          >
            Open the atlas
          </Link>
          <Link
            href="/login"
            className="text-xs whitespace-nowrap text-neutral-700 underline underline-offset-4"
          >
            Sign out
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto w-full max-w-[1150px] flex-1 px-8 py-8">
        <h2 className="m-0 mb-1 text-2xl font-medium">Who&apos;s using Helio</h2>
        <p className="m-0 mb-6 text-[13px] text-neutral-600">
          Last 30 days · updated 16 Aug 2026, 09:12 PHT
        </p>

        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 max-[900px]:grid-cols-2 max-[560px]:grid-cols-1">
          {STATS.map((s) => (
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
            className="min-w-[860px] rounded-[4px] border"
            style={{ borderColor: "var(--color-hairline)", background: "var(--color-bg)" }}
          >
            <div
              className={`grid ${GRID_COLS} gap-3 border-b px-5 py-3 text-[9.5px] tracking-[0.12em] text-neutral-600 uppercase`}
              style={{ borderColor: "var(--color-hairline)" }}
            >
              <span>Name</span>
              <span>Email</span>
              <span>Role</span>
              <span>Province focus</span>
              <span>Last active</span>
              <span className="text-right">Sessions</span>
              <span className="text-right">Queries</span>
            </div>
            {USERS.map((u, i) => (
              <div
                key={u.email}
                className={`grid ${GRID_COLS} items-center gap-3 px-5 py-3.5 text-[13px] hover:bg-neutral-100 ${
                  i < USERS.length - 1 ? "border-b" : ""
                }`}
                style={{ borderColor: "var(--color-hairline)" }}
              >
                <span className="font-medium">{u.name}</span>
                <span className="text-neutral-700">{u.email}</span>
                <RoleTag role={u.role} />
                <span>{u.province}</span>
                <span>{u.lastActive}</span>
                <span className="text-right tabular-nums">{u.sessions}</span>
                <span className="text-right tabular-nums">{u.queries}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 mb-0 text-[11px] text-neutral-600">
          User activity shown here is illustrative — wiring this to a real
          session store is a follow-up once Helio has authentication on
          Render.
        </p>
      </div>
    </div>
  );
}
