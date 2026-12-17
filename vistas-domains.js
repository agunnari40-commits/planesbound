/* Planesbound vistas — thirteen domains, each with its own step.
   Player facing lines use "&" and carry no hyphens. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PlanesboundVistaDomains = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const COYOTE = 0.16;

  function wish(input) {
    const yaw = input.yaw || 0;
    const f = input.moveZ || 0;
    const r = input.moveX || 0;
    return {
      x: Math.cos(yaw) * f - Math.sin(yaw) * r,
      z: Math.sin(yaw) * f + Math.cos(yaw) * r,
    };
  }

  function accel(s, w, rate, max, friction, dt) {
    s.vx += w.x * rate * dt;
    s.vz += w.z * rate * dt;
    const damp = Math.exp(-friction * dt);
    s.vx *= damp;
    s.vz *= damp;
    const sp = Math.hypot(s.vx, s.vz);
    if (sp > max) {
      s.vx = (s.vx / sp) * max;
      s.vz = (s.vz / sp) * max;
    }
    s.x += s.vx * dt;
    s.z += s.vz * dt;
  }

  function tryJump(s, input, vy) {
    if (!input.jump) return false;
    if (!(s.grounded || s.coyote > 0)) return false;
    s.vy = vy;
    s.grounded = false;
    s.coyote = 0;
    return true;
  }

  const cross = {
    id: "cross",
    name: "Custom",
    verb: "echo",
    shift: "refresh",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-custom", silence: false, priority: 2, hz: 220, bed: 0.04, label: "singularity" },
    art: null,
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "c1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "c2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "c3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 0, z: 0, r: 48 },
    inscription:
      "A white with no edge. The seam ahead is the only dark. Peel, & the path under the skin begins to shine.",
    weenieName: "the unlit seam",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      s.grounded = true;
      s.y = 0;
      s.vy = 0;
      if (s.form !== 1) {
        s.vx *= Math.exp(-6 * dt);
        s.vz *= Math.exp(-6 * dt);
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        return;
      }
      if (s.impulse) {
        s.vx += 3.5;
        s.impulse = false;
      }
      const w = wish(input);
      if (w.x === 0 && w.z === 0) w.x = 1;
      accel(s, w, 14, 8, 1.4, dt);
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const DRAGON_GAPS = [
    [310, 316],
    [630, 636],
    [950, 956],
  ];

  function dragonGap(x) {
    for (let i = 0; i < DRAGON_GAPS.length; i += 1) {
      const g = DRAGON_GAPS[i];
      if (x >= g[0] - 12 && x < g[1]) return g;
    }
    return null;
  }

  function inDragonGap(x) {
    return DRAGON_GAPS.some(function (g) {
      return x > g[0] && x < g[1];
    });
  }

  const glimmerhusk = {
    id: "glimmerhusk",
    name: "Glimmerhusk",
    verb: "heartbeat",
    shift: "once",
    cruise: 8,
    killY: -14,
    audio: { slot: "slot-dragon", silence: false, priority: 0, hz: 48, bed: 0.08, pulse: 1.15, label: "heartbeat" },
    art: null,
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "g1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "g2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "g3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 6, z: 0, r: 48 },
    inscription:
      "The floor is a rib. The lantern in the throat keeps time. Jump when the beat is in your teeth.",
    weenieName: "the throat lantern",
    interestGaps() {
      return [40, 40, 40, 40];
    },
    step(s, input, dt) {
      s.heartbeat = (s.time * 1.15) % 1;
      const window = s.form === 1 ? 0.32 : 0.1;
      const onBeat = s.heartbeat < window;
      if (!inDragonGap(s.x) && s.y <= 0.05 && s.vy <= 0) {
        s.y = 0;
        s.vy = 0;
        s.grounded = true;
      } else if (s.y <= 0 && !inDragonGap(s.x) && s.vy < 0) {
        s.y = 0;
        s.vy = 0;
        s.grounded = true;
      } else {
        s.grounded = false;
      }
      if (s.grounded) {
        const w = wish(input);
        if (!w.x && !w.z && (input.moveZ || 0) >= 0) w.x = input.moveZ || 0;
        accel(s, w, 18, 8, 2.2, dt);
        const vy = onBeat ? 16 : 3.5;
        if (tryJump(s, input, vy) && onBeat) s.vx = Math.max(s.vx, 10);
      } else {
        s.vy -= 14 * dt;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        if (s.y <= 0 && !inDragonGap(s.x)) {
          s.y = 0;
          s.vy = 0;
          s.grounded = true;
        }
      }
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, yaw: 0, moveZ: 1 };
      const gap = dragonGap(s.x);
      const phase = (s.time * 1.15) % 1;
      const onBeat = phase < 0.32;
      if (gap && s.grounded && s.x >= gap[0] - 14 && s.x < gap[0]) {
        if (!onBeat) return { moveZ: 0, yaw: 0 };
        return { moveZ: 1, jump: true, yaw: 0 };
      }
      return { moveZ: 1, yaw: 0 };
    },
  };

  const flame = {
    id: "flame",
    name: "Sea of Flame",
    verb: "cinder",
    shift: "toggle",
    cruise: 8,
    killY: -10,
    audio: { slot: "slot-flame", silence: false, priority: 2, hz: 92, bed: 0.045, label: "cinder wash" },
    art: "art/fire.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "f1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "f2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "f3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 18, z: 0, r: 50 },
    inscription:
      "Basalt teeth in a sea of fire. The cinder skin walks where stone will not.",
    weenieName: "the unburning spire",
    interestGaps() {
      const tooth = 8;
      return [320 / tooth, 320 / tooth, 320 / tooth, 320 / tooth];
    },
    step(s, input, dt) {
      if (s.form === 1) {
        s.y = 0;
        s.vy = 0;
        s.grounded = true;
        const w = wish(input);
        accel(s, w, 16, 8, 1.5, dt);
        return;
      }
      const tooth = [0, 320, 640, 960, 1280].some(function (cx) {
        return Math.abs(s.x - cx) < 24 && Math.abs(s.z) < 24;
      });
      if (tooth && s.y <= 0.2 && s.vy <= 0) {
        s.y = 0;
        s.vy = 0;
        s.grounded = true;
        const w = wish(input);
        accel(s, w, 8, 3, 3, dt);
      } else {
        s.grounded = false;
        s.vy -= 14 * dt;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
      }
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const deep = {
    id: "deep",
    name: "The Endless Deep",
    verb: "rise",
    shift: "once",
    cruise: 2,
    killY: -24,
    audio: { slot: "slot-deep", silence: false, priority: 2, hz: 140, bed: 0.04, label: "pressure bell" },
    art: "art/water.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "d1", x: 0, y: 80, z: 0, tier: 1, r: 16 },
      { id: "d2", x: 0, y: 160, z: 0, tier: 1, r: 16 },
      { id: "d3", x: 0, y: 240, z: 0, tier: 2, r: 16 },
    ],
    weenie: { x: 0, y: 320, z: 0, r: 22 },
    inscription:
      "Light is a coin shrinking overhead. Rise, or the dark keeps the change.",
    weenieName: "the surface coin",
    interestGaps() {
      return [80 / 2, 80 / 2, 80 / 2, 80 / 2];
    },
    step(s, input, dt) {
      const rise = s.form === 1 ? 2 : 0.35;
      const sink = s.form === 1 ? 1.1 : 1.6;
      s.vy = input.jump ? rise : -sink;
      s.y += s.vy * dt;
      s.grounded = false;
      s.x += (input.moveX || 0) * dt;
      s.z += (input.moveZ || 0) * 0.2 * dt;
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, jump: true };
      return { jump: true, moveZ: 0, yaw: 0 };
    },
  };

  const BLUE_CLOUDS = [
    [0, 40],
    [360, 400],
    [720, 760],
    [1080, 1120],
    [1440, 1480],
  ];

  function blueCloud(x) {
    for (let i = 0; i < BLUE_CLOUDS.length; i += 1) {
      if (x >= BLUE_CLOUDS[i][0] && x <= BLUE_CLOUDS[i][1]) return BLUE_CLOUDS[i];
    }
    return null;
  }

  const blue = {
    id: "blue",
    name: "The Boundless Blue",
    verb: "gale",
    shift: "once",
    cruise: 8,
    killY: -16,
    coyote: 0.22,
    audio: { slot: "slot-blue", silence: false, priority: 2, hz: 320, bed: 0.035, label: "high gale" },
    art: "art/air.png",
    spawn: { x: 8, y: 4, z: 0 },
    beats: [
      { id: "b1", x: 380, y: 4, z: 0, tier: 1 },
      { id: "b2", x: 740, y: 4, z: 0, tier: 1 },
      { id: "b3", x: 1100, y: 4, z: 0, tier: 2 },
    ],
    weenie: { x: 1460, y: 28, z: 0, r: 46 },
    inscription:
      "Clouds leave if you hesitate. The lighthouse hangs upside down & does not blink.",
    weenieName: "the inverted lighthouse",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      if (s.gale > 0) {
        s.gale -= dt;
        s.vx = 8;
        s.vy = 0;
        s.x += 8 * dt;
        s.y = 4;
        s.grounded = false;
        if (s.gale <= 0 && blueCloud(s.x)) {
          s.grounded = true;
          s.y = 4;
        }
        return;
      }
      const cloud = blueCloud(s.x);
      if (cloud && s.y <= 4.2 && s.vy <= 0.01) {
        s.y = 4;
        s.vy = 0;
        s.grounded = true;
        const w = wish(input);
        accel(s, w, 20, 8, 2, dt);
        const lip = s.x >= cloud[1] - 3.5;
        if (lip && input.jump && s.form === 1 && (s.grounded || s.coyote > 0)) {
          s.gale = 40;
          s.coyote = 0;
          s.grounded = false;
        }
        return;
      }
      s.grounded = false;
      if (input.jump && s.coyote > 0 && s.form === 1) {
        s.gale = 40;
        s.coyote = 0;
        return;
      }
      s.vy -= 28 * dt;
      s.y += s.vy * dt;
      s.x += s.vx * dt;
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      if (s.gale > 0) return { moveZ: 1, yaw: 0 };
      const cloud = blueCloud(s.x);
      if (cloud && s.x >= cloud[1] - 3.2) return { moveZ: 1, jump: true, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  function ribZone(x) {
    const span = 320;
    const i = Math.floor(Math.max(0, x) / span);
    return i % 2 === 0 ? "floor" : "ceiling";
  }

  const ribs = {
    id: "ribs",
    name: "The Beast's Ribs",
    verb: "fold",
    shift: "toggle",
    cruise: 8,
    killY: -18,
    audio: { slot: "slot-ribs", silence: false, priority: 2, hz: 70, bed: 0.04, label: "hollow chest" },
    art: "art/earth-beast.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "r1", x: 320, y: 6, z: 0, tier: 1, r: 36 },
      { id: "r2", x: 640, y: 0, z: 0, tier: 1, r: 36 },
      { id: "r3", x: 960, y: 6, z: 0, tier: 2, r: 36 },
    ],
    weenie: { x: 1280, y: 4, z: 0, r: 50 },
    inscription:
      "You are inside the chest of the Beast. The eye at the end of the sightline is shut. Fold, & the ceiling is a road.",
    weenieName: "the shut eye",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      const zone = ribZone(s.x);
      if (zone === "ceiling" && s.form !== 1) {
        s.grounded = false;
        s.vy -= 16 * dt;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
        return;
      }
      const floor = zone === "ceiling" ? 6 : 0;
      s.y = floor;
      s.vy = 0;
      s.grounded = true;
      const w = wish(input);
      accel(s, w, 16, 8, 1.6, dt);
    },
    autoInput(s) {
      const entering = ribZone(s.x + 6) === "ceiling" && s.form !== 1 && s.peel <= 0;
      if (entering) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const overgrowth = {
    id: "overgrowth",
    name: "Brilliant Overgrowth",
    verb: "bloom",
    shift: "once",
    cruise: 1,
    killY: -8,
    audio: { slot: "slot-overgrowth", silence: false, priority: 2, hz: 520, bed: 0.03, label: "glass chime" },
    art: "art/positive.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "o1", x: 0, y: 40, z: 0, tier: 1, r: 22 },
      { id: "o2", x: 0, y: 80, z: 0, tier: 1, r: 22 },
      { id: "o3", x: 0, y: 120, z: 0, tier: 2, r: 22 },
    ],
    weenie: { x: 0, y: 160, z: 0, r: 26 },
    inscription:
      "Glass stalks rise while you watch. The fruit of the day is the only thing that does not cast a shadow.",
    weenieName: "the day fruit",
    interestGaps() {
      return [40, 40, 40];
    },
    step(s, input, dt) {
      s.grow = Math.max(0, (s.grow || 0) - dt);
      s.grounded = true;
      s.y = s.floorY || 0;
      s.vy = 0;
      const orbit = wish(input);
      s.x = Math.max(-18, Math.min(18, s.x + orbit.x * 6 * dt));
      s.z = Math.max(-18, Math.min(18, s.z + orbit.z * 6 * dt));
      if (s.form === 1 && s.grow <= 0 && input.jump && (s.floorY || 0) < 160) {
        s.floorY = (s.floorY || 0) + 40;
        s.y = s.floorY;
        s.grow = 40;
        s.blooms = (s.blooms || 0) + 1;
      }
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, jump: true };
      if ((s.grow || 0) <= 0 && (s.floorY || 0) < 160) return { jump: true };
      return { moveX: Math.sin(s.time * 0.7) * 0.15, moveZ: 0 };
    },
  };

  const shade = {
    id: "shade",
    name: "Shade Docks",
    verb: "darkstep",
    shift: "dark",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-shade", silence: false, priority: 2, hz: 180, bed: 0.03, label: "eaten light" },
    art: "art/negative-docks.jpg",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "s1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "s2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "s3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 8, z: 0, r: 48 },
    inscription:
      "One lantern eats its own light. Step through the dark it makes. The docks keep a warmer rumor of Ten Towns.",
    weenieName: "the eating lantern",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      if (s.dark > 0) {
        s.dark -= dt;
        if (s.dark <= 0) {
          s.dark = 0;
          s.form = 0;
        }
      }
      s.y = 0;
      s.grounded = true;
      const fast = s.form === 1 && s.dark > 0;
      const w = wish(input);
      accel(s, w, fast ? 20 : 6, fast ? 8 : 1.15, fast ? 1.2 : 4, dt);
    },
    autoInput(s) {
      const need = (s.form !== 1 || s.dark <= 0.05) && s.peel <= 0 && s.x < 1280;
      if (need) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const geode = {
    id: "geode",
    name: "Ani's Geode",
    verb: "facet",
    shift: "rotate",
    cruise: 8,
    killY: -20,
    audio: { slot: "slot-geode", silence: false, priority: 2, hz: 660, bed: 0.04, label: "facet tone" },
    art: "art/mineral-progenitor.png",
    spawn: { x: 0, y: 0, z: 0 },
    startFace: 2,
    beats: [
      { id: "m1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "m2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "m3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 2, z: 0, r: 48 },
    inscription:
      "Ani is the bright under the facet. Turn the world until her face is the floor you can walk.",
    weenieName: "Ani in the facet",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      s.y = 0;
      s.grounded = true;
      if (s.face !== s.seasonFace) {
        s.vx *= Math.exp(-8 * dt);
        s.x += s.vx * dt;
        return;
      }
      const w = wish(input);
      accel(s, w, 16, 8, 1.5, dt);
    },
    autoInput(s) {
      if (s.face !== s.seasonFace && s.peel <= 0) return { shift: true, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  function hullBand(x) {
    const bands = [
      [0, 280, "hull"],
      [280, 320, "slit"],
      [320, 600, "hull"],
      [600, 640, "slit"],
      [640, 920, "hull"],
      [920, 960, "slit"],
      [960, 1400, "hull"],
    ];
    for (let i = 0; i < bands.length; i += 1) {
      if (x >= bands[i][0] && x < bands[i][1]) return bands[i][2];
    }
    return "hull";
  }

  const hulls = {
    id: "hulls",
    name: "Pilot Hulls",
    verb: "scale",
    shift: "toggle",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-hulls", silence: false, priority: 2, hz: 210, bed: 0.035, label: "hull hum" },
    art: "art/dust-pilots.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "h1", x: 270, y: 0, z: 0, tier: 1 },
      { id: "h2", x: 590, y: 0, z: 0, tier: 1 },
      { id: "h3", x: 910, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1240, y: 4, z: 0, r: 48 },
    inscription:
      "The bodies of the pilots are the hills. Become small to pass the slit of a cockpit, then vast again on the skin.",
    weenieName: "the cockpit star",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      s.y = 0;
      s.grounded = true;
      const band = hullBand(s.x);
      const fit = (band === "hull" && s.form === 0) || (band === "slit" && s.form === 1);
      const w = wish(input);
      accel(s, w, fit ? 18 : 4, fit ? 8 : 0.8, fit ? 1.4 : 5, dt);
      if (!fit && band === "slit" && s.form === 0 && s.x > 280) {
        const wall = [280, 600, 920].find(function (edge) {
          return s.x > edge - 2 && s.x < edge + 36;
        });
        if (wall != null && s.vx > 0) {
          s.x = Math.min(s.x, wall + 0.2);
          s.vx = 0;
        }
      }
    },
    autoInput(s) {
      const band = hullBand(Math.max(0, s.x + 1));
      const wantTiny = band === "slit";
      const isTiny = s.form === 1;
      if (wantTiny !== isTiny && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const rime = {
    id: "rime",
    name: "Rime Cathedral",
    verb: "skate",
    shift: "once",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-rime", silence: false, priority: 2, hz: 880, bed: 0.028, label: "ice sing" },
    art: "art/ice.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "i1", x: 320, y: 0, z: 30, tier: 1, r: 42 },
      { id: "i2", x: 640, y: 0, z: -30, tier: 1, r: 42 },
      { id: "i3", x: 960, y: 0, z: 24, tier: 2, r: 42 },
    ],
    weenie: { x: 1280, y: 22, z: 0, r: 50 },
    inscription:
      "Ice keeps the speed you give it. The spire ahead holds a caught dawn. Commit, & correct once at the lip.",
    weenieName: "the caught dawn",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      s.y = 0;
      s.grounded = true;
      const unlocked = s.form === 1;
      const w = wish(input);
      const friction = unlocked ? 0.12 : 2.4;
      const max = unlocked ? 12 : 3;
      accel(s, w, unlocked ? 7 : 8, max, friction, dt);
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      const targets = [
        { x: 320, z: 30 },
        { x: 640, z: -30 },
        { x: 960, z: 24 },
        { x: 1280, z: 0 },
      ];
      let target = targets[targets.length - 1];
      for (let i = 0; i < targets.length; i += 1) {
        if (s.x < targets[i].x - 8) {
          target = targets[i];
          break;
        }
      }
      const yaw = Math.atan2(target.z - s.z, target.x - s.x);
      return { moveZ: 1, yaw: yaw };
    },
  };

  const throat = {
    id: "throat",
    name: "The Cooling Throat",
    verb: "crust",
    shift: "once",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-throat", silence: false, priority: 2, hz: 60, bed: 0.05, label: "cooling crack" },
    art: "art/magma.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "t1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "t2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "t3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 3, z: 0, r: 48 },
    inscription:
      "The bridge cools where you stand & slumps where you linger. Forty seconds, then the arch is gone.",
    weenieName: "the glass gate",
    interestGaps() {
      return [40, 40, 40, 40];
    },
    step(s, input, dt) {
      const moving = (input.moveZ || 0) > 0.2 || Math.hypot(s.vx, s.vz) > 2;
      if (s.form === 1 && moving) s.crust = 40;
      else s.crust = Math.max(0, (s.crust || 0) - dt);
      if (s.crust <= 0) {
        s.grounded = false;
        s.vy -= 10 * dt;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
        return;
      }
      s.y = 0;
      s.vy = 0;
      s.grounded = true;
      const w = wish(input);
      accel(s, w, 16, 8, 1.5, dt);
    },
    autoInput(s) {
      if (s.form !== 1 && s.peel <= 0) return { shift: true, moveZ: 1, yaw: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  function angDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  const curtain = {
    id: "curtain",
    name: "The Curtain Road",
    verb: "bearing",
    shift: "lock",
    cruise: 8,
    killY: -12,
    audio: { slot: "slot-curtain", silence: false, priority: 2, hz: 240, bed: 0.032, label: "thin fog" },
    art: "art/ethereal.png",
    spawn: { x: 0, y: 0, z: 0 },
    beats: [
      { id: "u1", x: 320, y: 0, z: 0, tier: 1 },
      { id: "u2", x: 640, y: 0, z: 0, tier: 1 },
      { id: "u3", x: 960, y: 0, z: 0, tier: 2 },
    ],
    weenie: { x: 1280, y: 14, z: 0, r: 48 },
    inscription:
      "Fog is thick until you lock a bearing. The lighthouse is a rumor that becomes a road.",
    weenieName: "the lighthouse beam",
    interestGaps() {
      return [320 / 8, 320 / 8, 320 / 8, 320 / 8];
    },
    step(s, input, dt) {
      s.y = 0;
      s.grounded = true;
      const locked = s.bearingLock != null && Math.abs(angDiff(s.bearingLock, 0)) < 0.28;
      const w = wish(input);
      accel(s, w, locked ? 16 : 4, locked ? 8 : 0.55, locked ? 1.4 : 3, dt);
    },
    autoInput(s) {
      if (s.bearingLock == null && s.peel <= 0) return { shift: true, yaw: 0, moveZ: 0 };
      return { moveZ: 1, yaw: 0 };
    },
  };

  const ALL = [
    cross,
    glimmerhusk,
    flame,
    deep,
    blue,
    ribs,
    overgrowth,
    shade,
    geode,
    hulls,
    rime,
    throat,
    curtain,
  ];

  return {
    COYOTE: COYOTE,
    ALL: ALL,
    ORDER: ALL.map(function (d) {
      return d.id;
    }),
    byId: function (id) {
      for (let i = 0; i < ALL.length; i += 1) if (ALL[i].id === id) return ALL[i];
      return null;
    },
    wish: wish,
  };
});
