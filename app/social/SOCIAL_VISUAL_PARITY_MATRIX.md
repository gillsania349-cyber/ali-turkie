# Social Visual Parity Matrix (Milestone 11)

This matrix is the source of truth for social visual parity snapshots.

## Routes In Scope

- `/social`
- `/social/explore`
- `/social/shop`
- `/social/closet`
- `/social/product/product-owner-1`
- `/social/exchange`
- `/social/messages`
- `/social/profile/owner`

## Breakpoints

- `360x800` (mobile)
- `768x1024` (tablet)
- `1280x800` (desktop)
- `1440x900` (wide desktop)

## Sections Audited Per Route

- Home: top bar, stories rail, feed cards
- Explore: top bar, tabs/filter chips, discovery grid
- Shop/Closet: header + toolbar + filters + card grid
- Product: media + info stack + recommendation rail
- Exchange: tabs + card blocks + action controls
- Messages: thread list + active pane
- Profile: profile header + stats + content grid

## Snapshot Policy

- Snapshot files are generated from Playwright screenshot tests.
- Drift is allowed only when documented in `app/social/SOCIAL_PARITY_EXCEPTIONS.json`.
- Any undocumented visual drift is treated as a regression.
