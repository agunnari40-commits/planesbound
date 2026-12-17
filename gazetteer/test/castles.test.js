import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  adjacencyEdges,
  castleChartKey,
  feedFetchedAt,
  parseCastle,
  parseFeed,
  readFlags,
  recentCaptures,
  relativeTime,
  scoreboard,
} from "../src/castles.js";

const NOW = Date.parse("2026-12-17T14:00:00Z");

test("reads blood moon and under attack flags, including empty and alternate keys", () => {
  assert.deepEqual(readFlags({}), { bloodMoon: false, underAttack: false });
  assert.deepEqual(readFlags({ blood_moon: true, under_attack: true }), {
    bloodMoon: true,
    underAttack: true,
  });
  assert.deepEqual(readFlags({ bloodMoon: true, attacked: 1 }), {
    bloodMoon: true,
    underAttack: true,
  });
  assert.deepEqual(readFlags(["Blood Moon"]), { bloodMoon: true, underAttack: false });
  assert.deepEqual(readFlags({ UnderAttack: true, BloodMoon: true }), {
    bloodMoon: true,
    underAttack: true,
  });
  assert.deepEqual(readFlags({ blood_moon: false }), { bloodMoon: false, underAttack: false });
});

test("parses a castle and totals a scoreboard", () => {
  const castle = parseCastle({
    index: 4,
    block_x: 2,
    block_y: 9,
    captured: "2026-12-17T11:00:00Z",
    faction: "Karui",
    account: "Example#1234",
    relative_strength: 0.5,
    commanders: [{ name: "One" }, { name: "Two" }],
    adjacent_castle_indices: [1, 4],
    flags: { under_attack: true },
    castle_type: "Keep",
  });
  assert.equal(castle.faction, "Karui");
  assert.equal(castle.castleType, "Keep");
  assert.equal(castle.commanders, 2);
  assert.deepEqual(castle.commanderNames, ["One", "Two"]);
  assert.equal(castle.underAttack, true);
  assert.deepEqual(adjacencyEdges([castle, { ...castle, index: 1, adjacent: [4] }]), [[1, 4]]);

  const board = scoreboard([
    castle,
    { ...castle, index: 5, faction: "Ezomyte", strength: 1 },
    { ...castle, index: 6, faction: "Ezomyte", strength: 0.25 },
  ]);
  assert.equal(board[0].faction, "Ezomyte");
  assert.equal(board[0].castles, 2);
  assert.equal(board[0].strength, 1.25);
  assert.equal(board[1].faction, "Karui");
});

test("sorts recent captures and phrases capture time", () => {
  const recent = recentCaptures(
    [
      { index: 1, captured: "2026-12-15T00:00:00Z" },
      { index: 2, captured: "2026-12-17T12:00:00Z" },
      { index: 3, captured: "" },
    ],
    2,
  );
  assert.deepEqual(
    recent.map((castle) => castle.index),
    [2, 1],
  );
  assert.equal(relativeTime("2026-12-17T12:00:00Z", NOW), "2 hours ago");
  assert.equal(relativeTime("2026-12-14T14:00:00Z", NOW), "3 days ago");
  assert.equal(relativeTime("2026-12-17T14:00:20Z", NOW), "just now");
});

test("accepts one league payload or a wrapped chart of leagues", () => {
  const single = parseFeed({
    data: [{ index: 0, block_x: 0, block_y: 1, faction: "Maraketh", relative_strength: 1, flags: {} }],
    meta: { last_update: "2026-12-17T14:22:51Z" },
  });
  assert.equal(single.length, 1);
  assert.equal(single[0].updated, "2026-12-17T14:22:51Z");
  assert.equal(single[0].castles[0].faction, "Maraketh");

  const wrapped = parseFeed({
    leagues: {
      "SSF Conquerors of Wraeclast": {
        label: "SSF",
        data: [{ index: 8, block_x: 1, block_y: 1, faction: "Ezomyte" }],
        meta: { last_update: "2026-12-17T14:21:02Z" },
      },
    },
  });
  assert.equal(wrapped[0].label, "SSF");
  assert.equal(wrapped[0].castles[0].index, 8);
});

test("the page stamp uses the snapshot fetch time, not a rewritten chart", () => {
  const chart = {
    fetchedAt: "2026-12-17T14:00:00Z",
    leagues: [{ name: "Conquerors of Wraeclast", label: "Trade", payload: { data: [{ index: 1 }] } }],
  };
  assert.equal(feedFetchedAt(chart), "2026-12-17T14:00:00Z");
  assert.equal(feedFetchedAt({ data: [], meta: { last_update: "2026-12-17T14:22:51Z" } }), "");
  const later = { ...chart, fetchedAt: "2026-12-17T15:00:00Z" };
  assert.equal(castleChartKey(chart), castleChartKey(later));
  assert.notEqual(
    castleChartKey(chart),
    castleChartKey({
      ...chart,
      leagues: [{ name: "Conquerors of Wraeclast", label: "Trade", payload: { data: [{ index: 2 }] } }],
    }),
  );
});

test("saved chart parses into the leagues the feed exposed", () => {
  const file = new URL("../assets/war-map/snapshot.json", import.meta.url);
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.ok(feedFetchedAt(raw));
  const leagues = parseFeed(raw);
  assert.ok(leagues.length >= 1);
  for (const league of leagues) {
    assert.ok(league.castles.length > 0, league.name);
    assert.ok(league.castles.every((castle) => Number.isFinite(castle.blockX)));
  }
});
