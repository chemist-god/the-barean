# Frontend architecture & stakeholder decision handoff

**Version:** 0.1 · 25 November 2026  
**Status:** Stakeholder discovery baseline; implementation NOT authorized  
**Audience:** Engineer, frontend architect, Codex/Claude with repository access  
**Pilot:** City of Hope Church; multi-tenant SaaS from inception

## 1. Purpose and evidence hierarchy

Preserve the stakeholder's approved product direction while reconciling it with the actual NestJS backend before building. This is not an API specification, a completed frontend design, or permission to modify the repository. The agent must inspect implemented behavior, tests, migrations and OpenAPI, identify conflicts and return recommendations for stakeholder approval. Existing code is evidence of implementation, not automatically evidence of approved business policy. Do not silently override stakeholder decisions or change backend behavior to fit illustrative UI examples.

Sources: the frontend stakeholder conversation (FE-ADR-001–013); `City-of-Hope-Annotated-Screen-Guide.pdf` (v1.0, 20 September 2026, 26 pages); backend documentation archive `responsibility-driven-platform-v0.3.zip` (especially paths in §12). The PDF's annotated text and selected v0.3 architecture documents were reviewed for this handoff. The actual implemented repository was not accessible here. Later backend revisions may supersede v0.3; inspect them in the repository. No claim is made that a proposed endpoint or feature exists.

Status vocabulary: **[AGREED]** explicitly accepted stakeholder direction; **[PROPOSED]** recommendation; **[OPEN]** unresolved decision; **[BACKEND-ALIGNMENT]** requires repository evidence; **[CONFIGURABLE]** variation within supported platform constraints; **[DEFERRED]** outside initial slice unless explicitly approved. Proposed safeguards and examples within accepted ADRs are not automatically approved detailed policies.

## 2. Product foundation

City of Hope is the first tenant, not a fork of the product. Build a responsibility-driven organizational operations platform, not merely a church member database or unrestricted no-code builder. Tenant branding, supported capabilities and governance configuration vary; core domain invariants, security and reusable components remain stable.

Preserve the distinctions: Person ≠ Membership ≠ Discipleship ≠ Participation ≠ Eligibility ≠ Responsibility Assignment ≠ Leadership. Position ≠ Functional Responsibility ≠ Authority ≠ Accountability. A person can participate in multiple units and hold multiple assignments. A visitor is not automatically a member; attendance is not membership. Historical records survive lifecycle changes. Governance oversight is distinct from daily operational leadership. Exact appointment rules, General Council approvals, discipleship eligibility and assignment termination behavior remain open unless the repository contains an explicitly approved decision.

## 3. Accepted decision register

### FE-ADR-001 — Hybrid entry [AGREED]
**Decision:** Branded organization login plus centralized platform access. Shared identity infrastructure; tenant-specific entry presentation. City of Hope receives its branded experience first.
**Rationale:** Preserve tenant identity while enabling multiple organizations and a common SaaS entry.
**Implications:** Central entry resolves accessible organizations; branded entry carries an intended tenant, not proof of access. Preserve safe deep links. Platform operator access is independently authorized.
**[OPEN / BACKEND-ALIGNMENT]:** Hostnames, custom domains, canonical URL strategy, session/cookie scope, cross-domain handoff, redirect allowlists, recovery and identity provider mechanics. No separate auth system per tenant assumed.

### FE-ADR-002 — Configurable organizational unit workspaces [AGREED]
**Decision:** Administrators control enabled capabilities and access for unit workspaces. Unit existence is independent of workspace capability configuration.
**Rationale:** House Churches, departments, ministries and other units have different operational needs without separate applications.
**Implications:** Distinguish capability availability, user authorization and presentation. Use a developer-governed capability registry; tenant configuration cannot create arbitrary executable features. A disabled capability must not be bypassable via direct URL/API.
**[OPEN / BACKEND-ALIGNMENT]:** Unit types, defaults/templates, inheritance, entitlement constraints, dependencies, configuration revision, disable behavior and backend capability contract. House of David attendance/follow-up and Media assignments/resources are illustrative, not confirmed policy.

### FE-ADR-003 — Dedicated organization administration [AGREED]
**Decision:** A distinct administration area within the same Next.js application, sharing tenant context and design primitives with operations.
**Rationale:** Separate routine work from structural and governance configuration.
**Implications:** Separate navigation and authorization; tenant admin is not SaaS operator. Unit configuration shortcuts may lead to the same governance workflows rather than duplicate settings.
**[OPEN]:** Exact administration categories, settings ownership, step-up authentication and sensitive change confirmation policies.

### FE-ADR-004 — Scoped and delegated administration [AGREED]
**Decision:** Permission-aware administrative sections and organizational scopes; delegated administrators may receive limited configuration authority.
**Rationale:** A coordinator can manage one unit without receiving organization-wide power.
**Implications:** No role-title-based authorization. Validate grantability, target scope, policy, capability and approval requirements on the server. Never allow self-escalation. A user may see an admin subset rather than all sections.
**[BACKEND-ALIGNMENT]:** Permission catalogue, effective grants, scope semantics, delegation limits, revocation, separation of duties, field visibility and policy reason codes.

### FE-ADR-005 — Contextual workspace navigation [AGREED]
**Decision:** Persistent organization header, workspace switcher and contextual sidebar.
**Rationale:** Avoid one overloaded global menu; maintain consistent tenant identity across workspaces.
**Implications:** Organization operations, unit and admin contexts share shell primitives; sidebar changes with resolved access. Unit directory visibility does not imply workspace entry. Recent workspaces are convenience only and revalidated.
**[OPEN]:** Mobile navigation, search scope, notifications, recent-workspace persistence, exact layout dimensions and canonical routes.

### FE-ADR-006 — Responsibility-aware organization home [AGREED]
**Decision:** Personalized organization home after login, prioritizing responsibilities, actionable work, accessible workspaces and permitted organizational summaries.
**Rationale:** Answer what needs my attention, not only what is happening in the church.
**Implications:** Separate assignments, actionable items, accessible contexts and data visibility. Provide meaningful empty states for users without assignments. Recent workspace shortcuts do not replace the default home. Honor authorized invitation/deep-link destinations as an explicit UX refinement to review.
**[BACKEND-ALIGNMENT]:** Supported assignment queries, aggregate read models, pending actions and notifications. Do not invent a universal task engine or infer tasks from arbitrary statuses.

### FE-ADR-007 — Global identity, tenant-scoped access [AGREED]
**Decision:** Global platform account, independent organization access relationships, separate tenant person records.
**Rationale:** One account can enter multiple organizations without merging private records.
**Implications:** A person may have no account; an account may have access without a linked person. Tenant switch segregates data, permissions, mutations and branding. Revoking access does not delete person records.
**[BACKEND-ALIGNMENT]:** Account/access/person association cardinality, lifecycle, session organization selection and account linking constraints. Do not assume a shared email proves identity.

### FE-ADR-008 — Controlled invitations and optional linking [AGREED]
**Decision:** Invitations may reference an existing tenant person record or omit it; linking requires verification and authorization.
**Rationale:** Support existing people and new administrators without unsafe automatic association.
**Implications:** Invitation creation, recipient verification, access activation and person linking are distinct operations. Acceptance does not establish membership, participation or responsibility. Support later linking as a proposed separate workflow. Single-use expiring invitations, replay prevention, safe error handling and audit are recommended safeguards.
**[OPEN / BACKEND-ALIGNMENT]:** Exact verification channels, linking approval, token lifetime, existing-account mismatch, pending-link handling, cancellation and reissue.

### FE-ADR-009 — Adaptive first-login onboarding [AGREED]
**Decision:** Essential security steps first, then contextual guidance for relevant workspaces and responsibilities.
**Rationale:** Avoid a mandatory generic tour while providing useful orientation.
**Implications:** Security requirements cannot be dismissed; product guidance generally can. Support users without assignments. Prefer capability-aware guidance over a single global completion flag.
**[OPEN]:** MFA requirements, persistence of guidance, organization-specific onboarding and self-service scope.

### FE-ADR-010 — Unified People directory [AGREED]
**Decision:** One canonical person directory with permission-aware membership, visitor and participation filters.
**Rationale:** Preserve identity through changes in organizational relationships.
**Implications:** Classifications can overlap. Server scopes search, counts, filters, pagination and fields before returning results. Profile is a navigation point into distinct domains, not a giant editable member form. Prominent saved views were discussed but not selected as a requirement.
**[BACKEND-ALIGNMENT]:** Search DTOs, pagination, field visibility, classification semantics, allowed filters and exports.

### FE-ADR-011 — Progressive context-aware person capture [AGREED]
**Decision:** Minimal policy-compliant initial capture, with workflow-specific and conditional requirements.
**Rationale:** Avoid overcollection and unnecessary registration friction.
**Implications:** Shared identification/capture experience launched from general People, visit, membership or unit participation contexts. Additional domain actions remain explicit. Server validates requirements. No assumption that phone, email or birth date is universally mandatory.
**[OPEN / BACKEND-ALIGNMENT]:** Required field catalogue, consent and retention, minors, workflow requirements contract, transaction boundaries and partial-success recovery.

### FE-ADR-012 — Assisted duplicate review [AGREED]
**Decision:** Authorized inspection of possible matches and controlled continuation during capture.
**Rationale:** Balance data quality and operational speed without automatic merging.
**Implications:** Select existing person, create a separate record if permitted, or request review if supported. Return to originating workflow. Duplicate detection is distinct from reconciliation/merge; avoid existence leaks from inaccessible matches.
**[OPEN / BACKEND-ALIGNMENT]:** Matching criteria, restricted-match behavior, concurrency, override authority, reconciliation availability and audit. Do not invent a merge API or review queue.

### FE-ADR-013 — Explicit governed membership lifecycle [AGREED]
**Decision:** Named membership transitions, policy requirements and historical records.
**Rationale:** Membership is a governed relationship, not a freely editable boolean/status dropdown.
**Implications:** Show current effective membership separately from pending transition requests. Resolve available actions from state, policy and permission. Validate again on submit; preserve history, effective date and authorized actor. Approval only where policy requires it. Business history differs from technical audit.
**[OPEN / BACKEND-ALIGNMENT]:** Actual states, transition names, evidence requirements, approval semantics, concurrency, effective dating, correction/reversal and reporting. Example “Active Member” is not an approved state identifier.

### FE-ADR-014 — Membership lifecycle configurability [OPEN]
Options: A platform-standard lifecycle with limited label changes; B controlled tenant configuration of supported states, transitions, requirements and approvals; C arbitrary visual lifecycle designer. **[PROPOSED] B**, subject to backend invariants and migration/reporting constraints. Stakeholder has not accepted it. Agent should compare implemented lifecycle and propose the smallest safe configuration model. Do not implement a custom state machine designer. Further ADRs should be numbered sequentially only after review; no fabricated approvals.

## 4. Information architecture and shell

[PROPOSED] Four experiences: organization operations, unit workspaces, organization administration, platform administration. The first three share tenant header, organization selector (if multiple accessible tenants), workspace switcher, contextual sidebar, breadcrumbs/page header and content region. Global search, notification bell and account menu are candidates; scope and availability depend on backend support. Platform operator shell has independent authorization and must not imply access to tenant private records.

Conceptual desktop shell:

```text
+ City of Hope / organization selector ------- Search | Alerts | Account +
| Active workspace v | Breadcrumb / Page title / permitted actions      |
| Contextual sidebar |                                                  |
| Home               | Page content / table / detail / workflow         |
| People             |                                                  |
| Units              |                                                  |
| Administration*    |                                                  |
+--------------------+--------------------------------------------------+
* only if authorized; unit and admin menus replace operational menu
```

[PROPOSED] Route sketch (not an API map):

```text
src/app/
  (public)/page.tsx
  (auth)/login/; forgot-password/; accept-invitation/
  (tenant)/[organizationSlug]/layout.tsx
    (operations)/layout.tsx
      dashboard/; people/; membership/; activities/; reports/
    units/page.tsx
    units/[unitId]/layout.tsx
      overview/; participants/; responsibilities/; activities/
    admin/layout.tsx
      structure/; access/; responsibilities/; workflows/; branding/; integrations/
  (platform)/platform/layout.tsx
    organizations/; subscriptions/; usage/; billing/; support/
```

Resolve route collision/reserved slugs, branded login routing, unit directory layout, root redirects, loading/error/not-found boundaries and custom domain strategy. Route groups do not create URL segments or security boundaries. Layouts compose reusable shells, not hardcoded policy. Use URL for requested context; backend verifies actual identifiers and access. Canonical person routes may include `/people/new`, `/people/{personId}`, `/membership`, `/participation`, `/responsibilities`, `/history` beneath profile; decide canonical vs contextual links after contract review.

## 5. Screen and journey inventory

Priorities below are proposed sequencing, not confirmed release scope. P0 = candidate first vertical slice; P1 = follow-on if supported; Later = discovery/deferred. Every screen requires loading, empty, error, permission and stale-state behavior.

| Screen / journey | Main content and actions | Boundary / dependency | Priority |
|---|---|---|---|
| Branded / central login | Logo, credentials, recovery, intended tenant | Auth, session, safe redirects | P0 |
| Organization selector | Accessible organizations only | Verified access list | P0 |
| Invitation admin / acceptance | Recipient, optional person, scoped grants, verify, accept | Delegation and token lifecycle | P0 if supported |
| First login | Required security; contextual guidance | Security state separate from tour | P0 minimal |
| Home | My responsibilities, accessible workspaces, permitted summaries, supported pending actions | Scoped read models; no fake tasks | P0 |
| People directory | Search, filters, paginated results, add person | Server-filtered rows/fields/counts | P0 |
| Capture / possible matches | Essential fields, context, select existing or permitted new | Duplicate privacy and workflow continuation | P0 capture; matching if supported |
| Person overview | Identity, contact, permitted relationship summaries | Field-level access | P0 |
| Membership detail / transition | Effective state, named actions, requirements, history | Lifecycle policy and concurrency | P0 supported transitions |
| Unit directory / create | Name, type, state, accessible destinations | Directory vs workspace access | P0 |
| Unit overview | Context, enabled capabilities, permitted actions | Workspace resolver | P0 |
| Participants | List, add existing/new person, deactivate relationship | Independent participation and history | P0 |
| Positions / functions | Define offices and functions independently | Definition and assignment separate | P0 |
| Responsibility assignment | Select person, definition, scope, eligibility, effective dates where supported | No implicit authority; policy checks | P0 |
| Assignment history | Active/historical assignments, authorized scope | Lifecycle and audit | P0 |
| Admin structure / unit configuration | Units, types, supported capability settings | Delegated scope, entitlement | P0 minimal / P1 advanced |
| Admin access | Grants, scopes, invitations, revoke | Grantability and audit | P0 minimal |
| Admin audit | Authorized business/security events | Safe scoped projection | P0 minimal |
| Branding / integrations | Logo, semantic tokens, provider status | Secret handling and validated configuration | P1 |
| Activities / attendance / follow-up | Supported operational workflows | Separate bounded contexts | Later unless implemented |
| Workflows / approvals | Supported triggers, requirements, review | No arbitrary executable builder | Later |
| Platform control plane | Provision tenants, branding, domains, onboarding, subscriptions, billing, usage, analytics, support | Separate operator authority | Later; minimal provisioning if required |

### Journey details

**Entry:** branded or central login → verify account → resolve intended tenant or choose accessible organization → validate access → mandatory security → personalized home. Handle no access, pending invitation, expired/revoked invitation, suspended account/tenant, invalid deep link and expired session. Never silently redirect into a different tenant.

**People:** choose capture context → enter essential information → authorized possible matches → select existing / controlled create / review if supported → resume original workflow. If person creation succeeds but subsequent membership or participation fails, clearly report partial success and offer safe retry without duplicate creation.

**Membership:** profile → current state and permitted named actions → requirements and evidence → review → submit → effective change or pending request → history. Handle stale state, policy change, missing evidence, denial, rejection and cancellation only as supported. Do not turn a pending request into an effective membership state.

**Unit / responsibility:** discover unit → enter authorized workspace → add participation → define position/function where authorized → assign eligible participant → view assignment and actual effective access → deactivate/review according to policy. Multiple participations remain independent; assignment removal and authority revocation behavior must be verified.

**Administration:** enter permitted admin area → choose scope → inspect configuration → edit supported settings → validate dependencies and grantability → review consequences → save → refresh affected navigation and access → audit. Scope is always visible. Avoid destructive delete defaults.

**Platform:** operator authenticates → provision tenant → configure approved branding and initial access → monitor tenant status. Billing/usage/support are future design, not presumed implemented. Support access to tenant data requires explicit separately governed mechanism.

## 6. Original City of Hope screen guide mapping

The PDF is a reference for operational vocabulary and UI inventory, not a literal template or release commitment. Its numbered sections (not page numbers) map as follows:

| PDF sections | Original screens | Evolved direction |
|---|---|---|
| 1–2 | Login, Dashboard | Hybrid entry; responsibility-aware home; retain brand/header cues |
| 3–4 | Members – Person, Members – Family | Unified People; family relationships deferred |
| 5–10 | Groups; Manage-Group dashboard, attendance, members, dues, events | Units and configurable unit workspaces; participants distinct from members; dues/attendance/events only if supported |
| 11–12 | Event Page, Finance Page | Activities and finance bounded contexts; later scope |
| 13–17 | Pages, Posts, Posts Categories, Adverts, Slide Page | Communications/content discovery; not P0 |
| 18–20 | Attendance Clocking, Attendance Service, Auditorium | Attendance/activity/resource contexts; not P0 |
| 21–25 | General, Expenses, Tithe, Offering, Covenant Partnership reports | Permission-aware reporting/finance; later |

The original dashboard also lists Live Class and Settings shortcuts. Do not assume those modules are implemented. Original revenue metrics, family records, dues and content screens are valuable reference but not authorization to expand the first slice. Preserve church terminology where appropriate while using canonical domain concepts internally.

## 7. Technical architecture candidates

[PROPOSED unless previously approved in backend baseline] Next.js App Router + TypeScript, Tailwind CSS, shadcn/ui and Radix primitives; ReUI/BEUI as inspiration to evaluate, not mandatory dependencies. TanStack Query is sponsor-selected in v0.3. React Hook Form + Zod for form UX, TanStack Table for complex tables; evaluate package versions and compatibility in repo. Server Components for initial authorized reads where useful; client components for interactions. Decide SSR/client boundary and BFF vs direct API based on session/CORS/CSRF constraints. Avoid duplicate fetching and unnecessary global state.

Candidate feature-oriented structure: `app/` routing/composition; `features/` domain-specific screens, queries, forms and adapters; `components/ui/` owned primitives; `components/layouts/` shells; `components/shared/` reusable patterns; `lib/api/`, `lib/auth/`, `lib/permissions/`, `lib/tenant/`; `providers/`, `styles/`, `config/`. Align feature boundaries with actual backend bounded contexts. Do not mirror Prisma models in UI or place all domain logic in route files. Prefer typed client generated from verified OpenAPI if feasible. Keep transport DTOs, view models and form state separate.

### Design system and branding

[PROPOSED] Semantic tokens for background, foreground, surface, border, primary, accent, muted, destructive, success, warning, focus, typography, spacing and radius. Separate base primitives from tenant brand overrides; validate contrast and allowed values, no arbitrary tenant CSS/JS. City of Hope logo and palette require actual approved assets; do not invent exact hex values. Reuse components across shells: data table, filter bar, entity header, status display, history timeline, form field, confirmation dialog, scope selector, permission-aware action, empty/error state. Responsive sidebar/drawer, keyboard navigation, focus management, accessible labels and non-color status cues. [OPEN] WCAG target (recommend AA), mobile priorities, localization, Ghana phone/address formatting, time zone, dark mode, typography and actual brand assets.

## 8. Backend contracts and security review

The v0.3 baseline describes NestJS modular monolith, REST `/api/v1`, PostgreSQL/Prisma, tenant-scoped data, OpenAPI, JWT/refresh sessions, scoped permissions, audit/outbox. These are documentation claims, not verified implementation. Inspect actual code. The baseline proposes cursor pagination, stable error codes/problem details, tenant-derived access and developer-governed permission names. Confirm deviations rather than assume.

For every screen, map actual controller/use case, HTTP method/path, request DTO, response schema, pagination, error codes, permission, scope, lifecycle preconditions, audit behavior and test evidence. Mark implemented/partial/missing/conflicting. Do not invent endpoints or fill missing data with mocks presented as real. Example conceptual workspace view model (not a backend payload):

```json
{
  "organization": {"id": "example-org", "slug": "city-of-hope"},
  "workspace": {"kind": "unit", "unitId": "example-unit"},
  "capabilities": [{"key": "participants", "enabled": true, "actions": ["read"]}]
}
```

The actual API may expose different shapes or multiple endpoints. Derive UI adapters from real contracts. If a new aggregate endpoint is needed, propose it with rationale, security and tests; do not implement before approval.

Security requirements: default deny; backend checks principal, tenant, resource, action, scope and contextual policy on every protected operation. Never use slug, role label, client state or hidden buttons as proof. Prevent cross-tenant enumeration via search, counts, duplicate suggestions, error details and caches. Separate field visibility from record access. Verify delegation and platform privileges. Use safe session handling; no credentials in logs or persistent browser storage without approved design. Tenant-specific cache keys include tenant/resource/scope and account or authorization revision as appropriate; cancel in-flight requests, segregate/clear caches on switch/logout/revocation, reject stale responses and pending mutations. Review Next.js server caching and prefetch behavior to prevent cross-user data leaks. No optimistic updates for sensitive governance transitions unless explicitly safe.

UX error mapping to verify: 401 reauthentication, 403 permitted explanation without leakage, 404 inaccessible/not found, 409 stale/conflict with refresh/review, validation field errors, 429 retry guidance, network failure and safe idempotent retry. Never show raw SQL, tokens or stack traces. Distinguish unavailable capability from denied action only when safe to disclose.

## 9. Pilot scope and acceptance gates

[PROPOSED] Align to v0.3 first vertical slice: two isolated tenants; login/selection; person creation and membership; unit creation; participation; position/function definition; eligible assignment; scoped access; lifecycle/history; audit. Start with supported minimal UI rather than every target screen. Advanced approvals, finance, family, public registration, full workflow engine, self-service, hierarchy editing and advanced attendance are deferred in that baseline. Confirm actual backend progress and stakeholder priorities.

Acceptance scenarios: (1) two tenants cannot see each other's records even with known IDs; (2) same person retained across membership changes; (3) multiple unit participations independent; (4) positions/functions exist without assignees; (5) title alone grants no authority; (6) eligibility follows actual policy; (7) deactivation preserves history and revokes inappropriate access; (8) concurrent/retried actions do not duplicate active relationships; (9) audit/outbox behavior matches backend guarantees; (10) real API/UI contract tests pass. Add frontend checks for tenant switching with in-flight requests, stale permissions, direct URL denial, invitation mismatch, duplicate privacy, partial capture success, pending membership vs effective state, keyboard access and responsive layouts. No production release with unresolved critical isolation/auth issues.

## 10. Open decision register for repository review

| ID | Question | Evidence / expected recommendation |
|---|---|---|
| O-01 | Auth/session and custom domains | Auth controllers, cookies, JWT claims, CORS/CSRF, deployment; propose safe topology |
| O-02 | Identity/access/person linking | Schema, unique constraints, invitation services/tests; reconcile ADR-007/008 |
| O-03 | Capability/workspace configuration | Existing config and entitlement model; minimal supported resolver |
| O-04 | Delegation and scope | Permission catalogue, policies, negative tests; UI grantability model |
| O-05 | Home read model | Actual assignments/tasks/metrics; no invented workflow engine |
| O-06 | People capture and privacy | DTOs, fields, validation, consent, duplicate behavior; safe capture requirements |
| O-07 | Membership configuration (FE-ADR-014) | State machine, policy, history, migration/reporting; compare A/B/C |
| O-08 | Participation and assignment lifecycle | Eligibility, appointment authority, deactivation and General Council rules; stakeholder review |
| O-09 | Frontend integration architecture | Existing frontend/package files, API schema, session design; BFF vs direct, SSR boundaries |
| O-10 | Branding/design system | Actual assets, existing components, licensing, accessibility; token proposal |
| O-11 | Pilot release scope | Implemented vertical slice and tests; dependencies and staged delivery |
| O-12 | Platform control plane | Tenant provisioning/operator model, support isolation, billing/usage status; defer unsupported modules |
| O-13 | Navigation and route details | URL topology, reserved slugs, deep links, mobile, global search and notifications |
| O-14 | Data and lifecycle UX | Concurrency, idempotency, error shapes, audit projections, pagination, cache invalidation |

## 11. Agent deliverables and approval gate

Return a repository-grounded architecture review, not code: repository inventory with exact paths/symbols; ADR-by-ADR alignment matrix (aligned/partial/conflict/not implemented/unknown); screen-to-contract matrix; proposed routing/layout and feature boundaries; session/tenant isolation design; design system recommendation; prioritized pilot backlog with dependencies and acceptance criteria; open decision options with trade-offs and recommended verdict; proposed backend changes separated from frontend adapters. Cite tests and whether actually executed; distinguish evidence from inference. Flag security blockers and decisions requiring stakeholder approval. Do not edit source, generate scaffolding, install dependencies, run migrations, create records or modify backend contracts without explicit approval. Read-only inspection and safe existing checks only, subject to environment constraints. End with a concise decision agenda for the engineer.

## 12. Reference paths

Place this document and `FRONTEND-AGENT-STARTING-PROMPT.md` in a frontend documentation folder (suggested `frontend/docs/architecture/`; adapt to repository convention). Keep the PDF and backend baseline accessible; actual locations may differ. Relevant v0.3 archive paths relative to its root:

- `README.md`, `DECISIONS.md`, `GLOSSARY.md`, `SOURCE-EVIDENCE.md`
- `00-product-foundation/02-product-principles.md`, `03-configuration-philosophy.md`
- `01-organizational-domain-model/05-organizational-model.md`, `06-people-and-membership.md`, `07-organizational-participation.md`, `08-responsibility-structures.md`
- `03-product-requirements/14-mvp-scope-and-roadmap.md`, `15-discovery-register.md`
- `04-technical-architecture/frontend-architecture.md`, `architecture-overview.md`, `architecture-decisions.md`, `domain-boundaries.md`, `api-design-and-conventions.md`, `authorization-and-access-control.md`, `permission-catalogue.md`, `multi-tenancy-and-data-isolation.md`, `security-and-input-handling.md`, `search-and-caching.md`, `events-audit-and-outbox.md`, `testing-strategy.md`
- `05-architecture-validation/01-bounded-context-map.md`, `02-tenant-isolation-proof-plan.md`, `03-first-vertical-slice.md`, `06-readiness-checklist.md`, `07-risk-register.md`

These paths were verified in the v0.3 archive listing, not in the current repository. The agent must locate the latest equivalents and report missing references. Do not assume the archive represents the implemented backend.
