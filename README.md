# Helio Web

Next.js frontend for Helio — see `../MIGRATION_PLAN.md` (workspace root) for
the Streamlit-UI-to-component mapping (§1.2) this was scaffolded from.

Empty skeleton as of this commit — no `npx create-next-app` run yet
(deliberately, to avoid committing a framework's generated boilerplate
before the frontend-agent actually starts building). Run it fresh when work
starts, into this directory, then fill in the structure below.

## Structure

- `src/app/` — Next.js App Router pages
- `src/components/` — `Map`, `Legend`, `MunicipalityTable`, `DetailPanel`, `ScoreBreakdown`, `Chat` (see MIGRATION_PLAN.md §1.2 for what each replaces from the original Streamlit app)
- `src/lib/api.ts` — typed fetch wrappers for the backend's 6 endpoints (MIGRATION_PLAN.md §2)
- `src/styles/` — global styles

## Hard constraint carried over from helio v1

Never call an endpoint (real or imagined) that would trigger a live Google
Places/Tavily fetch. The backend doesn't expose one — don't design a UI
flow that assumes it will.
