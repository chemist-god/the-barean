# Frontend architecture lock

**Version:** 0.2 · 27 November 2026
**Status:** Locked for build round 1 (Phases 1–4). Sponsor approved every decision below on 27 November 2026.
**Amends:** `FRONTEND-ARCHITECTURE-LOCK-v0.1.md`. Everything in v0.1 stays in force unless this file changes it. Stakeholder policy items in v0.1 §4 stay open.

## 1. What changed from v0.1

| v0.1 | v0.2 |
|---|---|
| §12 dropped the audit browser | Organization audit log is in build round 1 (Phase 4) |
| §12 dropped the platform control plane | Platform console is Phase 5 (build round 2). Route `/platform` stays reserved until then |
| No roles | Role **presets**: code-owned permission bundles (§4) |
| Light mode only implied | Light **and** dark mode, per tenant theme (§6) |
| Geist font | Font is a per-tenant theme setting; City of Hope uses Plus Jakarta Sans (§6) |
| Top-bar navigation | Icon rail + contextual sidebar + top bar (§5) |

## 2. Build rounds

| Phase | Scope | Round |
|---|---|---|
| 1 Foundation | Security hardening, folder structure, tokens and themes, shells, auth screens, typed API client | 1 |
| 2 People & membership | Directory, capture, profile, membership actions/history, pending queue, dashboard counts | 1 |
| 3 Units & responsibilities | Unit tree, unit workspace for organization-wide administrators, positions, functions, assignments | 1 |
| 4 Administration & audit | Access, invitations, grants, role presets, organization audit log | 1 |
| 5 Platform console | Platform operator identity, provisioning, cross-tenant audit, tenant font/brand configuration; billing and usage shown as "not available" | 2 |

## 3. Actors and gates

Three enforcement layers, in order of authority: the API (`Authorization.require` on every business route), the Next.js server (session, organization match, platform/tenant separation), and navigation (presentation only).

| Actor | Sign-in | Access comes from |
|---|---|---|
| Platform super administrator (Phase 5) | `/platform/login`, separate cookie and token audience | Platform operator record |
| Organization administrator | `/o/[orgSlug]/login` | Organization-wide grants, normally the Organization administrator preset |
| Staff | Same | Partial grants |
| Unit leader | Same | Unit-scoped grants; Home only until the unit-scoped participant read (FB-5) exists |
| Account without grants | Same | Nothing; Home empty state |

- The platform super administrator **does not read tenant people records**. They see organization status, health and audit. Audit records contain identifiers and states only (V04-ADR-027).
- Nobody grants themselves anything, or grants an action they do not hold.
- A 403 never reveals whether a record exists.

## 4. Role presets

A preset is a named bundle of catalogue actions, owned by code. Applying one creates ordinary grants in one transaction, subject to the existing anti-escalation rules. Authorization still reads grants only; a preset name never authorizes anything. Tenants cannot define presets in this round.

| Preset | Intent |
|---|---|
| Organization administrator | Every organization action |
| Membership officer | People read/create and the membership lifecycle |
| People clerk | People read/create |
| Auditor | Read-only: people, membership, units, participation, responsibilities, access, audit |

Exact action lists are fixed in the backend catalogue and documented in its ADR.

## 5. Shell

- **Icon rail** (far left): switches workspace — Operations, Administration (and Platform, Phase 5, in its own shell). An item shows only when the caller holds at least one action it needs.
- **Contextual sidebar**: sections of the current workspace, grouped, 248px expanded, 64px collapsed, sheet on mobile.
- **Top bar**: breadcrumb and page title, ⌘K search, theme toggle, account menu.
- **City of Hope home**: hero banner using the tenant login image, summary cards overlapping its lower edge, then responsibilities and workspace shortcuts.
- Inspiration: ReUI app-shell blocks (radix-nova registry) and `docs/Ui-Inspirations/`.

## 6. Theme

- `<html data-tenant="city-of-hope" class="light|dark">`, resolved on the server before first paint. The platform shell uses `data-tenant="platform"` and never inherits tenant tokens.
- Each tenant theme defines light **and** dark token sets plus a font preset. Mode preference is per viewer and does not change the tenant identity.
- Font presets are code-owned and loaded with `next/font` (self-hosted, no runtime fetch). Tenant selection of a preset becomes platform-console configuration in Phase 5.
- City of Hope: primary `#206E8C`, navy `#1C274C`, secondary `#0E467F`, powder `#BCD3DD` for brand surfaces, content canvas `#F4F8FA`, white cards, 12px card radius, gold `#F2B05E` as a small accent only (never text). No gradients. Status colours from `BRAND-AND-TOKENS-v0.1.md`.
- `DESIGN.md` (Sanctuary Modern) supplies the look. Its gradients, floating action button, bottom tab bar and removed focus ring are not adopted (DS-002, DS-009, DS-011).
- WCAG 2.2 AA. Checked widths: 320, 375, 768, 1024, 1440, 1920.

## 7. Audit

- Recorded: every write, sign-in success and failure, sign-out, session revocation and refresh replay, invitation acceptance, authorization denials, and (Phase 5) every platform operator action including viewing tenant audit.
- Not recorded: reads of personal data.
- Retention: 120 days maximum, then purged by an operator job. The audit view filters by period: 7, 14, 30, 60, 90 or 120 days.
- Organization administrators see their own organization only (`audit.read`). Cross-tenant audit is Phase 5.

## 8. Search and tables

- Search is server-scoped and cancels stale requests; the client debounces about 250 ms and caches results per organization and session in TanStack Query.
- Tables use TanStack Table with cursor paging where the API pages.
- No tenant payload in `localStorage`, `sessionStorage` or any shared server cache. The query cache is discarded on sign-out, tenant switch and `SESSION_INACTIVE`.

## 9. Assets

```text
public/brand/platform/                       logo.svg · logo-dark.svg · mark.svg
public/brand/tenants/city-of-hope/logo/      logo.svg (wanted) · logo.png / logo.webp (196×178, interim)
public/brand/tenants/city-of-hope/login/     hero-desktop.webp (1280×556, interim; usage rights confirmed by sponsor)
public/brand/tenants/city-of-hope/icons/     favicon.ico · icon-192.png · icon-512.png · apple-touch-icon.png
public/brand/tenants/city-of-hope/social/    og-image.png (1200×630)
public/illustrations/empty-states/
```

Lowercase, hyphenated file names. Tenant assets are referenced only through the tenant brand registry (`src/config/tenants.ts`), never by path in feature code.
