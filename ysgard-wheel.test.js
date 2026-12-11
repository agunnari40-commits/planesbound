"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Ysgard = require("./ysgard-wheel.js");
const Wafers = require("./wafer-stack-model.js");

const WORLD_NAMES = [
  "Asgard",
  "Vanaheim",
  "Álfheim",
  "Midgard",
  "Jötunheim",
  "Svartálfheim",
  "Niflheim",
  "Muspelheim",
  "Helheim",
];

function audit(strings) {
  const problems = [];
  strings.forEach((text) => {
    if (/\band\b/i.test(text)) problems.push('"and" in: ' + text);
    if (/[-‑–—−]/.test(text)) problems.push("hyphen in: " + text);
    if (/bible/i.test(text)) problems.push("bible in: " + text);
    if (/icewind/i.test(text)) problems.push("old dale name in: " + text);
    if (/2040/.test(text)) problems.push("2040 in: " + text);
    if (/✡|✡️|hexagram|six pointed|\b6 pointed\b|star of david/i.test(text)) {
      problems.push("forbidden star in: " + text);
    }
  });
  return problems;
}

describe("Yggdrasil wheel", () => {
  const plane = Ysgard.plane;
  const wheel = plane.wheels[0];

  it("keeps Yggdrasil as the first wheel of Ysgard", () => {
    assert.equal(plane.name, "Ysgard");
    assert.equal(plane.wheels.length, 1);
    assert.equal(wheel.order, 1);
    assert.equal(wheel.name, "Yggdrasil");
    assert.equal(wheel.id, "yggdrasil");
  });

  it("keeps the modelled layers beside the wheel", () => {
    assert.deepEqual(
      plane.layers.map((layer) => layer.name),
      ["Ysgard", "Muspelheim", "Nidavellir"]
    );
    assert.deepEqual(
      plane.layers.map((layer) => layer.epithet),
      ["The earthbergs of glory", "The fire peaks", "The deep forges"]
    );
  });

  it("hangs the nine worlds from the wheel and the tree", () => {
    assert.deepEqual(
      wheel.worlds.map((world) => world.name),
      WORLD_NAMES
    );
    assert.equal(wheel.worlds.length, 9);
    const byId = Object.fromEntries(wheel.worlds.map((world) => [world.id, world]));
    ["asgard", "vanaheim", "alfheim", "jotunheim"].forEach((id) => {
      assert.equal(byId[id].layer, "ysgard", id);
      assert.equal(byId[id].place, "rim", id);
    });
    assert.equal(byId.midgard.layer, "trunk");
    assert.equal(byId.midgard.place, "center");
    assert.equal(byId.muspelheim.layer, "muspelheim");
    assert.equal(byId.svartalfheim.layer, "nidavellir");
    assert.equal(byId.svartalfheim.epithet, "Niðavellir");
    assert.equal(byId.niflheim.layer, "root");
    assert.equal(byId.helheim.layer, "root");
  });

  it("opens five story plots", () => {
    assert.deepEqual(
      wheel.plots.map((plot) => plot.title),
      ["Roots & wells", "Creatures", "Nine nights", "Ragnarök", "Iso tammi"]
    );
    const nights = wheel.plots.find((plot) => plot.id === "nights");
    assert.match(nights.paragraphs.join(" "), /47600/);
    assert.ok(nights.runes);
    const oak = wheel.plots.find((plot) => plot.id === "oak");
    assert.match(oak.paragraphs.join(" "), /Lighthouse Island/);
    assert.match(oak.paragraphs.join(" "), /maailmanpuu/);
    const wells = wheel.plots.find((plot) => plot.id === "wells");
    assert.match(wells.paragraphs.join(" "), /Urðarbrunnr/);
    assert.match(wells.paragraphs.join(" "), /Mímisbrunnr/);
    assert.match(wells.paragraphs.join(" "), /Hvergelmir/);
    const creatures = wheel.plots.find((plot) => plot.id === "creatures");
    assert.match(creatures.paragraphs.join(" "), /Veðrfölnir/);
    assert.match(creatures.paragraphs.join(" "), /Ratatoskr/);
    assert.match(creatures.paragraphs.join(" "), /Duraþrór/);
  });

  it("keeps new copy free of and, hyphens, bible, the old dale, 2040, and a six pointed star", () => {
    assert.deepEqual(audit(Ysgard.collectCopy()), []);
    const source = fs.readFileSync(path.join(__dirname, "ysgard-wheel.js"), "utf8");
    assert.equal(source.includes("-"), false);
    assert.equal(/\band\b/i.test(source), false);
    assert.equal(/bible|icewind|2040|✡|✡️/i.test(source), false);
  });

  it("leaves the BEYOND section name in place", () => {
    assert.equal(Wafers.UI.beyondHeading, "BEYOND");
  });
});
