/* Headless Astral voyage rules — edges, gates, fatigue coyote, no duplicate items. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PlanesboundVoyage = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LOCATIONS = Object.freeze([
    "hub",
    "astral-sea",
    "memory-isle",
    "dust-lane",
    "lighthouse-bearing",
    "color-pool",
    "mineral-shore",
  ]);

  /** Roads the scene buttons actually offer. Anything else is a clip. */
  const EDGES = Object.freeze({
    hub: ["astral-sea", "color-pool", "dust-lane"],
    "astral-sea": ["memory-isle", "lighthouse-bearing", "dust-lane", "color-pool", "hub"],
    "memory-isle": ["lighthouse-bearing", "astral-sea"],
    "dust-lane": ["color-pool", "astral-sea", "mineral-shore"],
    "color-pool": ["mineral-shore", "dust-lane", "astral-sea"],
    "lighthouse-bearing": ["hub", "astral-sea", "dust-lane"],
    "mineral-shore": ["hub", "color-pool"],
  });

  function hasItem(state, id) {
    return (state.inventory || []).some((i) => i.id === id);
  }

  function addItem(state, item) {
    if (!item || !item.id || hasItem(state, item.id)) return false;
    state.inventory = state.inventory || [];
    state.inventory.push(item);
    (state.log = state.log || []).push(`Inventory: gained ${item.name}.`);
    return true;
  }

  function edgeOpen(state, from, to) {
    if (to === "color-pool" && !state.questComplete) return false;
    if (to === "dust-lane") {
      const ready =
        state.questComplete ||
        hasItem(state, "wisp-scrap") ||
        hasItem(state, "star-salt") ||
        state.flags?.wispCounsel;
      if (!ready) return false;
    }
    if (to === "mineral-shore" && !state.objectives?.pool) return false;
    if ((from === "hub" || from === "astral-sea") && (to === "color-pool" || to === "dust-lane")) {
      return true;
    }
    return true;
  }

  function assessTravel(state, loc) {
    if (!state || typeof loc !== "string" || !LOCATIONS.includes(loc)) {
      return { ok: false, reason: "out_of_bounds", journal: "Blocked — out of bounds." };
    }
    const from = state.location || "hub";
    const roads = EDGES[from] || [];
    if (!roads.includes(loc) || !edgeOpen(state, from, loc)) {
      return { ok: false, reason: "clip", journal: "Blocked — no road there." };
    }
    if (loc === "lighthouse-bearing" && !hasItem(state, "compass-orb")) {
      return {
        ok: false,
        reason: "gate",
        journal: "Travel blocked: without a Compass Orb the Lighthouse pulse will not lock.",
      };
    }
    if (loc === "color-pool" && !state.questComplete) {
      return {
        ok: false,
        reason: "gate",
        journal: "Travel blocked: finish the Lighthouse bearing before chasing color pools.",
      };
    }
    if (loc === "mineral-shore" && !state.objectives?.pool) {
      return {
        ok: false,
        reason: "gate",
        journal: "Travel blocked: touch a color pool before forcing Mineral landfall.",
      };
    }
    if (loc === "dust-lane" && !state.objectives?.embark && !state.questComplete) {
      return {
        ok: false,
        reason: "gate",
        journal: "Travel blocked: cast off before chasing the Dust Lane.",
      };
    }
    return { ok: true, reason: "road" };
  }

  /**
   * Coyote time for fatigue: the first leg that fills the gauge does not
   * take HP. The next one does. HP never drops below 1.
   */
  function applyFatigue(state, loc) {
    const cost =
      loc === "dust-lane" ? (hasItem(state, "star-salt") || state.equipped === "star-salt" ? 1 : 2) : loc === "hub" ? 0 : 1;
    if (cost <= 0) return state;
    state.fatigue = Math.min(state.fatigueMax || 6, (state.fatigue || 0) + cost);
    if (state.fatigue >= (state.fatigueMax || 6)) {
      state.flags = state.flags || {};
      if (!state.flags.fatigueCoyoteUsed) {
        state.flags.fatigueCoyoteUsed = true;
        (state.log = state.log || []).push("Fatigue peaks — the next leg will cost blood (coyote beat).");
      } else {
        state.hp = Math.max(1, (state.hp || 1) - 1);
        (state.log = state.log || []).push(`Fatigue peaks — you lose 1 HP (now ${state.hp}/${state.hpMax}).`);
      }
    }
    return state;
  }

  function mark(state, id) {
    state.objectives = state.objectives || {};
    if (state.objectives[id]) return;
    state.objectives[id] = true;
    const q1 = ["embark", "discover", "bearing"];
    const q2 = ["pool", "shore"];
    if (!state.questComplete && q1.every((k) => state.objectives[k])) {
      state.questComplete = true;
      state.shoreQuestActive = true;
      (state.log = state.log || []).push("Quest complete: Cross the Astral Sea.");
    }
    if (state.shoreQuestActive && !state.shoreQuestComplete && q2.every((k) => state.objectives[k])) {
      state.shoreQuestComplete = true;
      state.chapterComplete = true;
      state.done = true;
      state.won = true;
      addItem(state, {
        id: "mineral-token",
        name: "Mineral Token",
        desc: "Proof of landfall past the Sea.",
      });
      (state.log = state.log || []).push("Chapter complete: First Crossing of the Astral Sea.");
    }
  }

  function applyTravel(state, loc) {
    const from = state.location;
    if (!state.flags) state.flags = {};
    if (!state.flags.tutorial) {
      state.flags.tutorial = true;
      (state.log = state.log || []).push("The Sea has roads. Rest at the hub, the isle, or the shore.");
    }
    state.voyageLegs = (state.voyageLegs || 0) + 1;
    applyFatigue(state, loc);
    state.location = loc;
    if (loc === "astral-sea") mark(state, "embark");
    if (loc === "memory-isle") {
      mark(state, "discover");
      addItem(state, {
        id: "memory-shard",
        name: "Memory Shard",
        desc: "A cold crystal from a drifting isle.",
      });
    }
    if (loc === "lighthouse-bearing") mark(state, "bearing");
    if (loc === "color-pool") mark(state, "pool");
    if (loc === "mineral-shore") mark(state, "shore");
    if (from === loc) return state;
    return state;
  }

  function freshVoyage(opts = {}) {
    const seed = opts.seed == null ? 1 : opts.seed;
    return {
      modeId: "astral_voyage",
      seed,
      playerName: opts.name || "Traveler",
      location: "hub",
      inventory: [
        {
          id: "compass-orb",
          name: "Compass Orb",
          desc: "Thin planar bearing toward the Lighthouse.",
        },
      ],
      log: [],
      objectives: {
        embark: false,
        discover: false,
        bearing: false,
        pool: false,
        shore: false,
      },
      questComplete: false,
      shoreQuestActive: false,
      shoreQuestComplete: false,
      chapterComplete: false,
      fatigue: 0,
      fatigueMax: 6,
      hp: 10,
      hpMax: 10,
      flags: {},
      voyageLegs: 0,
      done: false,
      won: null,
    };
  }

  return {
    LOCATIONS,
    EDGES,
    hasItem,
    addItem,
    assessTravel,
    applyFatigue,
    applyTravel,
    freshVoyage,
  };
});
