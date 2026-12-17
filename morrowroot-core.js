/* Morrowroot headless rules core — seeded RNG, mode state machines. No DOM. */
(function (root) {
  const Data = () => root.PlanesboundMorrowrootData;

  const UNIQUE_STRUCTURES = new Set([
    "smokehouse",
    "forge",
    "warding_lantern",
    "hearth",
    "storehouse",
    "hide_rack",
    "barn",
    "sled_shed",
    "watch_post",
  ]);

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createRng(seed) {
    const next = mulberry32(seed == null ? 1 : seed);
    return {
      seed: seed == null ? 1 : seed,
      next,
      int(min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      d6() {
        return this.int(1, 6);
      },
      pick(arr) {
        if (!arr || !arr.length) return null;
        return arr[this.int(0, arr.length - 1)];
      },
    };
  }

  /** One RNG stream per session. Log trimming cannot restart or freeze it. */
  function rngFrom(state, rngIn) {
    if (rngIn) return rngIn;
    if (state.rngState == null) state.rngState = (Number(state.seed) || 1) >>> 0;
    const next = () => {
      let a = state.rngState >>> 0;
      a = (a + 0x6d2b79f5) | 0;
      state.rngState = a >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      int(min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      d6() {
        return this.int(1, 6);
      },
      pick(arr) {
        if (!arr || !arr.length) return null;
        return arr[this.int(0, arr.length - 1)];
      },
    };
  }

  function defaultResources() {
    return {
      timber: 6,
      stone: 4,
      food: 3,
      ember: 2,
      lightshard: 1,
      hide: 0,
      warmth: 10,
      chill: 0,
      stamina: 4,
      staminaMax: 4,
      mana: 0,
      manaMax: 10,
      raidDefense: 0,
      bearing: 3,
    };
  }

  function pushLog(state, line) {
    state.log.push(line);
    if (state.log.length > 80) state.log.shift();
    if (state.meta) {
      state.meta.turnLines = state.meta.turnLines || [];
      state.meta.turnLines.push(line);
    }
  }

  function beginTurn(state) {
    if (!state.meta) state.meta = {};
    state.meta.turnLines = [];
    state.meta.huntGrant = false;
  }

  function board() {
    return Data()?.table?.("board_dale") || { width: 13, height: 9, spaces: [] };
  }

  function hexIn(q, r) {
    const b = board();
    return Number.isInteger(q) && Number.isInteger(r) && q >= 0 && r >= 0 && q < b.width && r < b.height;
  }

  function spaceAt(q, r) {
    return (board().spaces || []).find((s) => s.q === q && s.r === r) || null;
  }

  function wallAt(q, r) {
    const s = spaceAt(q, r);
    return !!(s && s.type === "wall");
  }

  function neighbors(q, r) {
    const odd = (r & 1) === 1;
    const dirs = odd
      ? [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]
      : [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]];
    return dirs.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
  }

  function adjacent(a, b) {
    return neighbors(a.q, a.r).some((n) => n.q === b.q && n.r === b.r);
  }

  function homePos() {
    const s = (board().spaces || []).find((sp) => sp.type === "home");
    return s ? { q: s.q, r: s.r } : { q: 3, r: 4 };
  }

  function stageAt(index) {
    const stages = Data()?.items("clock_stages") || [];
    return stages[index] || null;
  }

  function hasEffect(state, op) {
    const fx = (stageAt(state.clockStage)?.effects || []).find((e) => e.op === op);
    return fx || null;
  }

  function stillIndex() {
    const stages = Data()?.items("clock_stages") || [];
    const i = stages.findIndex((s) => s.id === "stillmarrow");
    return i < 0 ? 4 : i;
  }

  function clampWarmth(state) {
    state.resources.warmth = Math.max(0, Math.min(20, state.resources.warmth));
  }

  /** Oneshot protection: one blow cannot put a living hearth (warmth > 2) out. */
  function harmWarmth(state, amount) {
    const before = state.resources.warmth;
    let loss = Math.max(0, amount | 0);
    if (before > 2) loss = Math.min(loss, before - 1);
    state.resources.warmth = Math.max(0, before - loss);
  }

  function freshModeState(modeId, opts = {}) {
    const seed = opts.seed == null ? 1 : opts.seed;
    const base = {
      modeId,
      seed,
      rngState: (Number(seed) || 1) >>> 0,
      log: [],
      done: false,
      won: null,
      filler: false,
      resources: defaultResources(),
      clockStage: 0,
      holds: 0,
      season: 1,
      round: 0,
      possessionCount: 0,
      structures: [],
      hand: ["hearth_spark", "antler_call", "true_bearing"],
      flags: {},
      meta: { turnLines: [], huntGrant: false },
    };

    switch (modeId) {
      case "astral_voyage":
        return { ...base, meta: { ...base.meta, delegatesTo: "PlanesboundVoyage" } };
      case "wafer_ascent":
        return { ...base, meta: { ...base.meta, delegatesTo: "PlanesboundWafer" } };
      case "wisp_shift":
        return { ...base, meta: { ...base.meta, delegatesTo: "PlanesboundShift" } };
      case "campaign":
        return {
          ...base,
          meta: {
            ...base.meta,
            phase: "dawn",
            boardTurn: 0,
            boardTurnsMax: 4,
            tracks: { light: 0, bearing: 0, seed: 0 },
            pos: homePos(),
            grid: Array.from({ length: 12 }, () => Array(12).fill(null)),
            gridPos: { x: 0, y: 0 },
          },
        };
      case "hearth_night":
        return {
          ...base,
          filler: true,
          clockStage: 1,
          meta: {
            ...base.meta,
            phase: "board",
            round: 0,
            roundsMax: 10,
            movement: "party_dice",
            boasts: 0,
            minigameEveryRound: true,
            closingRaid: false,
            pos: homePos(),
          },
        };
      case "homestead":
      case "endless_winter":
        return {
          ...base,
          filler: modeId === "endless_winter",
          meta: {
            ...base.meta,
            phase: "dawn",
            grid: Array.from({ length: 12 }, () => Array(12).fill(null)),
            gridPos: { x: 0, y: 0 },
            seasonsSurvived: 0,
            sinceDawn: 0,
            holdsEnabled: false,
          },
        };
      case "raid":
      case "raid_gauntlet":
        return {
          ...base,
          filler: modeId === "raid_gauntlet",
          meta: {
            ...base.meta,
            phase: "player",
            wave: 1,
            wavesMax: modeId === "raid_gauntlet" ? 12 : 1,
            raiders: spawnRaiders(6),
            raidGen: 1,
            cabinReached: false,
            leak: false,
          },
        };
      case "expedition":
        return {
          ...base,
          meta: {
            ...base.meta,
            phase: "pick_realm",
            realmId: null,
            turn: 0,
            turnsMax: 3,
            progress: 0,
            wasted: 0,
          },
        };
      case "cards":
        return {
          ...base,
          meta: { ...base.meta, phase: "play", lastCard: null, actions: 0, played: {} },
        };
      case "wisp_race":
        return {
          ...base,
          filler: true,
          resources: { ...defaultResources(), bearing: 3 },
          meta: {
            ...base.meta,
            courseId: opts.courseId || "race_lighthouse",
            leg: 0,
            raceTurn: 0,
            raceTurnsMax: 12,
            finished: false,
            failed: false,
            failKind: null,
            failStreak: 0,
            rewarded: false,
          },
        };
      case "calendar_board": {
        const Cal = root.PlanesboundCalendarBoard;
        if (!Cal) return { ...base, done: true, won: false, log: ["Calendar board missing"] };
        return Cal.open(
          {
            ...base,
            meta: { ...base.meta, phase: "shift", turn: 0 },
          },
          opts
        );
      }
      default:
        return { ...base, done: true, won: false, log: [`Unknown mode ${modeId}`] };
    }
  }

function spawnRaiders(n) {
  const count = Math.max(0, n | 0);
  return Array.from({ length: count }, (_, i) => ({
    id: `raider_${i + 1}`,
    hp: 3,
    dmg: 1,
    family: "frost_raider",
  }));
}

function assignRaiders(state, n) {
  state.meta.raidGen = (state.meta.raidGen || 0) + 1;
  state.meta.raiders = spawnRaiders(n);
}

  /** AI director: the winter presses a rich hearth and eases a dying one. Stillmarrow doubles the muster. */
  function raiderCount(state, base) {
    let n = base;
    const warmth = state.resources?.warmth ?? 10;
    if (warmth >= 14) n += 2;
    if (warmth <= 4) n = Math.max(3, n - 2);
    if (hasEffect(state, "raid_multiplier")) n *= 2;
    return n;
  }

  function tickMana(state) {
    state.resources.mana = Math.min(state.resources.manaMax, state.resources.mana + 3);
  }

  function advanceClock(state, { hold } = {}) {
    if (hold && state.holds > 0) {
      state.holds -= 1;
      pushLog(state, "Hold spent — clock does not advance.");
      return state;
    }
    const stages = Data()?.items("clock_stages") || [];
    const next = Math.min(state.clockStage + 1, Math.max(0, stages.length - 1));
    state.clockStage = next;
    const stage = stages[next];
    pushLog(state, `Pitchfrost advances to ${stage?.name || `stage ${next}`}.`);
    if (stage?.id === "last_bell" || next >= stages.length - 1) {
      state.done = true;
      state.won = false;
      pushLog(state, "Last Bell — the household loses.");
    }
    return state;
  }

  function tutorial(state) {
    if (state.flags.tutorial) return;
    state.flags.tutorial = true;
    const towns = Data()?.str("ten_towns", "Ten Towns") || "Ten Towns";
    const lines = {
      hearth_night: "Dice carry the round. Ember buys a hunt. Boasts are only talk.",
      homestead: "Dawn eats before it gives. Two cold dawns put the fire out.",
      endless_winter: "Dawn eats before it gives. Two cold dawns put the fire out.",
      raid: "The cabin falls one winter at a time. A claimed blow is still rolled.",
      expedition: "The Veilway wants two true steps out of three.",
      cards: "Three starters, then the hand closes.",
      wisp_race: "Bearing is the life of the wisp. Two misses in a row and it waits.",
      campaign: `${towns} can hold one season of the clock. The rite wants Stillmarrow, not a frozen dawn.`,
      calendar_board: `The month is the metronome. Shift, then discover, then ascend. The Ten Towns keep the wheel.`,
      wafer_ascent: "Thirteen glass wheels. Shift, discover, ascend.",
      wisp_shift: "Three forms. The world changes when you peel.",
    };
    pushLog(state, lines[state.modeId] || "Act, or the day will close itself.");
  }

  function spatialReject(state, action) {
    if (action.q != null || action.r != null) {
      const q = action.q;
      const r = action.r;
      if (!hexIn(q, r)) return "out of bounds";
      if (wallAt(q, r)) return "the Rimeward is a wall";
      if (!state.meta?.pos || !adjacent(state.meta.pos, { q, r })) return "that step clips through";
      return null;
    }
    if (action.type === "move" && (action.x != null || action.y != null)) {
      const x = action.x;
      const y = action.y;
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > 11 || y > 11) {
        return "out of bounds";
      }
      const cur = state.meta?.gridPos || { x: 0, y: 0 };
      if (Math.abs(cur.x - x) + Math.abs(cur.y - y) !== 1) return "that step clips through";
      const grid = state.meta?.grid;
      if (grid && grid[y] && grid[y][x]) return "a structure blocks that square";
      return null;
    }
    if (action.type === "build" && (action.x != null || action.y != null)) {
      const x = action.x;
      const y = action.y;
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > 11 || y > 11) {
        return "out of bounds";
      }
    }
    return null;
  }

  function firstFree(grid) {
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 12; x++) {
        if (!grid[y][x]) return { x, y };
      }
    }
    return null;
  }

  function payHunt(state, rng) {
    if ((state.resources.ember || 0) < 1) {
      pushLog(state, "The pot is cold — no Ember for a hunt.");
      return 0;
    }
    state.resources.ember -= 1;
    const penalty = hasEffect(state, "hunt_yield_penalty")?.amount || 0;
    const food = Math.max(1, rng.int(2, 5) - penalty);
    state.resources.food += food;
    state.meta.huntGrant = true;
    pushLog(state, `Hunt yields ${food} Food (−1 Ember).`);
    return food;
  }

  function autoWalk(state, rng, steps) {
    if (!state.meta.pos) state.meta.pos = homePos();
    let landed = spaceAt(state.meta.pos.q, state.meta.pos.r);
    const n = Math.max(0, steps | 0);
    for (let i = 0; i < n; i++) {
      const opts = neighbors(state.meta.pos.q, state.meta.pos.r).filter(
        (p) => hexIn(p.q, p.r) && !wallAt(p.q, p.r)
      );
      if (!opts.length) break;
      const pick = rng.pick(opts);
      state.meta.pos = { q: pick.q, r: pick.r };
      landed = spaceAt(pick.q, pick.r);
    }
    return landed;
  }

  function resolveSpace(state, rng, space) {
    const type = space?.type || "snow";
    if (type === "wall") {
      pushLog(state, "Blocked — the Rimeward is a wall.");
      return;
    }
    if (type === "hunt") {
      payHunt(state, rng);
      return;
    }
    if (type === "gather") {
      state.resources.timber += 2;
      pushLog(state, "Gather +2 Timber.");
      return;
    }
    if (type === "home" || type === "hearth") {
      state.resources.chill = 0;
      state.resources.warmth += 1;
      clampWarmth(state);
      pushLog(state, "Hearth: Chill cleared, +1 Warmth.");
      return;
    }
    if (type === "frost") {
      state.resources.chill += 1;
      pushLog(state, "Frost space: +1 Chill.");
      return;
    }
    if (type === "trade") {
      const towns = Data()?.str("ten_towns", "Ten Towns");
      if (hasEffect(state, "close_trade")) {
        pushLog(state, `Trade with the ${towns} is closed — Glasswater holds the rivers.`);
      } else {
        state.resources.food += 1;
        pushLog(state, `Trade among the ${towns}: +1 Food.`);
      }
      return;
    }
    if (type === "boast") {
      state.meta.boasts = (state.meta.boasts || 0) + 1;
      pushLog(state, "Boast earned (cosmetic).");
      return;
    }
    if (type === "gate") {
      pushLog(state, "The Veilway gate. Planting is a choice, not a stumble.");
      return;
    }
    if (type === "lighthouse") {
      pushLog(state, "Bearing Head. The lamp is a rite, not a shortcut.");
      return;
    }
    pushLog(state, space ? `Event on ${space.id}.` : "Open snow. The wind keeps the hex.");
  }

  function runMinigame(state, rng, forceFormat) {
    const list = Data()?.items("minigames") || [];
    if (!list.length) return state;
    let pool = list;
    if (forceFormat) {
      const filtered = list.filter((m) => m.format === forceFormat);
      if (filtered.length) pool = filtered;
    }
    const mg = rng.pick(pool);
    if (!mg) return state;
    pushLog(state, `Minigame: ${mg.name} (${mg.format}) [FILLER]`);
    const reward = mg.winner_reward || {};
    for (const [k, v] of Object.entries(reward)) {
      if (typeof v === "number" && state.resources[k] != null) {
        state.resources[k] += v;
        if (k === "warmth") clampWarmth(state);
        pushLog(state, `Reward +${v} ${k}.`);
      } else if (k === "build_action") {
        pushLog(state, `Reward: build action toward ${v}.`);
      } else if (k === "peek_event") {
        pushLog(state, "Reward: peek next event.");
      } else if (k === "cancel_chill_all") {
        state.resources.chill = 0;
        pushLog(state, "Reward: Chill cancelled.");
      } else if (k === "remove_chill") {
        state.resources.chill = Math.max(0, state.resources.chill - v);
      } else if (k === "warmth_household") {
        state.resources.warmth += v;
        clampWarmth(state);
      }
    }
    return state;
  }

  function possessed(state) {
    const fx = hasEffect(state, "enable_possession");
    if (!fx) return false;
    if ((state.structures || []).includes("warding_lantern")) return false;
    return (state.resources.chill || 0) >= (fx.chill_threshold || 3);
  }

  function partyBoardRound(state, rng, action) {
    if (state.done) return state;
    tickMana(state);
    if (state.meta.movement === "party_dice") state.resources.stamina = state.resources.staminaMax;
    state.meta.round = (state.meta.round || 0) + 1;

    if (possessed(state)) {
      state.resources.chill = Math.max(0, state.resources.chill - 1);
      state.possessionCount = (state.possessionCount || 0) + 1;
      pushLog(state, "Possessed for one round — the body does not answer.");
    } else if (action && Number.isInteger(action.q) && Number.isInteger(action.r) && state.meta.pos) {
      state.meta.pos = { q: action.q, r: action.r };
      const landed = spaceAt(action.q, action.r);
      pushLog(state, `Round ${state.meta.round}: step to ${action.q},${action.r}.`);
      resolveSpace(state, rng, landed);
    } else {
      const steps =
        state.meta.movement === "party_dice" ? rng.d6() + 1 : Math.max(1, state.resources.stamina || 1);
      if (state.meta.movement !== "party_dice") state.resources.stamina = 0;
      const landed = autoWalk(state, rng, steps);
      pushLog(
        state,
        `Round ${state.meta.round}: move ${steps}, land ${landed ? landed.id : "on snow"}.`
      );
      resolveSpace(state, rng, landed);
    }

    if (state.meta.minigameEveryRound) runMinigame(state, rng, null);

    if (state.meta.roundsMax && state.meta.round >= state.meta.roundsMax && !state.meta.closingRaid) {
      state.meta.closingRaid = true;
      state.meta.phase = "raid";
      state.meta.wave = 1;
      state.meta.wavesMax = 1;
      assignRaiders(state, raiderCount(state, 6));
      state.meta.leak = false;
      pushLog(state, "Closing raid wave — frost raiders.");
    }
    return state;
  }

  function homesteadBuild(state, structureId, at) {
    const st = Data()?.byId("structures", structureId);
    if (!st) {
      pushLog(state, `Unknown structure ${structureId}`);
      return false;
    }
    if (UNIQUE_STRUCTURES.has(structureId) && (state.structures || []).includes(structureId)) {
      pushLog(state, `Blocked — ${st.name} already stands.`);
      return false;
    }
    for (const req of st.requires || []) {
      if (!(state.structures || []).includes(req)) {
        pushLog(state, `Need ${req} before ${st.name}.`);
        return false;
      }
    }
    const cost = st.cost || {};
    for (const [k, v] of Object.entries(cost)) {
      if ((state.resources[k] || 0) < v) {
        pushLog(state, `Need ${v} ${k} for ${st.name}.`);
        return false;
      }
    }
    const grid = state.meta.grid;
    let x = at && at.x;
    let y = at && at.y;
    if (grid) {
      if (x == null || y == null) {
        const spot = firstFree(grid);
        if (!spot) {
          pushLog(state, "Blocked — the claim has no open ground.");
          return false;
        }
        x = spot.x;
        y = spot.y;
      }
      if (!grid[y] || grid[y][x]) {
        pushLog(state, "Blocked — that square is taken.");
        return false;
      }
    }
    for (const [k, v] of Object.entries(cost)) state.resources[k] -= v;
    if (grid) grid[y][x] = structureId;
    state.structures.push(structureId);
    if (st.effect && st.effect.raid_defense) state.resources.raidDefense += st.effect.raid_defense;
    if (structureId === "forge" && state.meta.tracks) state.meta.tracks.light = 1;
    const filler =
      (Array.isArray(st._src) && st._src.includes("FILLER")) ||
      (typeof st._src === "string" && st._src.includes("FILLER"));
    pushLog(state, `Built ${st.name}${filler ? " [FILLER stats]" : ""}.`);
    return true;
  }

  function homesteadDawn(state) {
    state.meta.sinceDawn = 0;
    state.flags.tended = false;
    if ((state.resources.food || 0) > 0) {
      state.resources.food -= 1;
      pushLog(state, "Dawn: ate 1 Food.");
    } else {
      harmWarmth(state, 1);
      pushLog(state, "Dawn: the pot is empty (−1 Warmth).");
    }
    if (!(state.structures || []).includes("smokehouse") && state.resources.food > 0) {
      const spoil = Math.floor(state.resources.food / 2);
      state.resources.food -= spoil;
      if (spoil) pushLog(state, `Dawn: ${spoil} Food spoils (no Smokehouse).`);
    }
    state.resources.stamina = state.resources.staminaMax;
    tickMana(state);
    if ((state.structures || []).includes("forge") && state.resources.ember < 1) {
      state.resources.ember = 1;
      pushLog(state, "The forge keeps one coal.");
    }
    if (state.resources.warmth <= 0) state.flags.coldDawn = true;
    else state.flags.coldDawn = false;
    pushLog(state, "Stamina refreshed.");
    return state;
  }

  function bumpDay(state, mode) {
    state.meta.sinceDawn = (state.meta.sinceDawn || 0) + 1;
    if (state.meta.sinceDawn >= 6) {
      pushLog(state, "The day closes on its own.");
      homesteadDawn(state);
      return afterHomesteadDawn(state, mode);
    }
    return state;
  }

  function afterHomesteadDawn(state, mode) {
    if (state.done) return state;
    if (mode !== "homestead" && mode !== "endless_winter") return state;
    state.meta.seasonsSurvived = (state.meta.seasonsSurvived || 0) + 1;
    if (state.meta.seasonsSurvived % 2 === 0) {
      if ((state.resources.raidDefense || 0) < 2) {
        harmWarmth(state, 1);
        pushLog(state, "The winter leans on the cabin.");
      }
      advanceClock(state);
      if (state.done) return state;
    }
    if (state.flags.coldDawn && state.resources.warmth <= 0) {
      state.done = true;
      state.won = false;
      pushLog(state, "The hearth stayed cold through the season.");
    }
    return state;
  }

  function onWaveCleared(state) {
    pushLog(state, `Wave ${state.meta.wave} broken.`);
    if (state.meta.leak && (state.resources.raidDefense || 0) > 0) {
      harmWarmth(state, 1);
      pushLog(state, "The palisade held; the hearth still feels it (−1 Warmth).");
    }
    state.meta.leak = false;
    if (state.resources.warmth <= 0) {
      state.done = true;
      state.won = false;
      pushLog(state, "Hearth fallen — season lost.");
      return state;
    }
    if ((state.meta.wave || 1) >= (state.meta.wavesMax || 1)) {
      state.done = true;
      state.won = true;
      pushLog(state, "Raid won.");
      return state;
    }
    state.meta.wave += 1;
    assignRaiders(state, raiderCount(state, 6));
    pushLog(state, `Next wave ${state.meta.wave}.`);
    return state;
  }

  function raidRound(state, rng) {
    if (state.done) return state;
    tickMana(state);
    const raiders = state.meta.raiders || [];
    let live = raiders.filter((r) => r.hp > 0);
    if (!live.length) return onWaveCleared(state);

    const dmg = rng.int(1, 3);
    const fells = hasEffect(state, "raid_multiplier") ? 2 : 1;
    if (state.meta._claimedBlow) {
      pushLog(state, "The blow is rolled by the hearth, not claimed.");
      state.meta._claimedBlow = false;
    }
    for (let i = 0; i < fells && i < live.length; i++) {
      live[i].hp = Math.max(0, live[i].hp - dmg);
      pushLog(state, `Strike for ${dmg}. ${live[i].id} HP ${live[i].hp}.`);
    }
    if (fells > 1) pushLog(state, "The Hearth Father matches the doubled muster from the cabin.");

    live = raiders.filter((r) => r.hp > 0);
    if (!live.length) return onWaveCleared(state);

    const incoming = live.reduce((s, r) => s + r.dmg, 0);
    const defense = state.resources.raidDefense || 0;
    const absorbed = Math.min(incoming, defense);
    if (absorbed) pushLog(state, `Raid defense absorbs ${absorbed}.`);
    const leaked = incoming - absorbed;
    if (leaked > 0) {
      if (defense <= 0) {
        if (state.resources.warmth <= 3 && rng.next() < 0.5) {
          pushLog(state, "The last coals hold.");
        } else {
          harmWarmth(state, 1);
          pushLog(state, "Structures take pressure (−1 Warmth).");
        }
      } else {
        state.meta.leak = true;
      }
    }
    if (rng.next() < 0.15) {
      state.meta.cabinReached = true;
      state.resources.food = Math.max(0, state.resources.food - 2);
      if ((state.resources.raidDefense || 0) >= 2) {
        pushLog(state, "Cabin pressured: −2 Food. The palisade keeps the warmth.");
      } else {
        harmWarmth(state, 2);
        pushLog(state, "Cabin pressured: −2 Food, warmth shaken. Children never shown.");
      }
    }
    if (state.resources.warmth <= 0) {
      state.done = true;
      state.won = false;
      pushLog(state, "Hearth fallen — season lost.");
    }
    return state;
  }

  function playCard(state, cardId) {
    const card = Data()?.byId("cards", cardId);
    if (!card) {
      pushLog(state, `Unknown card ${cardId}`);
      return false;
    }
    const cost = card.mana_cost || 0;
    if (state.resources.mana < cost) {
      pushLog(state, `Need ${cost} mana for ${card.name}.`);
      return false;
    }
    state.resources.mana -= cost;
    state.meta.lastCard = cardId;
    for (const fx of card.effects || []) {
      if (fx.op === "remove_chill") {
        state.resources.chill = Math.max(0, state.resources.chill - (fx.amount || 0));
        pushLog(state, `${card.name}: remove ${fx.amount} Chill.`);
      } else if (fx.op === "peek_event" || fx.op === "peek") {
        pushLog(state, `${card.name}: peek next event & clock trigger.`);
      } else if (fx.op === "summon") {
        pushLog(state, `${card.name}: summon ${fx.id} for ${fx.rounds} rounds.`);
      }
    }
    return true;
  }

  function startExpedition(state, realmId) {
    const realm = Data()?.byId("realms", realmId);
    if (!realm) {
      pushLog(state, `Unknown realm ${realmId}`);
      return state;
    }
    if ((state.resources.lightshard || 0) < 1) {
      pushLog(state, "Need 1 Lightshard to enter the Veilway.");
      return state;
    }
    state.resources.lightshard -= 1;
    state.meta.realmId = realmId;
    state.meta.phase = "folio";
    state.meta.turn = 0;
    state.meta.progress = 0;
    pushLog(state, `Enter ${realm.name}: ${realm.objective || "folio"}`);
    if (realm.hazard) pushLog(state, `Hazard: ${realm.hazard}`);
    return state;
  }

  function expeditionTurn(state, rng) {
    if (!state.meta.realmId) return state;
    state.meta.turn += 1;
    tickMana(state);
    const ok = rng.d6() >= 3;
    if (ok) state.meta.progress = (state.meta.progress || 0) + 1;
    else state.resources.chill += 1;
    pushLog(state, `Expedition turn ${state.meta.turn}: ${ok ? "progress" : "setback"}.`);
    if (state.meta.turn >= (state.meta.turnsMax || 3)) {
      state.done = true;
      state.won = (state.meta.progress || 0) >= 2;
      pushLog(
        state,
        state.won ? "Return for the raid with the trophy." : "Driven back through the Veilway."
      );
    }
    return state;
  }

  function raceLeg(state, rng, action) {
    const course = Data()?.byId("race_courses", state.meta.courseId);
    if (!course) {
      state.done = true;
      state.won = false;
      return state;
    }
    const legs = course.legs || [];
    if (state.meta.leg >= legs.length) {
      if (!state.meta.rewarded) {
        state.meta.rewarded = true;
        state.resources.lightshard += 1;
      }
      state.done = true;
      state.won = true;
      state.meta.finished = true;
      pushLog(state, course.finish_text || "Race finished.");
      return state;
    }
    const leg = legs[state.meta.leg];
    state.meta.raceTurn += 1;
    let mod = 0;
    if ((state.meta.failStreak || 0) >= 2) {
      mod += 1;
      pushLog(state, "The wisp waits a breath (+1).");
    }
    if (action && action.burnShard && state.resources.lightshard > 0) {
      state.resources.lightshard -= 1;
      mod += 1;
      pushLog(state, "Burn a Lightshard (+1).");
    }
    if (action && action.motherBreath && !state.flags.motherBreathUsed) {
      state.flags.motherBreathUsed = true;
      mod += 1;
      pushLog(state, "Mother Aspect breath (+1, once).");
    }
    const roll = rng.d6() + mod;
    const dc = leg.difficulty || 3;
    pushLog(state, `Leg ${leg.n} ${leg.realm}: roll ${roll} vs ${dc}.`);
    if (roll >= dc) {
      state.meta.failStreak = 0;
      state.meta.leg += 1;
      pushLog(state, "Advance.");
      if (state.meta.leg >= legs.length) {
        state.done = true;
        state.won = true;
        state.meta.finished = true;
        state.meta.rewarded = true;
        state.resources.lightshard += 1;
        pushLog(state, course.finish_text || "Finish.");
      }
    } else {
      state.meta.failStreak = (state.meta.failStreak || 0) + 1;
      state.resources.bearing = Math.max(0, (state.resources.bearing || 0) - 1);
      pushLog(state, `Fail — Bearing ${state.resources.bearing}.`);
      if (state.resources.bearing <= 0) {
        state.done = true;
        state.won = false;
        state.meta.failed = true;
        if (course.ring === "inner") {
          const odd = rng.d6() % 2 === 1;
          state.meta.failKind = odd ? "kindling_shore" : "ebbing_dark";
          if (odd) {
            state.resources.chill = 0;
            state.resources.food = Math.max(0, state.resources.food - 2);
            pushLog(state, "Miss a turn → Kindling Shore: Chill cleared, −2 Food.");
          } else {
            state.resources.chill += 2;
            pushLog(state, "Miss a turn → Ebbing Dark: +2 Chill.");
          }
        } else {
          state.resources.chill += 1;
          pushLog(state, course.fail_text || "The wisp consumes the runner.");
        }
      }
    }
    if (!state.done && state.meta.raceTurn >= (state.meta.raceTurnsMax || 12)) {
      state.done = true;
      state.won = false;
      pushLog(state, "Shared race clock expired.");
    }
    return state;
  }

  function tryBurr(state, rng) {
    if (state.flags.burrTried) {
      pushLog(state, "Already listened for the seam this season.");
      return false;
    }
    state.flags.burrTried = true;
    let dc = 3;
    if ((state.meta.burrFailStreak || 0) >= 2) {
      dc = 1;
      pushLog(state, "Pity: the seam loosens after two missed nights.");
    }
    const roll = rng.d6();
    if (roll >= dc) {
      state.meta.burrFailStreak = 0;
      if (state.holds < 1) {
        state.holds = 1;
        pushLog(state, "Nightburr uprooted. One hold banked.");
      } else {
        pushLog(state, "Uprooted, but a hold is already banked.");
      }
    } else {
      state.meta.burrFailStreak = (state.meta.burrFailStreak || 0) + 1;
      pushLog(state, "The Nightburr holds.");
    }
    return true;
  }

  function spendBoardTurn(state) {
    state.meta.boardTurn = (state.meta.boardTurn || 0) + 1;
    if (state.meta.boardTurn >= (state.meta.boardTurnsMax || 4)) {
      state.meta.phase = "raid";
      state.meta.wave = 1;
      state.meta.wavesMax = 1;
      state.meta.leak = false;
      assignRaiders(state, raiderCount(state, 6));
      pushLog(state, "Turn 4 raid.");
    }
    return state;
  }

  function campaignBoard(state, rng, action) {
    const type = action.type || "board";
    let spent = false;
    if (type === "hunt") {
      if ((state.resources.stamina || 0) < 1) pushLog(state, "No stamina to hunt.");
      else {
        state.resources.stamina -= 1;
        payHunt(state, rng);
        spent = true;
      }
    } else if (type === "build") {
      spent = homesteadBuild(state, action.structureId, { x: action.x, y: action.y });
    } else if (type === "gather") {
      if ((state.resources.stamina || 0) < 1) pushLog(state, "No stamina to gather.");
      else {
        state.resources.stamina -= 1;
        state.resources.timber += 2;
        pushLog(state, "Gather +2 Timber.");
        spent = true;
      }
    } else if (type === "burr") {
      spent = tryBurr(state, rng);
    } else if (type === "bearing") {
      if (state.meta.tracks?.bearing) pushLog(state, "The bearing is already spoken.");
      else if ((state.resources.mana || 0) < 1) pushLog(state, "Need 1 mana to speak the bearing.");
      else {
        state.resources.mana -= 1;
        state.meta.tracks.bearing = 1;
        pushLog(state, "True bearing spoken.");
        spent = true;
      }
    } else if (type === "plant") {
      const tracks = state.meta.tracks || {};
      if (!tracks.light) pushLog(state, "The forge must stand before the seed.");
      else if (tracks.seed) pushLog(state, "The seed is already in the ground.");
      else if ((state.resources.food || 0) < 2 || (state.resources.timber || 0) < 1) {
        pushLog(state, "Planting wants 2 Food and 1 Timber.");
      } else {
        state.resources.food -= 2;
        state.resources.timber -= 1;
        tracks.seed = 1;
        state.meta.tracks = tracks;
        pushLog(state, "Morrowseed planted at the root fork.");
        spent = true;
      }
    } else if (type === "tend") {
      if (state.flags.tended) pushLog(state, "The hearth was already tended.");
      else if ((state.resources.food || 0) < 1) pushLog(state, "Tending wants a meal for the coals.");
      else {
        state.resources.food -= 1;
        state.resources.warmth += 1;
        clampWarmth(state);
        state.resources.chill = Math.max(0, state.resources.chill - 1);
        state.flags.tended = true;
        pushLog(state, "The hearth is fed (+1 Warmth).");
        spent = true;
      }
    } else {
      const steps = Math.max(1, Math.min(4, state.resources.stamina || 1));
      state.resources.stamina = 0;
      const landed = autoWalk(state, rng, steps);
      pushLog(state, `Board walk ${steps}.`);
      resolveSpace(state, rng, landed);
      spent = true;
    }
    if (spent) spendBoardTurn(state);
    return state;
  }

  function campaignClose(state, action) {
    const tracks = state.meta.tracks || { light: 0, bearing: 0, seed: 0 };
    const ready = tracks.light >= 1 && tracks.bearing >= 1 && tracks.seed >= 1;
    if (state.season >= 8 && ready && state.clockStage === stillIndex()) {
      state.done = true;
      state.won = true;
      pushLog(state, "Eight seasons at Stillmarrow — the rite answers the lamp.");
      return state;
    }
    const hold = action.type === "hold";
    advanceClock(state, { hold });
    if (state.done && state.won === false) return state;
    state.season += 1;
    state.meta.phase = "dawn";
    state.meta.boardTurn = 0;
    state.flags.burrTried = false;
    state.flags.tended = false;
    if (state.season > 8) {
      state.done = true;
      state.won = false;
      pushLog(state, "The eighth season closed without the rite.");
    }
    return state;
  }

  function campaignStep(state, rng, action) {
    const phase = state.meta.phase;
    if (phase === "dawn") {
      const wasCold = !!state.flags.coldDawn;
      homesteadDawn(state);
      if (wasCold && state.resources.warmth <= 0) {
        state.done = true;
        state.won = false;
        pushLog(state, "The hearth stayed cold through the season.");
        return state;
      }
      state.meta.phase = "board";
      state.meta.boardTurn = 0;
      state.flags.burrTried = false;
      pushLog(state, `Season ${state.season} — board turns open.`);
      return state;
    }
    if (phase === "board") return campaignBoard(state, rng, action);
    if (phase === "raid") {
      raidRound(state, rng);
      if (state.done && state.won === false) return state;
      if (state.done && state.won === true) {
        state.done = false;
        state.won = null;
        state.meta.phase = "close";
      }
      return state;
    }
    if (phase === "close") return campaignClose(state, action);
    return state;
  }

  function homesteadAct(state, rng, action, mode) {
    if (action.type === "build") {
      homesteadBuild(state, action.structureId, { x: action.x, y: action.y });
      return bumpDay(state, mode);
    }
    if (action.type === "hunt") {
      if ((state.resources.stamina || 0) < 1) {
        pushLog(state, "No stamina to hunt.");
      } else {
        state.resources.stamina -= 1;
        payHunt(state, rng);
      }
      return bumpDay(state, mode);
    }
    if (action.type === "gather") {
      if ((state.resources.stamina || 0) < 1) pushLog(state, "No stamina to gather.");
      else {
        state.resources.stamina -= 1;
        state.resources.timber += 2;
        pushLog(state, "Gather +2 Timber.");
      }
      return bumpDay(state, mode);
    }
    if (action.type === "move" && Number.isInteger(action.x) && Number.isInteger(action.y)) {
      state.meta.gridPos = { x: action.x, y: action.y };
      pushLog(state, `Step to ${action.x},${action.y}.`);
      return bumpDay(state, mode);
    }
    if (action.type === "dawn" || action.type === "advance" || action.type == null) {
      const wasCold = !!state.flags.coldDawn;
      homesteadDawn(state);
      if (wasCold && state.resources.warmth <= 0) {
        state.done = true;
        state.won = false;
        pushLog(state, "The hearth stayed cold through the season.");
        return state;
      }
      return afterHomesteadDawn(state, mode);
    }
    pushLog(state, "Blocked — that input does not fit a turn.");
    return bumpDay(state, mode);
  }

  function step(state, action, rngIn) {
    if (!state || state.done) return state;
    if (action == null || typeof action !== "object" || Array.isArray(action)) {
      beginTurn(state);
      pushLog(state, "Blocked — that input does not fit a turn.");
      return state;
    }
    beginTurn(state);
    tutorial(state);
    const why = spatialReject(state, action);
    if (why) {
      pushLog(state, `Blocked — ${why}.`);
      return state;
    }
    if (Object.prototype.hasOwnProperty.call(action, "playerDmg")) {
      const claimed = action.playerDmg;
      const finite = typeof claimed === "number" && Number.isFinite(claimed);
      if (!finite || claimed < 1 || claimed > 3) state.meta._claimedBlow = true;
    }

    const rng = rngFrom(state, rngIn);
    const mode = state.modeId;

    if (mode === "wisp_shift" || mode === "wafer_ascent" || mode === "handcrafted_mythos") {
      pushLog(state, "That wheel is walked in its own skin.");
      return state;
    }
    if (mode === "hearth_night") {
      if (state.meta.phase === "raid" || state.meta.closingRaid) {
        if (!state.meta.raiders) assignRaiders(state, raiderCount(state, 6));
        raidRound(state, rng);
        if (state.done && state.won) {
          pushLog(state, "Hearth Night survived — Keeper of the Hearth is cosmetic only.");
        }
        return state;
      }
      return partyBoardRound(state, rng, action);
    }
    if (mode === "homestead" || mode === "endless_winter") return homesteadAct(state, rng, action, mode);
    if (mode === "raid" || mode === "raid_gauntlet") return raidRound(state, rng);
    if (mode === "cards") {
      state.meta.actions = (state.meta.actions || 0) + 1;
      if (action.cardId) {
        const paid = playCard(state, action.cardId);
        if (paid) {
          state.meta.played = state.meta.played || {};
          state.meta.played[action.cardId] = true;
        }
      } else {
        tickMana(state);
        pushLog(state, `Mana ${state.resources.mana}/${state.resources.manaMax}.`);
      }
      const need = ["hearth_spark", "antler_call", "true_bearing"];
      const all = need.every((id) => state.meta.played && state.meta.played[id]);
      if (all || state.meta.actions >= 8) {
        state.done = true;
        state.won = !!all;
        pushLog(state, all ? "The three starters answer." : "The hand closes unplayed.");
      }
      return state;
    }
    if (mode === "expedition") {
      if (action.realmId && !state.meta.realmId) return startExpedition(state, action.realmId);
      if (!state.meta.realmId) {
        state.meta.wasted = (state.meta.wasted || 0) + 1;
        pushLog(state, "The Veilway is unchosen.");
        if (state.meta.wasted >= 3) {
          state.done = true;
          state.won = false;
          pushLog(state, "Driven back — no realm was chosen.");
        }
        return state;
      }
      return expeditionTurn(state, rng);
    }
    if (mode === "wisp_race") return raceLeg(state, rng, action);
    if (mode === "campaign") return campaignStep(state, rng, action);
    if (mode === "party_board") return partyBoardRound(state, rng, action);
    if (mode === "calendar_board") {
      const Cal = root.PlanesboundCalendarBoard;
      if (!Cal) {
        pushLog(state, "Blocked — the calendar board is not loaded.");
        return state;
      }
      return Cal.step(state, action, rng);
    }
    if (mode === "astral_voyage") {
      pushLog(state, "The Sea is walked by its own roads.");
      return state;
    }
    return state;
  }

  function runRulesTests() {
    const failures = [];
    const assert = (cond, msg) => {
      if (!cond) failures.push(msg);
    };

    assert(defaultResources().staminaMax === 4, "4 Stamina per turn");
    const r = defaultResources();
    assert(r.timber === 6 && r.stone === 4 && r.food === 3 && r.ember === 2 && r.lightshard === 1, "start resources");
    assert(r.warmth === 10, "Warmth 10 shared");
    assert(r.manaMax === 10, "mana max 10");
    const stages = Data()?.items("clock_stages") || [];
    assert(stages.length >= 5, "5 clock stages");
    const raiders = spawnRaiders(6);
    assert(raiders.length === 6 && raiders[0].hp === 3 && raiders[0].dmg === 1, "first raid stats");
    const race = freshModeState("wisp_race", { seed: 2 });
    assert(race.resources.bearing === 3, "race bearing start 3");
    const hn = freshModeState("hearth_night", { seed: 3 });
    assert(hn.meta.roundsMax === 10, "Hearth Night 10 rounds");
    const before = hn.holds;
    runMinigame(hn, createRng(9));
    assert(hn.holds === before, "minigame never grants holds");

    const dry = freshModeState("homestead", { seed: 4 });
    dry.resources.ember = 0;
    const food = dry.resources.food;
    step(dry, { type: "hunt" });
    assert(dry.resources.food === food, "hunt without ember grants nothing");
    const built = freshModeState("homestead", { seed: 5 });
    const n = built.structures.length;
    step(built, { type: "build", structureId: "palisade_segment", x: -1, y: 0 });
    assert(built.structures.length === n, "out of bounds build places nothing");
    const finished = freshModeState("wisp_race", { seed: 6 });
    finished.done = true;
    finished.won = true;
    finished.meta.rewarded = true;
    const shards = finished.resources.lightshard;
    step(finished, {});
    assert(finished.resources.lightshard === shards, "finished race does not mint shards");
    assert(step(freshModeState("raid", { seed: 7 }), null).done === false, "null input does not throw");

    if (root.PlanesboundCalendarBoard) {
      const living = freshModeState("calendar_board", { seed: 8, now: { year: 2026, month: 12, day: 17 } });
      assert(living.meta.cal.year === 2026 && living.meta.cal.monthName === "December" && living.meta.cal.beat === 2, "17 Dec 2026 is Year 2026, December 2");
      assert(living.meta.cal.audioSlot === "elemental-tithe", "December opens on the elemental voice");
      assert(living.meta.cal.era === 47600, "era 47600");
    }

    return { ok: failures.length === 0, failures };
  }

  const api = {
    createRng,
    freshModeState,
    step,
    defaultResources,
    runRulesTests,
    hexIn,
    wallAt,
    neighbors,
    MODE_CHOICES: [
      { id: "astral_voyage", name: "Astral Sea Voyage", blurb: "Existing Planesbound chapter — Cross the Astral Sea.", v1: true, filler: false },
      { id: "wafer_ascent", name: "Wafer Ascent", blurb: "Climb thirteen glass wheels. Shift, discover, ascend. The live month is the wheel the year is breathing.", v1: true, filler: false },
      {
        id: "calendar_board",
        name: "Calendar Board Party",
        blurb: "A living 13 month board. The calendar is the metronome. Shift, discover, ascend. The year opens on Umactilis/Custom 1.",
        v1: true,
        filler: false,
      },
      { id: "campaign", name: "Campaign (8 seasons)", blurb: "Dawn → board → raid → close. Pitchfrost clock.", v1: true, filler: false },
      { id: "hearth_night", name: "Hearth Night", blurb: "Party Board party session — 10 rounds + closing raid. [FILLER]", v1: true, filler: true },
      { id: "homestead", name: "Homestead Survival", blurb: "Build, hunt, keep Warmth on the 12×12 claim.", v1: true, filler: false },
      { id: "raid", name: "Raid Defense", blurb: "Tactical wave — frost raiders vs cabin defenses.", v1: true, filler: false },
      { id: "expedition", name: "Planar Expedition", blurb: "Spend a Lightshard; folio turns 2–4.", v1: true, filler: false },
      { id: "cards", name: "Card & Item", blurb: "Mana, attunement, starter cards.", v1: true, filler: false },
      { id: "wisp_race", name: "Will-o'-Wisp Race", blurb: "Lighthouse Race or Inner Ring. [FILLER rules]", v1: true, filler: true },
      {
        id: "handcrafted_mythos",
        name: "Handcrafted Mythos",
        blurb: "Thirteen domains dreamt apart. Shift, discover, ascend. Ani walks the lip of the silence. The calendar decides which secret is awake.",
        v1: true,
        filler: false,
      },
      { id: "wisp_shift", name: "Shapeshift", blurb: "Three forms. Thirteen domains. The world changes when you peel.", v1: true, filler: false },
    ],
  };

  root.PlanesboundMorrowrootCore = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
