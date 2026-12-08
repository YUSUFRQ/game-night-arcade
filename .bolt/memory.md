# Project memory

## Product intent & audience

- "Arcade Den" — a browser game portal (Vite + React) with multiple games: Hollow, Ascend, Dead Lot, The Drowned Caverns, Breach & Hold, Strike Zone, The Mentalist, Wordle.
- Two user tiers: guests and signed-in players (Google sign-in); a MAX subscription tier exists.
- Monetization model shifting from third-party ad networks to first-party promotion of the site's own games.

## Brand personality & voice

- Friendly, gamer-oriented tone; in-game messaging encourages sign-in ("sign in with Google to reduce waiting").
- Promo copy is short, punchy blurbs per game, paired with game icons and brand colors.

## Visual design & UX direction

- Games have distinct icons and color schemes, used in promo cards.
- Promo/interstitial card pattern: random game (never the one currently being played), icon, colors, blurb, "Play now" button; clicking optional — the wait always auto-ends.
- Existing UX convention: wait-based gates before gameplay with a persistent, clear CTA.

## Decisions, constraints & rationale

- Removed Adsterra third-party ad scripts (and its 32-char ad key) from arcade pages; replaced with self-hosted promo card — rationale: first-party ads promote own games.
- Ad-wait timings reduced: guests 30s → 10s; signed-in 15s → 5s. Sign-in messaging updates automatically from these values.
- MAX "watch ads for a month" earning flow untouched: 30 cloud-verified ads per month, each 15s long; server rejects ads counted faster. Longer 15s duration kept only for that flow.
- Environment constraint: `npm install` fails in sandbox and bun isn't available; test runner can't execute, so verification is done by manually checking test assertions against edited files.

## Open questions & assumptions

- Assumed the promo card can reuse game metadata (icon, colors, blurb) from a central collection source.
- Unverified: actual test suite and build haven't run in this environment — should be executed when deps install successfully.
- Whether users can earn MAX via the promo-card waits or only via the cloud-verified ad flow appears settled (only the latter counts).