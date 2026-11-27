# Agent entry — frontend design system review
Read these files (adapt paths to actual repository):
- frontend/docs/architecture/FRONTEND-ARCHITECTURE-DISCOVERY-v0.1.md
- frontend/docs/architecture/FRONTEND-AGENT-STARTING-PROMPT.md
- frontend/docs/design/FRONTEND-DESIGN-SYSTEM-v0.1.md
- frontend/docs/design/BRAND-AND-TOKENS-v0.1.md
- docs/references/City-of-Hope-Annotated-Screen-Guide.pdf

Act as senior frontend architect and design-system engineer. The stakeholder requests consistent shadcn/ui-based UI, ReUI registry patterns and selective external inspiration, with tenant-specific branding and distinct platform control plane. Treat DS-001–012 as design requirements; proposed token values and dimensions are reviewable defaults. Preserve FE-ADR-001–013 and leave 014 open. Inspect actual backend and frontend repository, dependency versions, auth, permissions, API schemas, tests and existing design conventions. Do not build or change code yet.

Return: (1) design requirement alignment matrix with file/line evidence; (2) component inventory mapping each pattern to existing, shadcn, ReUI or custom composition, registry provenance/license/version and dependency impact; (3) theme resolution and validated token mapping to actual Tailwind/shadcn setup, contrast report and brand config gap analysis; (4) responsive shell and screen specifications with loading/error/empty/permission states; (5) dashboard metric-to-real-endpoint matrix and chart decisions; (6) accessibility and visual regression test plan; (7) prioritized open decisions and phased implementation plan. Explicitly identify unsupported backend capabilities, no invented endpoints or permissions. Do not install registries or execute remote scripts before review. Recommend exact changes with tradeoffs; no silent overrides. Stop for stakeholder approval before implementation.
