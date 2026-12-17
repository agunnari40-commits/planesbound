"use strict";

(function () {
  var Core = window.PlanesboundWafer;
  var Buffer = window.PlanesboundInputBuffer;
  var canvas = document.getElementById("wafer");
  var ctx = canvas.getContext("2d", { alpha: false });
  var params = new URLSearchParams(location.search);
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var date = readDate();
  var state = Core.fresh({
    seed: Number(params.get("seed") || 1) >>> 0,
    date: date,
    name: params.get("name") || "",
  });
  if (params.get("domain")) {
    Core.enter(state, params.get("domain"));
  }

  var shown = state.index;
  var peel = 0;
  var buf = Buffer.createBuffer();
  var animUntil = 0;
  var frames = 0;
  var fpsWindow = performance.now();
  var fps = 0;
  var bootMarked = false;
  var lastIndex = -1;
  var t0 = performance.now();
  document.documentElement.dataset.art = "ready";

  function readDate() {
    var raw = params.get("date");
    var m = raw && /^(\d{1,4})-(\d{2})-(\d{2})$/.exec(raw);
    if (m) return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
    return new Date();
  }

  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(innerWidth * dpr));
    canvas.height = Math.max(1, Math.floor(innerHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function labelFor(domain, id) {
    var found = domain.forms.find(function (f) { return f.id === id; });
    return found ? found.label : id;
  }

  function syncPlaque() {
    var d = Core.domain(state);
    var cal = state.calendar;
    var reckoning = document.getElementById("reckoning");
    var when = cal.kind === "month"
      ? "Year " + cal.year + ", " + cal.monthName + " " + cal.day + ", " + cal.domain
      : cal.kind === "leap"
        ? "Leap Day, Year " + cal.year
        : "Year Day, Year " + cal.year;
    var who = state.name ? " · " + state.name : "";
    var live = !state.quietDay && d.id === state.liveId ? " · the year breathes here" : "";
    reckoning.textContent = when + who + live;
    document.getElementById("wheel-name").textContent = d.name;
    document.getElementById("epithet").textContent = d.epithet;
    document.getElementById("line").textContent = d.line;
    document.getElementById("last-log").textContent = state.log.length ? state.log[state.log.length - 1] : "";
    document.getElementById("act-discover").textContent = d.verb;
    document.getElementById("act-ascend").textContent = state.done ? "The year is complete" : d.climbWord;
    var hint = document.getElementById("hint");
    var named = state.director.hint && d.forms.find(function (f) { return f.id === state.director.hint; });
    if (named) {
      hint.hidden = false;
      hint.textContent = "The glass names a skin: " + named.label;
    } else {
      hint.hidden = true;
      hint.textContent = "";
    }
    if (d.id !== lastIndex) {
      lastIndex = d.id;
      var forms = document.getElementById("forms");
      forms.replaceChildren();
      d.forms.forEach(function (f) {
        var b = document.createElement("button");
        b.type = "button";
        b.dataset.form = f.id;
        b.textContent = f.label;
        b.setAttribute("aria-pressed", state.form === f.id ? "true" : "false");
        forms.appendChild(b);
      });
    } else {
      document.querySelectorAll("#forms button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.form === state.form ? "true" : "false");
      });
    }
    document.body.dataset.domain = d.id;
    document.body.dataset.index = String(state.index);
    document.body.dataset.done = state.done ? "true" : "false";
  }

  function commit(action) {
    var beforeForm = state.form;
    var beforeIndex = state.index;
    Core.step(state, action);
    if (state.form !== beforeForm || (action && action.type === "shift")) peel = 1;
    if (state.index !== beforeIndex || state.done) peel = 1;
    animUntil = performance.now() + (reduced ? 16 : 740);
    syncPlaque();
    voice(Core.domain(state));
  }

  function press(action) {
    var pushed = Buffer.push(buf, action);
    buf = pushed.buf;
    if (pushed.run) commit(pushed.run);
  }

  function stopNode(node) {
    if (!node) return;
    try { node.stop(); } catch (e) { /* already stopped */ }
  }

  function soundMuted() {
    var audio = window.PlanesboundAudio;
    return !!(audio && audio.isMuted && audio.isMuted());
  }

  function stopVoice() {
    stopNode(voice.heart);
    stopNode(voice.buzz);
    stopNode(voice.tone);
    voice.heart = null;
    voice.buzz = null;
    voice.tone = null;
  }

  function voice(domain) {
    try {
      voiceBody(domain);
    } catch (err) {
      window.__ascentErrors.push(String(err && err.message || err));
    }
  }

  function voiceBody(domain) {
    var slot = domain.sound;
    if (!window.AudioContext && !window.webkitAudioContext) return;
    if (!voice.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      voice.ctx = new AC();
      voice.master = voice.ctx.createGain();
      voice.master.connect(voice.ctx.destination);
      voice.heart = null;
    }
    var c = voice.ctx;
    if (c.state === "suspended") c.resume().catch(function () {});
    var silent = !Core.hearsSlot(soundMuted(), slot);
    voice.master.gain.setTargetAtTime(silent ? 0 : 0.9, c.currentTime, 0.05);
    stopVoice();
    if (silent) return;
    if (slot.kind === "heartbeat") {
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = "sine";
      osc.frequency.value = slot.freq;
      g.gain.value = slot.gain;
      osc.connect(g);
      g.connect(voice.master);
      osc.start();
      voice.heart = osc;
      var buzz = c.createOscillator();
      var bg = c.createGain();
      buzz.type = "triangle";
      buzz.frequency.value = 1800;
      bg.gain.value = 0.012;
      buzz.connect(bg);
      bg.connect(voice.master);
      buzz.start();
      voice.buzz = buzz;
      return;
    }
    var tone = c.createOscillator();
    var tg = c.createGain();
    tone.type = "sine";
    tone.frequency.value = slot.freq;
    tg.gain.setValueAtTime(0.0001, c.currentTime);
    tg.gain.exponentialRampToValueAtTime(Math.max(0.0002, slot.gain), c.currentTime + 0.03);
    tg.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.7);
    tone.connect(tg);
    tg.connect(voice.master);
    tone.start();
    tone.stop(c.currentTime + 0.75);
    voice.tone = tone;
  }

  document.getElementById("forms").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-form]");
    if (!b) return;
    press({ type: "shift", form: b.dataset.form });
  });
  document.getElementById("act-discover").addEventListener("click", function () {
    press({ type: "discover" });
  });
  document.getElementById("act-ascend").addEventListener("click", function () {
    press({ type: "ascend" });
  });
  document.getElementById("act-rest").addEventListener("click", function () {
    press({ type: "rest" });
  });
  function paintMute() {
    var btn = document.getElementById("act-mute");
    if (!btn) return;
    var muted = soundMuted();
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    btn.textContent = muted ? "Silent" : "Sound";
  }
  document.getElementById("act-mute").addEventListener("click", function () {
    var audio = window.PlanesboundAudio;
    if (audio && audio.toggleMute) audio.toggleMute();
    if (soundMuted()) {
      if (voice.ctx && voice.master) voice.master.gain.setTargetAtTime(0, voice.ctx.currentTime, 0.05);
      stopVoice();
    } else {
      voice(Core.domain(state));
    }
    paintMute();
  });
  paintMute();
  window.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    var handled = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") press({ type: "ascend" });
    else if (e.key === "r" || e.key === "R") press({ type: "rest" });
    else if (e.key === "e" || e.key === "E" || e.key === " ") press({ type: "discover" });
    else if (e.key === "m" || e.key === "M") {
      var muteBtn = document.getElementById("act-mute");
      if (muteBtn) muteBtn.click();
    } else if (e.key >= "1" && e.key <= "3") {
      var d = Core.domain(state);
      var form = d.forms[Number(e.key) - 1];
      if (form) press({ type: "shift", form: form.id });
      else handled = false;
    } else handled = false;
    if (handled) e.preventDefault();
  });

  function star(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(246, 184, 74, 0.85)";
    ctx.fillStyle = "rgba(246, 184, 74, 0.9)";
    ctx.lineWidth = Math.max(1, r * 0.06);
    for (var i = 0; i < 8; i += 1) {
      var a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
      var x = Math.cos(a) * r;
      var y = Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(Math.cos(a + 0.4) * r * 0.72, Math.sin(a + 0.4) * r * 0.72);
      ctx.lineTo(Math.cos(a - 0.4) * r * 0.72, Math.sin(a - 0.4) * r * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function clipWheel(cx, cy, rx, ry, draw) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    draw();
    ctx.restore();
  }


  var paints = {
    silence: function (cx, cy, r) {
      ctx.strokeStyle = "rgba(214, 234, 244, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.72);
      ctx.lineTo(cx, cy + r * 0.72);
      ctx.stroke();
    },
    flame: function (cx, cy, r, t) {
      for (var i = 0; i < 9; i += 1) {
        var a = -Math.PI / 2 + (i - 4) * 0.18;
        var x = cx + Math.sin(a) * r * 0.45;
        var y = cy + r * 0.15 + Math.cos(t * 2 + i) * 6;
        ctx.fillStyle = i % 2 ? "rgba(246, 184, 74, 0.85)" : "rgba(231, 135, 43, 0.9)";
        ctx.beginPath();
        ctx.moveTo(x, y + r * 0.28);
        ctx.quadraticCurveTo(x - 16, y, x, y - r * 0.34 - (i % 3) * 8);
        ctx.quadraticCurveTo(x + 16, y, x, y + r * 0.28);
        ctx.fill();
      }
    },
    deep: function (cx, cy, r, t) {
      ctx.strokeStyle = "rgba(214, 234, 244, 0.45)";
      ctx.lineWidth = 2;
      for (var i = 0; i < 6; i += 1) {
        ctx.beginPath();
        var y = cy - r * 0.45 + i * r * 0.16;
        for (var x = -r; x <= r; x += 8) {
          var yy = y + Math.sin(x * 0.04 + t * 1.4 + i) * 7;
          if (x === -r) ctx.moveTo(cx + x, yy);
          else ctx.lineTo(cx + x, yy);
        }
        ctx.stroke();
      }
      for (var b = 0; b < 7; b += 1) {
        var by = cy + r * 0.4 - ((t * 30 + b * 28) % (r * 1.2));
        ctx.fillStyle = "rgba(214, 234, 244, 0.35)";
        ctx.beginPath();
        ctx.arc(cx + Math.sin(b) * r * 0.4, by, 4 + (b % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    blue: function (cx, cy, r) {
      var speck = { x: cx, y: cy - r * 0.62 };
      ctx.strokeStyle = "rgba(245, 247, 246, 0.35)";
      ctx.lineWidth = 1;
      [-0.55, 0, 0.55].forEach(function (k) {
        ctx.beginPath();
        ctx.moveTo(cx + k * r * 0.8, cy + r * 0.55);
        ctx.lineTo(speck.x, speck.y);
        ctx.stroke();
      });
      ctx.fillStyle = "#f6b84a";
      ctx.beginPath();
      ctx.arc(speck.x, speck.y, 4, 0, Math.PI * 2);
      ctx.fill();
    },
    beast: function (cx, cy, r) {
      ctx.fillStyle = "rgba(217, 208, 190, 0.92)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.05, r * 0.42, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.34, cy - r * 0.08, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.18, cy - r * 0.02);
      ctx.lineTo(cx + r * 0.26, cy - r * 0.34);
      ctx.lineTo(cx + r * 0.14, cy - r * 0.2);
      ctx.lineTo(cx + r * 0.34, cy - r * 0.26);
      ctx.lineTo(cx + r * 0.42, cy - r * 0.02);
      ctx.fill();
      for (var i = 0; i < 4; i += 1) {
        ctx.fillRect(cx - r * 0.28 + i * r * 0.16, cy + r * 0.18, 6, r * 0.16);
      }
      for (var n = 0; n < 10; n += 1) {
        var a = Math.PI * 0.15 + (n / 9) * Math.PI * 0.7;
        var lamp = 2 + (n % 4);
        ctx.fillStyle = n === 8 ? "#f6b84a" : "rgba(231, 135, 43, 0.85)";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.42, lamp, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    void: function (cx, cy, r, t) {
      var g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, "rgba(0, 0, 0, 0.2)");
      g.addColorStop(1, "rgba(0, 0, 0, 0.82)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (var i = 0; i < 12; i += 1) {
        var p = ((t * 0.15 + i / 12) % 1);
        var rr = r * (1 - p);
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = "#d6eaf4";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(i) * rr, cy + Math.sin(i * 1.7) * rr * 0.55, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    },
    dragon: function (cx, cy, r, t) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 7.2);
      ctx.strokeStyle = "rgba(246, 184, 74, " + (0.35 + pulse * 0.5) + ")";
      ctx.lineWidth = 2;
      for (var i = -3; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(i) * r * 0.12 + r * 0.18, r * (0.55 + pulse * 0.04), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(231, 80, 40, " + (0.45 + pulse * 0.5) + ")";
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.08 + pulse * 0.03), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(245, 247, 246, 0.8)";
      for (var k = 0; k < 16; k += 1) {
        var a = (k / 16) * Math.PI * 2;
        ctx.fillRect(cx + Math.cos(a) * r * 0.7 - 1, cy + Math.sin(a) * r * 0.38 - 3, 2, 6 + (k % 3));
      }
    },
    freeze: function (cx, cy, r, t) {
      ctx.strokeStyle = "rgba(214, 234, 244, 0.8)";
      ctx.lineWidth = 1.5;
      var pts = 7;
      ctx.beginPath();
      for (var i = 0; i < pts; i += 1) {
        var a = (i / pts) * Math.PI * 2 - 0.4;
        var rad = r * (0.35 + (i % 2) * 0.22);
        var x = cx + Math.cos(a) * rad;
        var y = cy + Math.sin(a) * rad * 0.6;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = "rgba(246, 184, 74, 0.8)";
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.5, cy + r * 0.1);
      ctx.lineTo(cx + r * 0.15 + Math.sin(t) * 4, cy - r * 0.05);
      ctx.stroke();
    },
    facet: function (cx, cy, r) {
      ctx.beginPath();
      for (var i = 0; i < 8; i += 1) {
        var a = (i / 8) * Math.PI * 2 - Math.PI / 8;
        var rad = i % 2 ? r * 0.46 : r * 0.28;
        var x = cx + Math.cos(a) * rad;
        var y = cy + Math.sin(a) * rad * 0.72;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(217, 208, 190, 0.28)";
      ctx.strokeStyle = "rgba(246, 184, 74, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f6b84a";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    },
    pilots: function (cx, cy, r, t) {
      for (var i = 0; i < 18; i += 1) {
        var col = i % 6;
        var row = Math.floor(i / 6);
        ctx.fillStyle = "rgba(245, 247, 246, 0.75)";
        ctx.beginPath();
        ctx.arc(cx - r * 0.28 + col * r * 0.11, cy - r * 0.12 + row * r * 0.14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      var lag = Math.sin(t) * 10;
      ctx.fillStyle = "rgba(231, 135, 43, 0.9)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.05 + lag, cy + r * 0.22, r * 0.16, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    overgrowth: function (cx, cy, r, t) {
      ctx.strokeStyle = "rgba(246, 184, 74, 0.85)";
      ctx.lineWidth = 2;
      for (var i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx - r + i * 8, cy + r * 0.2);
        ctx.quadraticCurveTo(cx, cy - r * (0.1 + i * 0.08), cx + r * 0.4, cy - r * 0.05 + Math.sin(t + i) * 4);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff4d2";
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.05, 7, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
    },
    fog: function (cx, cy, r) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(245, 247, 246, 0.9)";
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy + r * 0.05, r * 0.28, Math.PI, 0);
      ctx.stroke();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = "rgba(214, 234, 244, 0.45)";
      ctx.beginPath();
      ctx.arc(cx + r * 0.32, cy + r * 0.12, r * 0.2, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "rgba(183, 196, 214, 0.18)";
      for (var i = 0; i < 4; i += 1) {
        ctx.fillRect(cx - r, cy - r * 0.3 + i * r * 0.18, r * 2, 8);
      }
    },
    crown: function (cx, cy, r) {
      Core.DOMAINS.forEach(function (d, i) {
        if (i > 11) return;
        ctx.strokeStyle = d.accent;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * (0.18 + i * 0.055), r * (0.1 + i * 0.03), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
      ctx.strokeStyle = "#f6b84a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.7);
      ctx.lineTo(cx, cy + r * 0.7);
      ctx.stroke();
    },
  };

  function drawWheel(d, cx, cy, rx, ry, alpha, t, pulse) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    var g = ctx.createRadialGradient(cx, cy - ry * 0.3, ry * 0.1, cx, cy, rx);
    g.addColorStop(0, "rgba(245, 247, 246, 0.16)");
    g.addColorStop(0.45, hexAlpha(d.glass, 0.18));
    g.addColorStop(1, hexAlpha(d.fog, 0.55));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hexAlpha(d.accent, 0.85);
    ctx.stroke();
    clipWheel(cx, cy, rx * 0.96, ry * 0.96, function () {
      if (paints[d.id]) paints[d.id](cx, cy, rx, t, pulse);
    });
    ctx.restore();
  }

  function hexAlpha(hex, a) {
    var h = hex.replace("#", "");
    if (h.length !== 6) return "rgba(214,234,244," + a + ")";
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  function frame(now) {
    if (animUntil && now >= animUntil && buf.busy) {
      animUntil = 0;
      var rel = Buffer.release(buf);
      buf = rel.buf;
      if (rel.run) press(rel.run);
    }
    var w = innerWidth;
    var h = innerHeight;
    var t = (now - t0) / 1000;
    var d = Core.domain(state);
    var pulse = d.id === "dragon" ? 0.5 + 0.5 * Math.sin(t * 7.2) : 0;
    shown += (state.index - shown) * (reduced ? 1 : 0.08);
    if (peel > 0) peel = Math.max(0, peel - (reduced ? 1 : 0.02));

    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#05060a");
    sky.addColorStop(0.55, d.fog);
    sky.addColorStop(1, "#07080c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (var s = 0; s < 40; s += 1) {
      var sx = (s * 97) % w;
      var sy = (s * 53) % (h * 0.7);
      ctx.globalAlpha = 0.15 + (s % 5) * 0.08;
      ctx.fillRect(sx, sy, s % 7 === 0 ? 2 : 1, s % 7 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    var cx = w * 0.5;
    var baseY = h * 0.4;
    ctx.strokeStyle = "rgba(214, 234, 244, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.22, h * 0.08);
    ctx.lineTo(cx - w * 0.34, baseY + 40);
    ctx.moveTo(cx + w * 0.22, h * 0.08);
    ctx.lineTo(cx + w * 0.34, baseY + 40);
    ctx.stroke();

    for (var i = Core.DOMAINS.length - 1; i >= 0; i -= 1) {
      var rel = i - shown;
      if (Math.abs(rel) > 4.2) continue;
      var y = baseY - rel * Math.min(78, h * 0.09);
      var depth = 1 / (1 + Math.abs(rel) * 0.45);
      var rx = Math.min(w, h) * 0.34 * depth * (i === state.index && d.id === "dragon" ? 1 + pulse * 0.03 : 1);
      var ry = rx * 0.42;
      var alpha = rel === 0 ? 1 : Math.max(0.08, 0.42 - Math.abs(rel) * 0.06);
      if (y < -40 || y > h + 40) continue;
      drawWheel(Core.DOMAINS[i], cx, y, rx, ry, alpha, t, pulse);
      if (rel === 0) {
        ctx.fillStyle = "rgba(231, 220, 198, 0.92)";
        ctx.font = "600 22px Palatino, Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(Core.DOMAINS[i].name, cx, y - ry - 16);
        star(cx, y, Math.max(10, rx * 0.08));
        var wispR = 10 + peel * 18 + (d.id === "dragon" ? pulse * 4 : 0);
        var glow = ctx.createRadialGradient(cx, y, 2, cx, y, wispR * 3);
        glow.addColorStop(0, hexAlpha(d.core, 0.95));
        glow.addColorStop(1, hexAlpha(d.core, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, y, wispR * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.core;
        ctx.beginPath();
        ctx.arc(cx, y, 7, 0, Math.PI * 2);
        ctx.fill();
        if (peel > 0) {
          ctx.strokeStyle = hexAlpha(d.accent, peel);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, y, wispR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    if (d.id === "dragon") {
      ctx.fillStyle = "rgba(120, 16, 16, " + (0.08 + pulse * 0.1) + ")";
      ctx.fillRect(0, 0, w, h);
    }
    if (d.id === "silence") {
      ctx.fillStyle = "rgba(7, 8, 12, 0.18)";
      ctx.fillRect(0, 0, w, h);
    }

    if (!bootMarked) {
      bootMarked = true;
      document.documentElement.dataset.bootMs = String(Math.round(now - (window.__ascentBoot || now)));
      document.documentElement.dataset.ready = "true";
    }
    frames += 1;
    var span = now - fpsWindow;
    if (span >= 500) {
      if (span <= 1500 && frames >= 8) {
        fps = Math.round((frames * 1000) / span);
        document.documentElement.dataset.fps = String(fps);
        document.getElementById("ascent-telemetry").textContent =
          "boot " + document.documentElement.dataset.bootMs + " ms · " + fps + " fps · era 47600";
      }
      frames = 0;
      fpsWindow = now;
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  resize();
  syncPlaque();
  document.documentElement.dataset.domain = Core.domain(state).id;
  window.PlanesboundWaferView = {
    state: state,
    press: press,
    guide: function () { return Core.guide(state); },
  };
  if (params.get("tour") === "1") {
    setInterval(function () {
      if (!state.done) press(Core.guide(state));
    }, 1100);
  }
  requestAnimationFrame(frame);
})();
