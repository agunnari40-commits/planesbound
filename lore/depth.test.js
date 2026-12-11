"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const loreDir = __dirname;
for (const name of ["inner.js", "outer.js", "other.js"]) {
  const file = path.join(loreDir, name);
  if (fs.existsSync(file)) require(file);
}
const Catalog = require("./catalog.js");
const Ysgard = require("../ysgard-wheel.js");
const Wafers = require("../wafer-stack-model.js");

const INNER = [
  "fire",
  "water",
  "air",
  "earth",
  "positive",
  "negative",
  "ethereal",
  "dust",
  "mineral",
  "astral-sea",
  "digital-void",
  "magma",
  "ooze",
  "ice",
  "smoke",
];

function allPlanes() {
  return Catalog.packs().flatMap((pack) => pack.planes);
}

describe("gazetteer depth", () => {
  it("audits every new lore string", () => {
    assert.deepEqual(Catalog.auditCopy(Catalog.collectCopy()), []);
    assert.deepEqual(Catalog.echoProblems(allPlanes()), []);
  });

  it("gives every packed plane a wheel and four to six plots", () => {
    const planes = allPlanes();
    assert.ok(planes.length >= INNER.length);
    planes.forEach((plane) => {
      if (!plane.name) return;
      assert.equal(plane.wheels.length, 1, plane.id);
      const wheel = plane.wheels[0];
      assert.equal(wheel.order, 1, plane.id);
      assert.ok(wheel.worlds.length >= 3, plane.id);
      assert.ok(wheel.plots.length >= 4 && wheel.plots.length <= 6, plane.id + " plots " + wheel.plots.length);
      assert.ok(plane.sources && plane.sources.length >= 1, plane.id);
      wheel.plots.forEach((plot) => {
        assert.ok(plot.paragraphs && plot.paragraphs.length >= 1, plane.id + " " + plot.id);
      });
    });
  });

  it("keeps touches reciprocal", () => {
    const merged = new Map();
    allPlanes().forEach((plane) => {
      const entry = merged.get(plane.id) || new Set();
      (plane.links || []).forEach((id) => entry.add(id));
      merged.set(plane.id, entry);
    });
    const missing = [];
    merged.forEach((targets, id) => {
      targets.forEach((other) => {
        const back = merged.get(other);
        if (!back || !back.has(id)) missing.push(other + " does not touch " + id);
      });
    });
    assert.deepEqual(missing, []);
  });

  it("covers the inner shores", () => {
    const ids = allPlanes().map((plane) => plane.id);
    INNER.forEach((id) => assert.ok(ids.includes(id), id));
  });

  it("keeps Yggdrasil and the BEYOND heading", () => {
    assert.equal(Ysgard.plane.wheels[0].name, "Yggdrasil");
    assert.equal(Ysgard.plane.wheels[0].order, 1);
    assert.equal(Wafers.UI.beyondHeading, "BEYOND");
  });
});
