/* Stylized 3D stage for the wisp. Projection is software; each domain draws its own bones.
 * Diegetic only: light is the wisp's radius, the month is a ring, forms are silhouettes.
 */
(function () {
  "use strict";

  const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let canvas;
  let ctx;
  let live;
  let state;
  let raf = 0;
  let running = false;
  let lastT = 0;
  let acc = 0;
  let auto = false;
  let dwellUntil = 0;
  let lastDomain = "";
  let lastPhase = "";
  let bound = false;
  let lastWhisper = "";
  let audio;
  let muted = false;
  const MUTE_KEY = "planesbound-audio-mute-v1";

  function readMuteFlag() {
    const api = window.PlanesboundAudio;
    if (api && typeof api.isMuted === "function") return !!api.isMuted();
    try {
      const v = localStorage.getItem(MUTE_KEY);
      return v === "1" || v === "true";
    } catch (err) {
      return muted;
    }
  }

  function writeMuteFlag(on) {
    const api = window.PlanesboundAudio;
    if (api && typeof api.setMuted === "function") {
      muted = !!api.setMuted(!!on);
      return muted;
    }
    muted = !!on;
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch (err) {
      /* private mode */
    }
    return muted;
  }
  let pointer = null;
  const keys = Object.create(null);
  const visited = [];
  const stats = {
    frames: 0,
    fps: 0,
    loadMs: 0,
    errors: [],
    started: 0,
    domains: visited,
  };
  let fpsWindow = [];

  function Shift() {
    return window.PlanesboundShift;
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(2, Math.floor(w * dpr));
    canvas.height = Math.max(2, Math.floor(h * dpr));
  }

  function project(cam, x, y, z) {
    const dx = x - cam.x;
    const dy = y - cam.y;
    const dz = z - cam.z;
    const cos = Math.cos(cam.yaw);
    const sin = Math.sin(cam.yaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    const f = cam.f / Math.max(0.18, rz);
    return { sx: cam.cx + rx * f, sy: cam.cy - dy * f, rz: rz };
  }

  function world(nx, ny, z) {
    return { x: (nx - 0.5) * 8, y: ny * 3.1, z: z };
  }

  function camera(w, h, time) {
    const bob = REDUCED ? 0 : Math.sin(time * 0.0014) * 0.05;
    const beatKick = !REDUCED && state.domainId === "dragon" && state.beat < 0.45 ? 2.2 : 0;
    return {
      x: (state.x - 0.5) * 1.4,
      y: 1.45 + bob + (state.form === "flame" ? 0.15 : 0),
      z: -3.6,
      yaw: (state.x - 0.5) * 0.2,
      f: Math.min(w, h) * 0.92,
      cx: w * 0.5 + beatKick,
      cy: h * 0.6,
    };
  }

  function poly(points, fill, stroke, width) {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(points[0].sx, points[0].sy);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].sx, points[i].sy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width || 1.25;
      ctx.stroke();
    }
  }

  function line(a, b, stroke, width) {
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width || 1.25;
    ctx.stroke();
  }

  function sky(w, h, domain) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, domain.sky[0]);
    g.addColorStop(1, domain.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function floorGrid(cam, domain, time) {
    const id = domain.id;
    if (id === "air" || id === "dust" || id === "ethereal" || id === "shade") return;
    if (id === "void") return;
    if (id === "water") {
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        for (let s = 0; s <= 20; s++) {
          const nx = s / 20;
          const wave = Math.sin(nx * 10 + time * 0.004 + i * 0.7) * 0.12;
          const p = project(cam, (nx - 0.5) * 9, 0.05 + wave, 0.8 + i * 0.7);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = "rgba(190,240,255," + (0.2 + i * 0.05) + ")";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      return;
    }
    if (id === "mineral") {
      for (let i = 0; i < 14; i++) {
        const nx = ((i * 5) % 7) / 6;
        const nz = 1.2 + (i % 5) * 1.1;
        shard(cam, nx, 0, nz, 0.35 + (i % 3) * 0.2, i % 4 === 0);
      }
      return;
    }
    if (id === "earth") {
      for (let i = 0; i < 8; i++) {
        const breath = Math.sin(time * 0.003 + i) * (state.mem.still ? 0.02 : 0.22);
        const a = project(cam, -3.6, breath, 0.8 + i * 0.75);
        const b = project(cam, 3.6, 0.35 + breath, 0.8 + i * 0.75);
        line(a, b, "rgba(62,32,18,0.95)", 14 - i);
      }
      return;
    }
    if (id === "fire") {
      for (let z = 0; z < 6; z++) {
        const a = project(cam, -3.5, 0, 1 + z);
        const b = project(cam, 3.5, 0.05, 1 + z);
        line(a, b, "rgba(40,8,4,0.9)", 6);
      }
      return;
    }
    if (id === "rime") {
      const nearL = project(cam, -4, 0, 0.6);
      const nearR = project(cam, 4, 0, 0.6);
      const farL = project(cam, -2.2, 0, 6.5);
      const farR = project(cam, 2.2, 0, 6.5);
      poly([nearL, nearR, farR, farL], "rgba(255,255,255,0.55)", "rgba(180,210,230,0.8)", 1);
      return;
    }
    if (id === "dragon") {
      for (let i = 0; i < 6; i++) {
        const a = project(cam, -3 + i * 0.2, 0, 1);
        const b = project(cam, -1.2 + i * 0.15, 0.8, 5);
        line(a, b, "rgba(90,16,24,0.85)", 3);
        const c = project(cam, 3 - i * 0.2, 0, 1);
        const d = project(cam, 1.2 - i * 0.15, 0.8, 5);
        line(c, d, "rgba(90,16,24,0.85)", 3);
      }
      return;
    }
    if (id === "astral") {
      ctx.fillStyle = "rgba(180,180,255,0.08)";
      const a = project(cam, -4, -0.2, 0.5);
      const b = project(cam, 4, -0.2, 0.5);
      const c = project(cam, 2, -0.2, 7);
      const d = project(cam, -2, -0.2, 7);
      poly([a, b, c, d], "rgba(200,200,255,0.12)", "rgba(255,255,255,0.2)", 1);
      return;
    }
    if (id === "positive") {
      const p = project(cam, 0, 0, 3);
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 220, 40, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,220,230,0.35)";
      ctx.fill();
    }
  }

  function shard(cam, nx, ny, nz, h, lit) {
    const base = world(nx, ny, nz);
    const tip = { x: base.x, y: base.y + h, z: base.z };
    const p0 = project(cam, base.x - 0.12, base.y, base.z);
    const p1 = project(cam, base.x + 0.12, base.y, base.z);
    const p2 = project(cam, tip.x, tip.y, tip.z);
    poly([p0, p1, p2], lit ? "rgba(244,230,255,0.95)" : "rgba(90,70,140,0.55)", lit ? "#fff" : "rgba(230,220,255,0.7)", lit ? 2 : 1);
  }

  function drawDomain(cam, domain, time, w, h) {
    const id = domain.id;
    if (id === "mineral") {
      for (let i = 0; i < 8; i++) {
        shard(cam, 0.12 + (i % 4) * 0.2, 0, 2.2 + (i % 3) * 1.3, 1.1 + (i % 3) * 0.45, !!(state.mem.facet && i === 2));
      }
      if (state.mem.bridge) {
        const n = Math.min(6, Math.ceil(state.mem.bridge * 6));
        for (let i = 0; i < n; i++) shard(cam, 0.3 + i * 0.08, 0.05, 3 + i * 0.3, 0.4, true);
      }
    } else if (id === "earth") {
      for (let i = 0; i < 7; i++) {
        const breath = Math.sin(time * 0.003 + i) * (state.mem.still ? 0 : 0.18);
        const a = project(cam, -3.2, 0.2 + breath, 1.4 + i * 0.7);
        const b = project(cam, 3.2, 0.55 + breath, 1.4 + i * 0.7);
        line(a, b, "rgba(90,48,28,0.9)", 8 - i);
      }
      const eye = project(cam, 1.6, 1.5 + Math.sin(time * 0.004) * 0.1, 5.5);
      ctx.beginPath();
      ctx.ellipse(eye.sx, eye.sy, 28, state.mem.flinch ? 10 : 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#1a0a06";
      ctx.fill();
      ctx.strokeStyle = "#f0c48a";
      ctx.stroke();
    } else if (id === "dust") {
      const pilots = [0.14, 0.4, 0.64, 0.9];
      for (let i = 0; i < 140; i++) {
        const nx = (i * 37) % 100 / 100;
        const nz = 1 + (i % 9) * 0.6;
        const ny = 0.2 + ((i * 13) % 50) / 80;
        const p = project(cam, (nx - 0.5) * 8, ny * 2.4 + Math.sin(time * 0.002 + i) * 0.15, nz);
        ctx.fillStyle = "rgba(243,230,207," + (0.25 + (i % 5) * 0.08) + ")";
        ctx.fillRect(p.sx, p.sy, 2, 2);
      }
      pilots.forEach((nx, i) => {
        const p = project(cam, (nx - 0.5) * 8, 1.3, 3.2);
        ctx.strokeStyle = i === (state.mem.hop || 0) ? "#fff" : "rgba(243,230,207,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.lineTo(p.sx, p.sy - 28);
        ctx.moveTo(p.sx - 8, p.sy - 18);
        ctx.lineTo(p.sx + 8, p.sy - 18);
        ctx.stroke();
      });
    } else if (id === "fire") {
      const fuels = [0.32, 0.56, 0.78];
      for (let i = 0; i < 6; i++) {
        const col = project(cam, -2.4 + i * 0.9, 0, 2 + (i % 2));
        const top = project(cam, -2.4 + i * 0.9, 1.6 + (state.heat || 0), 2 + (i % 2));
        const grd = ctx.createLinearGradient(col.sx, col.sy, top.sx, top.sy);
        grd.addColorStop(0, "rgba(90,20,8,0.2)");
        grd.addColorStop(1, "rgba(255,170,60,0.85)");
        ctx.strokeStyle = grd;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(col.sx, col.sy);
        ctx.lineTo(top.sx, top.sy);
        ctx.stroke();
      }
      fuels.forEach((fy, i) => {
        const p = project(cam, 0.2, fy * 3, 2.4);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, state.mem["f" + i] ? 4 : 8, 0, Math.PI * 2);
        ctx.fillStyle = state.mem["f" + i] ? "rgba(255,255,255,0.4)" : "#ffd2a8";
        ctx.fill();
      });
    } else if (id === "water") {
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        for (let s = 0; s <= 16; s++) {
          const nx = s / 16;
          const wave = Math.sin(nx * 8 + time * 0.003 + i) * 0.08;
          const p = project(cam, (nx - 0.5) * 8, 0.35 + i * 0.12 + wave, 1.5 + i * 0.45);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = "rgba(213,246,255," + (0.25 + i * 0.05) + ")";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (state.mem.bubble > 0) {
        const b = project(cam, (state.x - 0.5) * 8, state.y * 3, 1.6);
        ctx.beginPath();
        ctx.arc(b.sx, b.sy, 26, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.stroke();
      }
    } else if (id === "air") {
      for (let i = 0; i < 5; i++) {
        const drift = REDUCED ? 0 : Math.sin(time * 0.001 + i) * 0.6;
        const a = project(cam, -4 + drift, 0.4 + i * 0.35, 2 + i * 0.4);
        const b = project(cam, 4 + drift, 0.55 + i * 0.35, 2.4 + i * 0.4);
        line(a, b, "rgba(255,255,255,0.55)", 3);
      }
      if (state.mem.road != null) {
        const a = project(cam, (state.mem.road - 0.5) * 8, 0.15, 1);
        const b = project(cam, (state.mem.road - 0.5) * 8, 0.15, 6);
        line(a, b, "rgba(255,250,240,0.9)", 4);
      }
    } else if (id === "positive") {
      const n = 4 + (state.mem.bloom || 0) + (state.mem.prunes ? 0 : 2);
      for (let i = 0; i < n; i++) {
        const p = project(cam, -2 + (i % 4) * 1.3, 0.4 + (i % 3) * 0.5, 2 + i * 0.35);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 10 + (i % 4) * 4, 0, Math.PI * 2);
        ctx.fillStyle = i < (state.mem.prunes || 0) ? "rgba(255,255,255,0.15)" : "rgba(255,210,230,0.75)";
        ctx.fill();
      }
    } else if (id === "shade") {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < (state.mem.bought || 0); i++) {
        const p = project(cam, -1 + i * 0.7, 0.4, 2.5);
        ctx.fillStyle = "rgba(244,239,226,0.18)";
        ctx.fillRect(p.sx, p.sy, 18, 28);
      }
    } else if (id === "ethereal") {
      const stones = [
        [0.28, 0.32],
        [0.48, 0.48],
        [0.66, 0.64],
      ];
      stones.forEach((s) => {
        const dx = state.x - s[0];
        const dy = state.y - s[1];
        const watched = state.form === "spark" && dx * dx + dy * dy < 0.06;
        const p = project(cam, (s[0] - 0.5) * 8, s[1] * 2.2, 3);
        poly(
          [
            { sx: p.sx - 16, sy: p.sy + 10 },
            { sx: p.sx + 16, sy: p.sy + 10 },
            { sx: p.sx + 10, sy: p.sy - 18 },
            { sx: p.sx - 10, sy: p.sy - 18 },
          ],
          watched ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.18)",
          "rgba(255,255,255,0.8)"
        );
      });
    } else if (id === "astral") {
      for (let i = 0; i < 6; i++) {
        const drift = REDUCED ? 0 : Math.sin(time * 0.0008 + i) * 0.3;
        const p = project(cam, -2.5 + i * 0.9 + drift, 1 + (i % 2) * 0.4, 2.2 + (i % 3));
        ctx.save();
        ctx.translate(p.sx, p.sy);
        ctx.rotate(i * 0.2);
        ctx.fillStyle = "rgba(244,241,255,0.28)";
        ctx.fillRect(-18, -26, 36, 52);
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.strokeRect(-18, -26, 36, 52);
        ctx.restore();
      }
    } else if (id === "void") {
      const span = Shift().voidGrid();
      for (let gy = span.min; gy <= span.max; gy++) {
        for (let gx = span.min; gx <= span.max; gx++) {
          const key = gx + "," + gy;
          const solid = state.mem.solid && state.mem.solid[key];
          const corrupt = (gx === 4 && gy === 3) || (gx === 3 && gy === 6) || (gx === 6 && gy === 5) || (gx === 5 && gy === 7);
          const goal = gx === span.goal.gx && gy === span.goal.gy;
          const p = project(cam, -3 + gx * 0.75, solid || goal ? 0.35 : 0.05, 1.2 + gy * 0.45);
          const s = 8 + Math.max(0, 8 - gy);
          ctx.fillStyle = goal ? "rgba(184,255,216,0.95)" : solid ? "rgba(184,255,216,0.9)" : corrupt ? "rgba(255,80,80,0.35)" : "rgba(80,180,140,0.25)";
          ctx.fillRect(p.sx, p.sy, s, s * 0.65);
        }
      }
    } else if (id === "rime") {
      const gapA = project(cam, (0.42 - 0.5) * 8, 0.05, 1.2);
      const gapB = project(cam, (0.62 - 0.5) * 8, 0.05, 5.5);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(gapA.sx, gapA.sy, gapB.sx - gapA.sx, 80);
      if (state.mem.bridgeTo) {
        const b = project(cam, (Math.min(state.mem.bridgeTo, 0.9) - 0.5) * 8, 0.12, 3);
        line(project(cam, -2, 0.12, 2), b, "rgba(255,255,255,0.95)", 5);
      }
      const lamp = project(cam, 2.4, 1.6, 6);
      ctx.beginPath();
      ctx.arc(lamp.sx, lamp.sy, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#f4efe2";
      ctx.fill();
    } else if (id === "dragon") {
      const open = state.beat >= 0.45 || (state.mem.damp || 0) > 0;
      const scale = 1 + Math.sin((state.beat || 0) * Math.PI * 2) * 0.08;
      const heart = project(cam, 0, 2.4, 6.2);
      ctx.save();
      ctx.translate(heart.sx, heart.sy);
      ctx.scale(scale * 1.8, scale * 1.8);
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.bezierCurveTo(-40, -10, -20, -40, 0, -16);
      ctx.bezierCurveTo(20, -40, 40, -10, 0, 20);
      ctx.fillStyle = "rgba(180,32,48,0.9)";
      ctx.fill();
      ctx.restore();
      const drop = open ? 0 : 36;
      const t1 = project(cam, -0.8, 2.2, 4.2);
      const t2 = project(cam, 0.8, 2.2, 4.2);
      ctx.fillStyle = "#f4efe2";
      ctx.beginPath();
      ctx.moveTo(t1.sx, t1.sy - drop);
      ctx.lineTo(t1.sx - 10, t1.sy + 28 - drop);
      ctx.lineTo(t1.sx + 10, t1.sy + 28 - drop);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(t2.sx, t2.sy - drop);
      ctx.lineTo(t2.sx - 10, t2.sy + 28 - drop);
      ctx.lineTo(t2.sx + 10, t2.sy + 28 - drop);
      ctx.fill();
    }

    const wnx = domain.weenieAt.x;
    const wny = domain.weenieAt.y;
    let mark = project(cam, (wnx - 0.5) * 8, wny * 3 + 1.1, 6.6);
    if (id === "void") {
      const span = Shift().voidGrid();
      mark = project(cam, -3 + span.goal.gx * 0.75, 0.55, 1.2 + span.goal.gy * 0.45);
    }
    const glow = ctx.createRadialGradient(mark.sx, mark.sy, 2, mark.sx, mark.sy, 36);
    glow.addColorStop(0, domain.accent);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mark.sx, mark.sy, 36, 0, Math.PI * 2);
    ctx.fill();
    if (id === "mineral" || id === "void" || domain.emblem === "star_of_chaos") rays(mark.sx, mark.sy, 10, domain.accent, 0);
    else if (id === "dragon") {
      /* the heart is the mark */
    } else {
      ctx.beginPath();
      ctx.arc(mark.sx, mark.sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = domain.accent;
      ctx.fill();
    }
  }

  function rays(x, y, len, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWisp(w, h, time) {
    const x = w * 0.5;
    const y = h * 0.62;
    const peel = state.phase === "peel" || state.phase === "shift" || state.peelFlash > 0;
    const rad = 26 + state.light * 4;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, rad);
    if (state.phase === "peel" || state.phase === "shift") {
      glow.addColorStop(0, "rgba(255,252,245,0.95)");
      glow.addColorStop(1, "rgba(255,252,245,0)");
    } else if (state.form === "mote") {
      glow.addColorStop(0, "rgba(255,244,220,0.9)");
      glow.addColorStop(1, "rgba(255,244,220,0)");
    } else if (state.form === "flame") {
      glow.addColorStop(0, "rgba(255,220,170,0.95)");
      glow.addColorStop(1, "rgba(255,180,80,0)");
    } else {
      glow.addColorStop(0, "rgba(255,236,190,0.95)");
      glow.addColorStop(1, "rgba(255,220,140,0)");
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#140c08";
    ctx.fillStyle = "#fffaf2";
    ctx.lineWidth = 6;
    if (state.form === "mote") {
      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.lineTo(18, -8);
      ctx.lineTo(34, 0);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (state.form === "flame") {
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.bezierCurveTo(22, -20, 18, 10, 0, 28);
      ctx.bezierCurveTo(-18, 10, -22, -20, 0, -52);
      ctx.stroke();
      ctx.fill();
      if (!REDUCED) {
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(-8, 20 + Math.sin(time * 0.01) * 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (state.form === "hunter") {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      rays(0, 0, 36, "#140c08", time * 0.0008);
      rays(0, 0, 28, "#fffaf2", time * 0.0008);
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (peel) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 40 + (state.busy || 0), 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 48, Math.PI, Math.PI * 1.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function inkFor(hex) {
    const n = parseInt(String(hex || "#000000").replace("#", ""), 16);
    if (!Number.isFinite(n)) return "rgba(255,250,240,0.92)";
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const lum = (r * 299 + g * 587 + b * 114) / 1000;
    return lum > 170 ? "#2a2118" : "rgba(255,250,240,0.92)";
  }

  function inscription(w, h, domain) {
    const head = inkFor(domain.sky[0]);
    const foot = inkFor(domain.sky[1]);
    ctx.fillStyle = head;
    ctx.font = "600 13px Palatino, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(Shift().shownName(domain).toUpperCase(), w * 0.5, 36);
    ctx.font = "italic 14px Palatino, Georgia, serif";
    ctx.fillText(domain.epithet, w * 0.5, 56);
    const metro = state.metronome;
    ctx.fillStyle = foot;
    ctx.font = "12px Palatino, Georgia, serif";
    const when = metro.kind === "month"
      ? "Year " + metro.year + "  ·  " + metro.monthName + " " + metro.day + "  ·  " + metro.domain
      : metro.monthName + ", Year " + metro.year;
    ctx.fillText(when + "  ·  era " + metro.era, w * 0.5, h - 28);
    if (state.clockMs < 40000) {
      ctx.font = "italic 16px Palatino, Georgia, serif";
      const whisper = Shift().coupling(state) || domain.whisper;
      wrapText(whisper, w * 0.5, h * 0.78, Math.min(520, w * 0.7));
    }
    if (state.discovered && state.phase !== "peel") {
      ctx.font = "600 14px Palatino, Georgia, serif";
      ctx.fillText("The skin is ready. Peel.", w * 0.5, h * 0.84);
    }
  }

  function wrapText(text, x, y, max) {
    const words = String(text).split(" ");
    let line = "";
    const lines = [];
    words.forEach((word) => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > max) {
        lines.push(line);
        line = word;
      } else line = test;
    });
    if (line) lines.push(line);
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * 18));
  }

  function calendarRing(w, h, ink) {
    const cx = 64;
    const cy = h - 78;
    const months = state && state.metronome ? state.metronome : Shift().metronome(Shift().civilDate());
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI / 2 + (i / 13) * Math.PI * 2;
      const on = i + 1 === months.month;
      ctx.strokeStyle = ink;
      ctx.lineWidth = on ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }
    rays(0, 0, 8, ink, 0);
    ctx.restore();
  }

  function formGlyphs(w, h, ink) {
    const forms = [
      { id: "spark", x: w * 0.5 - 70 },
      { id: "mote", x: w * 0.5 },
      { id: "flame", x: w * 0.5 + 70 },
    ];
    forms.forEach((f) => {
      const active = state.form === f.id;
      ctx.save();
      ctx.translate(f.x, h - 72);
      ctx.globalAlpha = active ? 1 : 0.45;
      ctx.strokeStyle = ink;
      ctx.fillStyle = active ? ink : "transparent";
      ctx.lineWidth = 2;
      if (f.id === "spark") rays(0, 0, 16, ink, 0);
      else if (f.id === "mote") {
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(10, -5);
        ctx.lineTo(16, 0);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.stroke();
        if (active) ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.bezierCurveTo(8, -4, 6, 6, 0, 12);
        ctx.bezierCurveTo(-6, 6, -8, -4, 0, -16);
        ctx.stroke();
        if (active) ctx.fill();
      }
      ctx.restore();
    });
  }

  function draw(time) {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = (canvas.width || w) / w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const domain = Shift().BY_ID[state.domainId] || Shift().DOMAINS[0];
    const cam = camera(w, h, time);
    sky(w, h, domain);
    floorGrid(cam, domain, time);
    drawDomain(cam, domain, time, w, h);
    if (state.domainId === "dragon" && state.beat < 0.45) {
      ctx.fillStyle = "rgba(120,0,16,0.18)";
      ctx.fillRect(0, 0, w, h);
    }
    if (state.phase === "peel" || state.phase === "shift") {
      ctx.fillStyle = "rgba(255,250,240,0.18)";
      ctx.fillRect(0, 0, w, h);
    }
    drawWisp(w, h, time);
    inscription(w, h, domain);
    const foot = inkFor(domain.sky[1]);
    calendarRing(w, h, foot);
    formGlyphs(w, h, foot);
    const metro = state.metronome;
    const when = metro.kind === "month"
      ? "Year " + metro.year + ", " + metro.monthName + " " + metro.day + ", " + metro.domain
      : metro.monthName + ", Year " + metro.year;
    const label = when + ". " + Shift().shownName(domain) + ". " + state.form + ". " + (Shift().coupling(state) || domain.whisper);
    canvas.setAttribute("aria-label", label);
    if (live && lastWhisper !== label) {
      live.textContent = label;
      lastWhisper = label;
    }
  }

  function wishFromKeys() {
    let x = 0;
    let y = 0;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (keys.ArrowUp || keys.KeyW) y += 1;
    if (keys.ArrowDown || keys.KeyS) y -= 1;
    if (pointer) {
      const rect = canvas.getBoundingClientRect();
      const px = (pointer.x - rect.left) / rect.width - 0.5;
      const py = 0.62 - (pointer.y - rect.top) / rect.height;
      if (Math.abs(px) > 0.08) x = Math.sign(px);
      if (py > 0.04) y = 1;
      else if (py < -0.08) y = -1;
    }
    let shift = null;
    if (keys.Digit1) shift = "spark";
    if (keys.Digit2) shift = "mote";
    if (keys.Digit3) shift = "flame";
    return {
      x: x,
      y: y,
      act: !!(keys.Space || keys.KeyJ),
      ascend: !!(keys.Enter || keys.KeyE),
      shift: shift,
    };
  }

  function noteDomain() {
    if (state.domainId === lastDomain) return;
    lastDomain = state.domainId;
    visited.push({ id: state.domainId, t: performance.now(), phase: state.phase });
    dwellUntil = performance.now() + (auto ? 1200 : 0);
    syncAudio();
  }

  function tickSim() {
    const api = Shift();
    if (state.done) return;
    const input = auto ? api.guided(state) : wishFromKeys();
    api.step(state, input);
    if (keys.Digit1) keys.Digit1 = false;
    if (keys.Digit2) keys.Digit2 = false;
    if (keys.Digit3) keys.Digit3 = false;
    if (keys.Enter) keys.Enter = false;
    if (keys.KeyE) keys.KeyE = false;
    noteDomain();
    if (state.phase !== lastPhase) {
      if (state.phase === "discover" || state.phase === "peel" || state.phase === "won") {
        dwellUntil = performance.now() + (auto ? 900 : 0);
      }
      lastPhase = state.phase;
    }
    pumpAudio();
  }

  function frame(t) {
    if (!running) return;
    const dt = lastT ? Math.min(34, t - lastT) : 16;
    lastT = t;
    stats.frames += 1;
    fpsWindow.push(t);
    while (fpsWindow.length && t - fpsWindow[0] > 1000) fpsWindow.shift();
    stats.fps = fpsWindow.length;
    if (!stats.loadMs) stats.loadMs = performance.now() - stats.started;
    const dwelling = performance.now() < dwellUntil;
    if (!dwelling) {
      acc += dt;
      const stepMs = 1000 / 30;
      if (acc >= stepMs) {
        acc -= stepMs;
        tickSim();
      }
    }
    draw(t);
    raf = requestAnimationFrame(frame);
  }

  function syncAudio() {
    if (!audio || muted || !state) return;
    const mix = Shift().mix(state);
    audio.master.gain.setTargetAtTime(mix.silence ? 0 : 0.18, audio.ctx.currentTime, 0.05);
    audio.bed.frequency.setTargetAtTime(mix.slot === "heartbeat" ? 55 : bedHz(mix.slot), audio.ctx.currentTime, 0.08);
    audio.bedGain.gain.setTargetAtTime(mix.bed, audio.ctx.currentTime, 0.08);
  }

  function bedHz(slot) {
    const map = {
      "facet-glass": 520,
      "hide-drum": 90,
      "pilot-hiss": 740,
      "crown-roar": 140,
      "pressure-choir": 220,
      "shear-flute": 660,
      "bloom-bells": 480,
      "edited-noon": 180,
      "curtain-breath": 300,
      "page-turn": 410,
      "checksum-tick": 880,
      "gale-glass": 990,
      heartbeat: 55,
      cross: 0,
    };
    return map[slot] || 330;
  }

  function pumpAudio() {
    if (!audio || muted || state.domainId !== "dragon") return;
    const now = audio.ctx.currentTime;
    const pulse = Shift().heartbeatPulse(state.domainTicks, audio.lastLub);
    if (pulse.fire) {
      audio.lastLub = pulse.beatIndex;
      const g = audio.pulse;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.6, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    }
  }

  function ensureAudio() {
    if (audio || muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const actx = new AC();
    const master = actx.createGain();
    master.gain.value = 0.16;
    master.connect(actx.destination);
    const bed = actx.createOscillator();
    bed.type = "sine";
    bed.frequency.value = 330;
    const bedGain = actx.createGain();
    bedGain.gain.value = 0.08;
    bed.connect(bedGain);
    bedGain.connect(master);
    bed.start();
    const pulseOsc = actx.createOscillator();
    pulseOsc.type = "sine";
    pulseOsc.frequency.value = 48;
    const pulse = actx.createGain();
    pulse.gain.value = 0.0001;
    pulseOsc.connect(pulse);
    pulse.connect(master);
    pulseOsc.start();
    audio = { ctx: actx, master, bed, bedGain, pulse, pulseOsc, lastLub: -1 };
    syncAudio();
  }

  function silenceAudio() {
    if (!audio) return;
    const live = audio;
    audio = null;
    try { live.bed.stop(); } catch (err) { /* already stopped */ }
    try { if (live.pulseOsc) live.pulseOsc.stop(); } catch (err) { /* already stopped */ }
    try { live.bed.disconnect(); } catch (err) { /* gone */ }
    try { if (live.pulseOsc) live.pulseOsc.disconnect(); } catch (err) { /* gone */ }
    try { live.master.disconnect(); } catch (err) { /* gone */ }
    try {
      if (typeof live.ctx.close === "function") live.ctx.close();
      else if (typeof live.ctx.suspend === "function") live.ctx.suspend();
    } catch (err) { /* already closed */ }
  }

  function onKey(e, down) {
    keys[e.code] = down;
    if (down && (e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown")) e.preventDefault();
    if (down && e.code === "KeyM") {
      writeMuteFlag(!readMuteFlag());
      if (audio && !muted) audio.master.gain.value = 0.16;
      if (muted) silenceAudio();
    }
    if (down && e.code === "Escape") {
      close();
      return;
    }
    if (down && running) ensureAudio();
  }

  function glyphHit(ev) {
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const forms = [
      { id: "spark", x: rect.width * 0.5 - 70 },
      { id: "mote", x: rect.width * 0.5 },
      { id: "flame", x: rect.width * 0.5 + 70 },
    ];
    const gy = rect.height - 72;
    for (let i = 0; i < forms.length; i++) {
      if (Math.abs(x - forms[i].x) < 28 && Math.abs(y - gy) < 28) return forms[i].id;
    }
    return null;
  }

  function bind() {
    if (bound) return;
    bound = true;
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", (e) => onKey(e, true));
    window.addEventListener("keyup", (e) => onKey(e, false));
    canvas.addEventListener("pointerdown", (ev) => {
      ensureAudio();
      const form = glyphHit(ev);
      if (form) {
        Shift().step(state, { shift: form });
        noteDomain();
        return;
      }
      pointer = { x: ev.clientX, y: ev.clientY };
      keys.Space = true;
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      if (pointer) pointer = { x: ev.clientX, y: ev.clientY };
    });
    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);
    canvas.addEventListener("lostpointercapture", releasePointer);
  }

  function releasePointer() {
    pointer = null;
    keys.Space = false;
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastT = 0;
    acc = 0;
    stats.started = performance.now();
    dwellUntil = performance.now() + 700;
    lastDomain = state.domainId;
    visited.push({ id: state.domainId, t: performance.now(), phase: state.phase });
    raf = requestAnimationFrame(frame);
  }

  function boot(opts) {
    const o = opts || {};
    muted = readMuteFlag();
    canvas = document.getElementById("shiftCanvas");
    live = document.getElementById("shiftLive");
    if (!canvas || !Shift()) return;
    ctx = canvas.getContext("2d", { alpha: false });
    auto = !!o.auto || /(?:\?|&)auto=1/.test(location.search);
    state = Shift().createState({ seed: o.seed || 1, date: Shift().civilDate(o.date) });
    if (o.name) state.bearer = o.name;
    resize();
    bind();
    startLoop();
  }

  function open(opts) {
    let root = document.getElementById("shiftRoot");
    if (!root) {
      root = document.createElement("div");
      root.id = "shiftRoot";
      root.innerHTML = '<canvas id="shiftCanvas" aria-label="Will-o\'-wisp shapeshift"></canvas><p id="shiftLive" class="sr-only" aria-live="polite"></p>';
      document.body.appendChild(root);
      if (!document.getElementById("shiftCss")) {
        const link = document.createElement("link");
        link.id = "shiftCss";
        link.rel = "stylesheet";
        link.href = "shift.css";
        document.head.appendChild(link);
      }
    }
    root.hidden = false;
    const start = document.getElementById("gameStart");
    if (start) {
      start.hidden = true;
      start.dataset.open = "false";
    }
    boot(opts || {});
  }

  function close() {
    if (document.body && document.body.classList.contains("shift-page")) {
      if (!running) startLoop();
      return;
    }
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    silenceAudio();
    const root = document.getElementById("shiftRoot");
    if (root) root.hidden = true;
    const start = document.getElementById("gameStart");
    const shell = document.getElementById("gameShell");
    if (start) {
      start.hidden = false;
      start.dataset.open = "true";
    }
    if (shell) {
      shell.hidden = true;
      shell.dataset.open = "false";
    }
  }

  function gotoDomain(index) {
    const api = Shift();
    const d = api.DOMAINS[index];
    if (!d || !state) return;
    state.domainIndex = index;
    state.domainId = d.id;
    state.x = d.spawn.x;
    state.y = d.spawn.y;
    state.vx = 0;
    state.vy = 0;
    state.mem = {};
    state.phase = "play";
    state.busy = 0;
    state.discovered = false;
    state.form = state.role === "hunter" ? "hunter" : "spark";
    state.gx = null;
    noteDomain();
    draw(performance.now());
  }

  window.PlanesboundShiftStage = {
    open: open,
    close: close,
    boot: boot,
    isRunning: function () { return running; },
    pressKey: function (code, down) {
      onKey({ code: code, preventDefault: function () {} }, down !== false);
    },
    audioNodes: function () { return audio; },
    holdSteer: function () {
      pointer = { x: 1, y: 1 };
      keys.Space = true;
    },
    releasePointer: releasePointer,
    steerHeld: function () { return !!(pointer || keys.Space); },
  };
  window.__shift = {
    stats: stats,
    state: function () {
      return state;
    },
    goto: gotoDomain,
    errors: stats.errors,
  };

  window.addEventListener("error", (ev) => {
    stats.errors.push(String(ev.message || "error"));
  });
  window.addEventListener("unhandledrejection", (ev) => {
    stats.errors.push(String(ev.reason && ev.reason.message ? ev.reason.message : ev.reason));
  });

  if (document.body && document.body.classList.contains("shift-page")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => boot({}));
    else boot({});
  }
})();
