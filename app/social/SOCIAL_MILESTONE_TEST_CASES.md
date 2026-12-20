# Social Milestone Test Cases (M1-M14)

This file defines the test cases for all social milestones and maps them to the current automation suite.

## Test Commands

- `npm run lint -- app/social lib/social lib/social-media tests/social`
- `npm run build`
- `npm run test:social:unit`
- `npm run test:social:e2e`
- `npm run test:social:e2e:full`
- `npm run test:social:a11y`
- `npm run test:social:perf`
- `npm run test:social:visual`
- `npm run test:social:quality`

## Milestone 1 - Design Foundation Lock

- `M1-TC-01` Fonts: Jost is default social UI font and Cormorant Garamond is used only for allowed display/price roles.
- `M1-TC-02` Tokens: social surfaces/text/border/accent are sourced from social token variables, not ad-hoc colors.
- `M1-TC-03` Scope: social styles do not leak into non-social routes.
- `M1-TC-04` Primitives: shared social primitives render consistently for card/panel/chip/badge/input/select/textarea/button/thumb.
- `M1-TC-05` Foundation docs: design contract exists and is up to date.

## Milestone 2 - Home + Explore Redesign + Responsive Contract

- `M2-TC-01` Home renders nav, stories rail, composer, feed cards and side content per design contract.
- `M2-TC-02` Explore renders tabs, filters and discovery grid per design contract.
- `M2-TC-03` Loader resilience: failed upstream calls render fallback UI, not route crash.
- `M2-TC-04` Route skeletons: `/social` and `/social/explore` loading geometry matches final layout.
- `M2-TC-05` Responsive charter: no horizontal overflow at locked breakpoints.

## Milestone 3 - Shop, Closet, Product Detail

- `M3-TC-01` Shop/closet use shared commerce card contract with image/price/condition/seller metadata.
- `M3-TC-02` Filter/sort/view controls keep URL state and survive reload.
- `M3-TC-03` Product detail media + info layout is stable on mobile/tablet/desktop.
- `M3-TC-04` Recommendations rail on product detail remains single-row horizontal scroll.
- `M3-TC-05` Shop/closet/product loading states are route-specific and layout-matching.

## Milestone 4 - Exchange Flow Closure

- `M4-TC-01` Exchange marketplace lists cards with product preview data.
- `M4-TC-02` Listing detail route works and proposal visibility is correctly scoped by role.
- `M4-TC-03` Proposal actions (create/accept/decline/withdraw) follow permission rules.
- `M4-TC-04` Transaction state transitions render correctly in timeline/status blocks.
- `M4-TC-05` No private proposal leakage in public views.

## Milestone 5 - Remaining Social Surfaces Redesign

- `M5-TC-01` Profile/profile-edit pages match social primitives and keep existing behaviors.
- `M5-TC-02` Messages two-pane behavior works desktop and stacked mobile.
- `M5-TC-03` Notifications support generic + `swap_*` families.
- `M5-TC-04` Reels/create/products/cart/checkout routes use route-specific skeletons.
- `M5-TC-05` Non-auth upstream failures render local empty/error states, not route crashes.

## Milestone 6 - Exchange Quantities + Product Selection UX

- `M6-TC-01` Product picker loads exchangeable products with search support.
- `M6-TC-02` Infinite-scroll fetch appends results without duplicate rows.
- `M6-TC-03` Offered quantity selector enforces available stock bounds.
- `M6-TC-04` Selected product preview shows image/title/price/condition/available quantity.
- `M6-TC-05` Acceptance flow reserves offered quantities correctly.

## Milestone 7 - Production Readiness Lock

- `M7-TC-01` Unit coverage exists for social view-model mappers and fallback rules.
- `M7-TC-02` Route smoke confirms all social routes load without runtime crash.
- `M7-TC-03` Exchange lifecycle smoke validates listing -> proposal -> transaction progression.
- `M7-TC-04` A11y smoke has no critical axe violations on key social routes.
- `M7-TC-05` Perf smoke enforces LCP/CLS/INP thresholds on key social routes.

## Milestone 8 - Performance + Accessibility Lock

- `M8-TC-01` Long-list routes maintain smooth scroll under large datasets.
- `M8-TC-02` Heavy UI bundles are lazy-loaded and do not block first render.
- `M8-TC-03` Keyboard navigation works for tabs/dialogs/filters/chat controls.
- `M8-TC-04` Reduced-motion preference is respected for animations.
- `M8-TC-05` Focus visibility and contrast meet accessibility expectations.

## Milestone 9 - Observability + Feature Flags + Funnel Reliability

- `M9-TC-01` Analytics event schema validation rejects malformed events.
- `M9-TC-02` Event batching retries failed dispatch without blocking UI.
- `M9-TC-03` Flag resolution fallback is deterministic when flag backend fails.
- `M9-TC-04` Exchange funnel emits all expected lifecycle events.
- `M9-TC-05` Telemetry payloads are PII-safe and include route/action/status context.

## Milestone 10 - Release Candidate + Progressive Rollout

- `M10-TC-01` Full social quality gate passes before rollout.
- `M10-TC-02` Cohort rollout gates (10/25/50/100) can be toggled safely.
- `M10-TC-03` Kill-switch flag disables high-risk surfaces quickly.
- `M10-TC-04` Monitoring alerts trigger on route/API error spikes.
- `M10-TC-05` Hypercare checklist shows no unresolved P0/P1 incidents.

## Milestone 11 - Visual Parity Closure + Guardrails

- `M11-TC-01` Screenshot baselines exist for parity routes at mobile/tablet/desktop/wide.
- `M11-TC-02` Undocumented visual drift fails parity validation.
- `M11-TC-03` Typography usage follows allowed serif/sans role mapping.
- `M11-TC-04` Skeleton-to-content geometry remains stable (low CLS transitions).
- `M11-TC-05` Parity exceptions are documented in the exceptions manifest.

## Milestone 12 - Global Social Search + Saved Discovery

- `M12-TC-01` Global search returns grouped results (users/posts/reels/products/exchange).
- `M12-TC-02` Pagination/cursor behavior is stable and deterministic.
- `M12-TC-03` Saved and recent searches persist and restore correctly.
- `M12-TC-04` Partial backend failures render section-level errors only.
- `M12-TC-05` Search deep links open expected route and preserve query state.

## Milestone 13 - Exchange Trust + Dispute Operations

- `M13-TC-01` Dispute lifecycle supports open/message/evidence/resolve paths.
- `M13-TC-02` Dispute visibility is role-scoped (owner/proposer/support only).
- `M13-TC-03` SLA timers/reminders trigger and render deterministically.
- `M13-TC-04` Timeline records every dispute and moderator transition.
- `M13-TC-05` Existing non-dispute exchange happy path remains stable.

## Milestone 14 - Scale + i18n + Handoff Lock

- `M14-TC-01` Locale-aware strings, dates and currency format correctly.
- `M14-TC-02` Read-path caching improves latency without stale/incorrect data after writes.
- `M14-TC-03` Retry/backoff on non-blocking services does not degrade UX.
- `M14-TC-04` Ownership map/runbooks/SLO dashboards are complete and current.
- `M14-TC-05` Legacy social code deprecation plan is documented and actionable.

## Current Automation Mapping

- Unit contracts: `tests/social/unit/*`
- Route and resilience smoke: `tests/social/e2e/social-route-smoke.spec.ts`
- Exchange lifecycle smoke: `tests/social/e2e/exchange-lifecycle-smoke.spec.ts`
- Search/disputes smoke: `tests/social/e2e/social-search-disputes.spec.ts`
- Accessibility: `tests/social/e2e/social-a11y.spec.ts`
- Performance budgets: `tests/social/e2e/social-performance.spec.ts`
- Visual parity constraints: `tests/social/e2e/social-visual-parity.spec.ts`
