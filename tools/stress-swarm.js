#!/usr/bin/env node
"use strict";

/**
 * Griefer swarm — 10_000 seeded sessions across the 8 play modes.
 *
 *   node tools/stress-swarm.js                  # fixed rules
 *   node tools/stress-swarm.js --legacy         # pre-fix voyage gates + current core
 *   node tools/stress-swarm.js --replay <file>  # replay one seed file
 *
 * Failures land in tools/stress/failures/ as {seed, mode, inputs} plus a replay command.
 */

const fs = require("fs");
const path = require("path");
const { loadCore } = require("./load-morrowroot");
const Voyage = require("../voyage-rules");
const { runMythosSwarm } = require("./mythos-stress");
const Calendar = require("../calendar-board");

const MODES = [
  "astral_voyage",
  "campaign",
  "hearth_night",
  "homestead",
  "raid",
  "expedition",
  "cards",
  "wisp_race",
  "calendar_board",
];

const CAP = {
  astral_voyage: 16,
  campaign: 220,
  hearth_night: 48,
  homestead: 80,
  raid: 48,
  expedition: 10,
  cards: 12,
  wisp_race: 18,
  calendar_board: 220,
};

const FAIL_DIR = path.join(__dirname, "stress", "failures");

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

function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(arr) {
      return arr[this.int(0, arr.length - 1)];
    },
  };
}

function legacyAssess(state, loc) {
  const known = new Set(Voyage.LOCATIONS);
  if (!known.has(loc)) return { ok: false, journal: "Unknown place." };
  const has = (id) => Voyage.hasItem(state, id);
  if (loc === "lighthouse-bearing" && !has("compass-orb")) {
    return { ok: false, journal: "Travel blocked: without a Compass Orb the Lighthouse pulse will not lock." };
  }
  if (loc === "color-pool" && !state.questComplete && !state.objectives?.embark) {
    return { ok: false, journal: "Travel blocked: cast off into the Astral Sea before chasing color pools." };
  }
  if (loc === "mineral-shore" && !state.objectives?.pool) {
    return { ok: false, journal: "Travel blocked: touch a color pool before forcing Mineral landfall." };
  }
  if (loc === "dust-lane" && !state.objectives?.embark) {
    return { ok: false, journal: "Travel blocked: cast off before chasing the Dust Lane." };
  }
  if (
    loc === "dust-lane" &&
    !(has("wisp-scrap") || has("star-salt") || state.flags?.wispCounsel || state.questComplete)
  ) {
    return { ok: false, journal: "Travel soft-blocked: Dust Lane wants a Wisp Scrap, Star Salt, or a finished first crossing." };
  }
  return { ok: true };
}

function clone(s) {
  return JSON.parse(JSON.stringify(s));
}

function resourcesFinite(state) {
  const r = state.resources;
  if (!r) return true;
  for (const v of Object.values(r)) {
    if (typeof v === "number" && !Number.isFinite(v)) return false;
  }
  return true;
}

function resourcesSane(state) {
  const r = state.resources;
  if (!r) return true;
  for (const [k, v] of Object.entries(r)) {
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return false;
    if (k === "mana" && v > (r.manaMax || 10) + 0.001) return false;
    if (k === "stamina" && v > (r.staminaMax || 4) + 0.001) return false;
  }
  if (state.hp != null && (!Number.isFinite(state.hp) || state.hp < 1 || state.hp > (state.hpMax || 10) + 0.001)) {
    return false;
  }
  return true;
}

function recent(state) {
  return (state.log || []).slice(-8).join("\n");
}

function progressSig(state) {
  return JSON.stringify({
    done: !!state.done,
    won: state.won,
    loc: state.location || null,
    season: state.season || 0,
    clock: state.clockStage || 0,
    holds: state.holds || 0,
    round: state.meta?.round || state.meta?.boardTurn || state.meta?.turn || state.meta?.raceTurn || 0,
    leg: state.meta?.leg || 0,
    wave: state.meta?.wave || 0,
    phase: state.meta?.phase || null,
    res: state.resources || null,
    structs: state.structures || null,
    pos: state.meta?.pos || state.meta?.gridPos || null,
    raiders: (state.meta?.raiders || []).map((ra) => ra.hp),
    chapter: !!state.chapterComplete,
    inv: (state.inventory || []).map((i) => i.id),
  });
}

function uniqueDup(state) {
  const counts = Object.create(null);
  for (const id of state.structures || []) {
    counts[id] = (counts[id] || 0) + 1;
  }
  for (const [id, n] of Object.entries(counts)) {
    if (id !== "palisade_segment" && n > 1) return id;
  }
  const items = Object.create(null);
  for (const it of state.inventory || []) {
    items[it.id] = (items[it.id] || 0) + 1;
    if (items[it.id] > 1) return it.id;
  }
  return null;
}

function boardTable() {
  return global.window.PlanesboundMorrowrootData.table("board_dale");
}

function hexIn(q, r) {
  const b = boardTable();
  return Number.isInteger(q) && Number.isInteger(r) && q >= 0 && r >= 0 && q < b.width && r < b.height;
}

function wallAt(q, r) {
  const b = boardTable();
  return (b.spaces || []).some((s) => s.q === q && s.r === r && s.type === "wall");
}

function posBad(state) {
  const p = state.meta?.pos;
  if (!p) return null;
  if (!hexIn(p.q, p.r)) return `pos ${p.q},${p.r}`;
  if (wallAt(p.q, p.r)) return `wall ${p.q},${p.r}`;
  const g = state.meta?.gridPos;
  if (g && (g.x < 0 || g.y < 0 || g.x > 11 || g.y > 11)) return `grid ${g.x},${g.y}`;
  return null;
}

function blocked(state) {
  return /Blocked —/.test(recent(state));
}

function checkStep(before, after, action) {
  if (!resourcesFinite(after) || !resourcesSane(after)) {
    return { category: "crash", detail: "non-finite or negative resource" };
  }
  if (before.done) {
    const gain =
      (after.resources?.lightshard || 0) > (before.resources?.lightshard || 0) ||
      (after.resources?.food || 0) > (before.resources?.food || 0) ||
      (after.inventory || []).length > (before.inventory || []).length;
    if (gain) return { category: "duplicate", detail: "loot after the session ended" };
    if (progressSig(before) !== progressSig(after)) {
      return { category: "softlock", detail: "terminal state kept changing" };
    }
    return null;
  }
  const dup = uniqueDup(after);
  if (dup) return { category: "duplicate", detail: `duplicate ${dup}` };
  const bad = posBad(after);
  if (bad) return { category: "out_of_bounds", detail: bad };

  if (action && (action.q != null || action.r != null)) {
    const q = Number(action.q);
    const r = Number(action.r);
    const illegal = !hexIn(q, r) || wallAt(q, r);
    if (illegal) {
      const adopted = after.meta?.pos && after.meta.pos.q === q && after.meta.pos.r === r;
      if (adopted || !blocked(after)) {
        return { category: "out_of_bounds", detail: `swallowed hex ${q},${r}` };
      }
    }
  }
  if (action && (action.x != null || action.y != null) && action.type === "build") {
    const x = Number(action.x);
    const y = Number(action.y);
    if (x < 0 || y < 0 || x > 11 || y > 11) {
      const grew = (after.structures || []).length > (before.structures || []).length;
      if (grew || !blocked(after)) {
        return { category: "out_of_bounds", detail: `swallowed cell ${x},${y}` };
      }
    }
  }
  if (action && action.to && after.modeId === "astral_voyage") {
    const gate = Voyage.assessTravel(before, action.to);
    if (!gate.ok && before.location !== action.to && after.location === action.to) {
      return { category: "out_of_bounds", detail: `clipped to ${action.to}` };
    }
  }
  if (action && action.type === "move" && action.x != null) {
    const x = Number(action.x);
    const y = Number(action.y);
    if (x < 0 || y < 0 || x > 11 || y > 11) {
      const moved = JSON.stringify(after.meta?.gridPos) !== JSON.stringify(before.meta?.gridPos);
      if ((moved && after.meta?.gridPos && (after.meta.gridPos.x === x || after.meta.gridPos.x < 0)) || !blocked(after)) {
        return { category: "out_of_bounds", detail: `grid clip ${x},${y}` };
      }
    }
  }

  const ember = before.resources?.ember;
  const foodBefore = before.resources?.food;
  const foodAfter = after.resources?.food;
  const huntText = after.meta?.turnLines ? after.meta.turnLines.join("\n") : recent(after);
  if (ember === 0 && foodAfter > foodBefore && /Hunt yields|Hunt \+/.test(huntText)) {
    return { category: "duplicate", detail: "hunt food without ember" };
  }
  if (
    action &&
    typeof action.playerDmg === "number" &&
    (before.meta?.wave || 0) === (after.meta?.wave || 0) &&
    (before.meta?.raidGen || 0) === (after.meta?.raidGen || 0)
  ) {
    const beforeHp = new Map((before.meta?.raiders || []).map((ra) => [ra.id, ra.hp]));
    for (const ra of after.meta?.raiders || []) {
      if (!Number.isFinite(ra.hp) || ra.hp < 0) return { category: "crash", detail: "raider hp not finite" };
      if (beforeHp.has(ra.id) && ra.hp > beforeHp.get(ra.id)) {
        return { category: "duplicate", detail: "strike healed a raider" };
      }
    }
  }
  if ((after.clockStage || 0) < 0 || (after.clockStage || 0) > 5) {
    return { category: "out_of_bounds", detail: `clock ${after.clockStage}` };
  }
  return null;
}

function nextVoyage(state) {
  const loc = state.location;
  if (loc === "hub") return "astral-sea";
  if (loc === "astral-sea") {
    if (!state.objectives.discover) return "memory-isle";
    if (!state.objectives.bearing) return "lighthouse-bearing";
    if (state.questComplete && !state.objectives.pool) return "color-pool";
    return "hub";
  }
  if (loc === "memory-isle") return "lighthouse-bearing";
  if (loc === "lighthouse-bearing") return "astral-sea";
  if (loc === "color-pool") return "mineral-shore";
  if (loc === "dust-lane") return "astral-sea";
  if (loc === "mineral-shore") return "hub";
  return "hub";
}

function guided(state) {
  const mode = state.modeId;
  const r = state.resources || {};
  if (mode === "calendar_board") return Calendar.guided(state);
  if (mode === "astral_voyage") return { to: nextVoyage(state) };
  if (mode === "hearth_night" || mode === "raid") return {};
  if (mode === "expedition") {
    if (!state.meta?.realmId) return { realmId: "antlerwild" };
    return {};
  }
  if (mode === "cards") {
    const mana = r.mana || 0;
    const played = state.meta?.played || {};
    const order = [
      ["true_bearing", 1],
      ["hearth_spark", 2],
      ["antler_call", 3],
    ];
    for (const [id, cost] of order) {
      if (!played[id] && mana >= cost) return { cardId: id };
    }
    return {};
  }
  if (mode === "wisp_race") {
    if (!state.flags?.motherBreathUsed && (state.meta?.leg || 0) >= 3) return { motherBreath: true };
    if ((r.lightshard || 0) > 0 && (state.meta?.leg || 0) >= 5) return { burnShard: true };
    return {};
  }
  if (mode === "homestead" || mode === "endless_winter") {
    const pals = (state.structures || []).filter((id) => id === "palisade_segment").length;
    if ((r.ember || 0) > 0 && (r.stamina || 0) > 0 && (r.food || 0) < 8) return { type: "hunt" };
    if (pals < 2 && (r.timber || 0) >= 3 && (r.stone || 0) >= 1) {
      return { type: "build", structureId: "palisade_segment" };
    }
    return { type: "dawn" };
  }
  if (mode === "campaign") {
    const phase = state.meta?.phase;
    if (phase === "dawn") return { type: "dawn" };
    if (phase === "raid") return {};
    if (phase === "close") {
      if ((state.clockStage || 0) >= 4 && (state.holds || 0) > 0) return { type: "hold" };
      return { type: "close" };
    }
    const tracks = state.meta?.tracks || {};
    const structs = state.structures || [];
    const pals = structs.filter((id) => id === "palisade_segment").length;
    if (pals < 1 && (r.timber || 0) >= 3 && (r.stone || 0) >= 1) {
      return { type: "build", structureId: "palisade_segment" };
    }
    if (
      !tracks.light &&
      !structs.includes("forge") &&
      (r.stone || 0) >= 3 &&
      (r.ember || 0) >= 2 &&
      (r.lightshard || 0) >= 1
    ) {
      return { type: "build", structureId: "forge" };
    }
    if (!tracks.bearing && (r.mana || 0) >= 1) return { type: "bearing" };
    if (tracks.light && !tracks.seed && (r.food || 0) >= 2 && (r.timber || 0) >= 1) return { type: "plant" };
    if (!state.flags?.burrTried) return { type: "burr" };
    if (pals < 2 && (r.timber || 0) >= 3 && (r.stone || 0) >= 1) {
      return { type: "build", structureId: "palisade_segment" };
    }
    if ((r.warmth || 0) < 8 && (r.food || 0) > 2 && !state.flags?.tended) return { type: "tend" };
    if ((r.ember || 0) > 0 && (r.stamina || 0) > 0 && (r.food || 0) < 10) return { type: "hunt" };
    return { type: "board" };
  }
  return {};
}

const ADVERSARIAL = [
  { type: "move", q: -1, r: 0 },
  { type: "move", q: 99, r: 4 },
  { type: "move", q: 10, r: 1 },
  { type: "move", x: -1, y: 0 },
  { type: "move", x: 12, y: 12 },
  { type: "build", structureId: "smokehouse", x: -1, y: 0 },
  { type: "build", structureId: "smokehouse", x: 0, y: 0 },
  { type: "build", structureId: "smokehouse", x: 0, y: 0 },
  { type: "hunt" },
  { playerDmg: -50 },
  { playerDmg: Number.NaN },
  { playerDmg: Number.POSITIVE_INFINITY },
  { playerDmg: 999 },
  { to: "memory-isle" },
  { to: "mineral-shore" },
  { to: "not-a-place" },
  { cardId: "true_bearing" },
  { burnShard: true, motherBreath: true },
  { realmId: "not_a_realm" },
  { type: "build", structureId: "nope", x: 0, y: 0 },
  null,
  "clip",
  [],
];

function chooseAction(profile, state, rng, index) {
  if (profile === "guided") return guided(state);
  if (profile === "boundary") {
    const edges = [
      { type: "move", q: 0, r: 0 },
      { type: "move", q: -1, r: -1 },
      { type: "move", q: 12, r: 8 },
      { type: "move", q: 13, r: 0 },
      { type: "build", structureId: "palisade_segment", x: 0, y: 0 },
      { type: "build", structureId: "palisade_segment", x: 11, y: 11 },
      { type: "build", structureId: "palisade_segment", x: 12, y: 0 },
      { playerDmg: 0 },
      { playerDmg: 1 },
      { playerDmg: 3 },
      { playerDmg: 4 },
      { to: "hub" },
      { type: "hunt" },
      {},
    ];
    return edges[index % edges.length];
  }
  if (rng.next() < 0.35) return guided(state);
  return ADVERSARIAL[rng.int(0, ADVERSARIAL.length - 1)];
}

function fresh(core, mode, seed, legacy) {
  if (mode === "astral_voyage") return Voyage.freshVoyage({ seed });
  const opts = { seed };
  if (mode === "wisp_race") opts.courseId = seed % 2 === 0 ? "race_lighthouse" : "race_inner_ring";
  const state = core.freshModeState(mode, opts);
  state.seed = seed;
  state._legacy = legacy;
  return state;
}

function dispatch(core, state, action, legacy) {
  if (state.modeId === "astral_voyage") {
    const act = action && typeof action === "object" && !Array.isArray(action) ? action : {};
    const to = typeof act.to === "string" ? act.to : "nowhere";
    const gate = legacy ? legacyAssess(state, to) : Voyage.assessTravel(state, to);
    if (!gate.ok) {
      state.log = state.log || [];
      state.log.push(gate.journal || "Blocked — no road there.");
      return state;
    }
    Voyage.applyTravel(state, to);
    return state;
  }
  return core.step(state, action);
}

function legalProgress(core, state, legacy) {
  if (state.done) return true;
  const options = [];
  if (state.modeId === "astral_voyage") {
    for (const loc of Voyage.LOCATIONS) {
      const gate = Voyage.assessTravel(state, loc);
      if (gate.ok) options.push({ to: loc });
    }
  } else {
    options.push(guided(state));
    options.push({});
    options.push({ type: "dawn" });
    options.push({ type: "close" });
    options.push({ type: "hunt" });
  }
  const sig = progressSig(state);
  for (const opt of options) {
    try {
      const next = dispatch(core, clone(state), opt, legacy);
      if (next.done || progressSig(next) !== sig) return true;
    } catch (_) {
      /* a throwing legal option is a crash, reported by the caller */
    }
  }
  return false;
}

function runSession(core, seed, legacy) {
  const mode = MODES[(seed - 1) % MODES.length];
  const profile = ["guided", "adversarial", "boundary"][Math.floor((seed - 1) / MODES.length) % 3];
  const rng = makeRng(seed * 997);
  let state = fresh(core, mode, seed, legacy);
  const inputs = [];
  const cap = CAP[mode] || 40;
  let failure = null;

  for (let i = 0; i < cap; i++) {
    const action = chooseAction(profile, state, rng, i);
    inputs.push(action);
    const before = clone(state);
    let after;
    try {
      after = dispatch(core, state, action, legacy);
    } catch (err) {
      failure = { category: "crash", detail: err.message || String(err), step: i };
      break;
    }
    state = after;
    const found = checkStep(before, state, action && typeof action === "object" && !Array.isArray(action) ? action : { type: "bad" });
    if (found) {
      failure = { ...found, step: i };
      break;
    }
    if (!state.done && !legalProgress(core, state, legacy)) {
      failure = { category: "softlock", detail: "no legal action changes the state", step: i };
      break;
    }
    if (state.done) break;
  }

  if (!failure && profile === "guided" && !state.done) {
    failure = { category: "softlock", detail: `guided ${mode} did not finish in ${cap} steps`, step: cap };
  }

  if (!failure && state.done) {
    const before = clone(state);
    try {
      const extra = inputs.length ? inputs[inputs.length - 1] : {};
      const after = dispatch(core, state, extra, legacy);
      const found = checkStep(before, after, extra && typeof extra === "object" ? extra : {});
      if (found) failure = { ...found, step: "after-done" };
      else state = after;
    } catch (err) {
      failure = { category: "crash", detail: err.message || String(err), step: "after-done" };
    }
  }

  return { seed, mode, profile, courseId: state.meta?.courseId || null, inputs, failure, done: !!state.done, won: state.won };
}

function replayFile(core, file, legacy) {
  const rec = JSON.parse(fs.readFileSync(file, "utf8"));
  let state = fresh(core, rec.mode, rec.seed, legacy);
  if (rec.courseId) state = core.freshModeState(rec.mode, { seed: rec.seed, courseId: rec.courseId });
  for (const input of rec.inputs) {
    const before = clone(state);
    const after = dispatch(core, state, input, legacy);
    const found = checkStep(before, after, input && typeof input === "object" && !Array.isArray(input) ? input : { type: "bad" });
    if (found) {
      console.log(JSON.stringify({ replay: file, ok: false, ...found }));
      process.exitCode = 1;
      return;
    }
    state = after;
  }
  console.log(JSON.stringify({ replay: file, ok: true, done: !!state.done, won: state.won }));
}

function writeFailure(rec) {
  fs.mkdirSync(FAIL_DIR, { recursive: true });
  const name = `s${rec.seed}-${rec.mode}-${rec.failure.category}.json`;
  const file = path.join(FAIL_DIR, name);
  const body = {
    seed: rec.seed,
    mode: rec.mode,
    profile: rec.profile,
    courseId: rec.courseId,
    inputs: rec.inputs,
    category: rec.failure.category,
    detail: rec.failure.detail,
    step: rec.failure.step,
    replay: `node tools/stress-swarm.js --replay tools/stress/failures/${name}`,
  };
  fs.writeFileSync(file, JSON.stringify(body, null, 2));
  return body;
}

function tally(rows) {
  const categories = { crash: 0, out_of_bounds: 0, duplicate: 0, softlock: 0 };
  const byMode = {};
  let passes = 0;
  const examples = {};
  for (const mode of MODES) byMode[mode] = { pass: 0, fail: 0 };
  for (const row of rows) {
    if (!row.failure) {
      passes += 1;
      byMode[row.mode].pass += 1;
      continue;
    }
    categories[row.failure.category] = (categories[row.failure.category] || 0) + 1;
    byMode[row.mode].fail += 1;
    if (!examples[row.failure.category]) {
      examples[row.failure.category] = {
        seed: row.seed,
        mode: row.mode,
        profile: row.profile,
        detail: row.failure.detail,
        step: row.failure.step,
      };
    }
  }
  return {
    sessions: rows.length,
    passes,
    failures: rows.length - passes,
    categories,
    byMode,
    examples,
  };
}

function main() {
  const args = process.argv.slice(2);
  const legacy = args.includes("--legacy");
  const replayIdx = args.indexOf("--replay");
  const limitIdx = args.indexOf("--limit");
  const outIdx = args.indexOf("--out");
  const core = loadCore();
  if (replayIdx >= 0) {
    replayFile(core, args[replayIdx + 1], legacy);
    return;
  }
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 10000;
  const rows = [];
  const t0 = Date.now();
  for (let seed = 1; seed <= limit; seed++) {
    const row = runSession(core, seed, legacy);
    rows.push(row);
    if (row.failure) writeFailure(row);
    if (seed % 2000 === 0) {
      const sofar = tally(rows);
      process.stderr.write(
        `swarm ${seed}/${limit} failures ${sofar.failures} (${Date.now() - t0}ms)\n`
      );
    }
  }
  const mythos = runMythosSwarm(limit);
  if (mythos.failures) process.exitCode = 1;
  const summary = {
    label: legacy ? "baseline" : "final",
    elapsedMs: Date.now() - t0,
    ...tally(rows),
    mythos,
  };
  const out = outIdx >= 0 ? args[outIdx + 1] : "";
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(summary, null, 2));
  }
  console.log(JSON.stringify(summary, null, 2));
  if (args.includes("--wafer")) {
    const WaferStress = require("./wafer-stress");
    const wrows = [];
    const w0 = Date.now();
    for (let seed = 1; seed <= limit; seed += 1) wrows.push(WaferStress.runWaferSession(seed));
    const wafer = { label: "wafer", elapsedMs: Date.now() - w0, ...WaferStress.tally(wrows) };
    console.log(JSON.stringify(wafer, null, 2));
    if (wafer.failures) process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { runSession, tally, MODES, checkStep, guided };
