"use strict";

const Core = require("../mythos-core");

const PROFILES = ["guided", "spam", "early", "nulls", "claim", "drift", "late", "order"];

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

function sane(state) {
  if (!state) return "missing";
  const r = state.resources;
  if (!r || !Number.isFinite(r.light) || r.light < 1 || r.light > r.lightMax + 0.001) return "light";
  if (!Number.isFinite(r.motes) || r.motes < 0 || r.motes > 80) return "motes";
  if (!Number.isFinite(state.momentum)) return "momentum";
  if (state.ascended.length > Core.ORDER.length) return "ascended";
  if (new Set(state.ascended).size !== state.ascended.length) return "duplicate";
  return null;
}

function griefAction(profile, rng, state, i) {
  const id = Core.ORDER[rng() * Core.ORDER.length | 0];
  if (profile === "early") return { type: "ascend" };
  if (profile === "nulls") return i % 3 === 0 ? null : i % 3 === 1 ? "x" : [];
  if (profile === "claim") return { type: "discover", motes: 1e9, light: -40, order: ["nope"] };
  if (profile === "drift") return { type: "travel", domainId: i % 5 === 0 ? "nowhere" : id };
  if (profile === "late") return { type: "beat", late: true, onBeat: false };
  if (profile === "order") return { type: "discover", order: ["drumrest", "owlgate", "kettlecross", "coldharrow"] };
  const roll = rng();
  if (roll < 0.25) return { type: "shift", form: "touch" };
  if (roll < 0.5) return { type: "discover", truth: "no" };
  if (roll < 0.75) return { type: "ascend" };
  return { type: "travel", domainId: id };
}

function runMythosSession(seed) {
  const profile = PROFILES[seed % PROFILES.length];
  const rng = mulberry32(seed);
  const now = new Date(0);
  now.setFullYear(2026, 11, 17);
  now.setHours(12, 0, 0, 0);
  let state = Core.fresh({ seed, now });
  try {
    if (profile === "guided") {
      Core.playGuided(state);
    } else {
      for (let i = 0; i < 180 && state && !state.done; i += 1) {
        state = Core.step(state, griefAction(profile, rng, state, i));
      }
    }
  } catch (err) {
    return { seed, profile, failure: { category: "crash", detail: String(err && err.message) } };
  }
  const why = sane(state);
  if (why) return { seed, profile, failure: { category: "out_of_bounds", detail: why } };
  if (!state.done) return { seed, profile, failure: { category: "softlock", detail: "open at step " + state.steps } };
  if (profile === "guided" && !state.won) {
    return { seed, profile, failure: { category: "softlock", detail: "guided did not keep the promises" } };
  }
  return { seed, profile, failure: null, won: !!state.won };
}

function runMythosSwarm(limit) {
  const rows = [];
  const t0 = Date.now();
  for (let seed = 1; seed <= limit; seed += 1) {
    const row = runMythosSession(seed);
    rows.push(row);
  }
  const failures = rows.filter((r) => r.failure);
  const won = rows.filter((r) => r.won).length;
  return {
    sessions: rows.length,
    passes: rows.length - failures.length,
    failures: failures.length,
    guidedWins: won,
    elapsedMs: Date.now() - t0,
    example: failures[0] || null,
  };
}

module.exports = { runMythosSession, runMythosSwarm, PROFILES };
