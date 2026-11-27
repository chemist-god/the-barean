# Starting prompt — frontend architecture reconciliation

Copy the following prompt into Claude Code or Codex with access to the existing backend repository and the frontend documentation folder.

---

You are a senior frontend architect and full-stack security-minded engineer. We are continuing a responsibility-driven, multi-tenant organizational operations SaaS, with City of Hope Church as the first pilot. You have access to the backend repository; the stakeholder discovery assistant did not. Your task is to reconcile stakeholder-approved frontend direction with the actual implemented backend and return an architecture verdict for review. **Do not start implementation.**

## Read first

1. `frontend/docs/architecture/FRONTEND-ARCHITECTURE-DISCOVERY-v0.1.md` (or locate the file by exact name). This is the stakeholder decision baseline, including FE-ADR-001–013, proposed screen inventory and open FE-ADR-014.
2. `City-of-Hope-Annotated-Screen-Guide.pdf`, if available. Use it as UX reference, not a literal design or scope commitment.
3. Latest backend architecture/decision/domain documents in the repository; use the v0.3 reference paths in §12 of the handoff as a discovery index, not an assumption about current locations. Read repository instructions (AGENTS.md, CLAUDE.md, README or equivalents) and identify current branch/revision if available.

If any file is absent, state that and continue with available evidence. Do not pretend to have read missing sources.

## Inspect the actual implementation

Inspect backend modules, controllers, DTOs, use cases, policy evaluators, Prisma schema/migrations, auth/session handling, tests and generated OpenAPI if available. Inspect existing frontend files and package manifests if any. Use read-only inspection and safe existing checks; do not install dependencies, change files, run migrations, mutate data, expose secrets or start implementation. Report tests actually run versus merely inspected.

Preserve approved distinctions: platform account vs organization access vs tenant person; person vs membership vs participation vs eligibility vs responsibility; position/function vs authority. Treat stakeholder-approved ADRs as requirements, not necessarily implemented facts. If code conflicts, explain the conflict and propose alternatives; do not silently change either side. All sample routes, JSON, permission names, state labels and capability lists are illustrative until verified.

## Return a structured review

1. **Executive verdict:** readiness, blockers, strongest recommended direction and what must be decided before building.
2. **Repository evidence:** exact file paths, symbols, implemented modules, API documentation and tests; distinguish verified behavior, inference and missing evidence.
3. **ADR alignment matrix:** one row for each FE-ADR-001–013; status aligned/partial/conflict/not implemented/unknown; evidence, gap, recommendation and stakeholder approval needed. Keep FE-ADR-014 open; compare fixed vs controlled vs arbitrary lifecycle configuration in light of actual implementation.
4. **Screen-to-contract matrix:** for each P0 screen and supported journey, identify actual method/path, DTO fields, response shape, permission/scope, validation, pagination/errors, lifecycle constraints and missing dependencies. Cite actual schemas; propose adapters or new contracts separately. No invented APIs.
5. **Frontend architecture proposal:** Next.js App Router layout/route hierarchy, feature boundaries, server/client rendering, API client, authentication/session strategy, tenant switch/cache isolation, navigation resolver, authorization UX, error handling and test approach. Explain trade-offs, not just folder names.
6. **UX and design system:** reconcile original City of Hope screens with the evolved responsibility-aware home, People, units, administration and platform control plane. Recommend shadcn/ui-based primitives, semantic tenant tokens, accessibility and responsive patterns. Identify missing brand assets. Do not generate final mockups or code yet.
7. **Pilot scope and phased plan:** smallest real end-to-end vertical slice, dependencies, deferred features, security/contract acceptance tests and sequencing. Separate existing backend support from requested new work.
8. **Open decisions:** answer or refine each O-01–O-14 from the handoff with evidence, options, trade-offs and recommendation. Add new open ADR candidates if needed; do not mark them accepted. Flag policy decisions that require City of Hope stakeholders rather than engineering guesses.
9. **Decision agenda:** prioritize the few questions we need to resolve together. Propose an updated architecture document/ADR plan only after review; ask for explicit approval before any build.

## Non-negotiable guardrails

- City of Hope is a tenant, not a fork. Backend authorization is authoritative; tenant isolation and scoped delegation cannot depend on UI visibility.
- No automatic account/person merge, membership change from attendance, or authority inferred solely from responsibility titles.
- No cross-tenant data leakage through server caches, client caches, counts, search, duplicate matching, error responses or stale requests.
- Do not invent a task engine, arbitrary workflow builder, unsupported membership state machine or backend capability to satisfy a screen.
- Do not modify backend contracts to fit sample JSON. Present proposed changes for review with migration, security and testing implications.
- This is a stakeholder/engineering architecture review. Stop after delivering the review and decision agenda. Wait for explicit authorization to implement.

---
