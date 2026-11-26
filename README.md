# City of Hope frontend

Next.js app for the responsibility platform. The browser talks only to this origin. Session refresh stays in an encrypted cookie here. The API keeps bearer tokens and a JSON refresh body.

## Run

1. Copy `.env.example` to `.env.local`.
2. Set `SESSION_SECRET` to 32 characters or more, and set `ORGANIZATIONS` to `slug=uuid` for each pilot organization. The local seed slug is `city-of-hope-demo`.
3. Start the API from `backend/` and set `TRUST_PROXY=1` there only when this app is the sole client in front of it.
4. From this directory, run `pnpm dev`.

## Scripts

- `pnpm dev`
- `pnpm test`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm build`

Refresh is single-flight inside one Node process. A second instance needs a shared lock before it can rotate refresh tokens safely.

This slice is sign-in, invitation acceptance, session refresh, and a home that reads the signed-in caller. People, membership, units, and access administration come later.
