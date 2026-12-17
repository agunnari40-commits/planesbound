/** Original score and effects, synthesized in the browser. Nothing is sampled from a recording. */

const NOTES = {
  G3: 196,
  A3: 220,
  C4: 261.63,
  D4: 293.66,
  F4: 349.23,
  G4: 392,
  A4: 440,
  C5: 523.25,
  D5: 587.33,
};

const PHRASE = [
  { t: 0.0, n: NOTES.D4, d: 1.15, g: 0.07 },
  { t: 1.8, n: NOTES.A3, d: 0.7, g: 0.05 },
  { t: 3.0, n: NOTES.C4, d: 0.65, g: 0.055 },
  { t: 4.1, n: NOTES.D4, d: 0.45, g: 0.06 },
  { t: 4.9, n: NOTES.F4, d: 1.35, g: 0.07 },
  { t: 7.4, n: NOTES.G4, d: 0.5, g: 0.05 },
  { t: 8.3, n: NOTES.F4, d: 0.45, g: 0.045 },
  { t: 9.2, n: NOTES.D4, d: 1.5, g: 0.065 },
  { t: 12.0, n: NOTES.C4, d: 0.7, g: 0.05 },
  { t: 13.2, n: NOTES.A3, d: 0.85, g: 0.05 },
  { t: 14.6, n: NOTES.G3, d: 1.5, g: 0.045 },
];

const LOOP = 18;

export function createAudio() {
  let ctx = null;
  let master = null;
  let music = null;
  let sfx = null;
  let delay = null;
  let lift = null;
  let tension = null;
  let noise = null;
  let started = false;
  let musicTime = 0;
  let previousTime = 0;
  let heart = 0;
  let inkTick = 0;
  let muted = false;
  const liveGains = [];

  function envelope(freq, dur, peak, type, destination, when, slide) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), when + dur);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + Math.min(0.03, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function noiseBurst(dur, freq, q, peak, type = 'bandpass') {
    if (!started) return;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, ctx.currentTime);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfx);
    source.start();
    source.stop(ctx.currentTime + dur + 0.02);
  }

  function crossed(prev, now, mark) {
    const a = prev % LOOP;
    const b = now % LOOP;
    if (b >= a) return a < mark && b >= mark;
    return a < mark || b >= mark;
  }

  function build() {
    master = ctx.createGain();
    master.gain.value = 0.9;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 2.2;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.22;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    music = ctx.createGain();
    music.gain.value = 0.0001;
    sfx = ctx.createGain();
    sfx.gain.value = 0.8;
    music.connect(master);
    sfx.connect(master);

    delay = ctx.createDelay();
    delay.delayTime.value = 0.32;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    delay.connect(music);

    const pad = (freq) => {
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      a.type = 'triangle';
      b.type = 'sine';
      a.frequency.value = freq;
      b.frequency.value = freq * 1.004;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      a.connect(filter);
      b.connect(filter);
      filter.connect(gain);
      gain.connect(music);
      a.start();
      b.start();
      liveGains.push(gain);
    };
    pad(73.42);
    pad(110);

    lift = ctx.createGain();
    lift.gain.value = 0;
    const high = ctx.createOscillator();
    high.type = 'sine';
    high.frequency.value = NOTES.D5;
    high.connect(lift);
    lift.connect(music);
    high.start();

    tension = ctx.createGain();
    tension.gain.value = 0;
    const tenseA = ctx.createOscillator();
    const tenseB = ctx.createOscillator();
    tenseA.type = 'sine';
    tenseB.type = 'sine';
    tenseA.frequency.value = 146.83;
    tenseB.frequency.value = 155.56;
    const tenseGain = ctx.createGain();
    tenseGain.gain.value = 0.04;
    tenseA.connect(tenseGain);
    tenseB.connect(tenseGain);
    tenseGain.connect(tension);
    tension.connect(music);
    tenseA.start();
    tenseB.start();

    const wind = ctx.createBufferSource();
    noise = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    wind.buffer = noise;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 500;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.02;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(music);
    wind.start();

    music.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.6);
  }

  return {
    start() {
      if (started) {
        ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      build();
      started = true;
      ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    update(dt, mood) {
      if (!started) return;
      previousTime = musicTime;
      musicTime += dt;
      for (const note of PHRASE) {
        if (crossed(previousTime, musicTime, note.t)) {
          const when = ctx.currentTime;
          envelope(note.n, note.d, note.g, 'triangle', delay, when);
          envelope(note.n * 0.5, note.d * 1.1, note.g * 0.35, 'sine', music, when);
        }
      }
      const danger = mood.danger ? 1 : 0;
      tension.gain.setTargetAtTime(danger, ctx.currentTime, 0.4);
      lift.gain.setTargetAtTime(mood.complete ? 0.03 : 0, ctx.currentTime, 0.8);
      if (mood.healthRatio <= 0.4 && mood.healthRatio > 0) {
        heart -= dt;
        if (heart <= 0) {
          heart = 0.85;
          envelope(52, 0.18, 0.12, 'sine', sfx, ctx.currentTime, 34);
        }
      } else {
        heart = 0;
      }
    },
    footstep() {
      noiseBurst(0.07, 180 + Math.random() * 90, 0.7, 0.12, 'lowpass');
    },
    swing() {
      noiseBurst(0.14, 900, 0.6, 0.16, 'highpass');
    },
    hit() {
      if (!started) return;
      envelope(160, 0.12, 0.16, 'square', sfx, ctx.currentTime, 70);
      noiseBurst(0.08, 400, 1, 0.14);
    },
    disperse() {
      if (!started) return;
      envelope(520, 0.2, 0.08, 'sine', sfx, ctx.currentTime, 880);
      noiseBurst(0.16, 1200, 0.5, 0.1, 'highpass');
    },
    hurt() {
      if (!started) return;
      envelope(110, 0.28, 0.14, 'sawtooth', sfx, ctx.currentTime, 48);
    },
    chartTick() {
      if (!started) return;
      inkTick += 1;
      const freq = 520 + (inkTick % 3) * 40;
      envelope(freq, 0.08, 0.04, 'sine', sfx, ctx.currentTime);
    },
    charted() {
      if (!started) return;
      const when = ctx.currentTime;
      [NOTES.D4, NOTES.F4, NOTES.A4, NOTES.D5].forEach((freq, index) => {
        envelope(freq, 0.7, 0.08, 'triangle', sfx, when + index * 0.09);
      });
    },
    discover() {
      if (!started) return;
      envelope(880, 0.18, 0.035, 'sine', sfx, ctx.currentTime);
    },
    ventWarn() {
      if (!started) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(760, ctx.currentTime + 0.7);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.75);
      osc.connect(gain);
      gain.connect(sfx);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    },
    ventBurst() {
      noiseBurst(0.28, 90, 0.8, 0.2, 'lowpass');
    },
    heal() {
      if (!started) return;
      envelope(660, 0.16, 0.04, 'sine', sfx, ctx.currentTime);
    },
    downed() {
      if (!started) return;
      envelope(90, 0.8, 0.12, 'triangle', sfx, ctx.currentTime, 40);
    },
    ending() {
      if (!started) return;
      const when = ctx.currentTime;
      [NOTES.D4, NOTES.F4, NOTES.A4, NOTES.D5].forEach((freq, index) => {
        envelope(freq, 1.6, 0.07, 'sine', music, when + index * 0.16);
      });
    },
  };
}
