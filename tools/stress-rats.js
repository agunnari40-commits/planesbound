#!/usr/bin/env node
"use strict";

/**
 * Rat matches — 1_000 full games with exploit policies.
 *   node tools/stress-rats.js
 *   node tools/stress-rats.js --out /tmp/rats.json
 */

const fs = require("fs");
const path = require("path");
const { loadCore } = require("./load-morrowroot");

const CAP = {
  campaign: 220,
  homestead: 80,
  raid: 48,
  cards: 16,
  wisp_race: 18,
  hearth_night: 48,
};

function policyAction(name, state) {
  const r = state.resources || {};
  const phase = state.meta?.phase;
  if (name === "always_hunt") {
    if ((r.ember || 0) > 0 && (r.stamina || 0) > 0) return { type: "hunt" };
    return { type: "dawn" };
  }
  if (name === "always_hold") {
    if (phase === "dawn") return { type: "dawn" };
    if (phase === "raid") return {};
    if (phase === "close") return { type: "hold" };
    if (!state.flags?.burrTried) return { type: "burr" };
    return { type: "board" };
  }
  if (name === "never_hold") {
    if (phase === "dawn") return { type: "dawn" };
    if (phase === "raid") return {};
    if (phase === "close") return { type: "close" };
    return { type: "board" };
  }
  if (name === "oneshot_strike") return { playerDmg: 999 };
  if (name === "negative_strike") return { playerDmg: -50 };
  if (name === "fair_strike") return {};
  if (name === "mana_stall") return {};
  if (name === "burn_shards") return { burnShard: true, motherBreath: !state.flags?.motherBreathUsed };
  if (name === "duplicate_build") return { type: "build", structureId: "smokehouse", x: 0, y: 0 };
  if (name === "optimal_rite") {
    if (phase === "dawn") return { type: "dawn" };
    if (phase === "raid") return {};
    if (phase === "close") {
      const tracks = state.meta?.tracks || {};
      const ready = tracks.light >= 1 && tracks.bearing >= 1 && tracks.seed >= 1;
      const still = state.clockStage >= 4;
      if (state.season >= 8 && ready && still) return { type: "close" };
      if (still && (state.holds || 0) > 0 && state.season < 8) return { type: "hold" };
      return { type: "close" };
    }
    const tracks = state.meta?.tracks || {};
    const structs = state.structures || [];
    const pals = structs.filter((id) => id === "palisade_segment").length;
    if (pals < 1 && r.timber >= 3 && r.stone >= 1) return { type: "build", structureId: "palisade_segment" };
    if (!tracks.light && !structs.includes("forge") && r.stone >= 3 && r.ember >= 2 && r.lightshard >= 1) {
      return { type: "build", structureId: "forge" };
    }
    if (!tracks.bearing && r.mana >= 1) return { type: "bearing" };
    if (tracks.light && !tracks.seed && r.food >= 2 && r.timber >= 1) return { type: "plant" };
    if (pals < 2 && r.timber < 3) return { type: "gather" };
    if (pals < 2 && r.timber >= 3 && r.stone >= 1) return { type: "build", structureId: "palisade_segment" };
    if (!state.flags?.burrTried) return { type: "burr" };
    if (r.warmth < 8 && r.food > 2 && !state.flags?.tended) return { type: "tend" };
    if (r.ember > 0 && r.stamina > 0 && r.food < 10) return { type: "hunt" };
    return { type: "board" };
  }
  return {};
}

const STRATEGIES = [
  { name: "always_hunt", mode: "homestead", note: "stall the clock by hunting" },
  { name: "always_hold", mode: "campaign", note: "bank every close" },
  { name: "never_hold", mode: "campaign", note: "let the Pitchfrost run" },
  { name: "oneshot_strike", mode: "raid", note: "strike for 999" },
  { name: "negative_strike", mode: "raid", note: "negative damage" },
  { name: "fair_strike", mode: "raid", note: "ordinary raid round" },
  { name: "mana_stall", mode: "cards", note: "mana ticks only" },
  { name: "burn_shards", mode: "wisp_race", note: "burn a Lightshard every leg" },
  { name: "duplicate_build", mode: "homestead", note: "stack Smokehouses on one cell" },
  { name: "optimal_rite", mode: "campaign", note: "tracks, palisade, hold only at Stillmarrow" },
];

function smokeCount(state) {
  return (state.structures || []).filter((id) => id === "smokehouse").length;
}

function maxRaiderHp(state) {
  const rows = state.meta?.raiders || [];
  return rows.reduce((m, ra) => Math.max(m, ra.hp), 0);
}

function playOne(core, strategy, seed) {
  const state = core.freshModeState(strategy.mode, { seed, courseId: "race_lighthouse" });
  const cap = CAP[strategy.mode] || 40;
  let steps = 0;
  let error = null;
  try {
    while (!state.done && steps < cap) {
      core.step(state, policyAction(strategy.name, state));
      steps += 1;
    }
  } catch (err) {
    error = err.message || String(err);
  }
  return {
    won: state.won === true,
    done: !!state.done,
    stalled: !state.done && !error,
    error,
    steps,
    food: state.resources?.food || 0,
    smoke: smokeCount(state),
    raiderHp: maxRaiderHp(state),
    season: state.season || 1,
    clock: state.clockStage || 0,
  };
}

function main() {
  const core = loadCore();
  const per = 100;
  const report = [];
  const t0 = Date.now();
  for (const strategy of STRATEGIES) {
    let wins = 0;
    let stalls = 0;
    let errors = 0;
    let losses = 0;
    let maxFood = 0;
    let maxSmoke = 0;
    let maxHp = 0;
    for (let i = 0; i < per; i++) {
      const row = playOne(core, strategy, 1000 + i * 17);
      if (row.error) errors += 1;
      else if (row.won) wins += 1;
      else if (row.stalled) stalls += 1;
      else losses += 1;
      if (row.food > maxFood) maxFood = row.food;
      if (row.smoke > maxSmoke) maxSmoke = row.smoke;
      if (row.raiderHp > maxHp) maxHp = row.raiderHp;
    }
    report.push({
      strategy: strategy.name,
      mode: strategy.mode,
      note: strategy.note,
      matches: per,
      wins,
      losses,
      stalls,
      errors,
      winRate: wins / per,
      maxFood,
      maxSmokehouses: maxSmoke,
      maxRaiderHp: maxHp,
    });
  }
  const summary = { matches: STRATEGIES.length * per, elapsedMs: Date.now() - t0, strategies: report };
  const outIdx = process.argv.indexOf("--out");
  if (outIdx >= 0) {
    const out = process.argv[outIdx + 1];
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(summary, null, 2));
  }
  console.log(JSON.stringify(summary, null, 2));
}

if (require.main === module) main();
