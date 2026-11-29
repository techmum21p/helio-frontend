# Helio frontend (Next.js)

Rebuilds the original Streamlit UI (`helio/app.py`) as a Next.js frontend
consuming the FastAPI backend's 6 REST endpoints (plus the auth-gated chat,
`/me` and admin endpoints, and the anonymous visit ping, below). This repo is independently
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
reads (`GET /chat/{conversation_id}` and `POST /chat/summaries`), `GET /me`,
`POST /visit`, and the admin endpoints (`GET /admin/reports`,
`POST|GET /admin/provinces/{p}/report/refresh`, `GET /admin/usage`,
`POST /admin/purge`). The admin endpoints are admin-session-only and called
ONLY from the `/admin` and `/admin/reports` pages; report refresh rebuilds a
stored province report from cached data, never a live Places/Tavily fetch.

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
- Env vars (`.env.local` in dev; never print their values): backend origin
  `NEXT_PUBLIC_API_BASE_URL` — never hardcode a URL; `NEXT_PUBLIC_SUPABASE_URL`
  and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for auth; `NEXT_PUBLIC_PRIVACY_CONTACT`
  for `/privacy`. Static export inlines all `NEXT_PUBLIC_*` at build time, so
  they must be set in the build environment, not just at runtime.
- No frontend test runner. Verification = `npx tsc --noEmit`, `npm run lint`,
  `npm run build`, then the browser.

## Auth

- `src/lib/supabase.ts` — lazy Supabase client; returns `null` (never throws)
  when the env vars are missing, so the open app (map, reports) still works.
- `src/lib/auth.tsx` — `AuthProvider` / `useAuth` (`session`, `loading`,
  `isAnonymous`, `signInAsGuest`, `sendMagicLink`, `linkEmail`, `signOut`).
  Guest = Supabase anonymous sign-in. Email = magic link; its redirect returns
  to the originating path, validated as same-origin by `safeReturnTo`
  (`src/lib/return-to.ts`). `linkEmail` upgrades a guest to an email account
  keeping their history (falls back to a plain magic link if the email already
  exists). `signOut` also resets the current conversation id.
- `src/app/login/page.tsx` — real sign-in page (guest or email magic link,
  honours `?returnTo=`). The map/atlas/reports stay open without signing in;
  only chat, `/me` and admin need a session.
- `src/lib/api.ts` — `authedFetch` attaches `Authorization: Bearer <token>`
  and throws `ApiError {status, code}` on non-2xx. Used for chat, `/me` and
  admin calls only; open routes and `POST /visit` are unauthenticated.
- `src/lib/visit.ts` — anonymous visit ping (random id in `localStorage`),
  at most once per UTC day, fired from `providers.tsx`; never throws.
- `src/app/privacy/page.tsx` — static privacy page; contact comes from
  `NEXT_PUBLIC_PRIVACY_CONTACT`.

## Structure

- `src/app/page.tsx` — the single main page: header, a 352px sidebar
  (list/detail/breakdown panes + compare bar) on the left, a flex-1 map
  pane on the right, plus a fixed bottom chat drawer and portaled dialogs.
  Replaced the original two-column `st.columns([3, 1.3])`-style layout —
  see `../docs/superpowers/specs/2026-08-16-atlas-redesign-design.md`.
- Admin is session-based: `src/components/Admin/useAdminGate.ts` checks
  `GET /me` `is_admin`; signed-out users and non-admins get the 404 page.
  `src/app/admin/page.tsx` is the usage console (`GET /admin/usage` plus the
  purge action). `src/app/admin/reports/page.tsx` +
  `src/components/Admin/AdminReports.tsx` list each province's stored report
  status and trigger/poll the admin refresh. There is no admin token.
- `src/components/HiddenAdminGateway.tsx` — logo-click gateway: five clicks
  on the header logo within 2s route to `/admin/reports` (no visible link
  anywhere; non-admins land on the 404 page).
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
  Chat history is backend-owned, not client-replayed: the drawer sends only
  the new message + the current `conversation_id` to the backend and fetches
  prior turns via `GET /chat/{conversation_id}` on mount — see
  `../backend/CLAUDE.md`'s "Chat contract" section. A staleness guard
  prevents that mount-time fetch from clobbering a message sent while a
  slow LLM reply is still in flight. Signed-out users see a sign-in prompt
  (`ChatAuthPrompt.tsx`); a 429 with code `guest_limit`, `ip_limit` or
  `daily_limit` shows the matching message-limit prompt; "N messages left"
  comes from `GET /me`. A "History" button swaps the message area for
  `ConversationHistoryList.tsx`, fed by `POST /chat/summaries` — history is
  server-side per account, so it follows the user across browsers. Only the
  current conversation id is kept in `localStorage` (`helio:conversationId`,
  `src/lib/conversation.ts`); `signOut` resets it.
- `src/lib/types.ts` — TS mirrors of the backend's Pydantic models; keep
  field names in sync with `backend/app/models/*.py`.
- `src/lib/api.ts` — typed fetch wrappers for the backend's 6 endpoints,
  the auth-gated chat/`/me`/admin endpoints and the visit ping.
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
