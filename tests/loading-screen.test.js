"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const policy = require("../loading-screen.js");

describe("loading screen dismiss", () => {
  it("stays up while the gates are still shut", () => {
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 1000, gatesPassed: false }), false);
  });

  it("dismisses when the gates pass", () => {
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 500, gatesPassed: true }), true);
  });

  it("dismisses after the short timeout even if a gate is still shut", () => {
    assert.equal(policy.AUTO_DISMISS_MS, 4000);
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 4000, gatesPassed: false }), true);
  });

  it("keeps Enter Atlas as an instant skip, and a held open page stays", () => {
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 10, skip: true, gatesPassed: false }), true);
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 9000, holdOpen: true, gatesPassed: true }), false);
    assert.equal(policy.shouldDismissLoading({ elapsedMs: 10, holdOpen: true, skip: true }), true);
  });
});
