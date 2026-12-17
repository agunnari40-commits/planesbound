/* Signature sound slots. A later pass can replace each slot with a recording.
 * The cross is silence. Vyrn is a heartbeat felt more than heard.
 * Heartbeat and reveals duck the bed. A UI tick does not.
 */
(function (root) {
  "use strict";

  const SLOTS = {
    silence: { kind: "silence" },
    "muffled-heart": { kind: "tone", freq: 92, type: "sine", gain: 0.03, dur: 1.4 },
    growth: { kind: "noise", gain: 0.015, dur: 0.5 },
    quill: { kind: "tick", freq: 1400, gain: 0.02, dur: 0.04, every: 0.18 },
    "held-note": { kind: "tone", freq: 220, type: "triangle", gain: 0.025, dur: 8 },
    "all-noise": { kind: "noise", gain: 0.02, dur: 0.8 },
    "delayed-voice": { kind: "tone", freq: 330, type: "sine", gain: 0.02, dur: 0.6, delay: 0.35 },
    tick: { kind: "tick", freq: 180, gain: 0.03, dur: 0.03, every: 0.5 },
    "choir-whisper": { kind: "tone", freq: 520, type: "sine", gain: 0.012, dur: 1.2 },
    "music-box": { kind: "box", notes: [659, 622, 587, 698], gain: 0.02 },
    "rain-glass": { kind: "noise", gain: 0.012, dur: 0.9 },
    "bone-dry": { kind: "tick", freq: 640, gain: 0.02, dur: 0.05, every: 0.7 },
    heartbeat: { kind: "heart", freq: 48, gain: 0.08 },
    womb: { kind: "tone", freq: 70, type: "sine", gain: 0.015, dur: 1.6 },
  };

  function createAudio() {
    let ctx = null;
    let master = null;
    let bed = null;
    let timer = 0;
    let slotId = "silence";
    let heart = null;
    let heartFrame = null;

    function ac() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }

    function duck(priority) {
      const fn = root.PlanesboundAudio && root.PlanesboundAudio.duckedBed;
      return typeof fn === "function" ? fn(0.04, priority) : priority === 0 ? 0.012 : 0.03;
    }

    function envGain(priority) {
      if (!master || !ctx) return;
      const t = ctx.currentTime;
      const target = slotId === "silence" ? 0.0001 : duck(priority);
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(slotId === "silence" ? 0.0001 : 0.9, t, 0.05);
      if (bed) {
        bed.gain.cancelScheduledValues(t);
        bed.gain.setTargetAtTime(target, t, 0.04);
      }
    }

    function tone(freq, type, gain, dur, delay) {
      const c = ac();
      if (!c || slotId === "silence" || gameMuted()) return;
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }

    function noise(gain, dur) {
      const c = ac();
      if (!c || slotId === "silence" || gameMuted()) return;
      const n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = slotId === "growth" ? 400 : 1800;
      g.gain.value = gain;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start();
    }

    function gameMuted() {
      const audio = root.PlanesboundAudio;
      return !!(audio && typeof audio.isMuted === "function" && audio.isMuted());
    }

    function stopHeart() {
      if (heart) {
        clearInterval(heart);
        heart = null;
      }
      if (heartFrame) {
        cancelAnimationFrame(heartFrame);
        heartFrame = null;
      }
    }

    function playSpec(spec) {
      if (!spec || gameMuted() || slotId === "silence") return;
      if (spec.kind === "tone") tone(spec.freq, spec.type, spec.gain, spec.dur, spec.delay || 0);
      if (spec.kind === "noise") noise(spec.gain, spec.dur);
      if (spec.kind === "tick") tone(spec.freq, "square", spec.gain, spec.dur, 0);
      if (spec.kind === "box") {
        spec.notes.forEach((n, i) => tone(n, "triangle", spec.gain, 0.25, i * 0.22));
      }
      if (spec.kind === "heart") {
        tone(spec.freq, "sine", spec.gain, 0.18, 0);
        tone(spec.freq * 1.5, "triangle", spec.gain * 0.4, 0.09, 0.16);
        envGain(0);
      }
    }

    function startSlot(id) {
      slotId = SLOTS[id] ? id : "silence";
      const spec = SLOTS[slotId];
      stopHeart();
      ac();
      if (slotId === "silence" || gameMuted()) {
        envGain(5);
        if (master && ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
        return slotId;
      }
      if (master && ctx) master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.08);
      if (spec.kind === "heart") {
        let prev = 0;
        const loop = () => {
          if (slotId !== "heartbeat") return;
          const phase = ((performance.now() / 1000) % 0.72) / 0.72;
          if (prev < 0.5 && phase >= 0.5) playSpec(spec);
          prev = phase;
          heartFrame = requestAnimationFrame(loop);
        };
        heartFrame = requestAnimationFrame(loop);
        return slotId;
      }
      playSpec(spec);
      if (spec.every) {
        heart = setInterval(() => playSpec(spec), spec.every * 1000);
      }
      envGain(3);
      return slotId;
    }

    function tick(dt) {
      timer += dt;
      const spec = SLOTS[slotId];
      if (!spec || !spec.every) return;
      if (timer >= spec.every) {
        timer = 0;
        if (spec.kind === "tick") tone(spec.freq, "square", spec.gain, spec.dur, 0);
        if (spec.kind === "noise") noise(spec.gain, spec.dur);
      }
    }

    function stop() {
      stopHeart();
      slotId = "silence";
      if (master && ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
    }

    return { startSlot, tick, stop, slots: Object.keys(SLOTS) };
  }

  const api = { createAudio, SLOTS };
  root.PlanesboundMythosAudio = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
