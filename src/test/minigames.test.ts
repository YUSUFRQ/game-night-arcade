import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("public/arcade-den/index.html", "utf8");
const match = html.match(/const GAMES = (\[[\s\S]*?\n\]);/);
if (!match?.[1]) throw new Error("Game catalogue missing");
const games = new Function(`return (${match[1]})`)() as Array<{id: string; file: string; categories: string[]}>;

describe("Minigames catalogue", () => {
  it.each([
    "free-move-chess", "connect-four", "tic-tac-toe", "wordle",
    "2048", "minesweeper", "horror-paper-scissors", "snake", "mishap-wheel",
    "flappy-bird", "dino-dash", "breakout", "memory-match",
  ])("includes %s in Minigames", (id) => {
    expect(games.find(game => game.id === id)?.categories).toContain("Minigames");
  });
  it("keeps the major games outside Minigames", () => {
    expect(games.filter(game => !game.categories.includes("Minigames")).map(game => game.id)).toEqual(["dead-lot", "hollow", "drowned-caverns", "breach-and-hold", "strike-zone"]);
  });
  it("lists the horror rock-paper-scissors game under Horror", () => {
    expect(games.find(game => game.id === "horror-paper-scissors")?.categories).toContain("Horror");
  });
  it("registers every game for views and likes", () => {
    const sql = readdirSync("drizzle/migrations").map(f => readFileSync(`drizzle/migrations/${f}`, "utf8")).join("\n");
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
  it("ships every game as a standalone HTML file", () => {
    for (const game of games) {
      expect(readFileSync(`public/arcade-den/${game.file}`, "utf8").toLowerCase()).toContain("<!doctype html>");
    }
  });
});
