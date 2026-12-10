# Game Night Arcade

A static game portal for GitHub Pages: https://yusufrq.github.io/game-night-arcade/

Everything the site needs lives in `public/arcade-den/`. Each game is one self-contained HTML
file, and `index.html` holds the catalogue (the `GAMES` list) and the page itself. Pushing to
`main` publishes that folder through `.github/workflows/pages.yml`. There is no build step.

## Adding a game
1. Put the game's HTML file in `public/arcade-den/`.
2. Add an entry to `GAMES` in `public/arcade-den/index.html`.
3. Run `node scripts/check-catalogue.mjs`, then push.

Nothing else is needed: the view counter picks up new game ids by itself.

## Trying it locally
```sh
cd public/arcade-den && python3 -m http.server 8080
```
Then open http://localhost:8080.

## View counter (optional)
`worker/` is a tiny Cloudflare Worker that counts views per game and across the whole arcade.

1. In Cloudflare: Workers & Pages > KV > create a namespace (any name).
2. Workers & Pages > Create > Worker, then paste in `worker/index.js` and deploy.
3. Worker > Settings > Bindings > add a KV namespace binding named `VIEWS` pointing at that namespace.
4. Copy the worker's address (like `https://arcade-den-counter.<you>.workers.dev`) into `STATS_URL`
   near the bottom of `public/arcade-den/index.html`, with no trailing slash.

Until `STATS_URL` is filled in the site works normally and simply shows no counts.
The worker only accepts views from `https://yusufrq.github.io` and localhost; change
`ALLOWED_ORIGINS` in `worker/index.js` if you use a custom domain.
