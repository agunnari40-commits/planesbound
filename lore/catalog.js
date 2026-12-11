"use strict";

/**
 * Shared gazetteer depth: wheels, plots, & cross links.
 * Story facing strings live in the pack files.
 */
(function () {
  var CHROME = {
    section: "Wheels",
    kicker: "First wheel",
    plots: "Plots",
    back: "Return to the wheel",
    prompt: "Tap a world on the rim or the trunk.",
    touches: "Touches",
  };

  var SKIP = {
    id: true,
    layer: true,
    place: true,
    art: true,
    artSlot: true,
    accent: true,
    family: true,
    links: true,
  };

  function pushText(bucket, value) {
    if (typeof value === "string") {
      bucket.push(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(function (item) {
        pushText(bucket, item);
      });
      return;
    }
    if (value && typeof value === "object") {
      Object.keys(value).forEach(function (key) {
        if (SKIP[key]) return;
        if (typeof value[key] === "number" || typeof value[key] === "boolean") return;
        pushText(bucket, value[key]);
      });
    }
  }

  function packs() {
    var root = typeof globalThis !== "undefined" ? globalThis : window;
    return root.PlanesboundLorePacks || [];
  }

  function apply(planes) {
    packs().forEach(function (pack) {
      (pack.planes || []).forEach(function (extra) {
        var found = null;
        planes.forEach(function (plane) {
          if (plane.id === extra.id) found = plane;
        });
        if (!found) {
          planes.push(extra);
          return;
        }
        if (extra.wheels && !found.wheels) found.wheels = extra.wheels;
        if (extra.links && extra.links.length) {
          found.links = (found.links || []).concat(extra.links);
        }
        if (extra.sources && extra.sources.length) {
          found.sources = (found.sources || []).concat(extra.sources);
        }
      });
    });
    return planes;
  }

  function collectCopy() {
    var bucket = [];
    Object.keys(CHROME).forEach(function (key) {
      pushText(bucket, CHROME[key]);
    });
    packs().forEach(function (pack) {
      pushText(bucket, pack.planes || []);
    });
    return bucket;
  }

  function auditCopy(strings) {
    var problems = [];
    strings.forEach(function (text) {
      if (typeof text !== "string") {
        problems.push("entry is not text");
        return;
      }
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

  function echoProblems(planeList) {
    var problems = [];
    (planeList || []).forEach(function (plane) {
      (plane.wheels || []).forEach(function (wheel) {
        var blob = (wheel.overview || "") + " " + (wheel.epithet || "");
        if (wheel.name && blob.toLowerCase().indexOf(wheel.name.toLowerCase()) !== -1) {
          problems.push("wheel title echoed: " + wheel.name);
        }
        (wheel.worlds || []).forEach(function (world) {
          var line = (world.line || "") + " " + (world.hang || "");
          if (world.name && line.toLowerCase().indexOf(world.name.toLowerCase()) !== -1) {
            problems.push("world title echoed: " + world.name);
          }
        });
        (wheel.plots || []).forEach(function (plot) {
          var body = (plot.paragraphs || []).join(" ");
          if (plot.title && body.toLowerCase().indexOf(plot.title.toLowerCase()) !== -1) {
            problems.push("plot title echoed: " + plot.title);
          }
        });
      });
    });
    return problems;
  }

  var api = {
    chrome: CHROME,
    apply: apply,
    packs: packs,
    collectCopy: collectCopy,
    auditCopy: auditCopy,
    echoProblems: echoProblems,
    pushText: pushText,
  };

  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundLore = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})();
