import { readFileSync } from "node:fs";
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
  it("ships every game as a standalone HTML file", () => {
    for (const game of games) {
      expect(readFileSync(`public/arcade-den/${game.file}`, "utf8").toLowerCase()).toContain("<!doctype html>");
    }
  });
});
