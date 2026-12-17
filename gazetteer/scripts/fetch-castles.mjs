/**
 * Refresh the saved Conquerors of Wraeclast chart.
 * The browser cannot read web.poecdn.com (no CORS header), so the war map
 * falls back to gazetteer/assets/war-map/snapshot.json.
 *
 *   node gazetteer/scripts/fetch-castles.mjs
 */
import { writeFile } from "node:fs/promises";
import { LEAGUES, leagueUrl } from "../src/castles.js";

const leagues = [];
for (const league of LEAGUES) {
  const response = await fetch(leagueUrl(league.name));
  if (!response.ok) {
    console.error(`skip ${league.name}: ${response.status}`);
    continue;
  }
  leagues.push({
    name: league.name,
    label: league.label,
    payload: await response.json(),
  });
  console.error(`kept ${league.label}: ${leagues.at(-1).payload.data.length} castles`);
}

if (!leagues.length) {
  throw new Error("No castle leagues were returned.");
}

const snapshot = { fetchedAt: new Date().toISOString(), leagues };
const target = new URL("../assets/war-map/snapshot.json", import.meta.url);
await writeFile(target, JSON.stringify(snapshot));
console.error(`wrote ${target.pathname}`);
