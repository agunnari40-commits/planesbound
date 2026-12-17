/* Planesbound vistas — headless loop: shift, discover, ascend.
   Year 0 opens on Umactilis/Custom 1. Months are 28 days.
   17 Dec 2026 is Year 2026, December 2, Elemental. The telling's era is 47600.
   Year Day and Leap Day have no domain and stay quiet. */
(function (root, factory) {
  "use strict";
  const api = factory(function () {
    if (root.PlanesboundVistaDomains) return root.PlanesboundVistaDomains;
    if (typeof require === "function") return require("./vistas-domains");
    return { ALL: [], byId: function () { return null; }, ORDER: [], COYOTE: 0.16 };
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PlanesboundVistas = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (loadDomains) {
  "use strict";

  const MONTHS = [
    "Umactilis",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
  ];

  const DOMAINS = [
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

  const SEASON = {
    Umactilis: "cross",
    July: "flame",
    August: "hulls",
    September: "curtain",
    October: "shade",
    November: "rime",
    December: "throat",
    January: "deep",
    February: "glimmerhusk",
    March: "blue",
    April: "geode",
    May: "overgrowth",
    June: "ribs",
  };

  const PITY_S = 90;
  const SINK = 0.012;
  const ASCEND_COST = 1;
  const PEEL = 0.42;
  const TELLING_YEAR = 47600;

  function pack() {
    return loadDomains();
  }

  function duckedBed(bed, priority) {
    const factor = [0.22, 0.3, 0.42, 0.58, 0.75, 0.9][priority];
    const f = factor == null ? 0.75 : factor;
    return Math.max(0.0001, bed * f);
  }

  function isLeap(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function utcDays(year, month, day) {
    const date = new Date(Date.UTC(2000, month - 1, day));
    date.setUTCFullYear(year);
    return Math.round(date.getTime() / 86400000);
  }

  function epochFromGregorian(y, m, d) {
    const gameYear = m >= 7 ? y : y - 1;
    const year = gameYear;
    if (m === 6 && d === 30) {
      return { year: year, kind: "reset", month: null, monthIndex: null, monthName: null, day: null, domain: null, telling: TELLING_YEAR };
    }
    if (m === 2 && d === 29) {
      return { year: year, kind: "leap", month: null, monthIndex: null, monthName: null, day: null, domain: null, telling: TELLING_YEAR };
    }
    let offset = utcDays(y, m, d) - utcDays(gameYear, 7, 1);
    if (isLeap(gameYear + 1)) {
      const leapAt = utcDays(gameYear + 1, 2, 29) - utcDays(gameYear, 7, 1);
      if (offset > leapAt) offset -= 1;
    }
    const monthIndex = Math.floor(offset / 28);
    const day = (offset % 28) + 1;
    return {
      year: year,
      kind: "month",
      month: monthIndex + 1,
      monthIndex: monthIndex,
      monthName: MONTHS[monthIndex],
      day: day,
      domain: DOMAINS[monthIndex],
      telling: TELLING_YEAR,
    };
  }

  function epochFrom(date) {
    const d = date || { year: 2026, month: 12, day: 17 };
    return epochFromGregorian(d.year, d.month, d.day);
  }

  function domainById(id) {
    return pack().byId(id);
  }

  function applyShift(s, domain) {
    if (s.peel > 0) {
      s.buffered = true;
      return;
    }
    s.peel = PEEL;
    s.buffered = false;
    s.peeledOnce = true;
    const mode = domain.shift;
    if (mode === "refresh") {
      s.form = 1;
      s.impulse = true;
    } else if (mode === "toggle") {
      s.form = s.form === 1 ? 0 : 1;
    } else if (mode === "rotate") {
      s.face = ((s.face || 0) + 1) % 6;
      s.form = 1;
    } else if (mode === "lock") {
      s.form = 1;
      s.bearingLock = s.yaw || 0;
    } else if (mode === "dark") {
      s.form = 1;
      s.dark = 40;
    } else {
      s.form = 1;
    }
  }

  function create(id, opts) {
    const domain = domainById(id);
    if (!domain) throw new Error("unknown domain " + id);
    const epoch = epochFrom(opts && opts.date);
    const seasonId = epoch.monthName ? SEASON[epoch.monthName] : null;
    return {
      id: id,
      x: domain.spawn.x,
      y: domain.spawn.y,
      z: domain.spawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      grounded: true,
      coyote: pack().COYOTE,
      peel: 0,
      form: 0,
      face: domain.startFace || 0,
      buffered: false,
      impulse: false,
      motes: 3,
      peeledOnce: false,
      found: [],
      ascended: false,
      fallen: false,
      oneshot: false,
      time: 0,
      sinceDiscovery: 0,
      pityUsed: false,
      director: "steady",
      dark: 0,
      gale: 0,
      grow: 0,
      floorY: 0,
      crust: 0,
      bearingLock: null,
      heartbeat: 0,
      blooms: 0,
      sting: 0,
      skipped: false,
      lastSafeX: domain.spawn.x,
      lastSafeY: domain.spawn.y,
      lastSafeZ: domain.spawn.z,
      seasonFace: epoch.monthIndex == null ? 0 : epoch.monthIndex % 6,
      epoch: epoch,
      inSeason: seasonId === id,
    };
  }

  function collect(s, domain) {
    s.sting = 0;
    for (let i = 0; i < domain.beats.length; i += 1) {
      const b = domain.beats[i];
      if (s.found.indexOf(b.id) !== -1) continue;
      const r = b.r || 32;
      const dist = Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z);
      if (dist <= r) {
        s.found.push(b.id);
        s.motes += b.tier;
        s.sinceDiscovery = 0;
        s.sting = b.tier;
      } else if (domain.verb !== "rise" && domain.verb !== "bloom" && s.x > b.x + r + 48) {
        s.skipped = true;
      }
    }
  }

  function nearWeenie(s, domain) {
    const w = domain.weenie;
    return Math.hypot(s.x - w.x, s.y - w.y, s.z - w.z) <= (w.r || 40);
  }

  function tryAscend(s, domain) {
    if (s.ascended || s.fallen) return;
    if (!s.peeledOnce) return;
    if (s.found.length < domain.beats.length) return;
    if (!nearWeenie(s, domain)) return;
    if (s.motes < ASCEND_COST) return;
    s.motes -= ASCEND_COST;
    s.ascended = true;
    s.director = "steady";
  }

  function directorOf(s) {
    if (s.sinceDiscovery > PITY_S) return "lure";
    if (s.skipped && !s.ascended) return "hold";
    return "steady";
  }

  function stepOnce(s, input, dt) {
    const domain = domainById(s.id);
    input = input || {};
    if (s.ascended || s.fallen) return s;
    s.yaw = input.yaw || 0;
    s.sting = 0;
    if (s.peel > 0) {
      s.peel -= dt;
      if (s.peel < 0) s.peel = 0;
      if (input.shift) s.buffered = true;
      if (s.peel === 0 && s.buffered) {
        s.buffered = false;
        applyShift(s, domain);
      }
    } else if (input.shift) {
      applyShift(s, domain);
    }

    if (s.grounded) s.coyote = domain.coyote || pack().COYOTE;
    else s.coyote = Math.max(0, s.coyote - dt);

    domain.step(s, input, dt);

    if (s.grounded) {
      s.coyote = domain.coyote || pack().COYOTE;
      s.lastSafeX = s.x;
      s.lastSafeY = s.y;
      s.lastSafeZ = s.z;
    }

    collect(s, domain);

    if (s.form === 1) s.motes = Math.max(0, s.motes - SINK * dt);
    if (s.form === 1 && s.motes <= 0 && domain.shift === "toggle") s.form = 0;

    if (s.y < domain.killY) {
      if (!s.oneshot) {
        s.oneshot = true;
        s.x = s.lastSafeX;
        s.y = s.lastSafeY;
        s.z = s.lastSafeZ;
        s.vx = 0;
        s.vy = 0;
        s.vz = 0;
        s.grounded = true;
      } else {
        s.fallen = true;
      }
    }

    s.time += dt;
    s.sinceDiscovery += dt;
    if (!s.pityUsed && s.motes < 1 && s.sinceDiscovery > PITY_S) {
      s.motes += 1;
      s.pityUsed = true;
    }
    s.director = directorOf(s);
    tryAscend(s, domain);
    if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z) || !Number.isFinite(s.motes)) {
      s.fallen = true;
    }
    return s;
  }

  function step(s, input, dt) {
    const h = 0.05;
    let left = dt;
    while (left > 1e-8) {
      const n = Math.min(h, left);
      stepOnce(s, input, n);
      left -= n;
      if (s.ascended || s.fallen) break;
    }
    return s;
  }

  function drive(s, dt) {
    const domain = domainById(s.id);
    let left = Math.max(0, dt);
    while (left > 1e-8 && !s.ascended && !s.fallen && s.time < 900) {
      const n = Math.min(0.05, left);
      stepOnce(s, domain.autoInput(s), n);
      left -= n;
    }
    return s;
  }

  function autoplay(id, opts) {
    const s = create(id, opts);
    let guard = 0;
    while (!s.ascended && !s.fallen && s.time < 900 && guard < 24000) {
      drive(s, 0.05);
      guard += 1;
    }
    return s;
  }

  function mix(state) {
    const domain = domainById(state.id);
    const audio = domain.audio;
    if (state.epoch && (state.epoch.kind === "reset" || state.epoch.kind === "leap")) {
      return { slot: "slot-quiet", bed: 0, heartbeat: 0, sting: 0, silence: true, priority: 0, label: "quiet" };
    }
    if (audio.silence) {
      return { slot: audio.slot, bed: 0, heartbeat: 0, sting: 0, silence: true, priority: 0 };
    }
    let bed = audio.bed;
    if (state.sting) bed = duckedBed(bed, 1);
    let heartbeat = 0;
    if (domain.id === "glimmerhusk") heartbeat = audio.bed;
    else if (state.epoch && state.epoch.monthName === "February") heartbeat = duckedBed(0.04, 0);
    if (state.director === "lure") bed = Math.min(0.12, bed * 1.4);
    return {
      slot: audio.slot,
      bed: bed,
      heartbeat: heartbeat,
      sting: state.sting ? 0.18 : 0,
      silence: false,
      priority: audio.priority,
      hz: audio.hz,
      pulse: audio.pulse || 0,
      label: audio.label,
    };
  }

  function signatureSlots() {
    return pack().ALL.map(function (d) {
      return {
        domain: d.id,
        slot: d.audio.slot,
        silence: !!d.audio.silence,
        priority: d.audio.priority,
        label: d.audio.label,
        hz: d.audio.hz,
        pulse: d.audio.pulse || 0,
      };
    });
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

  function grieferSession(seed) {
    const rng = mulberry32(seed);
    const all = pack().ALL;
    const domain = all[seed % all.length];
    const s = create(domain.id, { date: { year: 2026, month: 12, day: 17 } });
    for (let i = 0; i < 420; i += 1) {
      stepOnce(s, {
        moveX: rng() * 2 - 1,
        moveZ: rng() * 2 - 1,
        jump: rng() < 0.18,
        shift: rng() < 0.07,
        yaw: rng() * Math.PI * 2,
      }, 0.05);
      if (s.motes < -1e-6) return { seed: seed, id: domain.id, failure: "motes" };
      if (!Number.isFinite(s.x + s.y + s.z + s.vx + s.vy)) return { seed: seed, id: domain.id, failure: "nan" };
    }
    return { seed: seed, id: domain.id, failure: null };
  }

  function sightlineOk(domain) {
    const w = domain.weenie;
    const origin = domain.spawn;
    const forward = { x: w.x - origin.x, y: w.y - origin.y, z: w.z - origin.z };
    const fl = Math.hypot(forward.x, forward.y, forward.z) || 1;
    for (let i = 0; i < domain.beats.length; i += 1) {
      const b = domain.beats[i];
      const toW = { x: w.x - b.x, y: w.y - b.y, z: w.z - b.z };
      const dot = (toW.x * forward.x + toW.y * forward.y + toW.z * forward.z) / (Math.hypot(toW.x, toW.y, toW.z) * fl || 1);
      if (dot < 0.45) return false;
    }
    return true;
  }

  function copyLines() {
    const lines = [];
    pack().ALL.forEach(function (d) {
      lines.push(d.name, d.inscription, d.weenieName, d.audio.label);
    });
    lines.push("Year 2026, December 2, Elemental. The keepers date the telling to the year " + TELLING_YEAR + ".");
    lines.push("The year opens on Umactilis/Custom 1.");
    lines.push("Ten Towns");
    return lines;
  }

  function auditCopy(lines) {
    const problems = [];
    lines.forEach(function (text) {
      if (/\band\b/i.test(text)) problems.push("and in: " + text);
      if (/[-‑–—−]/.test(text)) problems.push("hyphen in: " + text);
      if (/bibl[e]/i.test(text)) problems.push("forbidden book word in: " + text);
      if (/icew[i]nd/i.test(text)) problems.push("retired dale name in: " + text);
      if (/20[4]0/.test(text)) problems.push("retired era number in: " + text);
      if (/✡|✡️|hexagram|six pointed|star of david/i.test(text)) problems.push("forbidden star in: " + text);
    });
    return problems;
  }

  return {
    MONTHS: MONTHS,
    SEASON: SEASON,
    TELLING_YEAR: TELLING_YEAR,
    PITY_S: PITY_S,
    duckedBed: duckedBed,
    epochFromGregorian: epochFromGregorian,
    epochFrom: epochFrom,
    domains: function () {
      return pack().ALL;
    },
    order: function () {
      return pack().ORDER.slice();
    },
    domainById: domainById,
    create: create,
    step: step,
    stepOnce: stepOnce,
    autoplay: autoplay,
    drive: drive,
    mix: mix,
    signatureSlots: signatureSlots,
    grieferSession: grieferSession,
    sightlineOk: sightlineOk,
    copyLines: copyLines,
    auditCopy: auditCopy,
    nearWeenie: nearWeenie,
  };
});
