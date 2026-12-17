/* Planesbound shapeshift systems.
 * The wisp wears three forms. Each domain is its own sandbox, and the sandbox
 * changes with the form. Headless: no DOM. Browser: global PlanesboundShift.
 *
 * The year opens on Umactilis/Custom 1. Year 0 is that first opening.
 * A game year takes the civil year of its Umactilis 1.
 * 17 Dec 2026 is Year 2026, December 2, Elemental.
 * Year Day and Leap Day have no domain and stay quiet.
 * The era stamped on the wheel is 47600.
 */
(function (root) {
  "use strict";

  const FORMS = ["spark", "mote", "flame"];
  const SIGIL = { id: "star_of_chaos", rays: 8 };
  const CANON = [
    "Custom",
    "Archfey",
    "Fiend",
    "Celestial",
    "Undead",
    "Aberration",
    "Elemental",
    "Construct",
    "Dragon",
    "Giant",
    "Monstrosity",
    "Outsider",
    "Alien",
  ];
  const CROSS = { domain: null, silent: true, slot: "quiet" };
  const LIGHT_MAX = 12;
  const LIGHT_FLOOR = 1;
  const ERA = 47600;
  const TUTORIAL_MS = 40000;
  const DT_MS = 1000 / 30;

  const CHOIR = {
    Umactilis: "mineral",
    July: "earth",
    August: "dust",
    September: "fire",
    October: "water",
    November: "air",
    December: "positive",
    January: "shade",
    February: "ethereal",
    March: "astral",
    April: "void",
    May: "rime",
    June: "dragon",
  };

  function calendarApi() {
    if (typeof module === "object" && module.exports) {
      return require("./blitz-calendar.js");
    }
    return root.PlanesboundBlitzCalendar;
  }

  function civilDate(input) {
    if (input && typeof input.year === "number") return input;
    const now = input instanceof Date ? input : new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }

  function metronome(date) {
    const Cal = calendarApi();
    const g = Cal.toGameDate(date || { year: 2026, month: 12, day: 17 });
    const outside = g.kind !== "month";
    const monthName = g.kind === "leap" ? "Leap Day" : g.kind === "reset" ? "Year Day" : g.monthName;
    const day = outside ? null : g.day;
    const pulse = outside ? 1 : 0.65 + 0.35 * Math.sin(((day - 1) / 28) * Math.PI * 2);
    return {
      year: g.year,
      gregorianYear: g.gregorian ? g.gregorian.year : g.year,
      month: outside ? 0 : g.month,
      monthName,
      day,
      dayOfYear: g.dayOfYear || 0,
      kind: g.kind,
      pulse,
      choir: outside ? null : CHOIR[g.monthName] || null,
      domain: outside ? null : CANON[g.month - 1],
      era: ERA,
    };
  }

  function say(state, line) {
    state.log.push(line);
    if (state.log.length > 16) state.log.splice(0, state.log.length - 16);
  }

  function axis(v) {
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n)) return 0;
    if (n > 1) return 1;
    if (n < -1) return -1;
    return n;
  }

  function parseWish(state, raw) {
    if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
      if (raw != null && (typeof raw !== "object" || Array.isArray(raw))) say(state, "Blocked — input");
      return { x: 0, y: 0, act: false, ascend: false, shift: null };
    }
    let shift = null;
    if (raw.shift === "spark" || raw.shift === "mote" || raw.shift === "flame") shift = raw.shift;
    if (state.role === "hunter" && raw.shift != null) {
      say(state, "Blocked — the Hunter never shapeshifts");
      shift = null;
    } else if (raw.shift != null && shift == null) {
      say(state, "Blocked — unknown form");
    }
    return {
      x: axis(raw.x),
      y: axis(raw.y),
      act: raw.act === true,
      ascend: raw.ascend === true,
      shift,
    };
  }

  function reach(state, base) {
    let r = base;
    if (state.clockMs < TUTORIAL_MS) r *= 1.35;
    if (state.director === "help") r *= 1.5;
    if (state.metronome && state.metronome.choir === state.domainId) r *= 1.12;
    return r;
  }

  function pressure(state) {
    let p = 1;
    if (state.lumen >= 6) p += 0.25;
    if (state.scar > 0 && state.lumen === 0) p -= 0.2;
    if (state.director === "help") p -= 0.15;
    if (state.metronome && state.metronome.choir === state.domainId) p += 0.08;
    return Math.max(0.55, p);
  }

  function finiteClamp(n, lo, hi, fallback) {
    if (!Number.isFinite(n)) return fallback;
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  function sanitize(state) {
    state.x = finiteClamp(state.x, -0.05, 1.08, 0.12);
    state.y = finiteClamp(state.y, -0.05, 1.08, 0.2);
    state.vx = finiteClamp(state.vx, -4, 4, 0);
    state.vy = finiteClamp(state.vy, -4, 4, 0);
    state.light = finiteClamp(state.light, LIGHT_FLOOR, LIGHT_MAX, LIGHT_FLOOR);
    state.lumen = finiteClamp(state.lumen, 0, 99, 0);
    if (!Number.isFinite(state.heat)) state.heat = 0;
    state.heat = finiteClamp(state.heat, 0, 2, 0);
    return state;
  }

  function spendLight(state, cost) {
    const next = state.light - cost;
    if (next < LIGHT_FLOOR) {
      state.light = LIGHT_FLOOR;
      return false;
    }
    state.light = next;
    return true;
  }

  function hurt(state, why) {
    if (!state.mem.oneshot) {
      state.mem.oneshot = true;
      say(state, "Oneshot — " + why);
      return "oneshot";
    }
    state.scar += 1;
    state.x = state.spawnX;
    state.y = state.spawnY;
    state.vx = 0;
    state.vy = 0;
    say(state, "Scar — " + why);
    if (state.scar >= 3) state.director = "help";
    return "scar";
  }

  function near(state, x, y, r) {
    const dx = state.x - x;
    const dy = state.y - y;
    return dx * dx + dy * dy <= r * r;
  }

  function nudge(state, wish, speed) {
    state.x += wish.x * speed;
    state.y += wish.y * speed;
  }

  function markDiscovered(state) {
    if (state.discovered || state.role === "hunter") return;
    state.discovered = true;
    state.phase = "discover";
    const gain = 1 + Math.floor(state.domainIndex / 4);
    state.lumen += gain;
    state.lootTier = gain;
    state.discoveries.push({ domain: state.domainId, form: state.form, gain });
    say(state, "Discover — " + state.domainId + " as " + state.form + " (+" + gain + " lumen)");
  }

  function beginPeel(state) {
    if (!state.discovered || state.phase === "peel" || state.done) return;
    const sink = 1 + (state.domainIndex >= 10 ? 1 : 0);
    const before = state.lumen;
    state.lumen = Math.max(0, state.lumen - sink);
    state.lastSink = before - state.lumen;
    state.ascended.push(state.domainId);
    state.phase = "peel";
    state.busy = 10;
    state.pending = null;
    say(state, "Ascend — " + state.domainId + " peels (sink " + state.lastSink + ")");
    if (state.domainId === "shade" || state.domainId === "dragon") state.mem.silence = true;
  }

  const DOMAINS = [
    {
      id: "mineral",
      name: "Mineral",
      epithet: "Ani's geode",
      weenie: "Geode Heart",
      whisper: "A dark facet is waiting for a hand.",
      audio: "facet-glass",
      sky: ["#1a1030", "#c4b2ff"],
      accent: "#e7d6ff",
      spawn: { x: 0.12, y: 0.22 },
      weenieAt: { x: 0.72, y: 0.84, z: 0.4 },
      step(state, wish) {
        const r = reach(state, 0.11);
        if (state.form === "spark") {
          nudge(state, wish, 0.034);
          if (!state.mem.facet) state.y -= wish.y > 0 ? 0.02 : 0;
          if (wish.act && near(state, 0.36, 0.28, r)) {
            state.mem.facet = 1;
            say(state, "The facet kindles. The stair is real.");
          }
        } else if (state.form === "mote") {
          if (state.mem.facet) {
            state.vx = state.vx * 0.9 + 0.08;
            state.x += state.vx;
            state.y += wish.y * 0.02;
          } else {
            state.x += wish.x * 0.012;
            state.y += wish.y * 0.012;
          }
        } else if (state.form === "flame") {
          nudge(state, wish, 0.02);
          if (wish.act) state.mem.bridge = (state.mem.bridge || 0) + 0.08 * (state.metronome.choir === "mineral" ? 1.2 : 1);
        }
        if (state.form === "spark" && state.mem.facet && state.y > 0.8) markDiscovered(state);
        if (state.form === "mote" && state.mem.facet && state.x > 0.78) markDiscovered(state);
        if (state.form === "flame" && (state.mem.bridge || 0) >= 1) markDiscovered(state);
      },
    },
    {
      id: "earth",
      name: "Earth",
      epithet: "The Beast's hide",
      weenie: "The Beast's Eye",
      whisper: "The hide flinches from a rude light.",
      audio: "hide-drum",
      sky: ["#24160c", "#d7a15a"],
      accent: "#f0c48a",
      spawn: { x: 0.1, y: 0.24 },
      weenieAt: { x: 0.8, y: 0.7, z: 0.2 },
      step(state, wish) {
        const breath = Math.sin(state.domainTicks * 0.35 + state.x * 4);
        if (state.form === "spark") {
          nudge(state, wish, 0.02);
          if (wish.act) state.mem.flinch = 16;
          if (state.mem.flinch > 0) {
            state.mem.flinch -= 1;
            state.y += 0.028;
            state.x += 0.02;
          } else state.y += breath * 0.01;
        } else if (state.form === "mote") {
          state.vy = state.vy * 0.96 + wish.y * 0.04;
          state.y += state.vy;
          if (wish.act) {
            state.x = Math.min(0.96, state.x + 0.26);
            say(state, "A pore takes the packet. Momentum stays.");
          } else state.x += wish.x * 0.02;
        } else if (state.form === "flame") {
          nudge(state, wish, 0.022);
          if (wish.act) state.mem.still = 1;
          if (state.mem.still) state.y += 0.02;
          else state.y += breath * 0.016;
        }
        if (state.x > 0.74 && state.y > 0.6) markDiscovered(state);
      },
    },
    {
      id: "dust",
      name: "Dust",
      epithet: "Pilot drift",
      weenie: "Pilot Crown",
      whisper: "Nothing holds unless you give it a body, a packet, or a heading.",
      audio: "pilot-hiss",
      sky: ["#2a241c", "#e6d3b0"],
      accent: "#f3e6cf",
      spawn: { x: 0.1, y: 0.62 },
      weenieAt: { x: 0.88, y: 0.7, z: 0.5 },
      step(state, wish) {
        const sink = 0.014 * pressure(state);
        state.y -= sink;
        if (state.form === "spark") {
          nudge(state, wish, 0.03);
          if (wish.act) state.mem.body = 26;
          if (state.mem.body > 0) {
            state.mem.body -= 1;
            state.y += 0.022;
          }
        } else if (state.form === "mote") {
          const pilots = [0.14, 0.4, 0.64, 0.9];
          if (wish.act) {
            state.mem.hop = Math.min(pilots.length - 1, (state.mem.hop || 0) + 1);
            state.x = pilots[state.mem.hop];
            state.y = 0.66;
            state.vx = state.vx;
          } else {
            state.x += wish.x * 0.015;
          }
        } else if (state.form === "flame") {
          const head = state.mem.river == null ? state.x : state.mem.river;
          const onRiver = state.x >= head - 0.02;
          nudge(state, wish, 0.028);
          if (state.x > head) state.mem.river = state.x;
          else if (state.mem.river == null) state.mem.river = head;
          if (onRiver) state.y += 0.02;
        }
        if (state.y < 0.06) {
          const kind = hurt(state, "the drift unmakes you");
          if (kind === "oneshot") state.y = 0.4;
        }
        if (state.x > 0.84 && state.y > 0.48) markDiscovered(state);
      },
    },
    {
      id: "fire",
      name: "Fire",
      epithet: "Fuel and crown",
      weenie: "White Crown",
      whisper: "Fuel wants a mouth. Lingering is how you are eaten.",
      audio: "crown-roar",
      emblem: "star_of_chaos",
      sky: ["#2a0a06", "#ffb15a"],
      accent: "#ffd2a8",
      spawn: { x: 0.18, y: 0.16 },
      weenieAt: { x: 0.5, y: 0.92, z: 0.3 },
      step(state, wish) {
        const slow = Math.abs(state.vy) < 0.35 && Math.abs(wish.y) < 0.2;
        state.heat += (slow ? 0.035 : -0.02) * pressure(state);
        const fuels = [0.32, 0.56, 0.78];
        if (state.form === "spark") {
          nudge(state, wish, 0.026);
          if (wish.act) {
            for (let i = 0; i < fuels.length; i++) {
              if (!state.mem["f" + i] && Math.abs(state.y - fuels[i]) < reach(state, 0.1)) {
                state.mem["f" + i] = 1;
                state.y += 0.22;
                state.vy = 0.9;
                say(state, "Fuel takes the spark upward.");
                break;
              }
            }
          }
          state.y += state.vy * 0.06;
          state.vy *= 0.9;
        } else if (state.form === "mote") {
          state.vy = state.vy * 0.94 + wish.y * 0.16;
          state.vx = state.vx * 0.94 + wish.x * 0.08;
          state.y += state.vy * 0.08;
          state.x += state.vx * 0.04;
          if (Math.abs(state.vy) > 0.45) state.heat -= 0.05;
        } else if (state.form === "flame") {
          nudge(state, wish, 0.02);
          if (wish.act) state.mem.shaft = 36;
          if (state.mem.shaft > 0) {
            state.mem.shaft -= 1;
            state.heat -= 0.07;
            state.y += 0.028;
          }
        }
        if (state.heat >= 1) {
          const kind = hurt(state, "the crown bites");
          state.heat = 0.25;
          if (kind === "oneshot") {
            state.y = Math.max(0.16, state.y * 0.7);
            if (state.role !== "hunter") state.form = "spark";
          }
        }
        if (state.y > 0.88 && state.heat < 0.92) markDiscovered(state);
      },
    },
    {
      id: "water",
      name: "Water",
      epithet: "Pressure gate",
      weenie: "Still Eye",
      whisper: "The gate keeps three manners of passing.",
      audio: "pressure-choir",
      sky: ["#061826", "#7fd0e8"],
      accent: "#d5f6ff",
      spawn: { x: 0.12, y: 0.74 },
      weenieAt: { x: 0.86, y: 0.8, z: 0.1 },
      step(state, wish) {
        const current = (0.82 - state.y) * 0.05;
        const gate = state.x > 0.5 && state.x < 0.64;
        let pass = false;
        if (state.form === "spark") {
          if (wish.act) state.mem.bubble = 22;
          if (state.mem.bubble > 0) {
            state.mem.bubble -= 1;
            pass = true;
            state.y += wish.y * 0.034;
          } else state.y += wish.y * 0.02 - 0.04;
          state.x += wish.x * 0.032;
        } else if (state.form === "mote") {
          state.vx = state.vx * 0.92 + current + wish.x * 0.05;
          state.vy = state.vy * 0.92 + wish.y * 0.04;
          state.x += state.vx;
          state.y += state.vy;
          pass = Math.abs(state.vx - current) < 0.09;
        } else if (state.form === "flame") {
          if (wish.act) state.mem.steam = 30;
          if (state.mem.steam > 0) {
            state.mem.steam -= 1;
            state.vy = state.mem.steam > 0 ? 0.05 : 0;
            pass = state.mem.steam > 0;
          } else {
            state.vy = 0;
          }
          state.x += wish.x * 0.025;
          state.y += (state.vy || 0) + wish.y * 0.02;
        }
        if (gate && !pass) state.x = 0.49;
        if (near(state, 0.86, 0.8, reach(state, 0.1))) markDiscovered(state);
      },
    },
    {
      id: "air",
      name: "Air",
      epithet: "Shear and stitch",
      weenie: "Far Kite",
      whisper: "Stitch a road, or be the wind.",
      audio: "shear-flute",
      sky: ["#d8ecff", "#fff6e4"],
      accent: "#ffffff",
      spawn: { x: 0.08, y: 0.55 },
      weenieAt: { x: 0.92, y: 0.62, z: 1.2 },
      step(state, wish) {
        const shear = state.domainTicks % 40 < 6;
        const lee = Math.abs(state.x - 0.3) < 0.07 || Math.abs(state.x - 0.58) < 0.07 || Math.abs(state.x - 0.84) < 0.07;
        if (state.form === "spark") {
          const onRoad = state.mem.road != null && Math.abs(state.x - state.mem.road) < 0.1;
          if (!lee && !onRoad && wish.act === false) {
            if (!spendLight(state, 0.02 * pressure(state))) state.mem.gutter = 1;
          } else state.mem.gutter = 0;
          const spd = state.mem.gutter ? 0.008 : 0.03;
          if (shear && !onRoad) {
            state.pendingAir = wish.x;
          } else {
            const x = state.pendingAir != null ? state.pendingAir : wish.x;
            state.pendingAir = null;
            state.x += x * spd;
            state.y += wish.y * spd;
          }
          if (wish.act && lee) state.mem.lee = 12;
        } else if (state.form === "mote") {
          if (shear) {
            if (wish.act || wish.x) state.bufferedDash = wish.x || 1;
          } else {
            if (state.bufferedDash != null) {
              state.vx = 1.35 * (state.bufferedDash >= 0 ? 1 : -1);
              state.bufferedDash = null;
            } else if (wish.act) {
              state.vx = 1.35 * (wish.x < 0 ? -1 : 1);
            }
            state.vx *= 0.96;
            state.x += state.vx * 0.06 + wish.x * 0.01;
            state.y += wish.y * 0.02;
          }
        } else if (state.form === "flame") {
          nudge(state, wish, 0.022);
          if (wish.act || Math.abs(wish.x) > 0) state.mem.road = state.x;
        }
        if (state.x > 0.9) markDiscovered(state);
      },
    },
    {
      id: "positive",
      name: "Positive",
      epithet: "Overflow",
      weenie: "Quiet Bud",
      whisper: "What you refuse is the path.",
      audio: "bloom-bells",
      sky: ["#fff4d2", "#ffd0e8"],
      accent: "#fff7ea",
      spawn: { x: 0.2, y: 0.22 },
      weenieAt: { x: 0.7, y: 0.86, z: 0.4 },
      step(state, wish) {
        const steered = Math.abs(wish.x) + Math.abs(wish.y);
        if (state.form === "spark") {
          if (steered < 0.04) {
            state.vx *= 0.5;
            state.vy *= 0.5;
            state.mem.still = (state.mem.still || 0) + 1;
          } else state.mem.still = 0;
          if ((state.mem.still || 0) >= 6) {
            state.mem.bloom = (state.mem.bloom || 0) + 1;
            state.mem.still = 0;
            state.y += 0.14;
            say(state, "A child-spark hardens under you.");
          }
          nudge(state, wish, 0.02);
        } else if (state.form === "mote") {
          state.vx = state.vx * 0.9 + wish.x * 0.08;
          state.vy = state.vy * 0.9 + wish.y * 0.08;
          state.x += state.vx;
          state.y += state.vy;
          if (wish.act) state.mem.gate = 1;
        } else if (state.form === "flame") {
          nudge(state, wish, 0.024);
          if (wish.act) state.mem.prunes = (state.mem.prunes || 0) + 1;
        }
        const open = (state.mem.bloom || 0) >= 2 || state.mem.gate || (state.mem.prunes || 0) >= 3;
        if (state.y > 0.48 && !open) state.y = 0.48;
        if (state.y > 0.8 && open) markDiscovered(state);
      },
    },
    {
      id: "shade",
      name: "Shade",
      epithet: "Edited noon",
      weenie: "Unedited Noon",
      whisper: "Noon here arrives already corrected. Pay light, or be the absence.",
      audio: "edited-noon",
      sky: ["#07060a", "#3a3550"],
      accent: "#f4efe2",
      spawn: { x: 0.08, y: 0.4 },
      weenieAt: { x: 0.9, y: 0.55, z: 0.2 },
      step(state, wish) {
        if (state.form === "spark") {
          spendLight(state, 0.04 * pressure(state));
          const spd = state.light <= 1.05 && !(state.mem.bought > 0) ? 0.008 : 0.028;
          nudge(state, wish, spd);
          if (wish.act && spendLight(state, 0.35)) {
            state.mem.bought = (state.mem.bought || 0) + 1;
            state.x += 0.16;
          }
        } else if (state.form === "mote") {
          nudge(state, wish, 0.04);
          if (wish.act) spendLight(state, 0.08);
        } else if (state.form === "flame") {
          nudge(state, wish, 0.026);
          if (wish.act) {
            spendLight(state, 0.25);
            state.mem.wound = Math.max(state.mem.wound || 0, state.x);
          }
          if ((state.mem.wound || 0) >= state.x - 0.04) state.x += 0.01;
        }
        if (state.x > 0.86) {
          state.mem.silence = true;
          markDiscovered(state);
        }
      },
    },
    {
      id: "ethereal",
      name: "Ethereal",
      epithet: "Watched fog",
      weenie: "Curtain Bell",
      whisper: "Only the watched fog holds weight.",
      audio: "curtain-breath",
      sky: ["#b7c4d6", "#f7f1ff"],
      accent: "#ffffff",
      spawn: { x: 0.1, y: 0.18 },
      weenieAt: { x: 0.84, y: 0.76, z: 0.6 },
      step(state, wish) {
        const stones = [
          { x: 0.28, y: 0.32 },
          { x: 0.48, y: 0.48 },
          { x: 0.66, y: 0.64 },
        ];
        const rad = reach(state, 0.14);
        const onStone = stones.some((s) => near(state, s.x, s.y, rad)) || state.y < 0.2;
        if (state.form === "spark") {
          if (onStone) nudge(state, wish, 0.03);
          else state.y -= 0.028;
        } else if (state.form === "mote") {
          const seam = Math.abs(state.y - 0.3) < 0.08 || Math.abs(state.y - 0.72) < 0.08;
          state.x += wish.x * 0.035;
          if (seam || wish.y === 0) state.y += wish.y * 0.02;
          else state.y -= 0.01;
          if (seam) state.coyote = 6;
        } else if (state.form === "flame") {
          const blocked = state.x < 0.56 && state.y > 0.5;
          if (!blocked) state.mem.sight = 1;
          nudge(state, wish, state.mem.sight ? 0.036 : 0.02);
          if (state.mem.sight) {
            state.x += 0.01;
            state.y += 0.008;
          }
        }
        if (state.coyote > 0) state.coyote -= 1;
        if (state.y < 0.05) {
          const kind = hurt(state, "unwatched fog");
          if (kind === "oneshot") state.y = 0.18;
        }
        if (near(state, 0.84, 0.76, reach(state, 0.1))) markDiscovered(state);
      },
    },
    {
      id: "astral",
      name: "Astral Sea",
      epithet: "Unfinished page",
      weenie: "The Page",
      whisper: "A thought is heavier after you look at it.",
      audio: "page-turn",
      sky: ["#140c28", "#c9c6ff"],
      accent: "#f4f1ff",
      spawn: { x: 0.12, y: 0.3 },
      weenieAt: { x: 0.8, y: 0.72, z: 0.8 },
      step(state, wish) {
        if (state.mem.mut == null) {
          const day = state.metronome.day || 2;
          state.mem.mut = 24 + (28 - day);
          state.mem.pageX = 0.8;
          state.mem.pageY = 0.72;
        }
        state.mem.mut -= 1;
        if (state.mem.mut <= 0 && !state.mem.dock) {
          state.mem.pageX = state.mem.pageX > 0.7 ? 0.62 : 0.84;
          state.mem.pageY = 0.58;
          state.mem.mut = 18 + (28 - (state.metronome.day || 2));
          say(state, "The page mutates.");
        }
        const px = state.mem.pageX;
        const py = state.mem.pageY;
        const pull = 0.012 * state.metronome.pulse;
        if (state.form === "spark") {
          if (wish.act) {
            state.mem.buoyX = finiteClamp(state.x + wish.x * 0.18, 0, 1, state.x);
            state.mem.buoyY = finiteClamp(state.y + 0.18 + wish.y * 0.1, 0, 1, state.y);
          }
          if (state.mem.buoyX != null) {
            state.vx += (state.mem.buoyX - state.x) * 0.08;
            state.vy += (state.mem.buoyY - state.y) * 0.08;
          }
          state.vx = state.vx * 0.9 + wish.x * 0.04 + (px - state.x) * pull;
          state.vy = state.vy * 0.9 + wish.y * 0.04 + (py - state.y) * pull;
          state.x += state.vx;
          state.y += state.vy;
        } else if (state.form === "mote") {
          state.vx = state.vx * 0.88 + wish.x * 0.07 + (px - state.x) * pull;
          state.vy = state.vy * 0.88 + wish.y * 0.07 + (py - state.y) * pull;
          state.x += state.vx;
          state.y += state.vy;
        } else if (state.form === "flame") {
          const slow = Math.abs(wish.x) + Math.abs(wish.y) < 0.35;
          if (slow) state.mem.cause = (state.mem.cause || 0) + 0.045;
          nudge(state, wish, 0.02);
          if ((state.mem.cause || 0) > 0.2) {
            state.x += (px - state.x) * 0.04;
            state.y += (py - state.y) * 0.04;
          }
        }
        if (near(state, px, py, reach(state, 0.1))) {
          state.mem.dock = 1;
          markDiscovered(state);
        }
      },
    },
    {
      id: "void",
      name: "Digital Void",
      epithet: "Checksum grid",
      weenie: "Checksum Heart",
      whisper: "The grid lies until something is repaired, hopped, or compiled.",
      audio: "checksum-tick",
      sky: ["#020408", "#12302a"],
      accent: "#b8ffd8",
      spawn: { x: 0.12, y: 0.18 },
      weenieAt: { x: 0.86, y: 0.82, z: 0 },
      step(state, wish) {
        if (state.gx == null) {
          state.gx = 1;
          state.gy = 1;
          state.mem.path = ["1,1"];
          state.mem.solid = {};
        }
        const corrupt = { "4,3": 1, "3,6": 1, "6,5": 1, "5,7": 1 };
        const key = state.gx + "," + state.gy;
        const bad = corrupt[key] && !state.mem.solid[key];
        if (state.form === "spark") {
          if (wish.x > 0.4) state.gx = Math.min(9, state.gx + 1);
          else if (wish.x < -0.4) state.gx = Math.max(0, state.gx - 1);
          if (wish.y > 0.4) state.gy = Math.min(9, state.gy + 1);
          else if (wish.y < -0.4) state.gy = Math.max(0, state.gy - 1);
          const landed = state.gx + "," + state.gy;
          if (wish.act && corrupt[landed]) {
            state.mem.solid[landed] = 1;
            say(state, "Checksum holds.");
          }
        } else if (state.form === "mote") {
          if (state.mem.queue == null) state.mem.queue = [];
          if (wish.x || wish.y) {
            if (state.mem.hopLock) state.mem.queue.push({ x: wish.x, y: wish.y });
            else state.mem.queue.push({ x: wish.x, y: wish.y });
            if (state.mem.queue.length > 3) state.mem.queue.shift();
          }
          if (!state.mem.hopLock && state.mem.queue.length) {
            const hop = state.mem.queue.shift();
            if (hop.x > 0.2) state.gx = Math.min(9, state.gx + 1);
            else if (hop.x < -0.2) state.gx = Math.max(0, state.gx - 1);
            if (hop.y > 0.2) state.gy = Math.min(9, state.gy + 1);
            else if (hop.y < -0.2) state.gy = Math.max(0, state.gy - 1);
            state.mem.hopLock = 1;
            state.vx = hop.x;
            state.vy = hop.y;
          } else if (state.mem.hopLock) state.mem.hopLock = 0;
          state.mem.path.push(state.gx + "," + state.gy);
          if (state.mem.path.length > 24) state.mem.path.shift();
        } else if (state.form === "flame") {
          if (wish.act && state.mem.path) {
            state.mem.path.forEach((k) => {
              state.mem.solid[k] = 1;
            });
            say(state, "The hops compile into floor.");
          }
          if (wish.x > 0.4) state.gx = Math.min(9, state.gx + 1);
          if (wish.y > 0.4) state.gy = Math.min(9, state.gy + 1);
        }
        const now = state.gx + "," + state.gy;
        if (corrupt[now] && !state.mem.solid[now]) {
          const kind = hurt(state, "null cell");
          if (kind) {
            state.gx = 1;
            state.gy = 1;
          }
        }
        state.x = 0.08 + state.gx * 0.09;
        state.y = 0.1 + state.gy * 0.08;
        if (bad && state.form === "spark") {
          /* standing on corrupt without repair just refuses the climb; position already updated */
        }
        if (state.gx >= 8 && state.gy >= 8) markDiscovered(state);
      },
    },
    {
      id: "rime",
      name: "Rime",
      epithet: "White gale",
      weenie: "Lamp Island",
      whisper: "The gale keeps only a fast packet, or a road you already trusted.",
      audio: "gale-glass",
      sky: ["#e7f3ff", "#ffffff"],
      accent: "#d9ecff",
      spawn: { x: 0.1, y: 0.4 },
      weenieAt: { x: 0.88, y: 0.48, z: 0.3 },
      step(state, wish) {
        const melt = (state.mem.melt || 0) > 0;
        if (state.mem.melt > 0) state.mem.melt -= 1;
        if (state.form === "spark") {
          if (wish.act) state.mem.melt = 18;
          const accel = melt ? 0.1 : 0.025;
          const fr = melt ? 0.72 : 0.94;
          state.vx = state.vx * fr + wish.x * accel;
          state.x += state.vx * 0.08;
          state.y += wish.y * 0.02;
          if (!melt && Math.abs(wish.x) > 0) state.coyote = 5;
        } else if (state.form === "mote") {
          if (wish.act) state.vx = state.vx + 0.48 * (wish.x < 0 ? -1 : 1);
          state.vx = state.vx * 0.985 + wish.x * 0.015;
          if (state.coyote > 0) {
            state.coyote -= 1;
            state.vx += wish.x * 0.08;
          }
          state.x += state.vx * 0.08;
          state.y += wish.y * 0.015;
        } else if (state.form === "flame") {
          state.x += wish.x * 0.03;
          state.y += wish.y * 0.02;
          state.mem.bridgeTo = Math.max(state.mem.bridgeTo || 0, state.x + 0.08);
        }
        const inGap = state.x > 0.42 && state.x < 0.62;
        const bridged = (state.mem.bridgeTo || 0) > state.x;
        if (inGap && Math.abs(state.vx) < 0.85 && !bridged) {
          hurt(state, "the gale");
          state.x = 0.36;
          state.vx = 0;
        }
        if (state.x > 0.78) markDiscovered(state);
      },
    },
    {
      id: "dragon",
      name: "Dragon",
      epithet: "Heartbeat",
      weenie: "Tooth Gate",
      whisper: "Count the beat in your teeth.",
      audio: "heartbeat",
      sky: ["#1a0508", "#6a2030"],
      accent: "#ffb3c0",
      spawn: { x: 0.3, y: 0.16 },
      weenieAt: { x: 0.5, y: 0.9, z: 0.2 },
      step(state, wish) {
        const choir = state.metronome.choir === "dragon" ? 1.18 : 1;
        const beat = (state.domainTicks % 28) / 28;
        state.beat = beat;
        const diastole = beat >= 0.45;
        if (!diastole && state.light > 6) spendLight(state, 0.12);
        if (state.form === "spark") {
          const lift = diastole ? 0.042 * choir * state.metronome.pulse : 0.004;
          if (wish.y > 0) state.y += lift;
          state.x += wish.x * 0.02;
        } else if (state.form === "mote") {
          state.x += wish.x * 0.03;
          state.y += wish.y * (diastole ? 0.03 : 0.008);
          const lub = beat >= 0.38 && beat < 0.52;
          const beatIndex = Math.floor(state.domainTicks / 28);
          const freshBeat = state.mem.sentBeat !== beatIndex;
          if (wish.act && lub && freshBeat) {
            state.mem.sends = (state.mem.sends || 0) + 1;
            state.mem.sentBeat = beatIndex;
            state.bufferedSend = false;
            say(state, "The message leaves on the beat.");
          } else if (wish.act && !lub) {
            state.bufferedSend = true;
          } else if (state.bufferedSend && lub && freshBeat) {
            state.mem.sends = (state.mem.sends || 0) + 1;
            state.mem.sentBeat = beatIndex;
            state.bufferedSend = false;
            say(state, "The message leaves on the beat.");
          }
        } else if (state.form === "flame") {
          state.x += wish.x * 0.02;
          if (wish.act && !diastole) {
            if (spendLight(state, 0.15)) state.mem.damp = 12;
          }
          if ((state.mem.damp || 0) > 0 && wish.y > 0) state.y += 0.03 * choir;
        }
        if ((state.mem.damp || 0) > 0) state.mem.damp -= 1;
        const open = diastole || (state.mem.damp || 0) > 0;
        if (state.y > 0.58 && state.y < 0.7 && !open) state.y = 0.58;
        if (state.y > 0.88 || (state.mem.sends || 0) >= 3) markDiscovered(state);
      },
    },
  ];

  const BY_ID = Object.create(null);
  DOMAINS.forEach((d, i) => {
    d.index = i;
    BY_ID[d.id] = d;
  });

  function applyShift(state, form) {
    if (!form || form === state.form) return;
    if (state.role === "hunter") {
      say(state, "Blocked — the Hunter never shapeshifts");
      return;
    }
    const prev = state.form;
    state.form = form;
    state.shifts += 1;
    state.peelFlash = 8;
    say(state, "Shift — " + prev + " peels. Under it: " + form + ".");
  }

  function enterDomain(state) {
    const d = DOMAINS[state.domainIndex];
    state.domainId = d.id;
    state.spawnX = d.spawn.x;
    state.spawnY = d.spawn.y;
    state.x = d.spawn.x;
    state.y = d.spawn.y;
    state.vx = 0;
    state.vy = 0;
    state.mem = {};
    state.discovered = false;
    state.domainTicks = 0;
    state.heat = 0;
    state.beat = 0;
    state.coyote = 0;
    state.gx = null;
    state.gy = null;
    state.phase = "shift";
    state.busy = 6;
    state.pending = null;
    say(state, "Shift — " + d.name + " accepts " + state.form + ".");
  }

  function createState(opts) {
    const o = opts || {};
    const role = o.role === "hunter" ? "hunter" : "wisp";
    const state = {
      seed: (Number(o.seed) || 1) >>> 0,
      tick: 0,
      role,
      form: role === "hunter" ? "hunter" : "spark",
      domainIndex: 0,
      domainId: "mineral",
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      light: 5,
      lumen: 0,
      lootTier: 0,
      phase: "shift",
      busy: 0,
      pending: null,
      queuedAscend: false,
      discovered: false,
      discoveries: [],
      ascended: [],
      shifts: 0,
      scar: 0,
      director: "calm",
      clockMs: 0,
      peelFlash: 0,
      coyote: 0,
      heat: 0,
      beat: 0,
      mem: {},
      log: [],
      done: false,
      won: false,
      lastSink: 0,
      metronome: metronome(o.date),
    };
    enterDomain(state);
    say(
      state,
      (state.metronome.kind === "month"
          ? "Year " + state.metronome.year + ", " + state.metronome.monthName + " " + state.metronome.day + ", " + state.metronome.domain
          : state.metronome.monthName + ", Year " + state.metronome.year) +
        ". Era " +
        ERA +
        ". The Ten Towns keep their count. The wheel keeps thirteen."
    );
    return state;
  }

  function advanceDomain(state) {
    if (state.domainIndex >= DOMAINS.length - 1) {
      state.done = true;
      state.won = true;
      state.phase = "won";
      state.busy = 0;
      say(state, "Ascend — the wheel's skin is off. The heart keeps the count.");
      return;
    }
    state.domainIndex += 1;
    enterDomain(state);
    state.phase = "play";
    state.busy = 0;
  }

  function step(state, raw) {
    if (!state || state.done) return state;
    state.tick += 1;
    if (state.peelFlash > 0) state.peelFlash -= 1;
    const wish = parseWish(state, raw);

    if (state.busy > 0 && (state.phase === "shift" || state.phase === "peel")) {
      const wantsBuffer = wish.shift || wish.act || wish.ascend || wish.x || wish.y;
      const formLocked = state.phase === "peel" && state.pending && state.pending.shift;
      if (wantsBuffer && !formLocked) state.pending = wish;
      state.busy -= 1;
      if (state.busy > 0) return sanitize(state);
      if (state.phase === "peel") {
        const pending = state.pending;
        advanceDomain(state);
        if (state.done) return sanitize(state);
        if (pending && pending.shift) applyShift(state, pending.shift);
        state.pending = null;
        return sanitize(state);
      }
      state.phase = "play";
      const pending = state.pending;
      state.pending = null;
      if (pending) return step(state, pending);
      return sanitize(state);
    }

    if (state.busy > 0) {
      if (wish.ascend) state.queuedAscend = true;
      const sameForm = !!(wish.shift && wish.shift === state.form);
      if ((wish.shift && !sameForm) || wish.act || wish.x || wish.y) {
        state.pending = {
          x: wish.x,
          y: wish.y,
          act: wish.act,
          ascend: false,
          shift: sameForm ? null : wish.shift,
        };
      }
      state.busy -= 1;
      state.clockMs += DT_MS;
      if (state.busy > 0) return sanitize(state);
      const pending = state.pending;
      const queuedAscend = !!state.queuedAscend;
      state.pending = null;
      state.queuedAscend = false;
      if (pending) {
        step(state, pending);
        if (queuedAscend && state.discovered && state.phase !== "peel" && !state.done) {
          if (state.busy > 0) state.queuedAscend = true;
          else beginPeel(state);
        }
        return sanitize(state);
      }
      if (queuedAscend && state.discovered && !state.done) {
        beginPeel(state);
        return sanitize(state);
      }
    }

    if (wish.shift && wish.shift !== state.form) {
      const beforeVx = state.vx;
      const beforeVy = state.vy;
      applyShift(state, wish.shift);
      state.vx = beforeVx;
      state.vy = beforeVy;
      state.busy = 3;
      state.phase = state.discovered ? "discover" : "play";
      if (wish.ascend) state.queuedAscend = true;
      return sanitize(state);
    }

    const domain = DOMAINS[state.domainIndex];
    if (!domain) return sanitize(state);
    state.domainTicks += 1;
    state.clockMs += DT_MS;
    if (!state.discovered && state.domainTicks > 180) state.director = "help";
    if (state.role === "hunter") {
      nudge(state, wish, 0.02);
    } else {
      domain.step(state, wish);
    }
    if (state.discovered && wish.ascend) beginPeel(state);
    return sanitize(state);
  }

  function stepPending(state) {
    return step(state, state.pending || {});
  }

  function guided(state) {
    if (!state || state.done) return {};
    if (state.phase === "shift" || state.phase === "peel" || state.busy > 0) return {};
    if (state.discovered) return { ascend: true };
    switch (state.domainId) {
      case "mineral":
        if (state.form !== "spark") return { shift: "spark" };
        if (!state.mem.facet) {
          if (state.x < 0.3) return { x: 1 };
          if (state.y < 0.24) return { y: 1 };
          return { act: true };
        }
        return { y: 1 };
      case "earth":
        if (state.form !== "spark") return { shift: "spark" };
        return { x: 1, y: 1, act: true };
      case "dust":
        if (state.form !== "mote") return { shift: "mote" };
        return { act: true };
      case "fire":
        if (state.form !== "spark") return { shift: "spark" };
        if (state.y < 0.26) return { y: 1 };
        if (!state.mem.f0 && state.y < 0.4) return { y: 1, act: true };
        if (!state.mem.f1 && state.y < 0.66) return { y: 1, act: true };
        if (!state.mem.f2) return { y: 1, act: true };
        return { y: 1 };
      case "water":
        if (state.form !== "spark") return { shift: "spark" };
        return {
          x: Math.sign(0.86 - state.x),
          y: Math.sign(0.8 - state.y),
          act: (state.mem.bubble || 0) < 8,
        };
      case "air":
        if (state.form !== "mote") return { shift: "mote" };
        return { x: 1, act: true };
      case "positive":
        if (state.form !== "flame") return { shift: "flame" };
        if ((state.mem.prunes || 0) < 3) return { act: true };
        return { y: 1 };
      case "shade":
        if (state.form !== "mote") return { shift: "mote" };
        return { x: 1 };
      case "ethereal":
        if (state.form !== "spark") return { shift: "spark" };
        if (state.x < 0.24) return { x: 1 };
        if (state.y < 0.3) return { y: 1 };
        if (state.x < 0.44) return { x: 1 };
        if (state.y < 0.46) return { y: 1 };
        if (state.x < 0.62) return { x: 1 };
        if (state.y < 0.62) return { y: 1 };
        return { x: Math.sign(0.84 - state.x) || 1, y: Math.sign(0.76 - state.y) };
      case "astral": {
        const px = state.mem.pageX == null ? 0.8 : state.mem.pageX;
        const py = state.mem.pageY == null ? 0.72 : state.mem.pageY;
        if (state.form !== "mote") return { shift: "mote" };
        return { x: Math.sign(px - state.x) || 1, y: Math.sign(py - state.y) };
      }
      case "void":
        if (state.form !== "mote") return { shift: "mote" };
        if ((state.gx || 1) < 8) return { x: 1 };
        if ((state.gy || 1) < 8) return { y: 1 };
        return { x: 1, y: 1 };
      case "rime":
        if (state.form !== "mote") return { shift: "mote" };
        return { x: 1, act: true };
      case "dragon":
        if (state.form !== "spark") return { shift: "spark" };
        return { y: 1 };
      default: {
        const unknown = state.domainId;
        return unknown ? {} : {};
      }
    }
  }

  function playGuided(state, cap) {
    const limit = cap || 4000;
    let n = 0;
    while (state && !state.done && n < limit) {
      step(state, guided(state));
      n += 1;
    }
    return state;
  }

  function invariants(state) {
    if (!state) return "missing";
    if (!Number.isFinite(state.light) || state.light < LIGHT_FLOOR || state.light > LIGHT_MAX) return "light";
    if (!Number.isFinite(state.lumen) || state.lumen < 0) return "lumen";
    if (!Number.isFinite(state.x) || !Number.isFinite(state.y)) return "pos";
    if (!Number.isFinite(state.vx) || Math.abs(state.vx) > 4.001) return "vx";
    if (!Number.isFinite(state.vy) || Math.abs(state.vy) > 4.001) return "vy";
    if (state.domainIndex < 0 || state.domainIndex > 12) return "domain";
    if (state.role === "wisp" && FORMS.indexOf(state.form) < 0) return "form";
    if (state.role === "hunter" && state.form !== "hunter") return "hunter";
    if (state.done && state.won && state.ascended.length !== 13) return "ascended";
    return null;
  }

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

  function grieferInput(rng, nasty) {
    if (!nasty) {
      const roll = rng();
      if (roll < 0.05) return null;
      if (roll < 0.1) return "nope";
      const forms = [null, "spark", "mote", "flame", "hunter", "nope"];
      return {
        x: rng() * 3 - 1.2,
        y: rng() * 3 - 1.2,
        act: rng() < 0.3,
        ascend: rng() < 0.15,
        shift: forms[Math.floor(rng() * forms.length)],
      };
    }
    const bag = [
      null,
      "nope",
      [],
      { x: NaN, y: Infinity, shift: "hunter", act: "yes" },
      { x: 1e9, y: -1e9, ascend: true, shift: "mote" },
      { shift: "flame", act: true, x: 1, y: 1 },
    ];
    return bag[Math.floor(rng() * bag.length)];
  }

  function runGriefer(seed, kind) {
    const state = createState({ seed });
    const rng = mulberry32(seed || 1);
    const cap = kind === "guided" ? 4000 : 420;
    let failure = null;
    try {
      for (let i = 0; i < cap && !state.done; i++) {
        const input = kind === "guided" ? guided(state) : grieferInput(rng, kind === "nasty");
        step(state, input);
        failure = invariants(state);
        if (failure) break;
      }
    } catch (err) {
      failure = "throw:" + (err && err.message ? err.message : "error");
    }
    if (!failure && kind === "guided" && !state.won) failure = "guided-unwon";
    if (!failure && kind !== "guided" && state.domainTicks > 180 && state.director !== "help" && !state.discovered && !state.done) {
      failure = "pity";
    }
    return {
      seed,
      kind,
      failure,
      won: !!state.won,
      ticks: state.tick,
      domains: state.ascended.length,
      lumen: state.lumen,
      light: state.light,
    };
  }

  function shownName(domain) {
    if (!domain) return "";
    return CANON[domain.index] || domain.name;
  }

  function voidGrid() {
    return { min: 0, max: 9, goal: { gx: 8, gy: 8 } };
  }

  function heartbeatPulse(domainTicks, lastBeat) {
    const ticks = domainTicks | 0;
    const beat = (ticks % 28) / 28;
    const beatIndex = Math.floor(ticks / 28);
    const open = beat < 0.08;
    const fire = open && lastBeat !== beatIndex;
    return { fire: fire, beatIndex: fire ? beatIndex : lastBeat, open: open };
  }

  function mix(state) {
    if (!state || state.phase === "peel" || state.phase === "shift" || (state.mem && state.mem.silence && state.phase === "discover")) {
      return { slot: "quiet", gain: 0, bed: 0, silence: true, name: "Quiet" };
    }
    const domain = BY_ID[state.domainId];
    const slot = domain ? domain.audio : "quiet";
    if (slot === "heartbeat") return { slot, gain: 0.9, bed: 0.08, silence: false, duck: true };
    const bed = state.mem && state.mem.actFlash ? 0.22 : 0.4;
    return { slot, gain: 0.55, bed, silence: false, duck: false };
  }

  function coupling(state) {
    const id = state.domainId;
    const form = state.form;
    const table = {
      mineral: {
        spark: "Kindle a facet and the geode grows a stair.",
        mote: "A lit vein is a rail. Off the vein you are nothing.",
        flame: "Stand and extrude the bridge the heart is owed.",
      },
      earth: {
        spark: "Light makes the hide flinch into a ridge.",
        mote: "A pore keeps your speed and throws you onward.",
        flame: "Where you rest, the beast holds still.",
      },
      dust: {
        spark: "Dust accretes a body, and the body decays.",
        mote: "You are a packet. Hop the pilots.",
        flame: "Dust follows a heading and becomes a river.",
      },
      fire: {
        spark: "Eat fuel. The crown throws you up.",
        mote: "Speed sheds heat. Lingering cooks the message.",
        flame: "Spend yourself and a cool shaft opens.",
      },
      water: {
        spark: "A bubble is the only stair.",
        mote: "Match the current and the gate mistakes you for water.",
        flame: "Boil a chimney. Pressure leaves.",
      },
      air: {
        spark: "The lantern gutters unless a road or a lee holds it.",
        mote: "Dash. Shear steals the press; the buffer gives it back.",
        flame: "Stitch a road the spark can trust.",
      },
      positive: {
        spark: "Be still. Overflow hardens into a floor.",
        mote: "A copy of you can press the bloom-gate.",
        flame: "Prune three times. The path is the refusal.",
      },
      shade: {
        spark: "Light is the coin. Buy a step of absence.",
        mote: "A message is already an absence. Walk.",
        flame: "A wound of light the shade cannot edit.",
      },
      ethereal: {
        spark: "Fog you watch can hold you.",
        mote: "You fall through stones and walk the seams.",
        flame: "A clear sightline becomes a road.",
      },
      astral: {
        spark: "Drop a thought. It gains mass and pulls you.",
        mote: "Deliver yourself to the page before it mutates.",
        flame: "Move slowly. Belief hardens into a causeway.",
      },
      void: {
        spark: "Repair the cell you stand on.",
        mote: "Hop. Extra presses wait in a queue of three.",
        flame: "Compile the hops you already made into floor.",
      },
      rime: {
        spark: "Melt a pocket so you can aim. The gale still eats a walk.",
        mote: "Keep the speed. The gap is a jump you do not steer.",
        flame: "The bridge exists only behind you.",
      },
      dragon: {
        spark: "Lift on the open beat. The tooth shuts when the heart squeezes.",
        mote: "Send on the lub. An early press waits for the beat.",
        flame: "Damp the off-beat. The heart taxes a hoard.",
      },
    };
    const row = table[id];
    if (!row) return "";
    if (form === "hunter") return "The Hunter never shapeshifts. The domain does not answer.";
    return row[form] || "";
  }

  function fingerprint(seed) {
    const state = createState({ seed });
    const sample = { x: 1, y: 0.2, act: true };
    for (let i = 0; i < 36; i++) step(state, sample);
    return (
      state.domainId +
      ":" +
      state.x.toFixed(3) +
      ":" +
      state.y.toFixed(3) +
      ":" +
      JSON.stringify(state.mem)
    );
  }

  const api = {
    FORMS,
    SIGIL,
    CANON,
    CROSS,
    DOMAINS,
    BY_ID,
    CHOIR,
    ERA,
    TUTORIAL_MS,
    LIGHT_FLOOR,
    LIGHT_MAX,
    metronome,
    civilDate,
    createState,
    step,
    guided,
    playGuided,
    invariants,
    runGriefer,
    mix,
    shownName,
    voidGrid,
    heartbeatPulse,
    coupling,
    reach,
    fingerprint,
    mulberry32,
  };

  root.PlanesboundShift = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
