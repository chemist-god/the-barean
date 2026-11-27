# Frontend architecture lock

**Version:** 0.1 · 25 November 2026  
**Status:** Locked for implementation. Stakeholder policy items in §4 stay open.  
**Supersedes for build scope:** the open questions in `FRONTEND-ARCHITECTURE-DISCOVERY-v0.1.md` and the reconciliation reviews of 25 November 2026. Those reviews remain the evidence. This file is the decision.

City of Hope is the first tenant, not a fork. The NestJS API remains authoritative for identity, authorization, and tenant isolation.

## 1. Locked decisions

1. **Pilot actors are organization-wide administrators.** Unit-leader workspaces wait. A unit-scoped grant still does not authorize the people directory, the unit tree, or membership. `GET /api/v1/auth/me` may list that grant; listing it does not widen the people API.
2. **Session topology.** The browser talks only to the Next.js origin. Route handlers proxy `/api/v1` and store the refresh token in an encrypted HttpOnly, Secure, SameSite=Lax cookie. Refresh is single-flight per session: `PrismaSessionStore.rotate` revokes the whole family when a used refresh token is presented again, including two tabs racing. The Nest API keeps bearer tokens and JSON refresh (V04-ADR-021). CORS stays `credentials: false`. Tenant switch is a new login and a new query cache. No silent cross-tenant redirect.
3. **Routes.** `/o/[orgSlug]/…` for the tenant application, plus `/login` and `/accept-invitation`. `/platform` is reserved and not built. The slug is a label. The BFF refuses when it does not match the session's `organizationId`.
4. **Slug resolution for the pilot.** The BFF holds a server-side map from slug to organization id (environment configuration for City of Hope). The browser never sends or stores the organization UUID. There is no public organization list and no unauthenticated organization lookup in this slice.
5. **Caller description.** `GET /api/v1/auth/me` is the navigation and home contract. It is readable by any live session, without a catalogue permission, because a permission gate would hide it from the callers who need it. It re-reads the database. A dead session is 401. The body is only the caller: email, session id, linked `personId`, organization `{id, slug, name}`, that access's effective grants (`action`, `unitId`, `source`), and that person's active assignments (unit name, definition title and kind). No other people, no tokens, `Cache-Control: no-store`.
6. **Navigation.** A code-owned map from catalogue permission to screen. It hides actions the caller does not hold. It is not authorization, and it is not a tenant capability registry. Every 403 is still handled as "you don't have access," with no existence detail. Unknown and foreign unit routes stay 403; cross-tenant people stay 404.
7. **Membership lifecycle is option A.** States remain `PENDING`, `ACTIVE`, `INACTIVE`. Church words such as "Member" are display labels in the client for this pilot, not a per-tenant settings table and not new state identifiers. `PENDING` is a registration awaiting approval, not an effective membership. No optimistic updates on approve, end, or revoke. A 409 refreshes and explains.
8. **Duplicates.** P0 is "search before create" via `GET /api/v1/people?search=`, which requires organization-wide `person.read`. No match engine, no review queue, no merge. This does not implement FE-ADR-012. DISC-MEM-03 stays in force until stakeholders replace it.
9. **Invitations.** Staff and development may use a copy-link flow. The UI states that email is not verified and that a `personId` on the invitation is an administrator's link, not proof the invitee is that person. Real external invitees wait for the email adapter. Grants are a separate call. Acceptance does not create membership.
10. **People.** Directory is name search with cursor paging. Capture is `fullName` and optional `phone`, then an explicit membership step. Partial success is reported. `Idempotency-Key` on every authenticated write. No person edit, export, filters, counts, family, or visitor type.
11. **Home.** For an organization-wide administrator: grants and assignments from `/auth/me`, links to people, units, and access administration, and an empty state when there are no assignments. No task engine and no pending-approval inbox.
12. **Dropped from this build.** Audit browser, organization selector, capability configuration, people filters, branding admin, platform control plane, MFA, password reset, notifications, global search, activities, and finance.
13. **Design system.** shadcn/ui on Radix and Tailwind. Semantic tokens. No invented City of Hope hex values and no tenant CSS or JS. WCAG 2.2 AA is the target to test against; brand assets are still missing. TanStack Query keys start with organization id and session id. Server reads use `cache: 'no-store'`. No Next.js data cache for tenant payloads.
14. **Login rate limit behind the BFF.** The API limiter keys on client IP and is correct only when `TRUST_PROXY` matches the trusted hops. The pilot sets that only for the BFF hop and does not expose the API directly to browsers. A shared limiter is still required before a second API instance.

## 2. Build order

1. `GET /api/v1/auth/me` with unit tests, an HTTP integration case, OpenAPI coverage, and the release-suite count updated. This is the first code increment.
2. Next.js BFF: login, cookie session, single-flight refresh, slug check, logout.
3. People list, create, and profile.
4. Membership register, approve, end, and history.
5. Units tree and create.
6. Unit workspace for an organization-wide administrator: participants, positions, functions, assignments. Names are joined in a frontend adapter from list responses the administrator is allowed to read.
7. Access administration: list, copy-link invite, grants, disable.

FB-5 (participant names inside a unit-scoped API) is not in this build. A public slug endpoint is not in this build. An OpenAPI file checked into CI comes with the generated frontend client, not before `/auth/me`.

## 3. Security rules that stay in force

- A valid access token authorizes nothing on business routes. Those routes still call `Authorization.require`.
- `/auth/me` is an identity read of the caller, same family as `/auth/session`. It is not a substitute for `Authorization.require` on any other route.
- No tenant payload in `localStorage`, `sessionStorage`, or a shared server cache.
- Query cache is discarded on logout, tenant switch, and `SESSION_INACTIVE`.
- Backend local test passes are not release proof until CI is green on a pushed commit (V04-ADR-024).

## 4. Still open — do not invent

- Consent, retention, and minors.
- Who may appoint Shepherds and department heads.
- Membership evidence, reasons, and any process beyond the current single approval step.
- Whether a future duplicate workflow replaces DISC-MEM-03.
- Brand assets, Ghana phone display, and time zone confirmation.
- MFA for administrators.
- Custom domains and a multi-organization chooser. The chooser, when built, returns organizations only after a valid password and uses the same 401 for every failure.
