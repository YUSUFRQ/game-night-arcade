// Run before pushing:  node scripts/check-catalogue.mjs
// Checks every game in public/arcade-den/index.html: unique ids, file exists, thumb exists, fields filled in.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = "public/arcade-den";
const html = readFileSync(join(dir, "index.html"), "utf8");
const block = html.match(/const GAMES = (\[[\s\S]*?\n\]);/);
if (!block) { console.error("Could not find the GAMES list in index.html"); process.exit(1); }
const GAMES = new Function(`return ${block[1]}`)();

const problems = [], seen = new Set();
for (const g of GAMES) {
  const who = g.id || g.title || "(no id)";
  if (!/^[a-z0-9-]{1,40}$/.test(g.id || "")) problems.push(`${who}: id must be lowercase letters, numbers and dashes (max 40)`);
  if (seen.has(g.id)) problems.push(`${who}: duplicate id`);
  seen.add(g.id);
  if (!g.file || !existsSync(join(dir, g.file))) problems.push(`${who}: file "${g.file}" not found in ${dir}`);
  if (g.thumb && !existsSync(join(dir, g.thumb))) problems.push(`${who}: thumb "${g.thumb}" not found`);
  for (const f of ["title", "icon", "description", "controls"]) if (!g[f]) problems.push(`${who}: missing ${f}`);
  if (!Array.isArray(g.colors) || g.colors.length !== 2) problems.push(`${who}: colors needs two colours`);
  if (!Array.isArray(g.categories) || !g.categories.length) problems.push(`${who}: categories is empty`);
}
if (problems.length) { console.error(problems.map((p) => "✗ " + p).join("\n")); process.exit(1); }
console.log(`✓ ${GAMES.length} games look good`);
