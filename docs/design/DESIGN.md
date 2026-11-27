---
name: Sanctuary Modern
colors:
  surface: '#f6faff'
  surface-dim: '#c7ddf0'
  surface-bright: '#f6faff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#ebf5ff'
  surface-container: '#e0f0ff'
  surface-container-high: '#d5ebff'
  surface-container-highest: '#cfe5f9'
  on-surface: '#061e2c'
  on-surface-variant: '#3f484d'
  inverse-surface: '#1e3342'
  inverse-on-surface: '#e5f2ff'
  outline: '#6f787d'
  outline-variant: '#bfc8cd'
  surface-tint: '#006783'
  primary: '#006480'
  on-primary: '#ffffff'
  primary-container: '#2a7d9b'
  on-primary-container: '#fbfdff'
  inverse-primary: '#85d0f1'
  secondary: '#315f9a'
  on-secondary: '#ffffff'
  secondary-container: '#92bdfe'
  on-secondary-container: '#184c85'
  tertiary: '#6e5e00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c5aa08'
  on-tertiary-container: '#4a3f00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#bce9ff'
  primary-fixed-dim: '#85d0f1'
  on-primary-fixed: '#001f29'
  on-primary-fixed-variant: '#004d63'
  secondary-fixed: '#d4e3ff'
  secondary-fixed-dim: '#a5c8ff'
  on-secondary-fixed: '#001c3a'
  on-secondary-fixed-variant: '#114780'
  tertiary-fixed: '#ffe254'
  tertiary-fixed-dim: '#e2c630'
  on-tertiary-fixed: '#211b00'
  on-tertiary-fixed-variant: '#534600'
  background: '#f6faff'
  on-background: '#061e2c'
  surface-variant: '#cfe5f9'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 30px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 17px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: 0em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.005em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.025em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  margin-sm: 0.75rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.875rem
  space-lg: 1.25rem
  space-xl: 1.75rem
---

## Brand & Style

The design system is crafted for pastoral staff, ministry leads, and congregational administrators who require calm clarity, high trust, and swift mobile task completion. It balances the solemn dignity of faith stewardship with modern, friendly accessibility.

The aesthetic blends **Soft Minimalist Surface Architecture** with **Tactile Oceanic Tones**:
- Crisp, floating white containers rest upon a cool, powder blue-grey tinted canvas to relieve visual strain during extended administrative sessions.
- Accents deploy luminous aquatic teal gradients, evoking hope, renewal, and forward momentum.
- High-contrast charcoal navy grounding provides authoritative legibility without the harshness of pure black.
- Touch targets are generous, gentle, and tactile, relying on soft radii (14px) and organic pill counters.

## Colors

The palette is engineered specifically for clean separation between structural surfaces, critical data accents, and pastoral workflows.

### Primary Gradient & Accent Surfaces
- **Teal Primary Range**: `#3E8DAB` to `#6DB2CD`. Used for interactive states, primary calls-to-action, floating action buttons (FAB), active tab highlights, and linear progress indicators. Linear gradient direction is consistently 135° (top-left to bottom-right).
- **Deep Navy Base**: `#0E467F`. Anchors critical high-impact surfaces: executive giving cards, metric banner backgrounds, and prominent header chips.

### Surface Hierarchy
- **Canvas Base**: `#BCD3DD`. Soft powder blue-grey ambient backdrop providing natural separation for elevated cards without heavy outlines.
- **Card Surface**: `#FFFFFF`. Pure white for structured operational containers, item lists, and bottom sheets.
- **Sub-surface / Action Tiles**: `#E4EDF1`. Soft cool wash applied to icon backgrounds, search wells, and quick-action module tiles.

### Semantic & Status
- **Success / Active**: `#219021` for confirmed status text and icons; `#81E081` for active attendance and online status indicator rings and dots.
- **Amber / Giving**: `#D9BD26`. Designated for tithes, stewardship targets, pending review tags, and pledge notifications.
- **Danger / Urgent**: `#FF4848`. Reserved for attendance lapses, critical member flags, removal states, and payment failures.
- **Muted Neutral**: `#929292`. Used exclusively for disabled elements, inactive track paths, and placeholder iconography.

### Text & Content Tone
- **Primary Text**: `#1C274C`. Deep charcoal navy ensuring WCAG AAA legibility against white and `#E4EDF1`.
- **Secondary Text**: `#5C7182`. Balanced slate for metadata, datestamps, and contextual role descriptions.

## Typography

The type scale utilizes **Plus Jakarta Sans** for its warm, geometric precision and gentle optical roundness, creating a welcoming pastoral tone without sacrificing numerical clarity for accounting screens.

### Application Rules
- **Display & Large Headlines (24–28px)**: Reserved for top-level dashboard metrics, total tithes collected, and screen hero headings.
- **Section Headers (17–20px)**: Anchors card groups, upcoming service schedules, and member group categorizations. Always paired with `#1C274C`.
- **Primary Body (13–15px)**: Medium weights (`500`) are used for member names, transaction titles, and primary cell content to preserve clarity against ambient light. Standard body uses regular (`400`) at `14px`.
- **Captions & Meta Tags (11–12px)**: Uppercase transformation is permitted only on `label-sm` when used inside pill badges and status markers, tracked at `+0.025em` for instant parsing.

## Layout & Spacing

Designed strictly for mobile portrait viewport boundaries (375px to 430px wide, covering standard to max-sized iOS and Android handhelds).

### Layout System
- **Grid Architecture**: Single-column fluid stacked layout constrained to standard horizontal margins of `16px` (`margin: 1rem`). On smaller widths (<= 375px), outer margins compress to `12px` (`margin-sm: 0.75rem`).
- **Vertical Flow Rhythm**: Section-to-section gap uses `space-lg` (20px). Intra-card element grouping follows `space-md` (14px). Micro-spacing between labels and their companion values uses `space-xs` (4px).
- **Safe Area Bottom Accommodations**: All scrollable canvases enforce an end-of-list bottom padding of `96px` to ensure zero collision with the floating action button and fixed tab navigation.
- **Horizontal Segmented Carousels**: Pill navigation tracks and quick-filter rows break out of the 16px screen margin using negative bleed with `16px` matching edge padding, allowing frictionless edge-to-edge fingertip scrolling.

## Elevation & Depth

Visual separation relies on soft ambient shadow casting, avoiding rigid borders that fragment the fluid mobile experience.

### Layer Hierarchy
1. **Canvas Tier (0dp)**: Background `#BCD3DD`. Pure flat substrate.
2. **Sub-surface Insets (0dp flat)**: Module tiles, quick actions, and search input bars rest directly inside cards or the background using `#E4EDF1` with no shadow.
3. **Card & Sheet Elevation (Level 1)**: Pure white (`#FFFFFF`) surfaces float over the canvas with an extra-diffused, cool-tinted drop shadow:
   `box-shadow: 0 4px 16px -2px rgba(28, 39, 76, 0.07), 0 2px 6px -1px rgba(28, 39, 76, 0.04);`
4. **Hero & Stat Containers (Level 2)**: Deep Navy cards (`#0E467F`) utilize directional light:
   `box-shadow: 0 8px 24px -4px rgba(14, 70, 127, 0.22);`
5. **Interactive Controls & FAB (Level 3)**: Teal gradient Floating Action Button and active dialogs:
   `box-shadow: 0 8px 20px -3px rgba(62, 141, 171, 0.38);`
6. **Bottom Navigation Dock**: Pinned baseline sheet with upward soft diffusion:
   `box-shadow: 0 -4px 20px rgba(28, 39, 76, 0.05);`

## Shapes

The interface embraces a unified `14px` border radius across core cards and interactive modular surfaces, striking the ideal equilibrium between contemporary mobile curves and tabular layout efficiency.

### Corner Radius Standards
- **Primary Content Cards & Dialogs**: `14px` (`border-radius: 0.875rem` / `rounded-2xl`).
- **Inner Module Tiles & Input Wells**: `10px` to `12px` to nest concentrically inside the 14px outer containers.
- **Interactive Badges, Filter Chips & FAB**: Pure Pill (`border-radius: 9999px`).
- **Bottom Navigation Bar**: Top-left and top-right radiused at `20px`; bottom edges follow system hardware bounds.
- **Status Indicator Dots**: Circular `50%` radius (`8px` to `10px` outer diameter).

## Components

### Buttons & Interactive Triggers
- **Primary FAB (Floating Action Button)**: Circular 56×56px or pill-expanded (52px height) coated in 135° gradient (`#3E8DAB` to `#6DB2CD`), containing white icon/text with Level 3 teal glow. Positioned fixed at bottom-right, 24px above the tab bar.
- **Primary Card Buttons**: Full-width or inline, 44px height, 12px border radius, utilizing the primary teal gradient with white text (`label-md`, bold).
- **Secondary Actions**: Surface color `#E4EDF1` with `#1C274C` text and 0px border. Active touch state shifts to `#BCD3DD`.

### Navigation
- **Bottom Tab Bar**: Fixed 64px height bar (excluding mobile home indicator inset) in `#FFFFFF`. Contains 5 slots: Dashboard, Members, Events, Finance, More. Inactive icons/labels display `#5C7182`; active state highlights via primary teal (`#3E8DAB`) icon with a subtle 4px dot below the label.
- **Horizontal Segmented Nav**: Horizontally scrollable row of pill-shaped chips (32px height). Inactive pills have white `#FFFFFF` or translucent backgrounds with `#5C7182` text. Active pill uses the `#3E8DAB` to `#6DB2CD` gradient with crisp white text.

### Member & Event Lists
- **List Items**: Structured inside white 14px cards. Each row contains an avatar/module tile (44×44px, `#E4EDF1` base), stacked primary and secondary label, trailing value or chevron, and a prominent 8px status dot:
  - *Active / Present*: `#81E081` with subtle `#219021` inner core.
  - *Follow-up / Inactive*: `#FF4848`.
  - *Assigned / Pending*: `#D9BD26`.

### Inputs & Search Bars
- **Search Wells**: 44px height container with background `#E4EDF1`, text `#1C274C`, and placeholder `#5C7182`. Internal leading search icon with trailing filter adjustment icon button styled in deep navy `#0E467F`.
- **Form Fields**: Clean white `#FFFFFF` surface with subtle border `1px solid #BCD3DD`. Focus states transition border to `#3E8DAB` with zero aggressive ring outline.

### Finance & Metric Cards
- **Deep Navy Banner Cards**: Elevated container `#0E467F` featuring white titles, amber `#D9BD26` metrics for giving targets, and semi-transparent teal chip accessories (`rgba(109, 178, 205, 0.2)`).