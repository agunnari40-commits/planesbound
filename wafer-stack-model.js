"use strict";

/**
 * Planesbound wafer stack: layer order, guild progress, and story copy.
 * Story facing strings use "&" and contain no hyphens.
 * [FILLER] entries are invented to close gaps the atlas does not spell out.
 */
(function () {
  var PALETTE = {
    magpieBlack: "#0D1014",
    magpieWhite: "#F5F7F6",
    nightfrost: "#14263B",
    deepice: "#2B4F73",
    glacier: "#5A8FB5",
    rime: "#A5CDE3",
    frostglass: "#D6EAF4",
    emberAmber: "#E7872B",
    lanternGold: "#F6B84A",
    brass: "#B58A45",
    bone: "#D9D0BE",
  };

  var CHAOS_ARROW_COUNT = 8;
  var STORAGE_KEY = "planesbound-wafer-guild-v1";

  var UI = {
    eyebrow: "Planesbound gazetteer",
    title: "Wafer stack",
    back: "Atlas",
    help: "Drag to turn. Scroll or pinch to peel. Tap a wheel.",
    peel: "Peel",
    guild: "Adventurers Guild",
    guildIntro:
      "Six quests, one on each wafer, opened from the top downward. Finish the open quest & the next wafer peels into reach. Your progress stays in this browser.",
    blitsName: "Blits",
    blitsReckoning: "By my reckoning",
    atlasCta: "Open the atlas",
    atlasNote: "The atlas stays the default.",
    beyondHeading: "BEYOND",
    prev: "Previous",
    next: "Next",
    arrive: "Stand & name nothing",
    keepTruth: "Keep this truth",
    sealed:
      "The guild has not opened this work yet. Keep the quest above & this wafer peels into reach.",
    peeled: "Kept. The next wafer peels into reach.",
    kept: "Kept.",
    clear:
      "The guild board is clear. Six wafers walked, & the truths you marked stay in this browser.",
    wrongBearing:
      "That mark does not hold the lamp. The Lighthouse is the last true bearing.",
    readOn: "Read on to the lighthouse.",
    keepBearing: "Keep this bearing",
    unknown: "That gesture does not belong to this wafer.",
    webgl: "This browser cannot draw the stack. The guild board still keeps your place.",
    layerTab: "Layer",
    guildTab: "Guild",
    open: "Open",
    sealedMark: "Sealed",
  };

  var WAFERS = [
    {
      id: "gazetteer",
      order: 1,
      title: "Planesbound gazetteer",
      epithet: "Playable world map & narrative hub",
      glass: PALETTE.frostglass,
      filler: false,
      blits:
        "The face of this wafer is the Wheel. Find the Lighthouse & take the last true bearing.",
      paragraphs: [
        {
          filler: false,
          text: "This wafer is the playable world map & the narrative hub. Its face is the Wheel. Planesbound sits on mythos cosmology & thematic geometry. The Lighthouse is the last true bearing.",
        },
        {
          filler: true,
          text: "BEYOND is the far section past the shores. The Far Realms sit outside the Wheel. The spoken towns on the ice ward are the Ten Towns.",
        },
      ],
      bearings: [
        { id: "lighthouse", label: "The Lighthouse" },
        { id: "ice", label: "The Ice Wall" },
        { id: "limbo", label: "Limbo" },
        { id: "beyond", label: "BEYOND" },
      ],
      quest: {
        filler: true,
        title: "Take the bearing",
        detail: "Open the gazetteer wafer & find the Lighthouse.",
      },
    },
    {
      id: "white",
      order: 2,
      title: "White room spawn",
      epithet: "Arrive & name nothing",
      glass: PALETTE.magpieWhite,
      filler: true,
      blits:
        "This is the quartz chamber where we first take a place. Arrive, & name nothing yet.",
      paragraphs: [
        {
          filler: true,
          text: "A blank quartz chamber. A visitor & a will o' wisp take a place here before any name is spoken. The walls hold light & nothing else. Stand, & name nothing yet.",
        },
      ],
      quest: {
        filler: true,
        title: "Stand in the white room",
        detail: "Arrive at the spawn & name nothing yet.",
      },
    },
    {
      id: "wisp",
      order: 3,
      title: "Will o' wisp shapeshift system",
      epithet: "Lantern spark, courier mote, guide flame",
      glass: PALETTE.rime,
      filler: true,
      blits:
        "I can wear a lantern spark, a courier mote, or a guide flame. The Hunter never shapeshifts.",
      paragraphs: [
        {
          filler: true,
          text: "The will o' wisp may wear three shapes. A lantern spark for the near dark. A courier mote for a message that must cross. A guide flame for the one who walks. The Hunter never shapeshifts. This layer is the wisp only.",
        },
      ],
      forms: [
        { id: "spark", label: "Lantern spark", line: "A lantern spark for the near dark." },
        { id: "mote", label: "Courier mote", line: "A courier mote for a message that must cross." },
        { id: "flame", label: "Guide flame", line: "A guide flame for the one who walks." },
      ],
      quest: {
        filler: true,
        title: "Hold a shape",
        detail: "Choose one wisp form.",
      },
    },
    {
      id: "codex",
      order: 4,
      title: "Voynich codex astral sea",
      epithet: "A chart no clerk finishes",
      glass: PALETTE.glacier,
      filler: true,
      blits:
        "The codex is a chart no clerk finishes. Open a page & the sea becomes a road.",
      paragraphs: [
        {
          filler: true,
          text: "The Voynich codex drifts as an astral sea of translucent pages. It is a chart no clerk finishes. Reading it is navigation, not study.",
        },
      ],
      pages: [
        {
          id: "wound",
          title: "Page of the wound",
          text: "A circle of ice with a lamp drawn where a sun should be. The clerk stopped at the margin.",
        },
        {
          id: "towns",
          title: "Page of the towns",
          text: "Ten rings of speech on a white shore. The names are smudged. The count is ten. These are the Ten Towns.",
        },
        {
          id: "root",
          title: "Page of the root",
          text: "A seed drawn under the lamp, ink still wet. No clerk signed the chart.",
        },
      ],
      quest: {
        filler: true,
        title: "Read the unfinished chart",
        detail: "Open one page of the codex in the astral sea.",
      },
    },
    {
      id: "narrative",
      order: 5,
      title: "Planesbound narrative",
      epithet: "The Slide, the winter, the bearing",
      glass: PALETTE.deepice,
      filler: false,
      blits:
        "The Beastlands is falling into Limbo. The ice is a ward, & the lighthouse is the last true bearing.",
      paragraphs: [
        {
          filler: false,
          text: "Walk the one story. The Slide, the Black Winter, the lighthouse bearing, & the Morrowseed.",
        },
      ],
      beats: [
        {
          id: "slide",
          title: "The Slide",
          filler: false,
          paragraphs: [
            "The Beastlands is falling into Limbo. The ice is a ward, not weather. The lighthouse is the last true bearing.",
            "Planesbound occupies the mixing point. The wilderness sits where the Outlands ought to sit. Spoken gate towns still ring a center that has moved. Limbo eats from the east. The Lighthouse keeps a bearing. The Inner Ring is a curtain road from that lamp. The Far Realms sit outside the Wheel.",
          ],
        },
        {
          id: "winter",
          title: "The Black Winter",
          filler: true,
          paragraphs: [
            "The Black Winter is the ice ward with its true name spoken. It is not weather & it is not a season. It stands so the wound on the east cannot widen. The Ten Towns keep their speech on the near side of that ice. The far section past them is BEYOND, & the Wheel does not claim it.",
          ],
        },
        {
          id: "lighthouse",
          title: "The Lighthouse",
          filler: false,
          paragraphs: [
            "The black & white tower on the eastern headland of the Beastlands is a Planesbound holdfast, not a feature from the manuals. It does not warn ships. There are no ships. Its lamp keeps a bearing when the stars over Karasuthra start lying, & when the two overlapping cosmologies refuse to agree on which way is up.",
            "Seven flights, a cistern of river water, & a lantern room whose glass faces the chaos wound on purpose. The keepers call the top floor the Bearing. The lamp is tuned to the Daystar.",
            "From the Bearing you can take a curtain road to the Inner Ring & the Will o' Wisp Race.",
          ],
        },
        {
          id: "seed",
          title: "The Morrowseed",
          filler: true,
          paragraphs: [
            "The Morrowseed is the small living claim under the lamp. The winter does not own it. A keeper may still choose to keep it lit. That choice is the end of the Slide & the start of what is yours.",
          ],
        },
      ],
      quest: {
        filler: true,
        title: "Follow the Slide",
        detail: "Read the narrative wafer through to the lighthouse.",
      },
    },
    {
      id: "core",
      order: 6,
      title: "Gazetteer core",
      epithet: "Truth & sovereignty",
      glass: PALETTE.bone,
      filler: true,
      blits:
        "This tool is for truth & sovereignty. Mark one thing the winter does not get to keep.",
      paragraphs: [
        {
          filler: true,
          text: "The core of the gazetteer is a tool for truth & sovereignty. It does not add another country to the Wheel. It asks what is yours to choose, & what the winter claims. Mark one truth & keep it.",
        },
      ],
      truths: [
        { id: "bearing", label: "The bearing is mine to keep" },
        { id: "shape", label: "My shape is a choice, not a leash" },
        { id: "name", label: "My name is not the winter's claim" },
      ],
      quest: {
        filler: true,
        title: "Choose what is yours",
        detail: "Reach the core & mark one truth you will keep.",
      },
    },
  ];

  function waferById(id) {
    for (var i = 0; i < WAFERS.length; i += 1) {
      if (WAFERS[i].id === id) return WAFERS[i];
    }
    return null;
  }

  function indexOf(id) {
    for (var i = 0; i < WAFERS.length; i += 1) {
      if (WAFERS[i].id === id) return i;
    }
    return -1;
  }

  function createProgress() {
    return { done: [], wisp: null, page: null, truth: null, beat: 0 };
  }

  function cloneProgress(progress) {
    return {
      done: progress.done.slice(),
      wisp: progress.wisp,
      page: progress.page,
      truth: progress.truth,
      beat: progress.beat,
    };
  }

  function openIndex(progress) {
    for (var i = 0; i < WAFERS.length; i += 1) {
      if (progress.done.indexOf(WAFERS[i].id) === -1) return i;
    }
    return null;
  }

  function knownId(list, id) {
    if (!list) return false;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) return true;
    }
    return false;
  }

  function hydrate(raw) {
    var progress = createProgress();
    if (!raw || typeof raw !== "object") return progress;
    var seen = {};
    var sequential = [];
    var incoming = Array.isArray(raw.done) ? raw.done : [];
    for (var n = 0; n < incoming.length; n += 1) seen[incoming[n]] = true;
    for (var i = 0; i < WAFERS.length; i += 1) {
      if (!seen[WAFERS[i].id]) break;
      sequential.push(WAFERS[i].id);
    }
    progress.done = sequential;
    var wisp = waferById("wisp");
    var codex = waferById("codex");
    var core = waferById("core");
    var narrative = waferById("narrative");
    progress.wisp = knownId(wisp.forms, raw.wisp) ? raw.wisp : null;
    progress.page = knownId(codex.pages, raw.page) ? raw.page : null;
    progress.truth = knownId(core.truths, raw.truth) ? raw.truth : null;
    var beat = Number(raw.beat);
    if (!isFinite(beat)) beat = 0;
    var maxBeat = narrative.beats.length - 1;
    progress.beat = Math.max(0, Math.min(maxBeat, Math.floor(beat)));
    return progress;
  }

  function serialize(progress) {
    return JSON.stringify({
      done: progress.done,
      wisp: progress.wisp,
      page: progress.page,
      truth: progress.truth,
      beat: progress.beat,
    });
  }

  function setBeat(progress, index) {
    var next = cloneProgress(progress);
    var maxBeat = waferById("narrative").beats.length - 1;
    var beat = Number(index);
    if (!isFinite(beat)) beat = 0;
    next.beat = Math.max(0, Math.min(maxBeat, Math.floor(beat)));
    return next;
  }

  function quiet(progress) {
    return { progress: cloneProgress(progress), completed: false, nextIndex: null, message: "" };
  }

  function refuse(progress, message) {
    return { progress: cloneProgress(progress), completed: false, nextIndex: null, message: message };
  }

  function finish(progress, waferId, patch) {
    var next = cloneProgress(progress);
    if (patch) {
      if (patch.wisp) next.wisp = patch.wisp;
      if (patch.page) next.page = patch.page;
      if (patch.truth) next.truth = patch.truth;
    }
    if (next.done.indexOf(waferId) === -1) next.done.push(waferId);
    var nextIndex = openIndex(next);
    return {
      progress: next,
      completed: true,
      nextIndex: nextIndex,
      message: nextIndex === null ? UI.clear : UI.peeled,
    };
  }

  function gate(progress, waferId) {
    if (progress.done.indexOf(waferId) !== -1) return { ok: false, already: true };
    var index = indexOf(waferId);
    if (index < 0) return { ok: false, message: UI.unknown };
    var open = openIndex(progress);
    if (open === null) return { ok: false, message: UI.clear };
    if (index !== open) return { ok: false, message: UI.sealed };
    return { ok: true, index: index };
  }

  function applyAction(progress, action) {
    var type = action && action.type;
    var waferId = action && action.wafer;
    switch (type) {
      case "bearing":
        return bearingAction(progress, waferId, action.value);
      case "arrive":
        return arriveAction(progress, waferId);
      case "shape":
        return shapeAction(progress, waferId, action.value);
      case "page":
        return pageAction(progress, waferId, action.value);
      case "read":
        return readAction(progress, waferId, action.value);
      case "truth":
        return truthAction(progress, waferId, action.value);
      default:
        return refuse(progress, UI.unknown);
    }
  }

  function bearingAction(progress, waferId, value) {
    if (waferId !== "gazetteer") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    if (value !== "lighthouse") return refuse(progress, UI.wrongBearing);
    return finish(progress, waferId);
  }

  function arriveAction(progress, waferId) {
    if (waferId !== "white") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    return finish(progress, waferId);
  }

  function shapeAction(progress, waferId, value) {
    if (waferId !== "wisp") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    if (!knownId(waferById("wisp").forms, value)) return refuse(progress, UI.unknown);
    return finish(progress, waferId, { wisp: value });
  }

  function pageAction(progress, waferId, value) {
    if (waferId !== "codex") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    if (!knownId(waferById("codex").pages, value)) return refuse(progress, UI.unknown);
    return finish(progress, waferId, { page: value });
  }

  function narrativeKeepReady(progress) {
    var narrative = waferById("narrative");
    var lighthouseAt = 0;
    for (var i = 0; i < narrative.beats.length; i += 1) {
      if (narrative.beats[i].id === "lighthouse") lighthouseAt = i;
    }
    return progress.beat >= lighthouseAt && openIndex(progress) === indexOf("narrative");
  }

  function readAction(progress, waferId, value) {
    if (waferId !== "narrative") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    var beats = waferById("narrative").beats;
    var lighthouseAt = 0;
    for (var i = 0; i < beats.length; i += 1) {
      if (beats[i].id === "lighthouse") lighthouseAt = i;
    }
    if (value !== "lighthouse" || progress.beat < lighthouseAt) {
      return refuse(progress, UI.readOn);
    }
    return finish(progress, waferId);
  }

  function truthAction(progress, waferId, value) {
    if (waferId !== "core") return refuse(progress, UI.unknown);
    var gated = gate(progress, waferId);
    if (gated.already) return quiet(progress);
    if (!gated.ok) return refuse(progress, gated.message);
    if (!knownId(waferById("core").truths, value)) return refuse(progress, UI.unknown);
    return finish(progress, waferId, { truth: value });
  }

  function pushText(bucket, text) {
    if (typeof text === "string" && text) bucket.push(text);
  }

  function collectCopy() {
    var bucket = [];
    Object.keys(UI).forEach(function (key) {
      pushText(bucket, UI[key]);
    });
    WAFERS.forEach(function (wafer) {
      pushText(bucket, wafer.title);
      pushText(bucket, wafer.epithet);
      pushText(bucket, wafer.blits);
      (wafer.paragraphs || []).forEach(function (paragraph) {
        pushText(bucket, paragraph.text);
      });
      (wafer.bearings || []).forEach(function (bearing) {
        pushText(bucket, bearing.label);
      });
      (wafer.forms || []).forEach(function (form) {
        pushText(bucket, form.label);
        pushText(bucket, form.line);
      });
      (wafer.pages || []).forEach(function (page) {
        pushText(bucket, page.title);
        pushText(bucket, page.text);
      });
      (wafer.beats || []).forEach(function (beat) {
        pushText(bucket, beat.title);
        beat.paragraphs.forEach(function (paragraph) {
          pushText(bucket, paragraph);
        });
      });
      (wafer.truths || []).forEach(function (truth) {
        pushText(bucket, truth.label);
      });
      if (wafer.quest) {
        pushText(bucket, wafer.quest.title);
        pushText(bucket, wafer.quest.detail);
      }
    });
    return bucket;
  }

  function auditCopy(strings) {
    var problems = [];
    strings.forEach(function (text, index) {
      if (typeof text !== "string") {
        problems.push("entry " + index + " is not text");
        return;
      }
      if (/\band\b/i.test(text)) problems.push('"and" in: ' + text);
      if (/[-‑–—−]/.test(text)) problems.push("hyphen in: " + text);
      if (/icewind/i.test(text)) problems.push("old dale name in: " + text);
      if (/star of david|hexagram|six pointed|\b6 pointed\b/i.test(text)) {
        problems.push("forbidden star in: " + text);
      }
      if (/\bcanon\b/i.test(text)) problems.push("canon in: " + text);
    });
    return problems;
  }

  function sentenceCount(text) {
    return text
      .split(/[.!?]+/)
      .map(function (part) {
        return part.trim();
      })
      .filter(Boolean).length;
  }

  function chaosStarSvg() {
    var paths = [];
    var count = CHAOS_ARROW_COUNT;
    for (var i = 0; i < count; i += 1) {
      var angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      var x1 = 50 + Math.cos(angle) * 14;
      var y1 = 50 + Math.sin(angle) * 14;
      var x2 = 50 + Math.cos(angle) * 46;
      var y2 = 50 + Math.sin(angle) * 46;
      var left = angle + 2.55;
      var right = angle - 2.55;
      var lx = x2 + Math.cos(left) * 12;
      var ly = y2 + Math.sin(left) * 12;
      var rx = x2 + Math.cos(right) * 12;
      var ry = y2 + Math.sin(right) * 12;
      paths.push(
        "<path d=\"M" +
          x1.toFixed(1) +
          " " +
          y1.toFixed(1) +
          " L" +
          x2.toFixed(1) +
          " " +
          y2.toFixed(1) +
          " M" +
          lx.toFixed(1) +
          " " +
          ly.toFixed(1) +
          " L" +
          x2.toFixed(1) +
          " " +
          y2.toFixed(1) +
          " L" +
          rx.toFixed(1) +
          " " +
          ry.toFixed(1) +
          "\" />"
      );
    }
    return (
      '<svg class="chaos-star" viewBox="0 0 100 100" aria-hidden="true">' +
      paths.join("") +
      "</svg>"
    );
  }

  function fillerInventory() {
    var notes = [];
    WAFERS.forEach(function (wafer) {
      if (wafer.filler) {
        notes.push({ id: wafer.id, kind: "wafer", title: wafer.title });
      }
      (wafer.paragraphs || []).forEach(function (paragraph, index) {
        if (paragraph.filler) {
          notes.push({ id: wafer.id + ":paragraph:" + index, kind: "paragraph", title: wafer.title });
        }
      });
      (wafer.beats || []).forEach(function (beat) {
        if (beat.filler) notes.push({ id: "beat:" + beat.id, kind: "beat", title: beat.title });
      });
      if (wafer.quest && wafer.quest.filler) {
        notes.push({ id: "quest:" + wafer.id, kind: "quest", title: wafer.quest.title });
      }
    });
    notes.push({ id: "blits", kind: "guide", title: "Blits" });
    return notes;
  }

  var api = {
    PALETTE: PALETTE,
    CHAOS_ARROW_COUNT: CHAOS_ARROW_COUNT,
    STORAGE_KEY: STORAGE_KEY,
    UI: UI,
    WAFERS: WAFERS,
    waferById: waferById,
    indexOf: indexOf,
    createProgress: createProgress,
    hydrate: hydrate,
    serialize: serialize,
    setBeat: setBeat,
    openIndex: openIndex,
    narrativeKeepReady: narrativeKeepReady,
    applyAction: applyAction,
    collectCopy: collectCopy,
    auditCopy: auditCopy,
    sentenceCount: sentenceCount,
    chaosStarSvg: chaosStarSvg,
    fillerInventory: fillerInventory,
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundWaferStack = api;
})();
