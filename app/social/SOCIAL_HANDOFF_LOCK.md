# Social Handoff Lock (Milestone 14)

## Ownership
- `social-feed`: Home and Explore rendering, feed ranking adapters.
- `social-commerce`: Shop, Closet, Product Detail, and product workspace flows.
- `social-exchange`: Exchange marketplace, listing detail, proposals, transactions, disputes.
- `social-messaging`: Messages and realtime thread surfaces.
- `social-platform`: Notifications, profile, release and observability gates.

## Operational Targets
- Route error rate: <= 1%.
- API failure rate: <= 2%.
- Exchange action failure rate: <= 3%.
- P95 route latency: <= 1200 ms.

## Alerting
- Trigger alerts for sustained 5xx rate on `/social/*`.
- Trigger alerts for swap transition failures above threshold.
- Trigger alerts for no telemetry ingestion for 10 minutes in production.

## Runbook References
- Release checklist: `app/social/SOCIAL_RELEASE_CHECKLIST.md`
- RC runbook: `app/social/SOCIAL_RC_RUNBOOK.md`
- Responsive charter: `app/social/SOCIAL_RESPONSIVE_CHARTER.md`
- Visual parity matrix: `app/social/SOCIAL_VISUAL_PARITY_MATRIX.md`

## Legacy Cleanup Targets
- Remove non-token social route color classes.
- Remove any shared generic social loading imports from leaf routes.
- Remove old exchange fallback components after dispute surfaces stabilize.
