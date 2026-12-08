# Project memory

## Product intent & audience

- "Arcade Den" — a browser game portal with multiple games: Hollow, Ascend, Dead Lot, The Drowned Caverns, Breach & Hold, Strike Zone, The Mentalist, Wordle.
- Two user tiers: guests and signed-in players (Google sign-in); a MAX subscription tier exists.
- Monetization model shifted from third-party ad networks to first-party promotion of the site's own games.

## Brand personality & voice

- Friendly, gamer-oriented tone; in-game messaging encourages sign-in ("sign in with Google to reduce waiting").
- Promo copy is short, punchy blurbs per game, paired with game icons and brand colors.

## Visual design & UX direction

- Games have distinct icons and color schemes, used in promo cards.
- Promo/interstitial card pattern: random game (never the one currently being played), icon, colors, blurb, "Play now" button; clicking optional — the wait always auto-ends.
- Existing UX convention: wait-based gates before gameplay with a persistent, clear CTA.
- Games load at `/arcade-den/index.html`, embedded within the home page.

## Decisions, constraints & rationale

- Removed Adsterra third-party ad scripts (and its 32-char ad key) from arcade pages; replaced with self-hosted promo card — rationale: first-party ads promote own games.
- Ad-wait timings reduced: guests 30s → 10s; signed-in 15s → 5s. Sign-in messaging updates automatically from these values.
- MAX "watch ads for a month" earning flow untouched: 30 cloud-verified ads per month, each 15s long; server rejects ads counted faster. Longer 15s duration kept only for that flow.
- Environment/dependency: npm peer-dep resolution crashes on this project's tree; installs and builds must use `--legacy-peer-deps` (persisted in a project config file so Bolt's build installs work automatically). With that, the production build succeeds and writes to `dist` as the preview expects. Full test suite (33 tests) passes.
- An earlier preview-build failure ("did not write to dist") was caused by missing `node_modules`, not a code or output-path problem.

## Open questions & assumptions

- Assumed the promo card can reuse game metadata (icon, colors, blurb) from a central collection source.
- Only the cloud-verified ad flow earns MAX time; promo-card waits do not count (appears settled).