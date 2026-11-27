# Helio frontend (Next.js)

Rebuilds the original Streamlit UI (`helio/app.py`) as a Next.js frontend
consuming the FastAPI backend's 6 REST endpoints. This repo is independently
managed (own `.git`) — see `../CLAUDE.md` for the two-repo workspace layout.

## Design docs (read before changing structure/stack)

- `../docs/superpowers/specs/2026-08-14-frontend-design.md` — original
  approved design: stack choices, component breakdown, data layer,
  error/loading states, explicit out-of-scope items.
- `../docs/superpowers/plans/2026-08-14-frontend-implementation.md` — the
  task-by-task implementation plan built from that spec.
- `../docs/superpowers/specs/2026-08-16-atlas-redesign-design.md` — the
  HELIO atlas redesign spec (current UI: header, sidebar with list/detail/
  breakdown panes, map pane with declutter/rings, chat drawer) that
  replaced the original two-column layout below.
- `../docs/superpowers/plans/2026-08-16-atlas-redesign.md` — the
  task-by-task implementation plan built from that spec.

## Hard constraint carried over from helio v1

Never call an endpoint (real or imagined) that would trigger a live Google
Places/Tavily fetch. The backend doesn't expose one — don't design a UI flow
that assumes it will. Only the 6 endpoints in `MIGRATION_PLAN.md` §2 exist, plus the two chat-history
reads (`GET /chat/{conversation_id}` and `POST /chat/summaries`).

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

- `src/app/page.tsx` — the single main page: header, a 352px sidebar
  (list/detail/breakdown panes + compare bar) on the left, a flex-1 map
  pane on the right, plus a fixed bottom chat drawer and portaled dialogs.
  Replaced the original two-column `st.columns([3, 1.3])`-style layout —
  see `../docs/superpowers/specs/2026-08-16-atlas-redesign-design.md`.
- `src/app/login/page.tsx`, `src/app/admin/page.tsx` — static UI shells
  only, no real auth/backing logic yet.
- `src/app/about/page.tsx` — static About page (project context, scoring
  methodology, data sources, usage guide). No backing API.
- `src/components/Header.tsx`, `src/components/Legend.tsx`,
  `src/components/LoadingState.tsx` — top-level chrome and shared loading
  states.
- `src/hooks/useResizable.ts` — drag-to-resize hook backing the sidebar
  and chat drawer.
- `src/components/Sidebar/` — `MunicipalityList.tsx`, `DetailPanel.tsx`,
  `ScoreBreakdownView.tsx`, `CompareBar.tsx`, `TierTag.tsx`.
- `src/components/Map/` — `MapPane.tsx` (MapLibre GL layers/source),
  `MapOverlay.tsx` (declutter, rings, tooltip, chips, zoom controls),
  `mapStyle.ts` (basemap style spec), `declutter.ts` (greedy declutter
  algorithm).
- `src/components/Dialogs/` — `DialogShell.tsx` (shared portal/print
  wiring), `ComparisonDialog.tsx`, `ReportDialog.tsx`.
- `src/components/Chat/ChatDrawer.tsx` — fixed-bottom "Ask Helio" chat bar.
  Chat history is backend-owned, not client-replayed: the drawer generates
  a `conversation_id` (UUID, persisted in `localStorage`) once per browser,
  sends only the new message + that id to `POST /chat`, and fetches prior
  turns via `GET /chat/{conversation_id}` on mount — see
  `../backend/CLAUDE.md`'s "Chat contract" section. A staleness guard
  prevents that mount-time fetch from clobbering a message sent while a
  slow LLM reply is still in flight. A "History" button in its header swaps the
  message area for `ConversationHistoryList.tsx` (past chats started in this
  browser, from `POST /chat/summaries`); the browser's conversation ids live in
  `localStorage` under `helio:conversationIds` (see `src/lib/conversation.ts`).
  History is per-browser by design — there are no accounts.
- `src/lib/types.ts` — TS mirrors of the backend's Pydantic models; keep
  field names in sync with `backend/app/models/*.py`.
- `src/lib/api.ts` — typed fetch wrappers for the backend's 6 endpoints.
- `src/lib/hooks.ts` — React Query hooks (`useMunicipalities` uses
  `staleTime: 600_000`, mirroring the original `@st.cache_data(ttl=600)`).
- `src/lib/usePrint.ts` — shared print-isolation hook used by the dialogs
  and the chat drawer's PDF export.

## Local dev

```bash
npm run dev      # http://localhost:3000 — requires the backend running
                  # locally (see ../backend/CLAUDE.md) and NEXT_PUBLIC_API_BASE_URL set
npm run build     # static export to out/
```
