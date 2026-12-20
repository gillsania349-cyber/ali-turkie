# Social RC Runbook (Milestone 10)

## 1) RC Freeze
- Branch cut: `release/social-rc`.
- Freeze rule: bug-fix only, no scope additions.
- Required gates before rollout:
  - `npm run test:social:quality`
  - `npm run test:social:e2e:full`

## 2) Rollout Sequence
- Stage 1: 10% traffic, monitor 30 minutes.
- Stage 2: 25% traffic, monitor 60 minutes.
- Stage 3: 50% traffic, monitor 2 hours.
- Stage 4: 100% traffic, start 48-hour hypercare.

## 3) Kill-Switch Playbook
- Flags:
  - `NEXT_PUBLIC_SOCIAL_KILL_EXCHANGE`
  - `NEXT_PUBLIC_SOCIAL_KILL_REELS`
  - `NEXT_PUBLIC_SOCIAL_KILL_MESSAGES`
- Trigger condition:
  - route error rate > SLO, or exchange action failures spike, or p95 latency breach.
- Action:
  - enable targeted kill-switch.
  - verify fallback route loads and no runtime crash.
  - communicate in incident channel with timestamp and scope.

## 4) Monitoring Targets
- Route error rate
- API failure rate
- Exchange action failure rate
- p95 latency
- Synthetic route checks for:
  - `/social`
  - `/social/explore`
  - `/social/shop`
  - `/social/exchange`
  - `/social/messages`

## 5) Hypercare Exit
- No unresolved P0/P1 for 48 hours.
- Metrics under SLO for full window.
- Final release signoff posted with:
  - rollout timeline
  - incidents summary
  - known low-severity follow-ups

