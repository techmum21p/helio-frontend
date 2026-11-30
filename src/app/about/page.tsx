import Link from "next/link";
import { cormorantGaramond } from "@/lib/fonts";
import { Logo } from "@/components/icons";

const AUDIENCES = [
  {
    label: "SOLAR BUSINESSES",
    body: "See which municipalities to prioritize for market entry or expansion, backed by combined geographic and commercial-signal scoring — not guesswork or word of mouth.",
  },
  {
    label: "LGUs",
    body: "Understand your municipality's solar potential and how to leverage it — for local energy planning, and for making the case to attract private solar investment.",
  },
];

const USE_STEPS = [
  {
    label: "BROWSE",
    body: "Explore the map and filter the municipality list by province.",
  },
  {
    label: "DRILL DOWN",
    body: "Open a municipality to see its full detail panel and score breakdown.",
  },
  {
    label: "COMPARE",
    body: "Select multiple municipalities to compare them side by side.",
  },
  {
    label: "ASK",
    body: "Chat with Helio to ask questions, compare places, or get a score explained.",
  },
  {
    label: "EXPORT",
    body: "Download a province or municipality report for offline use.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen" style={{ color: "var(--color-text)" }}>
      <div className="mx-auto flex max-w-[720px] flex-col gap-16 px-6 py-16">
        {/* Hero */}
        <section>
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
          <p
            className={cormorantGaramond.className}
            style={{
              fontSize: "23px",
              lineHeight: 1.5,
              marginTop: "28px",
              maxWidth: "540px",
            }}
          >
            Helio helps solar businesses and local governments identify
            high-potential municipalities for solar investment across the
            Philippines — backed by data, not guesswork.
          </p>
        </section>

        {/* Why solar, why now */}
        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">Why Solar, Why Now?</h2>
          <div className="flex flex-col gap-3 text-sm leading-[1.7] text-neutral-700">
            <p className="m-0">
              Solar is a clean and increasingly cost-competitive energy
              source, with panel and storage costs having fallen steadily for
              over a decade. At the same time, ongoing conflict in the Middle
              East continues to drive volatility in oil and fuel prices and
              supply — a reminder of how exposed import-dependent grids are
              to events far outside their control.
            </p>
            <p className="m-0">
              That volatility makes energy diversification urgent, and it
              makes the Philippines a particularly timely place to build out
              solar: the national grid remains heavily import-dependent, the
              country has some of the highest solar irradiance in Southeast
              Asia, and commercial energy demand is rising. Together, these
              conditions make solar buildout a real opportunity right now —
              not just a long-term bet.
            </p>
          </div>
        </section>

        {/* What Helio gives you */}
        <section>
          <h2 className="m-0 mb-5 text-lg font-medium">What Helio Gives You</h2>
          <div className="flex flex-col gap-4.5">
            {AUDIENCES.map((a) => (
              <div key={a.label} className="flex gap-3.5">
                <span
                  className="w-[130px] flex-none pt-0.5 text-[11px] tracking-[0.12em]"
                  style={{ color: "var(--color-accent-deep)" }}
                >
                  {a.label}
                </span>
                <p className="m-0 text-sm leading-[1.6] text-neutral-700">{a.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How scoring works */}
        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">How Scoring Works</h2>
          <div className="flex flex-col gap-3 text-sm leading-[1.7] text-neutral-700">
            <p className="m-0">
              Every municipality gets a{" "}
              <span style={{ color: "var(--color-text)" }}>final score</span>{" "}
              computed as a weighted blend of a geographic score and a
              commercial-signal (&ldquo;web&rdquo;) score:
            </p>
            <p
              className="m-0 rounded-[4px] px-4 py-3 text-[13px]"
              style={{
                background: "var(--color-accent-tint)",
                color: "var(--color-accent-deep)",
              }}
            >
              final_score = 0.70 × geo_score + 0.30 × web_score
            </p>
            <p className="m-0">
              <span style={{ color: "var(--color-text)" }}>geo_score</span>{" "}
              combines solar irradiance, income class (1st, the highest, to
              6th, the lowest), and population density.
            </p>
            <p className="m-0">
              <span style={{ color: "var(--color-text)" }}>web_score</span>{" "}
              combines four commercial signals: business density (35%),
              price signal (25%), rating signal (25%), and commercial or
              industrial anchors such as malls, factories, and warehouses
              (15%).
            </p>
            <p className="m-0">Municipalities are then grouped into tiers:</p>
            <div className="flex flex-col gap-1.5 pl-1">
              <div className="flex items-center gap-2 text-[13px]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: "var(--color-tier-high)" }}
                />
                <span style={{ color: "var(--color-tier-high-text)" }}>
                  HIGH — final score ≥ 0.65
                </span>
              </div>
              <div className="flex items-center gap-2 text-[13px]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: "var(--color-tier-medium)" }}
                />
                <span style={{ color: "var(--color-tier-medium-text)" }}>
                  MEDIUM — final score ≥ 0.35
                </span>
              </div>
              <div className="flex items-center gap-2 text-[13px]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: "var(--color-tier-low)" }}
                />
                <span style={{ color: "var(--color-tier-low-text)" }}>
                  LOW — below 0.35
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* How to use it */}
        <section>
          <h2 className="m-0 mb-5 text-lg font-medium">How to Use It</h2>
          <div className="flex flex-col gap-4.5">
            {USE_STEPS.map((s) => (
              <div key={s.label} className="flex gap-3.5">
                <span
                  className="w-[100px] flex-none pt-0.5 text-[11px] tracking-[0.12em]"
                  style={{ color: "var(--color-accent-deep)" }}
                >
                  {s.label}
                </span>
                <p className="m-0 text-sm leading-[1.6] text-neutral-700">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Data & freshness */}
        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">Data &amp; Freshness</h2>
          <ul
            className="m-0 flex list-disc flex-col gap-2 rounded-[4px] border px-4 py-3.5 pl-8 text-sm leading-[1.7]"
            style={{ borderColor: "var(--color-hairline)", color: "var(--color-text)" }}
          >
            <li>
              The underlying dataset combines the{" "}
              <strong>Google Places API</strong> (business density, pricing,
              ratings, and commercial anchors), <strong>Google Earth Engine</strong>{" "}
              (NASA POWER solar irradiance), <strong>Tavily</strong>{" "}
              (web-sourced commercial intelligence), and{" "}
              <strong>psgc</strong> — a Python library built on Philippine
              Statistics Authority (PSA) data — for administrative
              boundaries, population, and income classification. It reflects
              a snapshot as of <strong>July 2026</strong>. Scores are
              directional and reflect that snapshot, not live, real-time
              conditions on the ground.
            </li>
            <li className="text-neutral-600">
              Live data connections could be added in a future iteration.
            </li>
            <li className="text-neutral-600">
              A few municipalities may take a moment to load on first open —
              Helio re-runs its assessment for stale entries on demand, so
              the detail panel can take a few seconds to populate rather than
              appearing instantly. It resolves on its own; no need to refresh
              the page.
            </li>
          </ul>
        </section>

        {/* About this project */}
        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">About This Project</h2>
          <div className="flex flex-col gap-3 text-sm leading-[1.7] text-neutral-700">
            <p className="m-0">
              Helio is built with a FastAPI (Python) backend and a Next.js /
              TypeScript frontend, using MapLibre GL for mapping, TanStack
              Query for data fetching, and SQLite for storage.
            </p>
            <p className="m-0">
              <a
                href="https://github.com/techmum21p/helio"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
                style={{ color: "var(--color-accent-deep)" }}
              >
                View the source on GitHub
              </a>
              {" · "}
              <a
                href="https://www.linkedin.com/in/aireesrondain/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
                style={{ color: "var(--color-accent-deep)" }}
              >
                About the Author
              </a>
            </p>
          </div>
        </section>

        <div className="h-px" style={{ background: "var(--color-hairline)" }} />

        <div className="flex items-center gap-4 text-xs text-neutral-600">
          <Link href="/" className="underline underline-offset-4">
            ← Back to the atlas
          </Link>
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy
          </Link>
        </div>
      </div>
    </div>
  );
}
