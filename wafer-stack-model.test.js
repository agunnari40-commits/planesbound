"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Model = require("./wafer-stack-model.js");

const ORDER = ["gazetteer", "white", "wisp", "codex", "narrative", "core"];

describe("wafer stack copy", () => {
  it("uses & and refuses hyphens, the old dale name, and a six pointed star", () => {
    const problems = Model.auditCopy(Model.collectCopy());
    assert.deepEqual(problems, []);
  });

  it("names BEYOND and the Ten Towns", () => {
    const blob = Model.collectCopy().join("\n");
    assert.match(blob, /BEYOND/);
    assert.match(blob, /Ten Towns/);
  });

  it("gives Blits one or two sentences on every wafer", () => {
    Model.WAFERS.forEach((wafer) => {
      const count = Model.sentenceCount(wafer.blits);
      assert.ok(count >= 1 && count <= 2, wafer.id + " has " + count);
    });
  });

  it("draws only the eight arrow Star of Chaos", () => {
    const svg = Model.chaosStarSvg();
    assert.equal(Model.CHAOS_ARROW_COUNT, 8);
    assert.equal((svg.match(/<path/g) || []).length, 8);
    assert.doesNotMatch(svg, /polygon|hexagram|david/i);
  });
});

describe("wafer stack order and filler", () => {
  it("stacks six wafers from the gazetteer down to the core", () => {
    assert.deepEqual(
      Model.WAFERS.map((wafer) => wafer.id),
      ORDER
    );
    assert.deepEqual(
      Model.WAFERS.map((wafer) => wafer.order),
      [1, 2, 3, 4, 5, 6]
    );
  });

  it("keeps the Slide and the lighthouse from the atlas, and flags invented beats", () => {
    const narrative = Model.waferById("narrative");
    const byId = Object.fromEntries(narrative.beats.map((beat) => [beat.id, beat]));
    assert.equal(byId.slide.filler, false);
    assert.equal(byId.lighthouse.filler, false);
    assert.match(byId.slide.paragraphs[0], /Beastlands is falling into Limbo/);
    assert.match(byId.lighthouse.paragraphs[0], /Karasuthra/);
    assert.equal(byId.winter.filler, true);
    assert.equal(byId.seed.filler, true);
    assert.equal(Model.waferById("white").filler, true);
    assert.equal(Model.waferById("wisp").filler, true);
    assert.equal(Model.waferById("codex").filler, true);
    assert.equal(Model.waferById("core").filler, true);
    assert.equal(Model.waferById("wisp").forms.length, 3);
    const notes = Model.fillerInventory().map((note) => note.id);
    assert.ok(notes.includes("beat:winter"));
    assert.ok(notes.includes("beat:seed"));
    assert.ok(notes.includes("blits"));
  });
});

describe("adventurers guild", () => {
  it("opens quests from the top and ignores a skipped wafer", () => {
    let progress = Model.createProgress();
    assert.equal(Model.openIndex(progress), 0);

    const skipped = Model.applyAction(progress, {
      type: "shape",
      wafer: "wisp",
      value: "flame",
    });
    assert.equal(skipped.completed, false);
    assert.equal(skipped.progress.done.length, 0);

    const wrong = Model.applyAction(progress, {
      type: "bearing",
      wafer: "gazetteer",
      value: "limbo",
    });
    assert.equal(wrong.completed, false);
    assert.match(wrong.message, /Lighthouse/);

    const bearing = Model.applyAction(progress, {
      type: "bearing",
      wafer: "gazetteer",
      value: "lighthouse",
    });
    assert.equal(bearing.completed, true);
    assert.equal(bearing.nextIndex, 1);
    progress = bearing.progress;

    progress = Model.applyAction(progress, { type: "arrive", wafer: "white" }).progress;
    const shape = Model.applyAction(progress, {
      type: "shape",
      wafer: "wisp",
      value: "mote",
    });
    assert.equal(shape.completed, true);
    assert.equal(shape.progress.wisp, "mote");
    progress = shape.progress;

    const page = Model.applyAction(progress, {
      type: "page",
      wafer: "codex",
      value: "towns",
    });
    assert.equal(page.progress.page, "towns");
    progress = page.progress;

    const early = Model.applyAction(progress, {
      type: "read",
      wafer: "narrative",
      value: "lighthouse",
    });
    assert.equal(early.completed, false);
    assert.equal(Model.narrativeKeepReady(progress), false);

    progress = Model.setBeat(progress, 2);
    assert.equal(Model.narrativeKeepReady(progress), true);
    const read = Model.applyAction(progress, {
      type: "read",
      wafer: "narrative",
      value: "lighthouse",
    });
    assert.equal(read.completed, true);
    progress = read.progress;

    const truth = Model.applyAction(progress, {
      type: "truth",
      wafer: "core",
      value: "bearing",
    });
    assert.equal(truth.completed, true);
    assert.equal(truth.nextIndex, null);
    assert.equal(truth.progress.truth, "bearing");
    assert.equal(Model.openIndex(truth.progress), null);
  });

  it("keeps only an unbroken prefix when hydrating a save", () => {
    const progress = Model.hydrate({
      done: ["gazetteer", "core", "white"],
      wisp: "nope",
      page: "wound",
      truth: "shape",
      beat: 9,
    });
    assert.deepEqual(progress.done, ["gazetteer", "white"]);
    assert.equal(progress.done.includes("core"), false);
    assert.equal(progress.wisp, null);
    assert.equal(progress.page, "wound");
    assert.equal(progress.truth, "shape");
    assert.equal(progress.beat, 3);
    const round = Model.hydrate(JSON.parse(Model.serialize(progress)));
    assert.deepEqual(round, progress);
  });
});

describe("atlas route", () => {
  it("leaves the gazetteer in place and adds a stack route", () => {
    const index = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert.match(index, /id="map"/);
    assert.match(index, /id="folio"/);
    assert.match(index, /id="rail"/);
    assert.match(index, /INNER PLANES CAMPAIGN MAP/);
    assert.match(index, /href="stack\.html"/);
    assert.match(index, /get\("view"\) === "stack"/);
    const stack = fs.readFileSync(path.join(__dirname, "stack.html"), "utf8");
    assert.match(stack, /id="stackCanvas"/);
    assert.match(stack, /wafer-stack-model\.js/);
    assert.doesNotMatch(stack, /icewind|hexagram|star of david/i);
  });
});
