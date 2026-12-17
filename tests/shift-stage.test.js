"use strict";

const { describe, it, before } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

function gain() {
  return {
    value: 0,
    setTargetAtTime() {},
    cancelScheduledValues() {},
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
  };
}

function oscillator() {
  const node = {
    type: "sine",
    frequency: { value: 0, setTargetAtTime() {}, setValueAtTime() {} },
    started: false,
    stopped: false,
    connect() {},
    disconnect() {},
    start() { node.started = true; },
    stop() { node.stopped = true; },
  };
  return node;
}

function installDom() {
  const classes = new Set();
  const canvas = {
    clientWidth: 320,
    clientHeight: 240,
    width: 320,
    height: 240,
    style: {},
    setAttribute() {},
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 320, height: 240 };
    },
    addEventListener() {},
    getContext() {
      return {
        setTransform() {},
        fillRect() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        fill() {},
        save() {},
        restore() {},
        arc() {},
        fillText() {},
        measureText() { return { width: 0 }; },
        canvas: canvas,
      };
    },
  };
  const nodes = {
    shiftCanvas: canvas,
    shiftLive: { textContent: "" },
    shiftRoot: { hidden: false },
  };
  const store = new Map();
  global.localStorage = {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, String(value)); },
  };
  global.document = {
    body: {
      classList: {
        contains(name) { return classes.has(name); },
        add(name) { classes.add(name); },
        remove(name) { classes.delete(name); },
      },
      appendChild() {},
    },
    head: { appendChild() {} },
    readyState: "complete",
    getElementById(id) { return nodes[id] || null; },
    createElement() { return { id: "", rel: "", href: "" }; },
    addEventListener() {},
  };
  global.window = global;
  global.addEventListener = function addEventListener() {};
  global.removeEventListener = function removeEventListener() {};
  global.location = { search: "" };
  global.performance = { now: () => 1000 };
  global.matchMedia = () => ({ matches: false });
  global.requestAnimationFrame = (fn) => {
    global.__shiftRaf = fn;
    return 7;
  };
  global.cancelAnimationFrame = (id) => {
    global.__shiftCancelled = id;
  };
  global.AudioContext = function AudioContext() {
    this.state = "running";
    this.currentTime = 0;
    this.createGain = () => ({ gain: gain(), connect() {}, disconnect() {} });
    this.createOscillator = () => oscillator();
    this.close = () => {
      this.state = "closed";
    };
  };
  global.__shiftClasses = classes;
}

describe("shapeshift stage lifecycle", { concurrency: 1 }, () => {
  let stage;

  before(() => {
    installDom();
    require(path.join(__dirname, "..", "shift-systems.js"));
    require(path.join(__dirname, "..", "shift-stage.js"));
    stage = global.PlanesboundShiftStage;
    stage.boot({});
  });

  it("Escape on the standalone page leaves the wheel running", () => {
    assert.equal(stage.isRunning(), true);
    global.__shiftClasses.add("shift-page");
    stage.pressKey("Escape", true);
    assert.equal(stage.isRunning(), true);
    assert.equal(global.__shiftCancelled, undefined);
  });

  it("a cancelled pointer drops steer and act", () => {
    stage.holdSteer();
    assert.equal(stage.steerHeld(), true);
    stage.releasePointer();
    assert.equal(stage.steerHeld(), false);
    const src = require("node:fs").readFileSync(path.join(__dirname, "..", "shift-stage.js"), "utf8");
    assert.match(src, /pointercancel", releasePointer/);
    assert.match(src, /lostpointercapture", releasePointer/);
  });

  it("closing the stage stops the bed and pulse oscillators", () => {
    global.__shiftClasses.delete("shift-page");
    stage.pressKey("KeyE", true);
    const live = stage.audioNodes();
    assert.ok(live, "audio should be running before close");
    assert.equal(live.bed.started, true);
    assert.equal(live.pulseOsc.started, true);
    stage.pressKey("Escape", true);
    assert.equal(stage.isRunning(), false);
    assert.equal(live.bed.stopped, true);
    assert.equal(live.pulseOsc.stopped, true);
    assert.equal(live.ctx.state, "closed");
    assert.equal(stage.audioNodes(), null);
  });
});
