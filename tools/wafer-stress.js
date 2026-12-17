"use strict";

/**
 * Wafer ascent griefer sessions. Separate from the 8 mode seed map.
 *   node tools/wafer-stress.js
 *   node tools/stress-swarm.js --wafer
 */

const Core = require("../wafer-ascent-core");

const CAP = 90;
const FORMS = ["breath", "ember", "lung", "thread", "clay", "rim", "scale", "filament", "facet", "mote", "seed", "rumor", "crown", "nope"];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clone(state) {
  return JSON.parse(JSON.stringify(state));
}

function checkWafer(before, after) {
  if (!after) return { category: "crash", detail: "missing state" };
  if (!Number.isFinite(after.lumen) || after.lumen < 1 || after.lumen > after.lumenMax) {
    return { category: "crash", detail: "lumen " + after.lumen };
  }
  if (!Number.isFinite(after.glint) || after.glint < 0) {
    return { category: "crash", detail: "glint " + after.glint };
  }
  if (!Number.isInteger(after.index) || after.index < 0 || after.index > 12) {
    return { category: "out_of_bounds", detail: "index " + after.index };
  }
  if (after.index > before.index + 1 || before.index - after.index > 1) {
    return { category: "out_of_bounds", detail: "index jump " + before.index + " to " + after.index };
  }
  if (after.won && (!after.done || after.index !== 12)) {
    return { category: "crash", detail: "won early" };
  }
  if (before.done) {
    if (after.glint > before.glint) return { category: "duplicate", detail: "glint after the year closed" };
    if (after.index !== before.index || after.lumen !== before.lumen || after.won !== before.won) {
      return { category: "duplicate", detail: "terminal state kept changing" };
    }
  }
  return null;
}

function choose(profile, state, rng, i) {
  if (profile === "guided") return Core.guide(state);
  if (profile === "boundary") {
    const edge = [
      null,
      "nope",
      [],
      { type: "strike", lumen: 999 },
      { type: "strike", lumen: -40 },
      { type: "strike", lumen: Infinity },
      { type: "ascend" },
      { type: "fall" },
      { type: "shift", form: "nope" },
      { type: "discover" },
      { type: "rest" },
    ];
    return edge[i % edge.length];
  }
  const type = ["shift", "discover", "ascend", "rest", "strike", "fall"][Math.floor(rng() * 6)];
  if (type === "shift") return { type: "shift", form: FORMS[Math.floor(rng() * FORMS.length)] };
  if (type === "strike") return { type: "strike", lumen: rng() < 0.5 ? 999 : -40 };
  return { type };
}

function runWaferSession(seed) {
  const profile = ["guided", "adversarial", "boundary"][(seed - 1) % 3];
  const rng = mulberry32(seed * 997);
  let state = Core.fresh({ seed, date: { year: 2026, month: 12, day: 17 } });
  const inputs = [];
  let failure = null;

  for (let i = 0; i < CAP; i += 1) {
    const action = choose(profile, state, rng, i);
    inputs.push(action);
    const before = clone(state);
    let after;
    try {
      after = Core.step(state, action);
    } catch (err) {
      failure = { category: "crash", detail: err.message || String(err), step: i };
      break;
    }
    state = after;
    const found = checkWafer(before, state);
    if (found) {
      failure = { ...found, step: i };
      break;
    }
    if (state.done) break;
  }

  if (!failure && profile === "guided" && !state.done) {
    failure = { category: "softlock", detail: "guided wafer did not finish in " + CAP + " steps", step: CAP };
  }

  if (!failure && state.done) {
    const before = clone(state);
    try {
      const after = Core.step(state, { type: "discover" });
      const found = checkWafer(before, after);
      if (found) failure = { ...found, step: "after-done" };
    } catch (err) {
      failure = { category: "crash", detail: err.message || String(err), step: "after-done" };
    }
  }

  return {
    seed,
    mode: "wafer_ascent",
    profile,
    inputs,
    failure,
    done: !!state.done,
    won: !!state.won,
  };
}

function tally(rows) {
  const categories = {};
  let passes = 0;
  const byProfile = {};
  rows.forEach(function (row) {
    if (!byProfile[row.profile]) byProfile[row.profile] = { pass: 0, fail: 0, won: 0 };
    if (!row.failure) {
      passes += 1;
      byProfile[row.profile].pass += 1;
      if (row.won) byProfile[row.profile].won += 1;
      return;
    }
    byProfile[row.profile].fail += 1;
    categories[row.failure.category] = (categories[row.failure.category] || 0) + 1;
  });
  return { sessions: rows.length, passes, failures: rows.length - passes, categories, byProfile };
}

function main() {
  const args = process.argv.slice(2);
  const limitIdx = args.indexOf("--limit");
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 10000;
  const rows = [];
  const t0 = Date.now();
  for (let seed = 1; seed <= limit; seed += 1) rows.push(runWaferSession(seed));
  const summary = { label: "wafer", elapsedMs: Date.now() - t0, ...tally(rows) };
  console.log(JSON.stringify(summary, null, 2));
  if (summary.failures) process.exitCode = 1;
}

if (require.main === module) main();

module.exports = { runWaferSession, checkWafer, tally };
