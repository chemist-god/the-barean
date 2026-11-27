# Registry provenance

Record of every component taken from a registry (DS-001). Reviewed 27 November 2026.

## Registries configured

`components.json`:

```json
"registries": { "@reui": "https://reui.io/r/styles/{style}/{name}.json" }
```

`{style}` resolves to `radix-nova`. Index: `https://reui.io/r/styles/radix-nova/registry.json` (2,038 items, fetched 27 Nov 2026). Item URL template verified by fetching `badge`, `data-grid`, `data-grid-table` and `c-data-grid-34`.

## Installed

| Item | Source | Version / date | Licence | Files | Changes after review |
|---|---|---|---|---|---|
| `@reui/badge` | `https://reui.io/r/styles/radix-nova/badge.json` | fetched 27 Nov 2026 | ReUI open-source items, MIT (keenthemes/reui) | `src/components/reui/badge.tsx` | Variants remapped to semantic status tokens (`success`/`warning`/`info`/`neutral`/`destructive` text + surface); removed `focus`/`invert`/`*-outline` variants and the ReUI `cssVars` (zinc/violet/emerald) it added to `globals.css`; sizes raised for legibility; `cn` import via `@/lib/utils` |
| shadcn `sidebar`, `sheet`, `dropdown-menu`, `avatar`, `breadcrumb`, `dialog`, `alert-dialog`, `tooltip`, `tabs`, `table`, `command`, `popover`, `select`, `sonner`, `scroll-area`, `textarea`, `checkbox`, `radio-group`, `switch`, `collapsible`, `kbd`, `spinner`, `empty` (+ `input-group`, `hooks/use-mobile`) | shadcn registry, style `radix-nova`, CLI `shadcn@4.23.0` | 27 Nov 2026 | MIT | `src/components/ui/*` | `button`: 40px default height, `hover:bg-primary-hover` instead of opacity, solid destructive and `destructive-outline`; `input`/`select`: 40px, card background; `sidebar`: sheet below 1024px (was 768), inset is a `div` so the shell owns `<main>`, mobile title/description; `command`: dialog title moved inside `DialogContent` (Radix labelling); `sonner`: follows the server-resolved `<html>` class instead of `next-themes` (dependency removed) |

Dependencies added by these items, pinned exactly: `cmdk@1.1.1`, `sonner@2.0.8`.

## Reviewed and not installed

| Item | Reason |
|---|---|
| `app-shell-1` … `app-shell-36` (ReUI blocks) | Paid: the registry answers `401 Authentication required … Provide your license key`. DS-001 forbids paid assets without approval. The shell (`src/components/shells/*`) is built from shadcn `sidebar` primitives following the layout in `docs/Ui-Inspirations` (icon rail + contextual sidebar + top bar with breadcrumb, centred ⌘K search). |
| `data-grid` and sub-items (`data-grid-table`, `-pagination`, `-scroll-area`, …), `c-data-grid-34` | `data-grid` is one ~430 KB item that pulls `@base-ui/react` (a competing primitive library; DS-001 forbids mixing), `@dnd-kit/*` and `@tanstack/react-virtual`; several files import a ReUI-site path (`@/app/(create)/components/icon-placeholder`) that does not exist outside reui.io. Server-side pagination pattern from `c-data-grid-34` was used as reference only. `src/components/patterns/data-table.tsx` is a small TanStack Table v9 wrapper over shadcn `table`. |
| `c-command-1` … `c-command-8` | Example blocks over shadcn `command`; the command palette (`src/components/shells/command-search.tsx`) composes `command` directly. |

## Other dependencies added (exact)

`@tanstack/react-table@9.3.1`, `react-hook-form@7.92.0`, `@hookform/resolvers@7.0.9`, `openapi-typescript@7.13.0` (dev).
