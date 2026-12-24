"use strict";

/**
 * Blitz calendar astrolabe: a brass and astral wheel of 13 months × 28 days,
 * with the reset day and the leap day hung outside the ring, and Blitz riding today.
 * Shared by the loading screen, the reckoning page, and the wafer stack.
 */
(function () {
  var Cal = (typeof globalThis !== "undefined" ? globalThis : window).PlanesboundBlitzCalendar;
  if (!Cal) return;

  var WISP_SRC = "art/blitz/blitz-wisp.jpg";
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"];
  var COLOR = {
    brass: "#c5a059",
    brassDeep: "#7a5c2a",
    brassBright: "#e8c878",
    ivory: "#f2e6c9",
    astral: "#7eb0c8",
    frost: "#9ec4e8",
    cobalt: "rgba(40,64,110,",
  };
  var SERIF = "Cinzel, 'Times New Roman', serif";
  var BODY = "'Source Serif 4', Georgia, serif";

  var LEAP_AFTER = Cal.toGameDate({ year: 2027, month: 2, day: 28 }).dayOfYear;
  var BIRTHDAY = Cal.ANCHORS[0];
  var BIRTHDAY_INDEX = (BIRTHDAY.game.month - 1) * Cal.DAYS_PER_MONTH + BIRTHDAY.game.day;

  var wisp = { img: null, sprite: null, ready: false };

  /** The painted wisp sits on black; brightness becomes alpha so it reads on any ground. */
  function keyBlack(img) {
    try {
      var c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      var g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      var data = g.getImageData(0, 0, c.width, c.height);
      var px = data.data;
      for (var i = 0; i < px.length; i += 4) {
        var a = Math.max(px[i], px[i + 1], px[i + 2]);
        if (a < 10) {
          px[i + 3] = 0;
          continue;
        }
        var k = 255 / a;
        px[i] = Math.min(255, px[i] * k);
        px[i + 1] = Math.min(255, px[i + 1] * k);
        px[i + 2] = Math.min(255, px[i + 2] * k);
        px[i + 3] = a;
      }
      g.putImageData(data, 0, 0);
      return c;
    } catch (err) {
      return null;
    }
  }

  function loadWisp(src) {
    if (wisp.img) return wisp.img;
    var img = new Image();
    img.decoding = "async";
    img.onload = function () {
      wisp.sprite = keyBlack(img);
      wisp.ready = true;
    };
    img.src = src || WISP_SRC;
    wisp.img = img;
    return img;
  }

  function angleAt(fraction) {
    return -Math.PI / 2 + fraction * Math.PI * 2;
  }

  function point(o, fraction, radius) {
    var a = angleAt(fraction);
    return { x: o.cx + Math.cos(a) * radius, y: o.cy + Math.sin(a) * radius * o.tilt, a: a };
  }

  function ellipse(ctx, o, radius) {
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, Math.max(0.5, radius), Math.max(0.5, radius * o.tilt), 0, 0, Math.PI * 2);
  }

  function ease(x) {
    var k = Math.max(0, Math.min(1, x));
    return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  }

  /** Painted Blitz wisp, composited additively so its black ground falls away. */
  function drawWisp(ctx, x, y, size, alpha, t) {
    var s = Math.max(6, size);
    var flicker = 1 + 0.035 * Math.sin((t || 0) * 2.1) + 0.02 * Math.sin((t || 0) * 5.3);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    var glow = ctx.createRadialGradient(x, y, 0, x, y, s * 0.62);
    glow.addColorStop(0, "rgba(255,240,200,0.42)");
    glow.addColorStop(0.4, "rgba(197,160,89,0.16)");
    glow.addColorStop(1, "rgba(126,176,200,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.62, 0, Math.PI * 2);
    ctx.fill();
    if (wisp.ready && wisp.img) {
      var d = s * flicker;
      if (wisp.sprite) ctx.drawImage(wisp.sprite, x - d / 2, y - d * 0.54, d, d);
      else {
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(wisp.img, x - d / 2, y - d * 0.54, d, d);
      }
    } else {
      ctx.globalCompositeOperation = "lighter";
      var core = ctx.createRadialGradient(x, y, 0, x, y, s * 0.3);
      core.addColorStop(0, "rgba(255,250,232,0.95)");
      core.addColorStop(0.45, "rgba(232,200,120,0.6)");
      core.addColorStop(1, "rgba(126,176,200,0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function arcText(ctx, text, o, radius, mid) {
    var widths = [];
    var total = 0;
    for (var i = 0; i < text.length; i += 1) {
      var cw = ctx.measureText(text[i]).width;
      widths.push(cw);
      total += cw;
    }
    var span = total / radius;
    var bottom = Math.sin(mid) > 0.08;
    var cum = 0;
    for (var j = 0; j < text.length; j += 1) {
      var offset = (cum + widths[j] / 2) / radius;
      var a = bottom ? mid + span / 2 - offset : mid - span / 2 + offset;
      ctx.save();
      ctx.translate(o.cx + Math.cos(a) * radius, o.cy + Math.sin(a) * radius);
      ctx.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(text[j], 0, 0);
      ctx.restore();
      cum += widths[j];
    }
  }

  function sparkle(ctx, x, y, r, color) {
    ctx.beginPath();
    for (var i = 0; i < 8; i += 1) {
      var a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      var rr = i % 2 === 0 ? r : r * 0.32;
      var px = x + Math.cos(a) * rr;
      var py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function crest(ctx, x, y, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x - r * 0.42, y + r * 0.18, r * 0.42, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.42, y + r * 0.18, r * 0.42, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function outlined(ctx, o, text, x, y) {
    var tw = ctx.measureText(text).width;
    var left = ctx.textAlign === "center" ? x - tw / 2 : ctx.textAlign === "right" ? x - tw : x;
    var shift = 0;
    if (left < 6) shift = 6 - left;
    else if (o.viewW && left + tw > o.viewW - 6) shift = o.viewW - 6 - (left + tw);
    ctx.strokeText(text, x + shift, y);
    ctx.fillText(text, x + shift, y);
  }

  function medallion(ctx, o, x, y, r, title, sub, lit) {
    var g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, lit ? "#fff1c8" : "#e8c878");
    g.addColorStop(0.55, lit ? "#d9b066" : COLOR.brass);
    g.addColorStop(1, COLOR.brassDeep);
    ctx.save();
    ctx.shadowColor = lit ? "rgba(255,226,150,0.85)" : "rgba(197,160,89,0.45)";
    ctx.shadowBlur = r * (lit ? 1.6 : 0.8);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(20,14,8,0.65)";
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (!o.labels || o.labels === "none") return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(242,230,201,0.95)";
    ctx.strokeStyle = "rgba(8,6,12,0.75)";
    ctx.lineWidth = 3;
    ctx.font = "600 " + Math.round(o.font * 0.95) + "px " + SERIF;
    outlined(ctx, o, title, x, y - r - o.font * 0.55);
    ctx.font = "italic " + Math.round(o.font * 0.82) + "px " + BODY;
    ctx.fillStyle = "rgba(158,196,232,0.92)";
    outlined(ctx, o, sub, x, y + r + o.font * 1.05);
    ctx.restore();
  }

  /**
   * opts: cx, cy, r, t, gameDate, walk (0..1 sweep toward today), tilt (1 = face on),
   * labels ("arc" | "upright" | "none"), alpha, wispSize, centerText, reduced.
   */
  function drawAstrolabe(ctx, opts) {
    var o = Object.assign(
      { t: 0, walk: 1, tilt: 1, labels: "arc", alpha: 1, centerText: false, reduced: false },
      opts
    );
    o.font = Math.max(9, Math.min(22, o.r * 0.05));
    var gd = o.gameDate || Cal.toGameDate(new Date());
    var onMonths = gd.kind === "month";
    var todayIndex = onMonths ? gd.dayOfYear : 0;
    var walk = ease(o.walk);
    var targetF = onMonths
      ? (todayIndex - 0.5) / Cal.MONTH_DAYS
      : gd.kind === "leap"
        ? LEAP_AFTER / Cal.MONTH_DAYS
        : 1;
    var markerF = targetF * walk;
    o.viewW = o.viewW || ctx.canvas.clientWidth || ctx.canvas.width;
    var t = o.reduced ? 0 : o.t;
    var r = o.r;
    var band = r * 0.15;

    ctx.save();
    ctx.globalAlpha = o.alpha;

    // Astral disc and faint inner rete
    var disc = ctx.createRadialGradient(o.cx, o.cy, r * 0.05, o.cx, o.cy, r * 0.86);
    disc.addColorStop(0, "rgba(232,200,120,0.10)");
    disc.addColorStop(0.35, COLOR.cobalt + "0.16)");
    disc.addColorStop(0.85, COLOR.cobalt + "0.10)");
    disc.addColorStop(1, "rgba(8,6,12,0)");
    ctx.fillStyle = disc;
    ellipse(ctx, o, r * 0.86);
    ctx.fill();

    ctx.save();
    ctx.translate(o.cx, o.cy);
    ctx.scale(1, o.tilt);
    ctx.rotate(t * 0.012);
    ctx.strokeStyle = "rgba(126,176,200,0.18)";
    ctx.lineWidth = 1;
    for (var k = 0; k < 13; k += 1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.58, r * 0.2, (k / 13) * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Week notches: 13 months × 4 weeks = 52
    for (var wk = 0; wk < 52; wk += 1) {
      var wf = (wk + 0.5) / 52;
      var wp = point(o, wf, r * 0.7);
      var litWeek = onMonths && Math.floor((todayIndex - 1) / 7) === wk;
      ctx.fillStyle = litWeek ? "rgba(255,226,150,0.95)" : "rgba(197,160,89,0.42)";
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, litWeek ? r * 0.011 : r * 0.006, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(197,160,89,0.3)";
    ctx.lineWidth = 1;
    ellipse(ctx, o, r * 0.74);
    ctx.stroke();
    ellipse(ctx, o, r * 0.66);
    ctx.stroke();

    // Roman month numerals inside the band
    if (o.labels !== "none") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 " + Math.round(o.font * 0.78) + "px " + SERIF;
      for (var n = 0; n < 13; n += 1) {
        var np = point(o, (n + 0.5) / 13, r * 0.79);
        var current = onMonths && gd.month === n + 1;
        ctx.fillStyle = current ? COLOR.brassBright : "rgba(197,160,89,0.62)";
        ctx.fillText(ROMAN[n], np.x, np.y);
      }
      ctx.restore();
    }

    // Brass band
    ctx.save();
    ctx.lineWidth = band;
    var bandGrad = ctx.createLinearGradient(o.cx - r, o.cy - r, o.cx + r, o.cy + r);
    bandGrad.addColorStop(0, "rgba(58,40,18,0.92)");
    bandGrad.addColorStop(0.5, "rgba(34,24,12,0.92)");
    bandGrad.addColorStop(1, "rgba(58,40,18,0.92)");
    ctx.strokeStyle = bandGrad;
    ellipse(ctx, o, r * 0.925);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = COLOR.brass;
    ctx.lineWidth = Math.max(1.2, r * 0.008);
    ellipse(ctx, o, r);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.005);
    ctx.strokeStyle = "rgba(232,200,120,0.75)";
    ellipse(ctx, o, r * 0.85);
    ctx.stroke();

    // Day ticks: 364 days, week marks every 7, brass spokes at each month seam
    var dayWidth = Math.max(0.6, r * 0.0025);
    var weekWidth = dayWidth;
    var monthWidth = Math.max(1.4, r * 0.007);
    ctx.strokeStyle = "rgba(197,160,89,0.55)";
    ctx.lineWidth = dayWidth;
    ctx.beginPath();
    for (var d = 0; d < Cal.MONTH_DAYS; d += 1) {
      var inMonth = d % Cal.DAYS_PER_MONTH;
      if (inMonth === 0 || inMonth % 7 === 0) continue;
      var f = d / Cal.MONTH_DAYS;
      var outer = point(o, f, r * 0.995);
      var inner = point(o, f, r * 0.995 - r * 0.026);
      ctx.moveTo(outer.x, outer.y);
      ctx.lineTo(inner.x, inner.y);
    }
    ctx.stroke();
    ctx.lineWidth = weekWidth;
    ctx.beginPath();
    for (var wday = 0; wday < Cal.MONTH_DAYS; wday += 1) {
      if (wday % Cal.DAYS_PER_MONTH === 0 || wday % 7 !== 0) continue;
      var wf = wday / Cal.MONTH_DAYS;
      var wo = point(o, wf, r * 0.995);
      var wi = point(o, wf, r * 0.995 - r * 0.05);
      ctx.moveTo(wo.x, wo.y);
      ctx.lineTo(wi.x, wi.y);
    }
    ctx.stroke();
    ctx.strokeStyle = COLOR.brassBright;
    ctx.lineWidth = monthWidth;
    ctx.beginPath();
    for (var monthTick = 0; monthTick < Cal.MONTH_DAYS; monthTick += Cal.DAYS_PER_MONTH) {
      var mf = monthTick / Cal.MONTH_DAYS;
      var mo = point(o, mf, r * 0.995);
      var mi = point(o, mf, r * 0.995 - band);
      ctx.moveTo(mo.x, mo.y);
      ctx.lineTo(mi.x, mi.y);
    }
    ctx.stroke();

    // Days already walked glow along the band
    if (markerF > 0) {
      ctx.save();
      ctx.translate(o.cx, o.cy);
      ctx.scale(1, o.tilt);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.995, angleAt(0), angleAt(markerF));
      ctx.strokeStyle = "rgba(232,200,120,0.55)";
      ctx.lineWidth = Math.max(2, r * 0.012);
      ctx.shadowColor = "rgba(255,220,140,0.8)";
      ctx.shadowBlur = r * 0.04;
      ctx.stroke();
      ctx.restore();
    }

    // Today tick
    if (onMonths && walk > 0.98) {
      var tf = (todayIndex - 0.5) / Cal.MONTH_DAYS;
      var to = point(o, tf, r * 1.0);
      var ti = point(o, tf, r * 0.85);
      ctx.save();
      ctx.shadowColor = "rgba(255,226,150,0.95)";
      ctx.shadowBlur = r * 0.05;
      ctx.strokeStyle = "#fff1c8";
      ctx.lineWidth = Math.max(2, r * 0.011);
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(ti.x, ti.y);
      ctx.stroke();
      ctx.restore();
    }

    // Month names on the band
    if (o.labels !== "none") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 " + Math.round(o.font * 0.9) + "px " + SERIF;
      for (var m = 0; m < 13; m += 1) {
        var midF = (m + 0.5) / 13;
        var name = Cal.MONTHS[m].toUpperCase();
        var isCurrent = onMonths && gd.month === m + 1;
        ctx.fillStyle = m === 0 || isCurrent ? COLOR.brassBright : "rgba(242,230,201,0.82)";
        if (o.labels === "arc" && o.tilt === 1) {
          arcText(ctx, name, o, r * 0.925, angleAt(midF));
        } else {
          var lp = point(o, midF, r * 0.925);
          ctx.fillText(name, lp.x, lp.y);
        }
      }
      ctx.restore();
    }

    // Slow outer filigree, the only part of the wheel that turns
    ctx.save();
    ctx.translate(o.cx, o.cy);
    ctx.scale(1, o.tilt);
    ctx.setLineDash([r * 0.012, r * 0.022]);
    ctx.lineDashOffset = -t * r * 0.01;
    ctx.strokeStyle = "rgba(197,160,89,0.45)";
    ctx.lineWidth = Math.max(1, r * 0.006);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.045, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(126,176,200,0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.075, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Seam keystone above Umactilis
    var seam = point(o, 0, r * 1.0);
    ctx.save();
    ctx.translate(seam.x, seam.y);
    ctx.fillStyle = COLOR.brassBright;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.035);
    ctx.lineTo(r * 0.02, 0);
    ctx.lineTo(0, r * 0.03);
    ctx.lineTo(-r * 0.02, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outside the months: the reset day at the year seam, the leap day after February 19
    var resetLit = gd.kind === "reset";
    var leapLit = gd.kind === "leap";
    var resetAt = point(o, 0, r * 1.2);
    var leapF = LEAP_AFTER / Cal.MONTH_DAYS;
    var leapAt = point(o, leapF, r * 1.18);
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "rgba(197,160,89,0.6)";
    ctx.lineWidth = 1;
    var rs = point(o, 0, r * 1.08);
    ctx.beginPath();
    ctx.moveTo(rs.x, rs.y);
    ctx.lineTo(resetAt.x, resetAt.y);
    ctx.stroke();
    var ls = point(o, leapF, r * 1.08);
    ctx.strokeStyle = "rgba(158,196,232,0.6)";
    ctx.beginPath();
    ctx.moveTo(ls.x, ls.y);
    ctx.lineTo(leapAt.x, leapAt.y);
    ctx.stroke();
    ctx.restore();
    medallion(ctx, o, resetAt.x, resetAt.y, r * 0.045, "YEAR DAY", "outside the months", resetLit);
    ctx.save();
    var lr = r * 0.034;
    ctx.translate(leapAt.x, leapAt.y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = leapLit ? "rgba(214,234,244,0.95)" : "rgba(158,196,232,0.55)";
    ctx.shadowBlur = lr * (leapLit ? 2 : 1);
    var lg = ctx.createLinearGradient(-lr, -lr, lr, lr);
    lg.addColorStop(0, "#eaf6ff");
    lg.addColorStop(0.5, "#9ec4e8");
    lg.addColorStop(1, "#3c6488");
    ctx.fillStyle = lg;
    ctx.fillRect(-lr, -lr, lr * 2, lr * 2);
    ctx.strokeStyle = COLOR.brass;
    ctx.lineWidth = Math.max(1, lr * 0.14);
    ctx.strokeRect(-lr, -lr, lr * 2, lr * 2);
    ctx.restore();
    if (o.labels !== "none") {
      ctx.save();
      ctx.textAlign = leapAt.x < o.cx ? "right" : "left";
      var lx = leapAt.x + (leapAt.x < o.cx ? -lr * 2.2 : lr * 2.2);
      ctx.fillStyle = "rgba(214,234,244,0.95)";
      ctx.strokeStyle = "rgba(8,6,12,0.75)";
      ctx.lineWidth = 3;
      ctx.font = "600 " + Math.round(o.font * 0.9) + "px " + SERIF;
      outlined(ctx, o, "LEAP DAY", lx, leapAt.y - o.font * 0.15);
      ctx.font = "italic " + Math.round(o.font * 0.78) + "px " + BODY;
      ctx.fillStyle = "rgba(158,196,232,0.92)";
      outlined(ctx, o, "outside the months", lx, leapAt.y + o.font * 0.95);
      ctx.restore();
    }

    // Anchor: Alex's birthday rides August 4 every year
    var bf = (BIRTHDAY_INDEX - 0.5) / Cal.MONTH_DAYS;
    var bp = point(o, bf, r * 1.11);
    ctx.save();
    ctx.shadowColor = "rgba(255,226,150,0.9)";
    ctx.shadowBlur = r * 0.03;
    sparkle(ctx, bp.x, bp.y, r * 0.03, "#ffe9b0");
    ctx.restore();
    if (o.labels !== "none") {
      ctx.save();
      ctx.textAlign = "left";
      ctx.font = "600 " + Math.round(o.font * 0.82) + "px " + SERIF;
      ctx.fillStyle = "rgba(255,233,176,0.95)";
      ctx.strokeStyle = "rgba(8,6,12,0.75)";
      ctx.lineWidth = 3;
      outlined(ctx, o, "ALEX \u00b7 AUGUST 4", bp.x + r * 0.045, bp.y + o.font * 0.3);
      ctx.restore();
    }

    // Alidade: the brass rule sweeping to today
    var ruleA = angleAt(markerF);
    var tip = point(o, markerF, r * 0.84);
    var tail = point(o, markerF + 0.5, r * 0.3);
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(20,14,8,0.7)";
    ctx.lineWidth = Math.max(3, r * 0.022);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    var ruleGrad = ctx.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
    ruleGrad.addColorStop(0, COLOR.brassDeep);
    ruleGrad.addColorStop(0.5, COLOR.brass);
    ruleGrad.addColorStop(1, COLOR.brassBright);
    ctx.strokeStyle = ruleGrad;
    ctx.lineWidth = Math.max(1.6, r * 0.011);
    ctx.stroke();
    ctx.fillStyle = COLOR.brassBright;
    ctx.beginPath();
    var px = Math.cos(ruleA + Math.PI / 2) * r * 0.018;
    var py = Math.sin(ruleA + Math.PI / 2) * r * 0.018 * o.tilt;
    var fwd = point(o, markerF, r * 0.875);
    ctx.moveTo(fwd.x, fwd.y);
    ctx.lineTo(tip.x + px, tip.y + py);
    ctx.lineTo(tip.x - px, tip.y - py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Hub with the Grokbot crest
    var hubR = r * 0.085;
    var hub = ctx.createRadialGradient(o.cx - hubR * 0.3, o.cy - hubR * 0.3, 0, o.cx, o.cy, hubR);
    hub.addColorStop(0, "#f6dc9c");
    hub.addColorStop(0.6, COLOR.brass);
    hub.addColorStop(1, "#4a3418");
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, hubR, hubR * o.tilt, 0, 0, Math.PI * 2);
    ctx.fill();
    crest(ctx, o.cx, o.cy - hubR * 0.1, hubR * 0.5, "rgba(30,20,8,0.85)");

    if (o.centerText && onMonths) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = COLOR.ivory;
      ctx.font = "700 " + Math.round(r * 0.11) + "px " + SERIF;
      ctx.fillText(gd.monthName.toUpperCase(), o.cx, o.cy - r * 0.2);
      ctx.font = "600 " + Math.round(r * 0.16) + "px " + SERIF;
      ctx.fillStyle = COLOR.brassBright;
      ctx.fillText(String(gd.day), o.cx, o.cy + r * 0.34);
      ctx.font = "italic " + Math.round(r * 0.05) + "px " + BODY;
      ctx.fillStyle = COLOR.frost;
      ctx.fillText("year " + gd.year, o.cx, o.cy + r * 0.44);
      ctx.restore();
    } else if (o.centerText) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = COLOR.ivory;
      ctx.font = "700 " + Math.round(r * 0.09) + "px " + SERIF;
      ctx.fillText(gd.kind === "leap" ? "LEAP DAY" : "YEAR DAY", o.cx, o.cy - r * 0.08);
      ctx.font = "italic " + Math.round(r * 0.05) + "px " + BODY;
      ctx.fillStyle = COLOR.frost;
      ctx.fillText("year " + gd.year, o.cx, o.cy + r * 0.18);
      ctx.restore();
    }

    // Blitz rides the rim at today, or sits on the outside medallion
    var bob = o.reduced ? 0 : Math.sin(o.t * 0.9) * r * 0.012;
    var wispSize = o.wispSize || r * 0.26;
    var wispAt;
    if (!onMonths) {
      var seat = gd.kind === "reset" ? resetAt : leapAt;
      var aside = gd.kind === "reset" ? r * 0.3 : r * 0.16;
      wispAt = {
        x: seat.x - Math.sin(seat.a) * aside,
        y: seat.y + Math.cos(seat.a) * aside * o.tilt + (gd.kind === "reset" ? r * 0.06 : 0),
      };
    } else {
      wispAt = point(o, markerF, r * 1.16);
      var rim = point(o, markerF, r * 1.005);
      ctx.save();
      ctx.strokeStyle = "rgba(255,226,150,0.7)";
      ctx.lineWidth = Math.max(1, r * 0.004);
      ctx.beginPath();
      ctx.moveTo(rim.x, rim.y);
      ctx.lineTo(wispAt.x, wispAt.y);
      ctx.stroke();
      ctx.restore();
    }
    if (onMonths && !o.reduced && walk < 1) {
      for (var s = 1; s <= 6; s += 1) {
        var sf = Math.max(0, markerF - s * 0.006);
        var sp = point(o, sf, r * 1.0);
        ctx.fillStyle = "rgba(255,236,190," + (0.5 - s * 0.07) + ")";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r * 0.008 * (1 - s * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawWisp(ctx, wispAt.x, wispAt.y - wispSize * 0.12 + bob, wispSize, 1, o.t);

    ctx.restore();
    return { wisp: wispAt, markerFraction: markerF };
  }

  var api = {
    WISP_SRC: WISP_SRC,
    loadWisp: loadWisp,
    wispReady: function () {
      return wisp.ready;
    },
    drawWisp: drawWisp,
    drawAstrolabe: drawAstrolabe,
    crest: crest,
  };
  (typeof globalThis !== "undefined" ? globalThis : window).PlanesboundBlitzArt = api;
})();
