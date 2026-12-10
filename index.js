// Arcade Den view counter: a tiny Cloudflare Worker with one KV namespace bound as VIEWS.
//   POST /view?g=<game id>   adds one view to that game and to the arcade total
//   GET  /stats?g=<game id>  returns { views, total }   (leave g off to get just the total)
// Counts are plain numbers in KV: "v:<game id>" per game and "total" for everything.

const ALLOWED_ORIGINS = ["https://yusufrq.github.io"];
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const GAME_ID = /^[a-z0-9-]{1,40}$/;

const allowed = (origin) => ALLOWED_ORIGINS.includes(origin) || LOCAL.test(origin);
const num = (v) => (Number.isFinite(+v) ? +v : 0);

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = {
      "Access-Control-Allow-Origin": allowed(origin) ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    const url = new URL(request.url);
    const game = url.searchParams.get("g") || "";
    if (game && !GAME_ID.test(game)) return reply({ error: "bad game id" }, 400);

    if (url.pathname === "/view" && request.method === "POST") {
      if (!game) return reply({ error: "missing game id" }, 400);
      // Only count views that come from the arcade's own page.
      if (!allowed(origin)) return reply({ error: "origin not allowed" }, 403);
      const views = num(await env.VIEWS.get("v:" + game)) + 1;
      const total = num(await env.VIEWS.get("total")) + 1;
      await Promise.all([env.VIEWS.put("v:" + game, String(views)), env.VIEWS.put("total", String(total))]);
      return reply({ views, total });
    }

    if (url.pathname === "/stats" && request.method === "GET") {
      const [views, total] = await Promise.all([
        game ? env.VIEWS.get("v:" + game) : null,
        env.VIEWS.get("total"),
      ]);
      return reply({ views: num(views), total: num(total) });
    }

    return reply({ error: "not found" }, 404);
  },
};
