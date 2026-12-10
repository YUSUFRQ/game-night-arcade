# Notes for AI editors

- This is a static site. `public/arcade-den/` is published as-is to GitHub Pages, so keep every link relative and never add a build step or server.
- New game: add the HTML file and a `GAMES` entry in `public/arcade-den/index.html` (fields: id, title, file, icon, colors, categories, description, controls; optional thumb and video). Keep existing games' code and storage keys unchanged. Run `node scripts/check-catalogue.mjs`.
- Tile pictures come only from files the owner supplies in `public/arcade-den/thumbs/`; never generate cover art. Games without a thumb show their emoji on a gradient.
- The only ad is the first-party full-screen promo (`showGate` in `index.html`, content in `ad.html`). No third-party ad networks.
- View counts come from the optional Cloudflare Worker in `worker/` through `STATS_URL` in `index.html`. If the counter's endpoints change, update both sides.
- There is no database, sign-in, or accounts.
