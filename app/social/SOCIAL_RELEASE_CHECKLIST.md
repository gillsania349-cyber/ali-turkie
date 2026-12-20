# Social Release Checklist (Milestones 6-10)

## Scope Locked
- Social quality hardening and reliability closure.
- Analytics ingestion and feature flags added in milestone 9.
- Responsive and visual contracts from earlier milestones preserved.

## Completed
- Removed all social `no-explicit-any` lint violations in active code.
- Hardened social loader mapping in [server-loaders.ts](/c:/New%20folder/Gedikpascha/frontend/lib/social-media/server-loaders.ts):
  - typed notification normalization
  - typed condition normalization
  - removed unsafe cast-based field access
- Fixed unsafe timestamp cast in [messages page](/c:/New%20folder/Gedikpascha/frontend/app/social/messages/page.tsx).
- Fixed unsafe retail import cast in [import-retail page](/c:/New%20folder/Gedikpascha/frontend/app/social/products/import-retail/page.tsx).
- Removed stale unused legacy files:
  - [ProfileClient.tsx](/c:/New%20folder/Gedikpascha/frontend/app/social/profile/[username]/ProfileClient.tsx)
  - [ProductViewClient.tsx](/c:/New%20folder/Gedikpascha/frontend/app/social/product/[productId]/ProductViewClient.tsx)
- Added shared social image primitive:
  - [social-image.tsx](/c:/New%20folder/Gedikpascha/frontend/components/social-media/ui/social-image.tsx)
- Replaced social `<img>` usage in milestone-affected routes/components with `SocialImage`.
- Fixed reels hook dependency warnings in [ReelsClient.tsx](/c:/New%20folder/Gedikpascha/frontend/app/social/reels/ReelsClient.tsx).

## Validation Gates
- `npm run lint -- app/social lib/social lib/social-media` ✅
- `npm run build` ✅

## Notes
- Build logs include non-blocking environment noise (e.g., local fetch/category warnings) that do not fail build.

## Milestone 7 QA Gate (Production Readiness)
- Loader contract:
  - `SocialPageSeed` includes `status`, `message`, and `retryable`.
  - `400/404/5xx/network` paths resolve to non-crashing `empty/error` route states.
  - `401/403` behavior remains aligned with existing auth guard.
- Test automation:
  - `npm run test:social:unit` passes.
  - `npm run test:social:e2e` smoke passes.
  - `npm run test:social:ci` runs lint + build + social unit + social e2e smoke.
- Exchange hardening:
  - proposal accept path verified through UI smoke.
  - transaction progression actions (`mark shipped`, `confirm delivered`) verified.
  - owner manage actions visible in manager/listing views.
- Responsive audit:
  - key social routes pass no-horizontal-overflow check across charter matrix.
- Hygiene:
  - stale generated artifacts removed from social/frontend root where not runtime-required.

## Milestone 8 QA Gate (Performance + Accessibility)
- Scripts added and runnable:
  - `npm run test:social:a11y`
  - `npm run test:social:perf`
  - `npm run test:social:quality`
- A11y checks:
  - no critical route-level axe violations across required social routes.
  - keyboard navigation remains functional for tabbed/list-heavy pages.
- Performance checks:
  - route budgets validated for LCP/CLS/INP in smoke profile.
  - responsive no-overflow matrix remains stable.
- Rendering optimization:
  - heavy reel viewer payload moved to dynamic loading in messages flow.
  - long-list incremental rendering enabled for messages/notifications/exchange lists.

## Milestone 9 QA Gate (Observability + Flags)
- Endpoint contracts:
  - `GET /social/feature-flags`
  - `POST /social/analytics/events`
- Client instrumentation:
  - social API errors emit structured telemetry with correlation id.
  - exchange funnel actions emit telemetry events.
- Safety:
  - telemetry dispatch is non-blocking and failure-tolerant.
  - metadata is PII-scrubbed before persistence.
- Tests:
  - feature flag merge/default behavior covered in unit tests.
  - telemetry buffering/flush behavior covered in unit tests.

## Milestone 10 QA Gate (RC + Rollout)
- Release contracts in code:
  - `SocialReleaseChannel`
  - `SocialRolloutState`
  - `SocialOperationalSLO`
- Runbook available:
  - see `SOCIAL_RC_RUNBOOK.md`.
- Final quality gate:
  - `npm run test:social:quality`
  - `npm run test:social:e2e:full`
- Rollout protocol:
  - staged percentages: 10% -> 25% -> 50% -> 100%.
  - kill-switch path validated for exchange, reels, and messages.

## Milestone 11 QA Gate (Visual Parity Closure)
- Visual parity assets:
  - `SOCIAL_VISUAL_PARITY_MATRIX.md`
  - `SOCIAL_PARITY_EXCEPTIONS.json`
- Snapshot coverage:
  - `npm run test:social:visual`
  - audited routes at `360x800`, `768x1024`, `1280x800`, `1440x900`.
- Guardrails:
  - token-based typography and spacing parity verified.
  - no horizontal overflow on audited social surfaces.

## Milestone 12 QA Gate (Global Search + Saved Discovery)
- Endpoint contracts:
  - `GET /social/search/global`
  - `GET /social/search/saved`
  - `POST /social/search/saved`
  - `DELETE /social/search/saved/:id`
- UI surfaces:
  - `/social/search` with grouped results.
  - saved-search chips with apply/delete flows.
- Failure behavior:
  - section-level empty/error blocks without route crash.

## Milestone 13 QA Gate (Exchange Trust + Dispute Ops)
- Endpoint contracts:
  - `GET /social/exchange/disputes`
  - `GET /social/exchange/disputes/:id`
  - `POST /social/exchange/disputes/:id/messages`
  - `POST /social/exchange/disputes/:id/evidence`
  - `PATCH /social/exchange/disputes/:id`
- UI surfaces:
  - `/social/exchange/disputes` queue view.
  - `/social/exchange/disputes/[disputeId]` detail view with actions.
- Safety:
  - participant/support visibility rules enforced in service layer.
  - timeline updates and notification hooks included for dispute actions.

## Milestone 14 QA Gate (Scale + i18n + Handoff)
- New foundations:
  - i18n helpers in `lib/social-media/i18n.ts`
  - cache policy contracts in `lib/social-media/cache-policies.ts`
  - ownership map in `lib/social-media/ownership.ts`
  - handoff doc in `SOCIAL_HANDOFF_LOCK.md`
- Tests:
  - unit coverage for i18n, cache policy, and ownership contracts.
  - smoke coverage for search/dispute routes.
