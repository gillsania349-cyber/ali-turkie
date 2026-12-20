# Social Responsive Charter (Milestone 2)

This charter is mandatory for all remaining social milestones.

## Breakpoints

- `sm`: `640px`
- `md`: `768px`
- `lg`: `1024px`
- `xl`: `1280px`
- `2xl`: `1536px`

## Layout Rules

- Social pages must not create horizontal scrolling.
- Interactive controls must use touch-safe hit areas (`>= 44px`).
- Sticky social headers must respect safe areas (`env(safe-area-inset-top)`).
- Page content must use `social-route-shell` for consistent max width and gutters.
- Grids and cards must keep stable image ratios to reduce layout shift.

## Content Rules

- Use token-backed text and surface classes only inside social routes.
- Use `social-clamp-*` helpers for consistent truncation behavior.
- Use `social-product-thumb` and social image frames for product media.
- Use route-specific loading skeletons that mirror final page geometry.

## QA Checklist

- Validate mobile (`360/390`), tablet (`768/1024`), and desktop (`1280/1440/1920`) layouts.
- Confirm no overflow and no clipped sticky headers.
- Confirm Home and Explore skeletons visually match live layouts.
