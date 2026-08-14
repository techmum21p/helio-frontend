# Helio frontend (Next.js)

Rebuilds the original Streamlit UI (`helio/app.py`) as a Next.js frontend
consuming the FastAPI backend's 6 REST endpoints. This repo is independently
managed (own `.git`) — see `../CLAUDE.md` for the two-repo workspace layout.

## Design docs (read before changing structure/stack)

- `../docs/superpowers/specs/2026-08-14-frontend-design.md` — approved design:
  stack choices, component breakdown, data layer, error/loading states,
  explicit out-of-scope items.
- `../docs/superpowers/plans/2026-08-14-frontend-implementation.md` — the
  task-by-task implementation plan built from that spec.

## Hard constraint carried over from helio v1

Never call an endpoint (real or imagined) that would trigger a live Google
Places/Tavily fetch. The backend doesn't expose one — don't design a UI flow
that assumes it will. Only the 6 endpoints in `MIGRATION_PLAN.md` §2 exist.

## Stack

- Next.js 16.3.1, App Router, TypeScript. (Originally spec'd as Next.js 15;
  shipped on 16 because `create-next-app` resolved to latest at scaffold
  time — undocumented deviation, addendum added to the design spec §10.
  Note: Next 16 defaults to Turbopack for both `dev` and `build`, unlike
  Next 15's webpack default — relevant if a library misbehaves only under
  this app's bundler, as `maplibre-gl@6.x` did.)
- Tailwind CSS.
- MapLibre GL JS (`react-map-gl/maplibre`) for the map — no API key needed.
- TanStack Query (React Query) for client-side data fetching/caching.
- `next.config.ts`: `output: "export"` — targets Render Static Site. No API
  routes, no SSR — all data fetching is client-side.
- Backend origin comes from `NEXT_PUBLIC_API_BASE_URL` (`.env.local` in dev)
  — never hardcode a URL.

## Structure

- `src/app/page.tsx` — the single page: two-column layout (map/table/detail
  column + chat column), mirroring `app.py`'s `st.columns([3, 1.3])`.
- `src/components/` — `Map`, `Legend`, `MunicipalityTable`, `DetailPanel`,
  `ScoreBreakdown`, `Chat` (see the design spec for what each replaces from
  the original Streamlit app).
- `src/lib/types.ts` — TS mirrors of the backend's Pydantic models; keep
  field names in sync with `backend/app/models/*.py`.
- `src/lib/api.ts` — typed fetch wrappers for the backend's 6 endpoints.
- `src/lib/hooks.ts` — React Query hooks (`useMunicipalities` uses
  `staleTime: 600_000`, mirroring the original `@st.cache_data(ttl=600)`).

## Local dev

```bash
npm run dev      # http://localhost:3000 — requires the backend running
                  # locally (see ../backend/CLAUDE.md) and NEXT_PUBLIC_API_BASE_URL set
npm run build     # static export to out/
```
