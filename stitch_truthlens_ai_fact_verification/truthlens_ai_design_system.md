---
name: "TruthLens AI — News Desk & Document Reader"
description: "High-contrast dark-first verification workspace with news-desk clarity, document-reader precision, and semantic finding tokens."
---

## Overview

TruthLens AI is a live claim-verification tool built for a computer science expo at Hadaf College Timergara, Pakistan. The interface pairs the calm authority of a news desk with the precision of a legal or academic document reader: deep ink surfaces, crisp hairline borders, generous reading measure, and high-contrast cyan references that link a disputed phrase directly to its source passage.

- **Brand Personality:** Direct, calm, evidence-first, and unhurried. No hype, no decorative charts, no truth gauges, and no AI mascot tropes.
- **Target Audience:** Students, faculty, and expo judges verifying forwarded messages, headlines, and screenshots in under a minute on desktop and mobile.
- **Design Style:** Modern editorial utility — flat tonal layering with 1px hairline borders, 8–12px corners, and zero glassmorphism, blur, or purple gradients.

## Colors

The system defaults to deep ink (`#080D18`) with raised slate panels (`#111827`) and fine structural borders (`#293649`). Cyan (`#22D3EE`) is reserved strictly for primary actions, active tabs, and linked evidence highlights, paired with near-black (`#080D18`) text on cyan buttons. Finding verdicts use emerald, coral, amber, and slate paired with explicit icons and labels—never color alone.

```yaml
colors:
  supported: "#10B981"
  on-supported: "#052E16"
  supported-container: "#064E3B"
  on-supported-container: "#A7F3D0"
  contradicted: "#FB7185"
  on-contradicted: "#4C0519"
  contradicted-container: "#4C0519"
  on-contradicted-container: "#FECDD3"
  misleading: "#F59E0B"
  on-misleading: "#451A03"
  misleading-container: "#451A03"
  on-misleading-container: "#FDE68A"
  insufficient: "#94A3B8"
  on-insufficient: "#0F172A"
  insufficient-container: "#1E293B"
  on-insufficient-container: "#E2E8F0"
  dark:
    surface: "#080D18"
    on-surface: "#F8FAFC"
    surface-container: "#111827"
    on-surface-container: "#F8FAFC"
    surface-container-high: "#192234"
    on-surface-variant: "#AEBED0"
    outline: "#293649"
    outline-variant: "#1E293B"
    primary: "#22D3EE"
    on-primary: "#080D18"
    primary-container: "#0E3A4A"
    on-primary-container: "#A5F3FC"
  light:
    surface: "#F8FAFC"
    on-surface: "#0F172A"
    surface-container: "#FFFFFF"
    on-surface-container: "#0F172A"
    surface-container-high: "#F1F5F9"
    on-surface-variant: "#475569"
    outline: "#CBD5E1"
    outline-variant: "#E2E8F0"
    primary: "#0E7490"
    on-primary: "#FFFFFF"
    primary-container: "#ECFEFF"
    on-primary-container: "#155E75"
```

## Typography

Headings use **Space Grotesk** for geometric editorial clarity. Body copy, controls, and evidence passages use **Geist** at a minimum of 16px on desktop for effortless reading. Dates, timestamps, character counters, and citation indices use `tabular-nums`. Urdu claims and explanations use **Noto Sans Arabic** with `dir="rtl"`.

Icons use inline `<svg>` elements styled after thin 1.5px-stroke Lucide icons; do not load icon fonts or Material Symbols.

```yaml
typography:
  display-sm:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-sm-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Geist"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
  body-md:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-sm:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label-lg:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  urdu-lg:
    fontFamily: "Noto Sans Arabic"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 34px
  urdu-md:
    fontFamily: "Noto Sans Arabic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
```

## Layout & Spacing

Desktop uses a 12-column grid within a `1120px` max-width container (`1440 × 900` frame) with `24px` gutters. Focused task views like **Verify** center an `800px` work column inside the grid. Mobile (`390 × 844`) collapses to a single column with `16px` page padding and `44px` minimum touch targets. All spacing follows an `8px` base scale (with a `4px` micro-step).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal contrast (`#080D18` base to `#111827` raised panel) and `1px` solid borders (`#293649`). Avoid drop shadows, neon glow blobs, and backdrop blur. Active focus rings use a crisp `2px` cyan (`#22D3EE`) outline with `2px` offset for clear keyboard navigation.

## Shapes

All interactive controls, inputs, and panels use `8px` to `12px` corners—crisp and utilitarian without pill-heavy clutter. Inline citation badges `[1]` and status indicators use `6px–8px` corners rather than full pills.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are immediate and restrained, reinforcing document-reader precision. Highlighting a disputed phrase and focusing its matching source passage uses a `150ms` color/border transition. No pulsing dots, scanning lasers, or looping animations.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  passage-focus:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, factual, neutral, and plain-spoken.
- **Capitalisation:** Sentence case for headings, tabs, buttons, and status labels.
- **Terminology:** Use "Verify", "Quick scan", "Web check", "Finding", "Source excerpt", and "Demo · Fictional evidence". Never use "Truth score", "Fake news meter", or "AI confidence %".
- **Dates & Times:** Tabular format (`7 Jan 2027`, `8 January 2027`, `2 Jan 2027 · 11:42 PKT`). Always separate source publication date from check timestamp.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
