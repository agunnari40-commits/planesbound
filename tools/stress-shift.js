#!/usr/bin/env node
"use strict";

/**
 * Shapeshift griefer swarm. 10_000 seeded sessions.
 * A third are guided ascents, a third mash inputs, a third send garbage.
 *
 *   node tools/stress-shift.js
 */

const fs = require("fs");
const path = require("path");
const Shift = require("../shift-systems");

const N = Number(process.argv[2]) || 10000;
const failures = [];
const tally = { guided: 0, random: 0, nasty: 0, won: 0 };

const started = Date.now();
for (let seed = 1; seed <= N; seed++) {
  const kind = seed % 3 === 0 ? "guided" : seed % 3 === 1 ? "random" : "nasty";
  tally[kind] += 1;
  const row = Shift.runGriefer(seed, kind);
  if (row.won) tally.won += 1;
  if (row.failure) {
    failures.push(row);
    if (failures.length >= 12) break;
  }
}
const ms = Date.now() - started;
const report = {
  sessions: N,
  ms,
  tally,
  failures: failures.length,
  sample: failures.slice(0, 5),
  era: Shift.ERA,
  today: Shift.metronome({ year: 2026, month: 12, day: 17 }),
};

const out = path.join(__dirname, "..", "docs", "morrowroot", "shift-stress-report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exit(1);
