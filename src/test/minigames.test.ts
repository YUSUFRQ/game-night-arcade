import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { safeReturnUrl } from "@/lib/auth-return";

const html = readFileSync("public/arcade-den/index.html", "utf8");
const match = html.match(/const GAMES = (\[[\s\S]*?\n\]);/);
if (!match?.[1]) throw new Error("Game catalogue missing");
const games = new Function(`return (${match[1]})`)() as Array<{id: string; file: string; categories: string[]}>;

describe("Minigames catalogue", () => {
  it.each([
    "free-move-chess", "connect-four", "tic-tac-toe", "wordle",
    "2048", "minesweeper", "horror-paper-scissors", "snake", "mishap-wheel",
    "flappy-bird", "dino-dash", "breakout", "memory-match", "dots-and-boxes", "bandle",
  ])("includes %s in Minigames", (id) => {
    expect(games.find(game => game.id === id)?.categories).toContain("Minigames");
  });
  it("keeps the major games outside Minigames", () => {
    expect(games.filter(game => !game.categories.includes("Minigames")).map(game => game.id)).toEqual(["dead-lot", "hollow", "drowned-caverns", "breach-and-hold", "strike-zone", "ascend"]);
  });
  it("lists the horror rock-paper-scissors game under Horror", () => {
    expect(games.find(game => game.id === "horror-paper-scissors")?.categories).toContain("Horror");
  });
  it("registers every game for views and likes", () => {
    const sql = readdirSync("drizzle/migrations").filter(f => f.endsWith(".sql")).map(f => readFileSync(`drizzle/migrations/${f}`, "utf8")).join("\n");
    for (const game of games) expect(sql).toContain(`('${game.id}')`);
  });
  it("shows like and dislike as a share of all votes", () => {
    const src = html.match(/function percent[^\n]*/)?.[0];
    if (!src) throw new Error("percent missing");
    const percent = new Function(`${src};return percent`)() as (part: number, total: number) => number;
    expect(percent(3, 4)).toBe(75);
    expect(percent(1, 4)).toBe(25);
    expect(percent(0, 0)).toBe(0);
  });
  it("turns a Vimeo link into a silent looping hover preview", () => {
    const src = html.match(/function vimeoSrc[^\n]*/)?.[0];
    if (!src) throw new Error("vimeoSrc missing");
    const vimeoSrc = new Function(`${src};return vimeoSrc`)() as (url?: string) => string;
    expect(vimeoSrc("https://vimeo.com/76979871")).toBe("https://player.vimeo.com/video/76979871?background=1&autoplay=1&muted=1&loop=1");
    expect(vimeoSrc("https://vimeo.com/76979871/abc123")).toContain("76979871?h=abc123&");
    expect(vimeoSrc(undefined)).toBe("");
  });
  it("shows the game's emoji on its colours when it has no picture", () => {
    const src = html.match(/const art=[^\n]*/)?.[0];
    if (!src) throw new Error("art missing");
    const art = new Function(`${src};return art`)() as (g: {thumb?: string; icon?: string; colors?: string[]}) => string;
    const tile = art({icon: "🐍", colors: ["#111111", "#222222"]});
    expect(tile).toContain("🐍");
    expect(tile).toContain("linear-gradient(135deg,#111111,#222222)");
    expect(art({thumb: "thumbs/snake.jpg"})).toContain('<img src="thumbs/snake.jpg"');
  });
  it("ships every game as a standalone HTML file", () => {
    for (const game of games) {
      expect(readFileSync(`public/arcade-den/${game.file}`, "utf8").toLowerCase()).toContain("<!doctype html>");
    }
  });
  it("shows the full-screen ad again after every 10 minutes in a game", () => {
    const src = html.match(/const AD_TIMING=(\{[^}]*\})/)?.[1];
    if (!src) throw new Error("AD_TIMING missing");
    const timing = new Function(`return (${src})`)() as Record<string, number>;
    expect(timing["gameEvery"]).toBe(600);
  });
  it("shows the full-screen ad when the page loads and when a game is opened", () => {
    expect(html).toContain("if(!viewed)showGate();");
    expect(html).toMatch(/record_game_view[^\n]*showGate\(\)/);
  });
  it("keeps the ad up for 10 seconds, then removes it without a press", () => {
    const src = html.match(/const AD_TIMING=(\{[^}]*\})/)?.[1];
    if (!src) throw new Error("AD_TIMING missing");
    const timing = new Function(`return (${src})`)() as Record<string, number>;
    expect(timing["wait"]).toBe(10);
    expect(html).toContain("if(--left<=0)return hideGate();");
  });
  it("shows no ads to Arcade Den MAX members", () => {
    expect(html).toMatch(/function showGate\(\)\{\s*if\(hasMax\(\)\)return;/);
  });
  it("shows our own promo cards, never a third-party ad network", () => {
    expect(html).not.toContain("bauval.org");
    expect(html).not.toContain("AD_GATE");
    const ad = readFileSync("public/arcade-den/ad.html", "utf8");
    expect(ad).not.toContain("bauval.org");
    expect(ad).not.toContain("atOptions");
    expect(ad).toContain("index.html#/" + ");
  });
  it("shows no popunder ad", () => {
    expect(html).not.toContain("abscloud.org");
  });
  it("makes signed-in players wait 5 seconds on the ad instead of 10", () => {
    const src = html.match(/const AD_TIMING=(\{[^}]*\})/)?.[1];
    if (!src) throw new Error("AD_TIMING missing");
    const timing = new Function(`return (${src})`)() as Record<string, number>;
    expect(timing["signedInWait"]).toBe(5);
    expect(html).toContain("const wait=account?AD_TIMING.signedInWait:AD_TIMING.wait;");
  });
  it("decides MAX from the signed-in account, not from a switch on the device", () => {
    expect(html).toContain("function hasMax(){return !!(account&&account.max)}");
    expect(html).not.toContain("arcade-max");
  });
  it("gives a month of MAX, never a permanent one, for 30 ads with a press before each", () => {
    const src = html.match(/const MAX_ADS=(\{[^}]*\})/)?.[1];
    if (!src) throw new Error("MAX_ADS missing");
    expect((new Function(`return (${src})`)() as Record<string, number>)["needed"]).toBe(30);
    const sql = readFileSync("drizzle/migrations/0004_max_earned_by_ads.sql", "utf8");
    expect(sql).toContain("v_needed constant integer := 30");
    expect(sql).toContain("now() + interval '30 days'");
    expect(html).toContain('id="adnext" onclick="earnAd()">Watch next ad<');
  });
  it("only sends a signed-in player back to Arcade Den", () => {
    const origin = "https://playmates-arcade-library.lovable.app";
    expect(safeReturnUrl("https://yusufrq.github.io/game-night-arcade/index.html#/snake", origin)).toBe("https://yusufrq.github.io/game-night-arcade/index.html");
    expect(safeReturnUrl("https://evil.example/", origin)).toBe(`${origin}/`);
    expect(safeReturnUrl("https://yusufrq.github.io/other-site/", origin)).toBe(`${origin}/`);
    expect(safeReturnUrl(null, origin)).toBe(`${origin}/`);
  });
});
