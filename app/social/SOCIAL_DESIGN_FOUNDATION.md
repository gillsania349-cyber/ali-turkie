# Social Design Foundation (Milestone 1)

This document is the locked style contract for the social section.

## 1) Tokens (Source of Truth)

Primary palette (from client reference HTML):

| Token | Value | Use |
| --- | --- | --- |
| `--social-bg` | `#fafaf8` | Route background |
| `--social-surface` | `#ffffff` | Cards, panels, nav surfaces |
| `--social-surface-2` | `#f5f5f2` | Inputs, muted blocks |
| `--social-surface-3` | `#eeede9` | Secondary accents |
| `--social-text` | `#1f1f1b` | Primary text |
| `--social-muted` | `#726f65` | Supporting text |
| `--social-border` | `#e2ddd2` | Standard borders |
| `--social-border-strong` | `#d2cbc0` | Strong borders |
| `--social-accent` | `#e8391a` | Main action/accent |
| `--social-accent-hover` | `#cf3418` | Accent hover |
| `--social-success` | `#1a7a4a` | Success state |
| `--social-amber` | `#c87a1a` | Warning state |
| `--social-swap-blue` | `#2563eb` | Exchange info state |

Scale tokens:

- Spacing: `--social-space-1` to `--social-space-6`
- Radius: `--social-radius-xs` to `--social-radius-xl`, plus `--social-radius-pill`
- Shadow: `--social-shadow-xs`, `--social-shadow-sm`, `--social-shadow-md`

## 2) Typography Roles

- Sans UI/body font: `Jost` via `--font-social-sans`
- Serif display/price font: `Cormorant Garamond` via `--font-social-serif`
- Fallback: `Inter`

Role classes:

- `social-type-display`: major hero/headline
- `social-type-section`: section titles
- `social-type-body`: body and default copy
- `social-type-label`: uppercase labels
- `social-type-micro`: micro labels/badges
- `social-type-price`: prices and highlighted value typography
- `social-type-badge`: badge text

## 3) Primitive Contract

Use these primitives/classes for consistency:

- Surfaces: `social-shell-surface`, `social-card`, `social-panel`, `social-toolbar`, `social-kpi`
- Controls: `social-btn` (+ `social-btn-solid`, `social-btn-outline`, `social-btn-ghost`), `social-input`, `social-select`, `social-textarea`
- Small UI: `social-chip`, `social-badge`, `social-tab`, `social-tab-active`
- Product preview: `social-product-thumb`, `social-product-thumb-empty`, `social-price-meta`
- Navigation: `social-nav-link`, `social-nav-link-active`, `social-mobile-nav-link`, `social-mobile-nav-link-active`

## 4) Do / Don't

Do:

- Build new social UI using the token + primitive contract above.
- Keep social styling route-scoped under `.social-theme`.
- Use serif only for display/section/price roles.

Don't:

- Hardcode colors or ad-hoc radii in social components when a token exists.
- Reintroduce duplicate social theme definitions in `globals.css`.
- Use serif font for body copy, forms, or nav controls.

## 5) Responsive Baseline

- Social responsive rules are locked in [`SOCIAL_RESPONSIVE_CHARTER.md`](./SOCIAL_RESPONSIVE_CHARTER.md).
- All social pages and future milestones must follow that breakpoint and layout contract.
