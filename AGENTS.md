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
- Views and likes live in Lovable Cloud (`game_stats`, `game_votes`), reached only through the `record_game_view` and `cast_game_vote` functions called from `public/arcade-den/index.html`; every new game needs a migration inserting its id into `game_stats`, because unknown ids are not counted.

- Game tiles show the user's picture when `thumb` names a file in `public/arcade-den/thumbs/`, otherwise the game's `icon` emoji on a gradient of its `colors`; never generate cover artwork, because the user supplies every picture. An optional `video` Vimeo link (`https://vimeo.com/<id>/<hash>` for unlisted videos) plays on the tile on hover.
- The per-game ad count lives in `game_stats.ads`, written only through `record_game_ads` from `index.html`; it is the page's own tally used for paying game authors, so keep the detection in one place.
- The only ad is the full-screen one in `index.html` (`showGate`), loaded through `public/arcade-den/ad.html` (key and size in the URL) with its key in `AD_GATE` and timings in `AD_TIMING`; it removes itself when the wait ends, refreshing the ad meanwhile, and must never require pressing the ad, because forced clicks get ad accounts banned.
- Arcade Den MAX membership is decided only by `hasMax()` in `index.html`, which every ad path checks; wire real payment there, because the device switch it reads now is a stand-in anyone can set.
