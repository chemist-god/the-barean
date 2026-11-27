# City of Hope frontend (Lampstand pilot)

Next.js 16 App Router BFF and UI for the responsibility-driven platform. The browser talks only to this origin; tokens live only in a sealed HttpOnly cookie; the NestJS API is authoritative for identity, authorization and tenant isolation. Decisions: `docs/architecture/FRONTEND-ARCHITECTURE-LOCK-v0.2.md` (amends v0.1).

## Run

1. Copy `.env.example` to `.env.local`. Set `SESSION_SECRET` (32+ chars) and `ORGANIZATIONS` (`slug=uuid`, from the API database; local seeds are `city-of-hope-demo` and `second-church-demo`).
2. Start the API (`backend/`, port 5000).
3. `pnpm dev` and open `http://localhost:3000` (redirects to `/login`).

## Scripts

| Script | What |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | TypeScript, ESLint, Vitest |
| `pnpm api:types` | Regenerates `src/server/api/openapi.d.ts` from `../backend/openapi/openapi.json`, else the running API's `/api/docs/openapi.json` (override with `OPENAPI_SOURCE`) |

## Layout

```
src/proxy.ts                 security headers + CSP nonce, cookie-less /o/* → sign-in (no authorization)
src/app/(public) (auth) platform/   platform-branded root layouts (/, /login, /accept-invitation, /platform)
src/app/o/[orgSlug]/          tenant root layout; (auth)/login; (workspace)/… guarded screens
src/app/api/                  BFF route handlers (POST session refresh, people search JSON)
src/features/<domain>/        api.ts (server-only reads) · actions.ts (Server Actions) · schemas.ts (Zod) · view-models · components
src/components/ui|reui        owned primitives (shadcn radix-nova, ReUI badge)
src/components/patterns       page header, states, data table, confirm dialog, copy field, …
src/components/shells         documents, tenant shell (rail + sidebar + top bar), guard, ⌘K
src/server/                   session crypto/cookie/refresh lock, typed API client, config, tenant guard
src/config/tenants.ts         brand registry (theme key, font preset, logo, hero)
src/styles/                   tokens.css + themes/{platform,city-of-hope,second-church-demo}.css
```

## Security notes

- CSP with a per-request nonce (`script-src 'self' 'nonce-…' 'strict-dynamic'`); Cache Components is off because nonce CSP needs dynamic rendering.
- Session cookie `__Host-coh_session` in production (`coh_session` on http dev); refresh is a same-origin POST; Server Actions are same-origin only.
- `TRUSTED_PROXY_HOPS` (default 0): a client IP is forwarded to the API only behind that many trusted proxies.
- Refresh is single-flight inside one Node process; a second instance needs a shared lock.
