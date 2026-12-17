/* Calendar Board Party view. Stylized 3D, one skeleton per month.
 * Signature audio slots follow the month's domain.
 * December is Elemental. February, the Dragon month, is a heartbeat.
 * Year Day and Leap Day stay quiet.
 */
(function (root) {
  "use strict";

  var live = null;
  var sceneEl = null;
  var canvas = null;
  var ctx2 = null;
  var raf = 0;
  var heart = 0;
  var lastSlot = "";
  var lastInput = 0;
  var frames = 0;
  var fps = 0;
  var fpsStamp = 0;
  var loadMs = 0;
  var booted = 0;
  var reduced = false;

  function audio() {
    return root.PlanesboundAudio || null;
  }

  function slotSpec(id) {
    switch (id) {
      case "silence":
        return null;
      case "dragon-heart":
        return { freq: 48, dur: 0.2, type: "sine", gain: 0.05 };
      case "elemental-tithe":
        return { freq: 98, dur: 0.28, type: "triangle", gain: 0.02 };
      case "umactilis-glass":
        return { freq: 880, dur: 0.18, type: "sine", gain: 0.02 };
      case "july-kiln":
        return { freq: 140, dur: 0.22, type: "sawtooth", gain: 0.018 };
      case "august-antler":
        return { freq: 520, dur: 0.12, type: "triangle", gain: 0.02 };
      case "september-sieve":
        return { freq: 240, dur: 0.28, type: "sine", gain: 0.016, slide: -80 };
      case "october-lamp":
        return { freq: 660, dur: 0.2, type: "sine", gain: 0.02 };
      case "november-ice":
        return { freq: 990, dur: 0.08, type: "triangle", gain: 0.016 };
      case "january-bell":
        return { freq: 196, dur: 0.4, type: "sine", gain: 0.018 };
      case "february-skip":
        return { freq: 330, dur: 0.06, type: "square", gain: 0.012 };
      case "march-bells":
        return { freq: 110, dur: 0.3, type: "triangle", gain: 0.02 };
      case "april-crystal":
        return { freq: 740, dur: 0.24, type: "sine", gain: 0.02 };
      case "may-soup":
        return { freq: 90, dur: 0.26, type: "sawtooth", gain: 0.014, slide: 40 };
      case "june-spiral":
        return { freq: 420, dur: 0.16, type: "triangle", gain: 0.018, slide: 220 };
      default:
        return { freq: 440, dur: 0.08, type: "sine", gain: 0.012 };
    }
  }

  function stopHeart() {
    if (heart) {
      clearInterval(heart);
      heart = 0;
    }
  }

  function playSlot(id) {
    var bed = audio();
    var gate = root.PlanesboundCalendarBoard && root.PlanesboundCalendarBoard.slotGate
      ? root.PlanesboundCalendarBoard.slotGate(lastSlot, id, !bed || !!bed.isMuted?.())
      : { play: !( !bed || bed.isMuted?.() ) && id !== lastSlot, last: id };
    if (!gate.play) {
      if (gate.last !== lastSlot) {
        lastSlot = gate.last;
        stopHeart();
      }
      return;
    }
    lastSlot = gate.last;
    stopHeart();
    if (id === "silence") {
      bed.stopMusic?.(false);
      return;
    }
    if (id === "dragon-heart") {
      var pulse = function () {
        var ducked = bed.duckedBed ? bed.duckedBed(0.05, 0) : 0.02;
        bed.tone({ freq: 46, dur: 0.22, type: "sine", gain: ducked });
        bed.tone({ freq: 70, dur: 0.08, type: "sine", gain: ducked * 0.6, delay: 0.14 });
      };
      pulse();
      heart = setInterval(pulse, 860);
      return;
    }
    var spec = slotSpec(id);
    if (spec && bed.tone) bed.tone(spec);
  }

  function project(x, y, z, w, h) {
    var dz = z + 4.2;
    if (dz < 0.25) return null;
    var f = h * 0.72;
    return { x: w * 0.5 + (x / dz) * f, y: h * 0.46 - (y / dz) * f, z: dz };
  }

  function poly(ctx, pts, fill, stroke) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function line3(ctx, a, b, color, width) {
    var pa = project(a[0], a[1], a[2], ctx.canvas.width, ctx.canvas.height);
    var pb = project(b[0], b[1], b[2], ctx.canvas.width, ctx.canvas.height);
    if (!pa || !pb) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.5;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  function disc(ctx, p, r, fill) {
    var q = project(p[0], p[1], p[2], ctx.canvas.width, ctx.canvas.height);
    if (!q) return;
    var rad = Math.max(1.5, r * (180 / (q.z + 2)));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(q.x, q.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  function sky(ctx, w, h, top, bot) {
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function drawWisp(ctx, cal, t) {
  var u = (Math.max(1, cal.beat) - 1) / 27;
  var bob = reduced ? 0 : Math.sin(t * 3) * 0.06;
  var x = -0.9 + u * 1.8;
  var y = 0.15 + bob;
  var z = 0.55;
  if (cal.monthIndex === 0) y = -1.15 + u * 2.2;
  if (cal.monthIndex === 6) {
    x = Math.sin(t * 7.2) * 0.15;
    y = 0.05 + bob;
  }
  if (cal.shifted) {
    disc(ctx, [x, y, z], 0.22, "rgba(255,214,140,0.28)");
  }
  disc(ctx, [x, y, z], cal.shifted ? 0.11 : 0.07, "rgba(255,244,220,0.95)");
}

function metronome(ctx, w, h, beat, t) {
    var ang = ((beat - 1) / 28) * Math.PI * 2 + (reduced ? 0 : Math.sin(t * 2) * 0.03);
    var cx = w * 0.5;
    var cy = h * 0.18;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(231,194,122,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.strokeStyle = "#f3e6cf";
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(243,230,207,0.8)";
    ctx.font = "12px Palatino, serif";
    ctx.fillText("beat " + beat + " / 28", cx - 28, cy + 46);
  }

  function drawDomain(ctx, w, h, cal, t) {
    var i = cal.monthIndex;
    var beat = cal.beat;
    var pulse = reduced ? 1 : 0.5 + 0.5 * Math.sin(t * (i === 6 ? 7.2 : 1.6));
    if (i === 0) {
      sky(ctx, w, h, "#100c08", "#050304");
      for (var r = 0; r < 12; r++) {
        var y = -1.6 + r * 0.28;
        line3(ctx, [-0.15, y, 0], [0.15, y, 0], "rgba(231,194,122," + (0.25 + (r / 12) * 0.7) + ")", 2);
      }
      line3(ctx, [0, -1.7, 0], [0, 1.7, 0], "rgba(243,230,207,0.9)", 3);
      if (cal.silence) disc(ctx, [0, 1.5, 0.2], 0.35, "rgba(0,0,0,0.0)");
      else disc(ctx, [0, -1.2 + (cal.d.peels || 0) * 0.15, 0.3], 0.18, "rgba(255,220,150," + (0.4 + pulse * 0.5) + ")");
    } else if (i === 1) {
      sky(ctx, w, h, "#2a1008", "#120804");
      for (var c = 0; c < 4; c++) {
        var x = -1.35 + c * 0.9;
        var hot = (cal.d.heat && cal.d.heat[c]) || 0;
        line3(ctx, [x, -0.4, 0], [x, 0.5, 0.4], "rgba(255," + (80 + hot * 20) + ",40,0.9)", 8);
        line3(ctx, [x - 0.2, 0.5, 0.4], [x + 0.2, 0.5, 0.4], "#e7c27a", 3);
      }
      if (cal.d.cool === 3) disc(ctx, [1.35, 0.2, 0.2], 0.16, "rgba(180,220,255,0.85)");
    } else if (i === 2) {
      sky(ctx, w, h, "#3a140c", "#140806");
      for (var a = 0; a < 8; a++) {
        var ang = (a / 8) * Math.PI * 2 + t * 0.15;
        line3(ctx, [Math.cos(ang) * 0.4, 0.1, Math.sin(ang) * 0.4], [Math.cos(ang) * 1.3, 0.7, Math.sin(ang) * 1.3], "#f0d2b0", 3);
      }
      var prey = ((beat + 1) / 28) * Math.PI * 2;
      disc(ctx, [Math.cos(prey) * 1.05, 0.45, Math.sin(prey) * 1.05], 0.12, "rgba(255,244,220,0.9)");
    } else if (i === 3) {
      sky(ctx, w, h, "#1a1814", "#0c0b09");
      var rays = (root.PlanesboundCalendarBoard && root.PlanesboundCalendarBoard.chaosRays) || 8;
      for (var k = 0; k < rays; k++) {
        var ang = (k / rays) * Math.PI * 2 - Math.PI / 2;
        var tipX = Math.cos(ang) * 1.15;
        var tipY = Math.sin(ang) * 0.42;
        line3(ctx, [0, 0, 0.2], [tipX, tipY, 0.2], "#f6e7b2", 3);
        line3(ctx, [tipX, tipY, 0.2], [tipX - Math.cos(ang - 0.45) * 0.28, tipY - Math.sin(ang - 0.45) * 0.12, 0.2], "#f3e6cf", 2);
        line3(ctx, [tipX, tipY, 0.2], [tipX - Math.cos(ang + 0.45) * 0.28, tipY - Math.sin(ang + 0.45) * 0.12, 0.2], "#f3e6cf", 2);
      }
      if (cal.d.needle) disc(ctx, [0, -0.2, 0.5], 0.1, "rgba(255,250,240,0.95)");
    } else if (i === 4) {
      sky(ctx, w, h, "#142033", "#070b12");
      line3(ctx, [-1.4, -1.1, 0], [1.2, 1.1, -0.4], "rgba(180,198,214,0.45)", 10);
      for (var L = 0; L < 7; L++) {
        var ly = -1 + L * 0.32;
        var on = L < (cal.d.landings || 0);
        disc(ctx, [-1.1 + L * 0.32, ly, 0.1], 0.1, on ? "rgba(255,214,120,0.95)" : "rgba(255,214,120,0.18)");
      }
      disc(ctx, [1.15, 1.05, -0.2], 0.08 + pulse * 0.04, "rgba(255,244,210,0.95)");
    } else if (i === 5) {
      sky(ctx, w, h, "#07141c", "#031018");
      for (var p = 0; p < 6; p++) {
        var px = -1.4 + p * 0.55;
        line3(ctx, [px, 0.4, 0], [px + 0.4, -0.2, 0.6], "rgba(186,220,230,0.55)", 2);
      }
      line3(ctx, [-1.6, -0.15, 0.2], [1.6, -0.15, 0.2], "rgba(220,240,245,0.8)", 2);
      var towns = ["Brindle", "Owlgate", "Drumrest"];
      ctx.fillStyle = "rgba(231,194,122,0.9)";
      ctx.font = "13px Palatino, serif";
      towns.forEach(function (name, n) {
        var q = project(-1 + n * 0.9, -0.55, 0.3, w, h);
        if (q) ctx.fillText(name, q.x, q.y);
      });
    } else if (i === 6) {
      sky(ctx, w, h, "#1a0608", "#070203");
      var throb = 0.82 + pulse * 0.28;
      for (var rib = 0; rib < 9; rib++) {
        var side = rib % 2 === 0 ? -1 : 1;
        var z = -0.8 + (rib % 5) * 0.35;
        line3(ctx, [0, -0.2, z], [side * 0.9 * throb, 0.15 + (rib % 3) * 0.15, z], "rgba(180,36,48,0.9)", 4);
        line3(ctx, [side * 0.9 * throb, 0.15 + (rib % 3) * 0.15, z], [side * 0.2, 0.85, z + 0.1], "rgba(120,16,24,0.85)", 3);
      }
      disc(ctx, [0, 0.05, 0.4], 0.12 + pulse * 0.08, "rgba(255,80,90," + (0.35 + pulse * 0.4) + ")");
    } else if (i === 7) {
      sky(ctx, w, h, "#d5dde6", "#7f8c99");
      for (var room = 0; room < 5; room++) {
        var rx = -1.4 + room * 0.7;
        line3(ctx, [rx, -0.4, 0], [rx + 0.45, -0.4, 0], "#f7fbff", 2);
        line3(ctx, [rx, -0.4, 0], [rx, 0.45, 0.2], "#f7fbff", 2);
        line3(ctx, [rx + 0.45, -0.4, 0], [rx + 0.45, 0.45, 0.2], "#c5d0da", 2);
      }
      if ((cal.d.bank || 0) > 0) disc(ctx, [0, 0.9, 0.4], 0.12, "rgba(255,244,220,0.9)");
    } else if (i === 8) {
      sky(ctx, w, h, "#16141c", "#0c0a10");
      for (var n = 0; n < 16; n++) {
        var a2 = (n / 16) * Math.PI * 2;
        var a3 = ((n + 1) / 16) * Math.PI * 2;
        line3(ctx, [Math.cos(a2), 0, Math.sin(a2)], [Math.cos(a3), 0, Math.sin(a3)], "rgba(231,194,122,0.7)", 2);
      }
      line3(ctx, [1.35, 0, 0], [1.85, 0.4, 0.2], cal.leap ? "#f3e6cf" : "rgba(243,230,207,0.35)", 3);
      line3(ctx, [1.85, 0.4, 0.2], [1.85, -0.4, 0.2], cal.leap ? "#f3e6cf" : "rgba(243,230,207,0.35)", 3);
    } else if (i === 9) {
      sky(ctx, w, h, "#24180c", "#100c08");
      for (var b = 0; b < 5; b++) {
        var bx = -1 + b * 0.5;
        line3(ctx, [bx, 0.8, 0], [bx + 0.15, -0.6, 0.3], "rgba(210,170,110,0.8)", 3);
        disc(ctx, [bx + 0.15, -0.65, 0.3], 0.08, "rgba(255,220,160,0.35)");
      }
    } else if (i === 10) {
      sky(ctx, w, h, "#10241f", "#07110e");
      var spokes = (root.PlanesboundCalendarBoard && root.PlanesboundCalendarBoard.chaosRays) || 8;
      for (var f = 0; f < spokes; f++) {
        var fa = (f / spokes) * Math.PI * 2 + t * 0.2;
        line3(ctx, [0, 0, 0], [Math.cos(fa) * 1.1, Math.sin(fa) * 0.35, Math.sin(fa)], "rgba(120,220,190,0.75)", 2);
      }
      disc(ctx, [0, 0, 0.2], 0.16, "rgba(255,186,210," + (0.45 + pulse * 0.4) + ")");
    } else if (i === 11) {
      sky(ctx, w, h, "#1a1030", "#0a0812");
      var shapes = ["stone", "riddle", "bird", "lamp"];
      shapes.forEach(function (name, s) {
        var sx = -1.2 + s * 0.8;
        var on = cal.form === name;
        disc(ctx, [sx, on ? 0.3 : -0.1, on ? 0.4 : 0], on ? 0.22 : 0.12, on ? "#f3e6cf" : "rgba(180,160,220,0.35)");
      });
      for (var wob = 0; wob < 5; wob++) {
        var wx = Math.sin(t + wob) * 1.2;
        var wy = Math.cos(t * 0.7 + wob) * 0.4;
        line3(ctx, [wx, wy, 0], [wx + 0.2, wy + 0.15, 0.3], "rgba(200,180,255,0.35)", 2);
      }
    } else {
      sky(ctx, w, h, "#1c1408", "#07060a");
      var turns = 28;
      var prev = null;
      for (var s = 0; s <= turns; s++) {
        var u = s / turns;
        var rad = 1.35 * (1 - u * 0.85);
        var ang = u * Math.PI * 5;
        var pt = [Math.cos(ang) * rad, Math.sin(ang) * rad * 0.45, u];
        if (prev) line3(ctx, prev, pt, s <= beat ? "#e7c27a" : "rgba(231,194,122,0.25)", 2);
        prev = pt;
      }
      line3(ctx, [0, -1.3, -0.4], [0, 1.1, -0.8], "rgba(243,230,207,0.25)", 2);
    }
  }

  function paintStar(star) {
    var c = star.getContext("2d");
    var w = star.width;
    var h = star.height;
    c.clearRect(0, 0, w, h);
    var cx = w / 2;
    var cy = h / 2;
    c.strokeStyle = "#e7c27a";
    c.fillStyle = "#f3e6cf";
    c.lineWidth = 1.4;
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      var x = cx + Math.cos(a) * 24;
      var y = cy + Math.sin(a) * 24;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(x, y);
      c.stroke();
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - Math.cos(a - 0.4) * 7, y - Math.sin(a - 0.4) * 7);
      c.lineTo(x - Math.cos(a + 0.4) * 7, y - Math.sin(a + 0.4) * 7);
      c.closePath();
      c.fill();
    }
  }

  function ensure(scene) {
    var rootEl = scene.querySelector(".cal-root");
    if (rootEl && canvas) return rootEl;
    plateHtml = "";
    rootEl = document.createElement("div");
    rootEl.className = "cal-root";
    canvas = document.createElement("canvas");
    canvas.className = "cal-canvas";
    canvas.setAttribute("aria-label", "Thirteen month board");
    var plate = document.createElement("div");
    plate.className = "cal-plate";
    var star = document.createElement("canvas");
    star.className = "cal-star";
    star.width = 144;
    star.height = 144;
    star.setAttribute("aria-hidden", "true");
    rootEl.appendChild(canvas);
    rootEl.appendChild(plate);
    rootEl.appendChild(star);
    scene.insertBefore(rootEl, scene.firstChild);
    ctx2 = canvas.getContext("2d");
    paintStar(star);
    return rootEl;
  }

  function resize() {
    if (!canvas || !sceneEl) return;
    var rect = sceneEl.getBoundingClientRect();
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    var w = Math.max(320, rect.width);
    var h = Math.max(240, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
  }

  var plateHtml = "";
  function plate() {
    if (!sceneEl || !live || !live.meta || !live.meta.cal) return;
    var el = sceneEl.querySelector(".cal-plate");
    if (!el) return;
    var c = live.meta.cal;
    var cleared = c.cleared.filter(Boolean).length;
    var html =
      '<p class="cal-era">Era ' +
      c.era +
      " · " +
      c.party.join(" · ") +
      "</p><h3>Year " +
      c.year +
      " · " +
      c.monthName +
      " " +
      c.beat +
      " · " +
      (root.PlanesboundCalendarBoard.shownDomain ? root.PlanesboundCalendarBoard.shownDomain(c) || "Quiet" : "") +
      "</h3><p>" +
      c.powers +
      " · " +
      cleared +
      " of 13 cleared · purse " +
      c.purse.common +
      "/" +
      c.purse.uncommon +
      "/" +
      c.purse.rare +
      "</p><p>" +
      (c.silence ? "The opening stays quiet." : c.audioSlot === "dragon-heart" ? "A heartbeat in the teeth." : c.audioSlot === "elemental-tithe" ? "Elemental weather." : "The month keeps its own voice.") +
      "</p>";
    if (html === plateHtml) return;
    plateHtml = html;
    el.innerHTML = html;
  }

  function frame(now) {
    raf = root.requestAnimationFrame(frame);
    if (!ctx2 || !canvas || !live || !live.meta || !live.meta.cal) return;
    if (!booted) booted = now;
    if (!loadMs && now > booted) loadMs = Math.round(now - booted);
    frames += 1;
    if (!fpsStamp) fpsStamp = now;
    if (now - fpsStamp >= 1000) {
      fps = frames;
      frames = 0;
      fpsStamp = now;
    }
    var cal = live.meta.cal;
    if (!lastInput) lastInput = now;
    if (now - lastInput >= 40000) {
      root.PlanesboundCalendarBoard?.noteIdle(live, now - lastInput);
    }
    playSlot(cal.audioSlot);
    var w = canvas.width;
    var h = canvas.height;
    ctx2.clearRect(0, 0, w, h);
    drawDomain(ctx2, w, h, cal, now / 1000);
    drawWisp(ctx2, cal, now / 1000);
    metronome(ctx2, w, h, cal.beat, now / 1000);
    plate();
  }

  function sync(scene, state) {
    if (!scene || !state) return;
    sceneEl = scene;
    live = state;
    lastInput = root.performance ? root.performance.now() : Date.now();
    reduced = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ensure(scene);
    resize();
    if (!raf) {
      booted = 0;
      loadMs = 0;
      raf = root.requestAnimationFrame(frame);
    }
  }

  function unmount(scene) {
    stopHeart();
    if (raf) {
      root.cancelAnimationFrame(raf);
      raf = 0;
    }
    lastSlot = "";
    var host = scene || sceneEl;
    host?.querySelector(".cal-root")?.remove();
    canvas = null;
    ctx2 = null;
    live = null;
    sceneEl = null;
    plateHtml = "";
  }

  function stats() {
    var cal = live && live.meta && live.meta.cal;
    return {
      fps: fps,
      loadMs: loadMs,
      slot: cal ? cal.audioSlot : null,
      month: cal ? cal.monthName : null,
      beat: cal ? cal.beat : null,
      year: cal ? cal.year : null,
      cleared: cal ? cal.cleared.filter(Boolean).length : 0,
    };
  }

  root.PlanesboundCalendarView = { sync: sync, unmount: unmount, stats: stats };
})(typeof window !== "undefined" ? window : globalThis);
