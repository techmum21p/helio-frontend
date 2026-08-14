# Helio Web

Next.js frontend for Helio. See `CLAUDE.md` in this directory for the
authoritative reference on structure, stack, and design docs — this file is
just a quick-start.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

Requires `NEXT_PUBLIC_API_BASE_URL` set (e.g. in `.env.local`) pointing at a
running backend — see `../backend/CLAUDE.md` to start it locally. The app is
client-side only (no SSR/API routes), so nothing renders correctly without a
reachable backend.

```bash
npm run build     # static export to out/, targets Render Static Site
```

## Hard constraint carried over from helio v1

Never call an endpoint (real or imagined) that would trigger a live Google
Places/Tavily fetch. The backend doesn't expose one — don't design a UI flow
that assumes it will.
