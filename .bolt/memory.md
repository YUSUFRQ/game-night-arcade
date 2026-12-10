# Project memory

## Product intent & audience

- "Arcade Den" — a browser game portal with multiple games: Hollow, Ascend, Dead Lot, The Drowned Caverns, Breach & Hold, Strike Zone, The Mentalist, Wordle.
- Two user tiers: guests and signed-in players (email/password sign-in now live; Google option exists but hidden); a MAX subscription tier exists.
- Monetization model: first-party promotion of the site's own games (no third-party ad networks).

## Brand personality & voice

- Friendly, gamer-oriented tone; in-game messaging encourages sign-in ("sign in with Google to reduce waiting" style prompts derived from wait values).
- Promo copy is short, punchy blurbs per game, paired with game icons and brand colors.

## Visual design & UX direction

- Games have distinct icons and color schemes, used in promo cards.
- Promo/interstitial card pattern: random game (never the one currently being played), icon, colors, blurb, "Play now" button; clicking optional — the wait always auto-ends.
- Established UX convention: wait-based gates before gameplay with a persistent, clear CTA.
- Games load at `/arcade-den/index.html`, embedded within the home page.

## Decisions, constraints & rationale

- Removed Adsterra ad scripts from arcade pages; replaced with self-hosted promo card (first-party ads promoting own games).
- Ad-wait timings: guests 10s, signed-in 5s; sign-in messaging auto-updates from these values. MAX earning flow unchanged: 30 cloud-verified ads/month, each 15s; server rejects ads counted faster.
- Build config: output folder pinned to `dist`; `.bolt/config.json` declares build command + output folder for Bolt hosting. Prerendering enabled (root and per-page) for home and sign-in.
- npm installs/builds require `--legacy-peer-deps` (persisted in project config; this setting can go missing and may need re-adding). Build succeeds, all 33 tests pass.
- Preview failures historically stem from missing `node_modules` or wrong output folder — not code bugs.
- **Migration to own database is complete.** View counts, likes/dislikes, per-game ad tally, saved game progress, and MAX membership (incl. 30-ad earning flow) all run on this project's database. Verified live DB accepts the page's exact calls; test data cleaned up. The old Lovable service is no longer touched.
- Supabase key gotcha: old publishable key was invalid on the new DB; the legacy anon key works.
- Sign-in is email/password (works with zero configuration). Google sign-in is built but hidden behind a switch — enabling it requires a one-time Google app registration only the user can do; user must request it.
- Caveat communicated to user: new DB starts counters at zero and old accounts/progress did not carry over. Old data was not deletable from this side; preserving numbers would require an export from the old project's dashboard.

## Open questions & assumptions

- Assumed the promo card can reuse game metadata (icon, colors, blurb) from a central collection source.
- Whether the user wants old counters/progress preserved via export from the old Lovable dashboard (they'd otherwise stay lost).
- Whether/when the user wants Google sign-in enabled (requires their Google app registration); email-only is fully viable otherwise.