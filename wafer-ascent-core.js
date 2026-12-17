"use strict";

/**
 * Wafer Ascent rules. Headless. Each domain keeps its own shift and discover.
 * The director spends wonder, tension, and rest. Pity, rubber banding, and oneshot live here.
 */
(function () {
  var Cal = typeof require === "function" ? require("./planesbound-calendar") : globalThis.PlanesboundCalendar;

  var BANNED = [/\bbible\b/i, /icewind\s*dale/i, /ten\s*hearths/i, /2040/, /✡|✡️|hexagram|six pointed|\b6 pointed\b/i];

  var STRINGS = [
    "Peel, look, climb.",
    "Blocked. That gesture does not belong to this wheel.",
    "Blocked. That skin is not on this wheel.",
    "Blocked. You already hold this wheel's light.",
    "Blocked. The wheel has not peeled.",
    "Blocked. Stillness is the only door here.",
    "Blocked. Stillness freezes the peel.",
    "Between beats the climb does not hear you.",
    "The beast already wears that face.",
    "Skin peels. The beast takes the face you left.",
    "A claimed blow is refused. The wheel itself rolls.",
    "The wheel catches you.",
    "Pity. A seam opens.",
    "Glint settles in the glass.",
    "The year completes. You are the filament.",
    "A light crosses the wheel unasked.",
    "The hub wears the eight arrow Star of Chaos.",
    "The keepers date this crown to the year 47600.",
    "The Ten Towns keep ten lamps on the rim.",
    "A mistake. One wheel drops.",
    "The stack braces against the gift.",
  ];

  function phaseOf(d) {
    if (d.rest >= d.wonder && d.rest >= d.tension && d.rest > 0) return "rest";
    if (d.tension > d.wonder && d.tension > 0) return "tension";
    if (d.wonder > 0) return "wonder";
    return "still";
  }

  function bedUnder(slot) {
    if (!slot || slot.kind === "silence" || slot.gain === 0) return 0;
    var factor = [0.22, 0.3, 0.42, 0.58, 0.75, 0.9][slot.priority];
    if (factor == null) factor = 0.75;
    return 0.04 * factor;
  }

  function hearsSlot(muted, slot) {
    if (muted) return false;
    if (!slot || slot.kind === "silence" || !slot.gain) return false;
    return true;
  }

  var DOMAINS = [
    {
      id: "silence",
      month: "Umactilis",
      name: "Silence",
      epithet: "The first glass, after the cross",
      line: "The wheel is empty on purpose. Be still until the quiet grows a skin, then peel it.",
      resonant: "breath",
      forms: [
        { id: "breath", label: "Held breath" },
        { id: "hush", label: "Empty hush" },
        { id: "glass", label: "Bare glass" },
      ],
      verb: "Listen",
      climbWord: "Rise through nothing",
      restLine: "The quiet grows a skin.",
      found: "Under the quiet, a light that was always yours.",
      miss: "Stillness is the only door here.",
      art: null,
      fog: "#07080c",
      glass: "#d5e4ee",
      core: "#f4f7f6",
      accent: "#9eb8c8",
      sound: { id: "cross-silence", kind: "silence", gain: 0, priority: 0, freq: 0, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "breath" ? "You peel into a held breath." : "The peel is only more quiet.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.still && state.form === "breath", function () {});
      },
      canAscend: function (state) {
        return state.ready && state.still;
      },
      guide: function (state) {
        if (state.form !== "breath") return { type: "shift", form: "breath" };
        if (!state.still) return { type: "rest" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "flame",
      month: "July",
      name: "Sea of Flame",
      epithet: "Heat that wants a body",
      line: "Shift into ember. The flame climbs your outline. Look, then shed what would crack the glass.",
      resonant: "ember",
      forms: [
        { id: "ember", label: "Ember skin" },
        { id: "cinder", label: "Cinder moth" },
        { id: "ash", label: "Ash veil" },
      ],
      verb: "Shed the heat",
      climbWord: "Climb the updraft",
      restLine: "You stop feeding the flame.",
      found: "The heat leaves with the old skin. Something brighter stays.",
      miss: "The flame has nothing to shed.",
      art: "art/fire.png",
      fog: "#140806",
      glass: "#e7872b",
      core: "#f6b84a",
      accent: "#ffb15a",
      sound: { id: "flame-updraft", kind: "tone", gain: 0.06, priority: 5, freq: 196, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        if (form === "ember") state.heat += 1;
        if (state.heat >= 3) {
          state.heat = 0;
          state.still = true;
          log(state, "The glass flares. The stack holds you still.");
        } else {
          log(state, form === "ember" ? "Ember climbs the outline." : "That skin does not take the heat.");
        }
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "ember" && state.heat >= 1, function () {
          state.heat = 0;
        });
      },
      guide: function (state) {
        if (state.discovered) return { type: "ascend" };
        if (state.form !== "ember" || state.heat < 1) return { type: "shift", form: "ember" };
        return { type: "discover" };
      },
    },
    {
      id: "deep",
      month: "August",
      name: "Endless Deep",
      epithet: "Up is a kind of drowning",
      line: "The lung loans you momentum. You find the gate only while moving. The climb spends the loan.",
      resonant: "lung",
      forms: [
        { id: "lung", label: "Glass lung" },
        { id: "pearl", label: "Sunk pearl" },
        { id: "tide", label: "Inverted tide" },
      ],
      verb: "Sink upward",
      climbWord: "Spend the loan",
      restLine: "You hover. The deep does not like a hover.",
      found: "The gate was above you because down had turned over.",
      miss: "The lung has no momentum.",
      art: "art/water.png",
      fog: "#061018",
      glass: "#2b4f73",
      core: "#7ec8e3",
      accent: "#d6eaf4",
      sound: { id: "deep-caustic", kind: "tone", gain: 0.05, priority: 5, freq: 174, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        if (form === "lung") state.momentum = Math.max(state.momentum, 1);
        log(state, form === "lung" ? "A lung of glass loans you speed." : "The water does not fill that shape.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "lung" && state.momentum > 0, function () {});
      },
      onLeave: function (state) {
        state.momentum = 0;
      },
      guide: function (state) {
        if (state.form !== "lung" || state.momentum <= 0) return { type: "shift", form: "lung" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "blue",
      month: "September",
      name: "Boundless Blue",
      epithet: "A sightline with almost nothing on it",
      line: "The thread you choose does not land yet. It waits in the hand. The next gesture is the one the wind keeps.",
      resonant: "thread",
      forms: [
        { id: "thread", label: "Wind thread" },
        { id: "speck", label: "Far speck" },
        { id: "clear", label: "Clear air" },
      ],
      verb: "Loose the thread",
      climbWord: "Follow the speck",
      restLine: "You hold the thread closed in the fist.",
      found: "The wind kept the thread. The speck was the true distance.",
      miss: "The thread is still in the hand.",
      art: "art/air.png",
      fog: "#101820",
      glass: "#c5d8e6",
      core: "#f5f7f6",
      accent: "#f6b84a",
      sound: { id: "blue-thread", kind: "tone", gain: 0.04, priority: 5, freq: 330, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.buffer = form;
        state.still = false;
        state.quiet = 0;
        log(state, "The choice waits in the hand. The wind has not kept it yet.");
        return tick(state, null);
      },
      discover: function (state) {
        if (state.buffer) {
          state.form = state.buffer;
          state.buffer = null;
          log(state, "The wind keeps what the hand let go.");
        }
        return resolveDiscover(state, state.form === "thread", function () {});
      },
      guide: function (state) {
        if (state.buffer !== "thread" && state.form !== "thread") return { type: "shift", form: "thread" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "beast",
      month: "October",
      name: "Home of the Beast",
      epithet: "Clay that remembers the face you left",
      line: "The beast wears whatever you just shed. The Ten Towns keep ten lamps on the rim. They do not share a face.",
      resonant: "clay",
      forms: [
        { id: "clay", label: "Clay marrow" },
        { id: "antler", label: "Shed antler" },
        { id: "track", label: "Warm track" },
      ],
      verb: "Meet the beast",
      climbWord: "Leave the track",
      restLine: "You stand. The beast stands in your old shape.",
      found: "The beast keeps the face you left. The new one is luminous clay.",
      miss: "The beast already wears that face.",
      art: "art/earth-beast.png",
      fog: "#120e0a",
      glass: "#8a6240",
      core: "#d9d0be",
      accent: "#c4552a",
      sound: { id: "beast-track", kind: "tone", gain: 0.05, priority: 4, freq: 110, felt: false },
      onArrive: function (state) {
        state.beastEcho = "antler";
      },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        if (form === state.beastEcho) return fail(state, "The beast already wears that face.");
        var shed = state.form;
        state.form = form;
        state.beastEcho = shed;
        state.still = false;
        state.quiet = 0;
        log(state, "Skin peels. The beast takes the face you left.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "clay", function () {});
      },
      guide: function (state) {
        if (state.form !== "clay") return { type: "shift", form: "clay" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "void",
      month: "November",
      name: "Void That Feeds",
      epithet: "An offering, not a prize",
      line: "Looking is eating. You climb by giving a glint back to the dark, down to the last light you may keep.",
      resonant: "rim",
      forms: [
        { id: "rim", label: "Bright rim" },
        { id: "hole", label: "Open hole" },
        { id: "mote", label: "Fed mote" },
      ],
      verb: "Offer",
      climbWord: "Leave the offering",
      restLine: "You close your eyes. The void is patient.",
      found: "The dark takes the offering. It leaves you the rim.",
      miss: "You looked with empty hands, in the wrong skin.",
      art: "art/negative-shade.png",
      fog: "#000000",
      glass: "#14181c",
      core: "#f5f7f6",
      accent: "#5a8fb5",
      sink: true,
      sound: { id: "void-offer", kind: "tone", gain: 0.04, priority: 3, freq: 92, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "rim" ? "A rim of light is all you keep." : "The void does not wear that.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "rim", function () {
          if (state.glint > 0) state.glint -= 1;
          else state.lumen = Math.max(1, state.lumen - 1);
          state.offered = true;
        });
      },
      guide: function (state) {
        if (state.form !== "rim") return { type: "shift", form: "rim" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "dragon",
      month: "December",
      name: "Dragon",
      epithet: "A heartbeat in the teeth",
      line: "The wheel is a ribcage. Act on the beat. Between beats the climb does not hear you.",
      resonant: "scale",
      forms: [
        { id: "scale", label: "Scale light" },
        { id: "tooth", label: "Tooth tick" },
        { id: "coal", label: "Heart coal" },
      ],
      verb: "On the beat",
      climbWord: "Leave on the beat",
      restLine: "You wait. The heart answers.",
      found: "The beat lands in the teeth. The ribcage lets you through.",
      miss: "Off the heart, the wheel is deaf.",
      art: "art/races/dragon-european.png",
      fog: "#100406",
      glass: "#6b1d1d",
      core: "#e7872b",
      accent: "#f6b84a",
      sound: { id: "dragon-heartbeat", kind: "heartbeat", gain: 0.22, priority: 0, freq: 48, felt: true },
      shift: function (state, form) {
        if (!onBeat(state)) return missBeat(state);
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "scale" ? "Scale light answers the heart." : "That skin misses the rib.");
        return tick(state, null);
      },
      discover: function (state) {
        if (!onBeat(state)) return missBeat(state);
        return resolveDiscover(state, state.form === "scale", function () {});
      },
      canAscend: function (state) {
        return state.ready && onBeat(state);
      },
      onLeave: function (state) {
        state.momentum = 1;
      },
      guide: function (state) {
        var even = onBeat(state);
        if (state.form !== "scale") return even ? { type: "shift", form: "scale" } : { type: "rest" };
        if (!state.discovered) return even ? { type: "discover" } : { type: "rest" };
        return even ? { type: "ascend" } : { type: "rest" };
      },
    },
    {
      id: "freeze",
      month: "January",
      name: "Seam of Freeze",
      epithet: "Momentum, or the peel glasses over",
      line: "Stillness freezes the peel shut. Carry speed from the last climb or make your own. The next wheel inherits it.",
      resonant: "filament",
      forms: [
        { id: "filament", label: "Frost filament" },
        { id: "plate", label: "Glass plate" },
        { id: "crack", label: "Running crack" },
      ],
      verb: "Keep moving",
      climbWord: "Carry the speed",
      restLine: "You slow. The seam begins to glass.",
      found: "The crack stays open because you did not stop.",
      miss: "Stillness freezes the peel.",
      art: "art/ice.png",
      fog: "#0c141c",
      glass: "#d6eaf4",
      core: "#ffffff",
      accent: "#5a8fb5",
      sound: { id: "freeze-crack", kind: "tone", gain: 0.05, priority: 4, freq: 415, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        if (form === "filament") state.momentum = Math.max(1, state.momentum);
        log(state, form === "filament" ? "A filament of frost keeps your speed." : "The seam does not run in that shape.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "filament" && state.momentum > 0, function () {});
      },
      canAscend: function (state) {
        return state.ready && state.momentum > 0;
      },
      onLeave: function (state) {
        state.momentum = Math.max(1, state.momentum);
      },
      guide: function (state) {
        if (state.form !== "filament" || state.momentum <= 0) return { type: "shift", form: "filament" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "facet",
      month: "February",
      name: "Ani's Facet",
      epithet: "Living crystal, progenitor flame",
      line: "One peel shows skin. The second peel shows Ani already inside the ore, patient, strange in mercy.",
      resonant: "facet",
      forms: [
        { id: "facet", label: "Open facet" },
        { id: "ore", label: "Dark ore" },
        { id: "lamp", label: "Facet lamp" },
      ],
      verb: "Turn the facet",
      climbWord: "Leave the ore",
      restLine: "The crystal waits. It has already waited.",
      found: "Ani is in the ore. The second peel was the meeting.",
      miss: "One peel is still skin.",
      art: "art/mineral-progenitor.png",
      fog: "#100e12",
      glass: "#d9d0be",
      core: "#f6b84a",
      accent: "#efe6ff",
      sound: { id: "facet-ani", kind: "tone", gain: 0.05, priority: 4, freq: 523, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        if (form === "facet") state.peelCount += 1;
        if (state.peelCount >= 2) state.luminous = true;
        log(state, state.luminous ? "The second peel. Ani is already in the ore." : "One peel. Still skin.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.luminous, function () {});
      },
      guide: function (state) {
        if (state.peelCount < 2) return { type: "shift", form: "facet" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "pilots",
      month: "March",
      name: "The Pilots",
      epithet: "A body that arrives late",
      line: "You steer a body that is not yours. Let go. It finishes the gesture you already chose.",
      resonant: "mote",
      forms: [
        { id: "mote", label: "Pilot mote" },
        { id: "hull", label: "Empty hull" },
        { id: "wake", label: "Late wake" },
      ],
      verb: "Let the body arrive",
      climbWord: "Step out of the hull",
      restLine: "You let go early. The body is still on the way.",
      found: "The body arrives wearing the gesture you already spent.",
      miss: "The pilot has not caught up.",
      art: "art/dust-pilots.png",
      fog: "#16120e",
      glass: "#c4b49a",
      core: "#f5f7f6",
      accent: "#e7872b",
      sound: { id: "pilots-wake", kind: "tone", gain: 0.045, priority: 4, freq: 146, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.lag = form;
        state.still = false;
        state.quiet = 0;
        log(state, "You let go. The body has not arrived.");
        return tick(state, null);
      },
      discover: function (state) {
        if (state.lag) {
          state.form = state.lag;
          state.lag = null;
          log(state, "The body arrives late, still wearing the gesture.");
        }
        return resolveDiscover(state, state.form === "mote", function () {});
      },
      guide: function (state) {
        if (state.lag) return { type: "discover" };
        if (state.form !== "mote") return { type: "shift", form: "mote" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "overgrowth",
      month: "April",
      name: "Brilliant Overgrowth",
      epithet: "A gift that raises the toll",
      line: "Life here hates a stall. One miss opens a seam. Every success makes the next wheel brace harder.",
      resonant: "seed",
      pityAt: 1,
      forms: [
        { id: "seed", label: "Seed lamp" },
        { id: "vine", label: "Gold vine" },
        { id: "pollen", label: "Blind pollen" },
      ],
      verb: "Accept the gift",
      climbWord: "Pay the toll upward",
      restLine: "You refuse a heartbeat of growth.",
      found: "The gift takes. The stack braces for the next wheel.",
      miss: "The overgrowth will not bloom on that skin.",
      art: "art/positive.png",
      fog: "#1a1408",
      glass: "#f6b84a",
      core: "#fff4d2",
      accent: "#fff8e8",
      sound: { id: "overgrowth-seed", kind: "tone", gain: 0.05, priority: 5, freq: 294, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "seed" ? "A seed lamp opens in the palm." : "That shape grows nothing.");
        return tick(state, null);
      },
      discover: function (state) {
        return resolveDiscover(state, state.form === "seed", function () {
          state.director.tension += 2;
          state.director.toll += 1;
          state.director.rubber = "tighten";
        });
      },
      onLeave: function (state) {
        state.braced = state.director.toll;
      },
      guide: function (state) {
        if (state.form !== "seed") return { type: "shift", form: "seed" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "fog",
      month: "May",
      name: "Fog Between",
      epithet: "The bright gate is the lie",
      line: "The first thing you find is a bright lure, wrong on purpose. Look away. The true gate is the faint one.",
      resonant: "rumor",
      forms: [
        { id: "rumor", label: "Walking rumor" },
        { id: "arch", label: "Bright arch" },
        { id: "mist", label: "Second mist" },
      ],
      verb: "Look aside",
      climbWord: "Take the faint gate",
      restLine: "You look away. The bright arch dims.",
      found: "The faint gate was the road. The bright one was only a lure.",
      miss: "The bright gate is a lie.",
      art: "art/ethereal.png",
      fog: "#141820",
      glass: "#b7c4d6",
      core: "#e7eef6",
      accent: "#d6eaf4",
      sound: { id: "fog-faint", kind: "tone", gain: 0.04, priority: 5, freq: 370, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "rumor" ? "You wear a rumor thin enough to see through." : "The fog thickens around that skin.");
        return tick(state, null);
      },
      discover: function (state) {
        if (state.form !== "rumor") return fail(state, "The bright gate is a lie.");
        if (!state.lieSeen) {
          state.lieSeen = true;
          state.quiet = 0;
          log(state, "A bright gate. It is the wrong one.");
          touchDirector(state, "tension");
          return tick(state, null);
        }
        if (!state.lookedAway) return fail(state, "The bright gate is a lie.");
        return resolveDiscover(state, true, function () {});
      },
      guide: function (state) {
        if (state.form !== "rumor") return { type: "shift", form: "rumor" };
        if (!state.lieSeen) return { type: "discover" };
        if (!state.lookedAway) return { type: "rest" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
    {
      id: "crown",
      month: "June",
      name: "Crown of the Year",
      epithet: "The stack becomes a filament",
      line: "The keepers date this crown to the year 47600. One mistake drops a single wheel. The year completes only upward.",
      resonant: "crown",
      forms: [
        { id: "crown", label: "Year filament" },
        { id: "schism", label: "Open schism" },
        { id: "ring", label: "Last ring" },
      ],
      verb: "Become the filament",
      climbWord: "Complete the year",
      restLine: "You pause on the last ring. The lower wheels stay lit.",
      found: "Thought refuses the mist. The filament runs the whole stack.",
      miss: "The crown does not close on that skin.",
      art: "art/astral-sea.png",
      fog: "#07080c",
      glass: "#f5f7f6",
      core: "#f6b84a",
      accent: "#e7872b",
      sound: { id: "crown-filament", kind: "tone", gain: 0.06, priority: 2, freq: 262, felt: false },
      shift: function (state, form) {
        if (!hasForm(state, form)) return blocked(state, "That skin is not on this wheel.");
        state.form = form;
        state.still = false;
        state.quiet = 0;
        log(state, form === "crown" ? "You become a filament through every wheel." : "The year does not wear that.");
        return tick(state, null);
      },
      discover: function (state) {
        if (state.form !== "crown") return dropOneWheel(state);
        return resolveDiscover(state, true, function () {});
      },
      guide: function (state) {
        if (state.form !== "crown") return { type: "shift", form: "crown" };
        if (!state.discovered) return { type: "discover" };
        return { type: "ascend" };
      },
    },
  ];

  function domain(state) {
    return DOMAINS[state.index] || DOMAINS[0];
  }

  function hasForm(state, form) {
    return domain(state).forms.some(function (f) {
      return f.id === form;
    });
  }

  function onBeat(state) {
    return state.beat % 2 === 0;
  }

  function log(state, line) {
    state.log.push(line);
    if (state.log.length > 30) state.log.shift();
  }

  function tick(state, kind) {
    state.beat += 1;
    if (kind) touchDirector(state, kind);
    return state;
  }

  function blocked(state, why) {
    log(state, "Blocked. " + why);
    return tick(state, null);
  }

  function touchDirector(state, kind) {
    var d = state.director;
    var live = domain(state).id === state.liveId;
    if (kind === "wonder") d.wonder += live ? 3 : 2;
    if (kind === "tension") d.tension += 2;
    if (kind === "rest") {
      d.rest += 2;
      d.tension = Math.max(0, d.tension - 1);
    }
    if (state.failStreak >= 2) {
      d.rubber = "ease";
      d.tension = Math.max(0, d.tension - 2);
      d.hint = domain(state).resonant;
    } else if (state.successStreak >= 3) {
      d.rubber = "tighten";
      d.hint = null;
    }
    d.phase = phaseOf(d);
  }

  function markFail(state) {
    state.failStreak += 1;
    state.successStreak = 0;
    var thresh = domain(state).pityAt || 2;
    if (state.failStreak >= thresh) state.pity = state.failStreak;
    touchDirector(state, "tension");
  }

  function markSuccess(state) {
    state.successStreak += 1;
    state.failStreak = 0;
    state.pity = 0;
    state.director.hint = null;
    touchDirector(state, "wonder");
  }

  function fail(state, why) {
    log(state, why);
    markFail(state);
    state.quiet = 0;
    return tick(state, null);
  }

  function missBeat(state) {
    log(state, "Between beats the climb does not hear you.");
    markFail(state);
    state.quiet = 0;
    return tick(state, null);
  }

  function resolveDiscover(state, legal, apply) {
    if (state.discovered && state.ready) return blocked(state, "You already hold this wheel's light.");
    var thresh = domain(state).pityAt || 2;
    var pitied = false;
    if (!legal && state.pity >= thresh) {
      legal = true;
      pitied = true;
    }
    if (!legal) return fail(state, domain(state).miss);
    if (state.braced > 0) {
      state.braced -= 1;
      return fail(state, "The stack braces against the gift.");
    }
    if (apply) apply();
    if (pitied) {
      log(state, "Pity. A seam opens.");
      if (!domain(state).sink) state.glint += 1;
      state.pity = 0;
      state.failStreak = 0;
    }
    return openWheel(state, domain(state).found);
  }

  function openWheel(state, line) {
    var sink = domain(state).sink;
    state.discovered = true;
    state.ready = true;
    if (domain(state).id !== "silence") state.still = false;
    state.quiet = 0;
    if (!sink) {
      state.glint += 1 + state.index;
      log(state, "Glint settles in the glass.");
    }
    log(state, line);
    markSuccess(state);
    return tick(state, null);
  }

  function resetFlags(state) {
    state.ready = false;
    state.discovered = false;
    state.still = false;
    state.form = "unskinned";
    state.buffer = null;
    state.lag = null;
    state.heat = 0;
    state.peelCount = 0;
    state.luminous = false;
    state.lieSeen = false;
    state.lookedAway = false;
    state.offered = false;
    state.failStreak = 0;
    state.pity = 0;
    state.quiet = 0;
    state.unasked = false;
    state.beastEcho = "unskinned";
    if (state.director) state.director.hint = null;
  }

  function dropOneWheel(state) {
    log(state, "A mistake. One wheel drops.");
    state.lumen = Math.max(1, state.lumen);
    if (state.index > 0) state.index -= 1;
    resetFlags(state);
    state.quiet = 0;
    var arrived = domain(state);
    if (arrived.onArrive) arrived.onArrive(state);
    touchDirector(state, "tension");
    return tick(state, null);
  }

  function climb(state) {
    var leaving = domain(state);
    if (leaving.onLeave) leaving.onLeave(state);
    if (state.index >= DOMAINS.length - 1) {
      state.done = true;
      state.won = true;
      state.ready = false;
      log(state, "The year completes. You are the filament.");
      markSuccess(state);
      return tick(state, null);
    }
    state.index += 1;
    resetFlags(state);
    log(state, domain(state).name + " opens above you.");
    var arriving = domain(state);
    if (arriving.onArrive) arriving.onArrive(state);
    touchDirector(state, "wonder");
    return tick(state, null);
  }

  function tryAscend(state) {
    var d = domain(state);
    if (d.id === "dragon" && !onBeat(state)) return missBeat(state);
    if (d.id === "silence" && !state.still) return blocked(state, "Stillness is the only door here.");
    if (d.id === "freeze" && (state.still || state.momentum <= 0)) return blocked(state, "Stillness freezes the peel.");
    if (d.id === "crown" && !state.ready) return dropOneWheel(state);
    if (d.canAscend && !d.canAscend(state)) return blocked(state, "The wheel has not peeled.");
    if (!state.ready) return blocked(state, "The wheel has not peeled.");
    return climb(state);
  }

  function rest(state) {
    state.still = true;
    state.quiet += 1;
    if (domain(state).id === "silence" || domain(state).id === "freeze") state.momentum = 0;
    if (domain(state).id === "freeze") {
      state.ready = false;
      state.discovered = false;
    }
    if (domain(state).id === "fog") state.lookedAway = true;
    log(state, domain(state).restLine);
    if (state.quiet >= 3 && !state.unasked) {
      state.unasked = true;
      state.glint += 1;
      log(state, "A light crosses the wheel unasked.");
      touchDirector(state, "wonder");
    } else {
      touchDirector(state, "rest");
    }
    return tick(state, null);
  }

  function rollStrike(state) {
    var x = (state.seed + state.beat * 997) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    return (x >>> 0) % 2 === 0 ? 1 : 2;
  }

  function strike(state) {
    var roll = rollStrike(state);
    log(state, "A claimed blow is refused. The wheel itself rolls.");
    var next = state.lumen - roll;
    state.successStreak = 0;
    state.quiet = 0;
    if (next < 1) {
      state.lumen = 1;
      state.oneshot = true;
      if (state.index > 0) state.index -= 1;
      resetFlags(state);
      var arrived = domain(state);
      if (arrived.onArrive) arrived.onArrive(state);
      log(state, "The wheel catches you.");
    } else {
      state.lumen = next;
    }
    touchDirector(state, "tension");
    return tick(state, null);
  }

  function fresh(opts) {
    opts = opts || {};
    var date = opts.date || new Date();
    var g = Cal.toGameDate(date);
    var liveIndex = g.kind === "month" ? g.month - 1 : 0;
    var seed = opts.seed == null ? 1 : opts.seed >>> 0;
    var state = {
      seed: seed,
      index: 0,
      form: "unskinned",
      buffer: null,
      lag: null,
      beastEcho: "unskinned",
      heat: 0,
      momentum: 0,
      peelCount: 0,
      luminous: false,
      lieSeen: false,
      lookedAway: false,
      offered: false,
      still: false,
      ready: false,
      discovered: false,
      lumen: 5,
      lumenMax: 8,
      glint: 0,
      pity: 0,
      successStreak: 0,
      failStreak: 0,
      quiet: 0,
      unasked: false,
      braced: 0,
      beat: 0,
      tutorial: false,
      oneshot: false,
      done: false,
      won: false,
      liveId: DOMAINS[liveIndex].id,
      calendar: g,
      name: opts.name || "",
      director: { wonder: 0, tension: 0, rest: 0, rubber: "even", hint: null, phase: "still", toll: 0 },
      log: [],
    };
    return state;
  }

  function step(state, action) {
    if (!state || state.done) return state;
    if (!state.tutorial) {
      state.tutorial = true;
      log(state, "Peel, look, climb.");
    }
    if (!action || typeof action !== "object" || Array.isArray(action) || !action.type) {
      return blocked(state, "That gesture does not belong to this wheel.");
    }
    if (action.type === "strike" || action.type === "fall") return strike(state);
    if (action.type === "rest") return rest(state);
    if (action.type === "ascend") return tryAscend(state);
    if (action.type === "shift") return domain(state).shift(state, action.form);
    if (action.type === "discover") return domain(state).discover(state);
    return blocked(state, "That gesture does not belong to this wheel.");
  }

  function guide(state) {
    if (!state || state.done) return { type: "rest" };
    return domain(state).guide(state);
  }

  function enter(state, id) {
    var i = 0;
    for (var n = 0; n < DOMAINS.length; n += 1) if (DOMAINS[n].id === id) i = n;
    state.index = i;
    state.beat = 0;
    resetFlags(state);
    var d = DOMAINS[i];
    if (d.onArrive) d.onArrive(state);
    return state;
  }

  function playerStrings() {
    var out = STRINGS.slice();
    DOMAINS.forEach(function (d) {
      out.push(d.name, d.epithet, d.line, d.verb, d.climbWord, d.restLine, d.found, d.miss, d.month);
      d.forms.forEach(function (f) {
        out.push(f.label);
      });
    });
    return out;
  }

  function auditCopy(strings) {
    var problems = [];
    strings.forEach(function (text) {
      if (typeof text !== "string") {
        problems.push("not text");
        return;
      }
      if (/\band\b/i.test(text)) problems.push("and in: " + text);
      if (/[-‑–—−]/.test(text)) problems.push("hyphen in: " + text);
      BANNED.forEach(function (re) {
        if (re.test(text)) problems.push("banned in: " + text);
      });
    });
    return problems;
  }

  function playGuide(opts, cap) {
    var state = fresh(opts);
    var limit = cap || 90;
    var steps = 0;
    while (!state.done && steps < limit) {
      step(state, guide(state));
      steps += 1;
    }
    state.guideSteps = steps;
    return state;
  }

  var api = {
    DOMAINS: DOMAINS,
    BANNED: BANNED,
    fresh: fresh,
    step: step,
    guide: guide,
    enter: enter,
    domain: domain,
    playGuide: playGuide,
    playerStrings: playerStrings,
    auditCopy: auditCopy,
    bedUnder: bedUnder,
    hearsSlot: hearsSlot,
    rollStrike: rollStrike,
  };

  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundWafer = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})();
