#!/usr/bin/env node
"use strict";

/**
 * Adversarial sessions across the thirteen vista domains.
 *   node tools/vistas-swarm.js
 *   node tools/vistas-swarm.js --limit 10000 --out docs/morrowroot/vistas-swarm.json
 */

const fs = require("fs");
const path = require("path");
const V = require("../vistas-rules");

function main() {
  const args = process.argv.slice(2);
  const limitIdx = args.indexOf("--limit");
  const outIdx = args.indexOf("--out");
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 10000;
  const t0 = Date.now();
  const byDomain = {};
  let failures = 0;
  const examples = [];
  for (let seed = 1; seed <= limit; seed += 1) {
    const row = V.grieferSession(seed);
    if (!byDomain[row.id]) byDomain[row.id] = { pass: 0, fail: 0 };
    if (row.failure) {
      failures += 1;
      byDomain[row.id].fail += 1;
      if (examples.length < 8) examples.push(row);
    } else {
      byDomain[row.id].pass += 1;
    }
  }
  const summary = {
    label: "vistas-griefer",
    sessions: limit,
    passes: limit - failures,
    failures: failures,
    elapsedMs: Date.now() - t0,
    byDomain: byDomain,
    examples: examples,
  };
  const out = outIdx >= 0 ? args[outIdx + 1] : "";
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(summary, null, 2));
  }
  console.log(JSON.stringify(summary, null, 2));
  if (failures) process.exitCode = 1;
}

if (require.main === module) main();
