<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project structure
- Keep the GitHub Pages experience as self-contained HTML sources in `public/arcade-den`; the TanStack index embeds it so the preview matches downloadable files without requiring a server on GitHub.
- Preserve uploaded games' code and storage keys when adding them to the catalogue so existing gameplay and saves are unchanged.
- `.github/workflows/pages.yml` publishes `public/arcade-den` to GitHub Pages on every push to the synced branch; keep that folder self-contained with relative links, because it is served as the site root there.
- Views and likes live in the project's Supabase database (`game_stats`, `game_votes`), reached only through the `record_game_view` and `cast_game_vote` functions called from `public/arcade-den/index.html`; every new game needs a migration inserting its id into `game_stats`, because unknown ids are not counted.

- Game tiles show the user's picture when `thumb` names a file in `public/arcade-den/thumbs/`, otherwise the game's `icon` emoji on a gradient of its `colors`; never generate cover artwork, because the user supplies every picture. An optional `video` Vimeo link (`https://vimeo.com/<id>/<hash>` for unlisted videos) plays on the tile on hover.
- The per-game ad count lives in `game_stats.ads`, written only through `record_game_ads` from `index.html`; it is the page's own tally used for paying game authors, so keep the detection in one place.
- The only ad is the full-screen one in `index.html` (`showGate`), loaded through `public/arcade-den/ad.html`, a self-hosted promo card (no third-party ad networks — Adsterra is banned here) that advertises another game from the catalogue, skipping the one being played (`?x=<game id>`); timings live in `AD_TIMING`; it removes itself when the wait ends, refreshing the promo meanwhile, and must never require pressing the promo.
- Arcade Den MAX membership is decided only by `hasMax()` in `index.html`, which every ad path checks; it reads the signed-in account from `my_account` (table `max_members`, optional `expires_at`), never device storage, because anything on the device can be faked.
- Sign-in runs on this site's `/auth` route (Supabase email/password, plus Google once its provider registration is configured), which hands the session back in the URL hash to an address allowed by `src/lib/auth-return.ts`; `index.html` keeps and refreshes that session with plain fetch calls, because the GitHub Pages copy cannot load the app's auth code.
- MAX earned with ads is counted only by the `max_ad_progress` database function (30 ads, 14 seconds apart, 30 days); keep `MAX_ADS` in `index.html` in step with it, because the page's own count is not trusted.
- Game saves sync by copying the browser's saved game entries into `game_saves` per account from `index.html`; never copy entries matched by `notSave`, because they hold sessions and device ids.
