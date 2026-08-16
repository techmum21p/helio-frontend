# Helio Web

Next.js frontend for **Helio**, a solar-opportunity explorer for Philippine
municipalities. It rebuilds the original Streamlit UI
([`helio`](https://github.com/techmum21p/helio)) as a client-side app: a
map + table + drill-down panel for browsing municipalities scored on
irradiance, population density, and income class (plus LLM-synthesized web
intelligence), alongside a chat assistant for asking questions about the
data.

The app is client-side only (no SSR/API routes) and talks exclusively to
the [Helio backend](https://github.com/techmum21p/helio-backend)'s six REST
endpoints — see `CLAUDE.md` in this directory for structure, stack, and
design-doc references.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

Requires `NEXT_PUBLIC_API_BASE_URL` set (e.g. in `.env.local`) pointing at a
running backend — see the [backend README](https://github.com/techmum21p/helio-backend)
to start it locally. Nothing renders correctly without a reachable backend.

```bash
npm run build     # static export to out/, targets Render Static Site
```

## Stack

- Next.js (App Router, TypeScript), Tailwind CSS
- MapLibre GL JS (`react-map-gl/maplibre`) for the map — no API key needed
- TanStack Query (React Query) for client-side data fetching/caching

## Layout

Single page, two-column layout mirroring the original Streamlit
`st.columns([3, 1.3])`: map/table/detail column on the left, chat column on
the right. See `CLAUDE.md` §Structure for the component breakdown.

## Hard constraint carried over from helio v1

Never call an endpoint (real or imagined) that would trigger a live Google
Places/Tavily fetch. The backend doesn't expose one — don't design a UI flow
that assumes it will. Only the 6 endpoints in `MIGRATION_PLAN.md` §2 exist.
