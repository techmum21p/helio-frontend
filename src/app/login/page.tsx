"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { cormorantGaramond } from "@/lib/fonts";
import { Logo } from "@/components/icons";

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

export default function LoginPage() {
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    router.push("/");
  }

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
        <div className="flex w-[360px] flex-col">
          <h2 className="m-0 mb-1 text-[26px] font-medium">Sign in</h2>
          <p className="m-0 mb-7 text-[13px] text-neutral-600">
            Access the atlas with your workspace account.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col">
            <label className="mb-1.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
              Email
            </label>
            <input
              type="email"
              placeholder="you@company.com"
              className="mb-4 w-full rounded-[4px] border border-[var(--color-hairline)] bg-transparent px-3.5 py-[11px] text-sm"
              style={{ color: "var(--color-text)" }}
            />

            <label className="mb-1.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              className="mb-6 w-full rounded-[4px] border border-[var(--color-hairline)] bg-transparent px-3.5 py-[11px] text-sm"
              style={{ color: "var(--color-text)" }}
            />

            <button
              type="submit"
              className="flex w-full items-center justify-center rounded-[4px] border py-3 text-sm font-medium"
              style={{
                borderColor: "var(--color-accent)",
                color: "var(--color-accent-deep)",
              }}
            >
              Sign in to the atlas
            </button>
          </form>

          <div className="mt-4 flex justify-between">
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="text-xs text-neutral-700 underline underline-offset-4"
            >
              Request access
            </a>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="text-xs text-neutral-700 underline underline-offset-4"
            >
              Forgot password?
            </a>
          </div>

          <div className="my-7 h-px" style={{ background: "var(--color-hairline)" }} />

          <p className="m-0 text-xs text-neutral-600">
            Administrator?{" "}
            <a href="/admin" style={{ color: "var(--color-accent-deep)" }}>
              Open the usage console
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
