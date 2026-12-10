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
- Build config: output folder pinned to `dist` (earlier builds only used it in Bolt's environment, breaking preview runs); `.bolt/config.json` added declaring build command + output folder for Bolt hosting.
- Prerendering enabled (root-level and per-page) for home and sign-in pages, producing real static HTML (e.g. `dist/client/index.html`) as Bolt hosting expects.
- npm installs/builds require `--legacy-peer-deps` (persisted in project config; this setting can go missing and may need re-adding). With it, production build succeeds and all 33 tests pass.
- Preview failures historically had two causes: missing `node_modules` and wrong output folder — not code bugs.
- Arcade page itself is complete; declared done to the user. Remaining backend dependency: Google sign-in, saved game progress, view/like counts, and MAX membership still run on the old Lovable service (works fine as-is).
- Offered migration of that data/functionality to the new database; awaiting user decision. Constraint surfaced: Google sign-in migration requires a one-time Google app registration only the user can provide; fallback offered is email/password auth handled entirely by us.

## Open questions & assumptions

- Assumed the promo card can reuse game metadata (icon, colors, blurb) from a central collection source.
- Only the cloud-verified ad flow earns MAX time; promo-card waits do not count (appears settled).
- Unresolved: whether to migrate accounts/progress/counts/MAX off Lovable, and if so which auth (Google with user-provided registration, or email/password).