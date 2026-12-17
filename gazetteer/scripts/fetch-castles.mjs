/**
 * Refresh the saved Conquerors of Wraeclast chart.
 * The browser cannot read web.poecdn.com (no CORS header), so the war map
 * falls back to gazetteer/assets/war-map/snapshot.json.
 *
 *   node gazetteer/scripts/fetch-castles.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { LEAGUES, castleChartKey, leagueUrl } from "../src/castles.js";

const target = new URL("../assets/war-map/snapshot.json", import.meta.url);
let previous = null;
try {
  previous = JSON.parse(await readFile(target, "utf8"));
} catch {
  previous = null;
}
const kept = new Map(
  (Array.isArray(previous?.leagues) ? previous.leagues : []).map((league) => [league.name, league]),
);

const leagues = [];
for (const league of LEAGUES) {
  try {
    const response = await fetch(leagueUrl(league.name));
    if (!response.ok) throw new Error(String(response.status));
    const payload = await response.json();
    leagues.push({ name: league.name, label: league.label, payload });
    console.error(`kept ${league.label}: ${payload.data.length} castles`);
  } catch (error) {
    const prior = kept.get(league.name);
    if (!prior) {
      console.error(`skip ${league.name}: ${error.message}`);
      continue;
    }
    leagues.push(prior);
    console.error(`kept previous ${league.label}: ${error.message}`);
  }
}

if (!leagues.length) {
  throw new Error("No castle leagues were returned.");
}

const snapshot = { fetchedAt: new Date().toISOString(), leagues };
if (previous && castleChartKey(previous) === castleChartKey(snapshot)) {
  console.error("Castle chart unchanged.");
  process.exit(0);
}

await writeFile(target, JSON.stringify(snapshot));
console.error(`wrote ${target.pathname}`);
