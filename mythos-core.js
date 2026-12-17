/* Headless mythos loop: SHIFT, DISCOVER, ASCEND.
 * Client numbers are ignored. Light has a floor of 1. Motes never go negative.
 * A finished session does not mint. The first act is legal at once (the forty second door is already open).
 */
(function (root) {
  "use strict";

  const Calendar = root.PlanesboundMythosCalendar || require("./mythos-calendar");
  const Domains = root.PlanesboundMythosDomains || require("./mythos-domains");

  const FIRST_WONDER_MS = 0;
  const STEP_CAP = 180;
  const MOTE_CAP = 80;
  const LIGHT_MAX = 8;
  const SIDE = [
    "color runs ahead of you",
    "weight flips for a breath",
    "a memory speaks out of turn",
    "the arrow warms",
    "a town name arrives unasked",
    "the hum follows",
    "your double blinks",
    "a scale ticks against a tooth",
  ];

  function push(state, line) {
    state.log.push(line);
    if (state.log.length > 32) state.log.shift();
  }

  function clamp(state) {
    const r = state.resources;
    if (!Number.isFinite(r.light)) r.light = 1;
    if (!Number.isFinite(r.motes)) r.motes = 0;
    if (!Number.isFinite(state.momentum)) state.momentum = 0;
    r.light = Math.min(LIGHT_MAX, Math.max(1, r.light));
    r.motes = Math.min(MOTE_CAP, Math.max(0, r.motes));
  }

  function noteDirector(state, sol) {
    if (state.attempts >= 4) state.director = "lean-in";
    else if (state.attempts >= 2) state.director = "near";
    else state.director = "watch";
    if (state.attempts >= 2) {
      state.pity = state.attempts;
      if (sol && sol.seq && sol.seq.length) {
        const i = Math.max(0, Math.min(sol.seq.length - 1, state.progress || 0));
        state.hint = sol.seq[i];
      } else if (sol && sol.truth) state.hint = sol.truth;
      else state.hint = "listen";
    }
  }

  function fresh(opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date(o.now || Date.now());
    const calendar = Calendar.reckon(now);
    const domainId = o.domainId || "umactilis";
    const state = {
      modeId: "handcrafted_mythos",
      seed: (Number(o.seed) || 1) >>> 0,
      steps: 0,
      done: false,
      won: null,
      domainId,
      phase: "arrive",
      form: "wisp",
      progress: 0,
      attempts: 0,
      pity: 0,
      hint: null,
      director: "watch",
      momentum: 1,
      wonderReady: true,
      firstWonderMs: FIRST_WONDER_MS,
      ascended: [],
      paid: [],
      sideEffects: [],
      log: [],
      flags: { tutorial: false, coyoteUsed: false, thornPaid: false },
      resources: { light: 3, lightMax: LIGHT_MAX, motes: 0 },
      calendar,
      secret: null,
    };
    state.secret = Domains.secretFor(domainId, calendar);
    return state;
  }

  function domain(state) {
    return Domains.byId(state.domainId);
  }

  function same(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
    return true;
  }

  function bufferStillLive(active, stamp, epoch) {
    return !!active && stamp === epoch;
  }

  function formReady(state) {
    const id = state.domainId;
    if (id === "khaos") return state.progress >= 8 || state.phase === "discovered" || state.phase === "ascended";
    if (id === "astralis" && state.ascended.indexOf("solmaris") >= 0) return true;
    const need = domain(state).form;
    return state.form === need;
  }

  function closeHour(state) {
    if (state.steps >= STEP_CAP && !state.done) {
      state.done = true;
      state.won = state.ascended.length >= Domains.ORDER.length;
      push(state, "The calendar closed the hour.");
    }
    clamp(state);
    return state;
  }

  function succeedDiscover(state, sol) {
    state.phase = "discovered";
    state.progress = sol.seq ? sol.seq.length : state.progress;
    state.hint = null;
    const row = domain(state);
    push(state, row.reveal);
    if (state.secret) push(state, state.secret.line);
    if (state.domainId === "thraen") {
      state.paid = sol.seq.slice();
      state.flags.thornPaid = true;
    }
  }

  function doShift(state, action) {
    const sol = Domains.solution(state.domainId, state);
    const before = state.momentum;
    const impulse = before < 0 ? -0.35 : 0.35;
    state.momentum = before + impulse;
    if (sol.kind === "shifts") {
      const want = sol.seq[state.progress] || sol.seq[sol.seq.length - 1];
      const got = action.form || "";
      state.sideEffects.push(SIDE[state.sideEffects.length % SIDE.length]);
      if (state.sideEffects.length > 8) state.sideEffects.shift();
      if (state.progress >= sol.seq.length) {
        state.form = got || state.form;
        push(state, "The eight already hold. The misfire still rides along.");
        return closeHour(state);
      }
      if (got !== want) {
        state.progress = 0;
        state.attempts += 1;
        state.form = got || "ember";
        state.phase = "shifted";
        noteDirector(state, sol);
        push(state, "The star kicks the order apart.");
        return closeHour(state);
      }
      state.progress += 1;
      state.form = got;
      if (state.progress >= sol.seq.length) {
        state.phase = "discovered";
        push(state, domain(state).reveal);
      } else {
        state.phase = "shifted";
        push(state, "Arrow " + state.progress + " of eight holds.");
      }
      return closeHour(state);
    }
    const nextForm = action.form || domain(state).form;
    state.form = nextForm;
    if (state.phase === "arrive") state.phase = "shifted";
    const row = domain(state);
    push(state, row.ani.shift);
    return closeHour(state);
  }

  function failPuzzle(state, sol, line) {
    state.attempts += 1;
    noteDirector(state, sol);
    push(state, line);
    return closeHour(state);
  }

  function lie(state, sol) {
    state.resources.light = Math.max(1, state.resources.light - 1);
    state.phase = "arrive";
    state.form = "wisp";
    state.progress = 0;
    state.attempts += 1;
    noteDirector(state, sol);
    push(state, "A lie puts you back on the lip. The light stays lit.");
    return closeHour(state);
  }

  function doDiscover(state, action) {
    const sol = Domains.solution(state.domainId, state);
    const row = domain(state);
    if (state.phase === "discovered" || state.phase === "ascended") {
      push(state, "Already found. The reveal does not pay twice.");
      return closeHour(state);
    }
    if (!formReady(state)) {
      push(state, row.unready);
      return closeHour(state);
    }
    if (sol.kind === "beats") {
      push(state, "The heart wants a beat, not a handful of proof.");
      return closeHour(state);
    }
    if (sol.kind === "truth") {
      if (action.truth !== sol.truth) return failPuzzle(state, sol, "That truth has no hinge here.");
      succeedDiscover(state, sol);
      return closeHour(state);
    }
    if (sol.kind === "choices") {
      if (Array.isArray(action.answers)) {
        if (!same(action.answers, sol.seq)) return lie(state, sol);
        succeedDiscover(state, sol);
        return closeHour(state);
      }
      if (action.choice != null) {
        if (action.choice !== sol.seq[state.progress]) return lie(state, sol);
        state.progress += 1;
        if (state.progress >= sol.seq.length) succeedDiscover(state, sol);
        else push(state, "Veer nods, and asks the next thing.");
        return closeHour(state);
      }
      return failPuzzle(state, sol, "Veer waits. The water does not guess.");
    }
    if (sol.kind === "seq") {
      let seq = sol.seq;
      if (state.domainId === "hortus" && state.flags.thornPaid && action.grow && action.grow[0] !== "glass") {
        seq = seq.slice(1);
      }
      const got = action[sol.key];
      if (!same(got, seq) && !(state.domainId === "hortus" && state.flags.thornPaid && same(got, sol.seq))) {
        return failPuzzle(state, sol, "The order slips. The domain keeps what you meant and not what you offered.");
      }
      succeedDiscover(state, sol);
      return closeHour(state);
    }
    return failPuzzle(state, sol, "Nothing here takes that offering.");
  }

  function doBeat(state, action) {
    const sol = Domains.solution(state.domainId, state);
    if (sol.kind !== "beats") {
      push(state, "There is no heart in this room to answer.");
      return closeHour(state);
    }
    if (state.form !== "scale") return failPuzzle(state, sol, domain(state).unready);
    if (state.phase === "discovered" || state.phase === "ascended") {
      push(state, "The four beats already landed.");
      return closeHour(state);
    }
    let ok = false;
    if (action.onBeat) ok = true;
    else if (action.late && !state.flags.coyoteUsed) {
      state.flags.coyoteUsed = true;
      ok = true;
      push(state, "Late, and the tooth still caught it.");
    }
    if (!ok) return failPuzzle(state, sol, "The heart does not take a wild slap.");
    state.progress += 1;
    state.phase = "shifted";
    if (state.progress >= sol.count) {
      state.phase = "discovered";
      push(state, domain(state).reveal);
      if (state.secret) push(state, state.secret.line);
    } else {
      push(state, "Beat " + state.progress + " of four, in the teeth.");
    }
    return closeHour(state);
  }

  function doAscend(state) {
    if (state.phase !== "discovered" && state.phase !== "ascended") {
      push(state, "Blocked — the rise is shut until the room has been found.");
      return closeHour(state);
    }
    const id = state.domainId;
    const first = state.ascended.indexOf(id) < 0;
    if (first) {
      const grant = 1 + state.ascended.length;
      state.resources.motes += grant;
      state.ascended.push(id);
      state.resources.motes = Math.max(0, state.resources.motes - 1);
      if (id === "thraen") {
        state.paid = [];
        push(state, "The costs walk back to you.");
      }
      push(state, domain(state).ani.ascend);
    } else if (state.resources.motes > 0) {
      state.resources.motes -= 1;
      push(state, "The road takes a mote for a second rising. It does not pay you again.");
    } else {
      push(state, "A second rising, and the road finds nothing left to take.");
    }
    state.phase = "ascended";
    if (state.ascended.length >= Domains.ORDER.length) {
      state.done = true;
      state.won = true;
      push(state, "Thirteen promises kept. The wisp is still lit.");
    }
    return closeHour(state);
  }

  function doTravel(state, action) {
    const next = Domains.byId(action.domainId);
    if (!next) {
      push(state, "Blocked — that road is not one of the thirteen.");
      return closeHour(state);
    }
    state.domainId = next.id;
    state.phase = "arrive";
    state.progress = 0;
    state.attempts = 0;
    state.pity = 0;
    state.hint = null;
    state.director = "watch";
    state.flags.coyoteUsed = false;
    state.secret = Domains.secretFor(next.id, state.calendar);
    push(state, next.ani.arrive);
    if (state.secret) push(state, state.secret.line);
    return closeHour(state);
  }

  function step(state, action) {
    if (!state) return state;
    if (state.done) return state;
    state.steps += 1;
    if (!state.flags.tutorial) {
      state.flags.tutorial = true;
      push(state, "The skin of the light is already loose.");
    }
    if (action == null || typeof action !== "object" || Array.isArray(action)) {
      push(state, "Blocked — that input does not fit a turn.");
      return closeHour(state);
    }
    if (action.type === "shift") return doShift(state, action);
    if (action.type === "discover") return doDiscover(state, action);
    if (action.type === "beat") return doBeat(state, action);
    if (action.type === "ascend") return doAscend(state);
    if (action.type === "travel") return doTravel(state, action);
    push(state, "Blocked — that input does not fit a turn.");
    return closeHour(state);
  }

  function nextGuided(state) {
    if (!state || state.done) return null;
    const sol = Domains.solution(state.domainId, state);
    if (sol.kind === "shifts" && state.progress < sol.seq.length && state.phase !== "ascended") {
      return { type: "shift", form: sol.seq[state.progress] };
    }
    if (state.phase === "arrive") {
      return { type: "shift", form: domain(state).form };
    }
    if (state.phase === "shifted") {
      if (sol.kind === "beats" && state.progress < sol.count) return { type: "beat", onBeat: true };
      if (sol.kind === "truth") return { type: "discover", truth: sol.truth };
      if (sol.kind === "choices") return { type: "discover", answers: sol.seq.slice() };
      if (sol.kind === "seq") {
        const body = { type: "discover" };
        body[sol.key] = sol.seq.slice();
        return body;
      }
    }
    if (state.phase === "discovered") return { type: "ascend" };
    if (state.phase === "ascended") {
      const i = Domains.ORDER.indexOf(state.domainId);
      const nxt = Domains.ORDER[i + 1];
      if (!nxt) return null;
      return { type: "travel", domainId: nxt };
    }
    return null;
  }

  function playGuided(state) {
    let guard = 0;
    while (state && !state.done && guard < 220) {
      const action = nextGuided(state);
      if (!action) break;
      step(state, action);
      guard += 1;
    }
    return state;
  }

  const api = {
    FIRST_WONDER_MS,
    STEP_CAP,
    fresh,
    step,
    nextGuided,
    playGuided,
    bufferStillLive,
    solution: Domains.solution,
    ORDER: Domains.ORDER,
  };

  root.PlanesboundMythosCore = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
