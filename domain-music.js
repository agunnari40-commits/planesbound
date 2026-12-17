/* Planesbound domain soundtrack.
   Thirteen signature beds, a near-silent cross, and shift / discover / ascend stingers.
   Loops stay on disk until a domain is entered. The calendar is the metronome. */
(function (root) {
  "use strict";

  var MONTHS = [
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
  var DOMAINS = [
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

  var LOCATION_DOMAIN = {
    hub: "construct",
    "astral-sea": "outsider",
    "memory-isle": "undead",
    "dust-lane": "elemental",
    "lighthouse-bearing": "celestial",
    "color-pool": "archfey",
    "mineral-shore": "custom",
    loading: "aberration",
    cross: "cross",
  };

  var REALM_DOMAIN = {
    antlerwild: "monstrosity",
    the_churn: "aberration",
    underheart: "giant",
    geodehall: "custom",
    the_sifting: "elemental",
    lanternmere: "celestial",
    calmwater_reach: "elemental",
    brightfallow: "archfey",
    revelhollow: "archfey",
    wrenchwind: "construct",
    gnashmoor: "fiend",
    weltering_pits: "fiend",
    carrion_tiers: "undead",
    grey_sorrow: "undead",
    cinder_ledgers: "fiend",
    ironrue: "construct",
    the_cogwold: "construct",
    ledgerfast: "construct",
    tallow_spires: "celestial",
    emberstrand: "dragon",
    tidewell: "monstrosity",
    galeveil: "elemental",
    kindling_shore: "elemental",
    ebbing_dark: "undead",
    the_blank_grid: "alien",
    smokeseam: "elemental",
    magmaseam: "dragon",
    brineseam: "monstrosity",
    rimeseam: "giant",
    veilway: "outsider",
    the_askew: "aberration",
    the_mistlock: "undead",
    undercroft_registry: "undead",
    starfold_prism: "celestial",
    far_worlds: "alien",
    axlestone: "construct",
    duskmarrow: "dragon",
  };

  var STINGER_PRIORITY = { shift: 3, discover: 3, ascend: 4 };
  var DUCK_DIALOGUE = 0.28;
  var DUCK_STINGER = 0.12;
  var FADE_SEC = 1.6;

  function isLeap(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function utcDayNumber(year, month, day) {
    var d = new Date(Date.UTC(2000, month - 1, day));
    d.setUTCFullYear(year);
    return Math.round(d.getTime() / 86400000);
  }

  function outsideDay(gameYear, kind) {
    return {
      year: gameYear,
      kind: kind,
      month: null,
      monthName: null,
      day: null,
      dayOfYear: null,
      domain: null,
      bpm: 40,
      pulseHz: 40 / 60,
    };
  }

  /**
   * Game calendar. Year 0 opens on Umactilis 1.
   * A game year takes the civil year of that opening, so 17 Dec 2026 is
   * Year 2026, December 2, Elemental. Year Day and Leap Day sit outside
   * the thirteen months and have no domain.
   */
  function reckon(input) {
    var year;
    var month;
    var day;
    if (input instanceof Date) {
      year = input.getFullYear();
      month = input.getMonth() + 1;
      day = input.getDate();
    } else if (typeof input === "number") {
      return reckon(new Date(input));
    } else if (input && typeof input === "object") {
      year = Number(input.year);
      month = Number(input.month);
      day = Number(input.day);
    } else {
      return reckon(new Date());
    }
    var gameYear = month >= 7 ? year : year - 1;
    if (month === 6 && day === 30) return outsideDay(gameYear, "reset");
    if (month === 2 && day === 29) return outsideDay(gameYear, "leap");
    var openYear = month >= 7 ? year : year - 1;
    var offset = utcDayNumber(year, month, day) - utcDayNumber(openYear, 7, 1);
    if (isLeap(openYear + 1) && month > 2 && month < 7) offset -= 1;
    var monthIndex = Math.floor(offset / 28) + 1;
    if (monthIndex < 1 || monthIndex > 13) return outsideDay(gameYear, "reset");
    var monthDay = (offset % 28) + 1;
    var dayOfYear = offset + 1;
    var bpm = 40 + ((dayOfYear - 1) % 13) * 3;
    return {
      year: gameYear,
      kind: "month",
      month: monthIndex,
      monthName: MONTHS[monthIndex - 1],
      day: monthDay,
      dayOfYear: dayOfYear,
      domain: DOMAINS[monthIndex - 1],
      bpm: bpm,
      pulseHz: bpm / 60,
    };
  }

  function readSharedMute() {
    try {
      if (!root.localStorage) return false;
      var v = root.localStorage.getItem("planesbound-audio-mute-v1");
      return v === "1" || v === "true";
    } catch (err) {
      return false;
    }
  }

  function duckGain(flags) {
    if (flags.muted || flags.musicMuted) return 0;
    if (flags.stinger) return DUCK_STINGER;
    if (flags.dialogue) return DUCK_DIALOGUE;
    return 1;
  }

  function domainForPlace(id) {
    if (!id) return null;
    if (LOCATION_DOMAIN[id]) return LOCATION_DOMAIN[id];
    if (REALM_DOMAIN[id]) return REALM_DOMAIN[id];
    return null;
  }

  function createDomainMusic(opts) {
    opts = opts || {};
    var base = opts.base || "audio/";
    var fetchImpl = opts.fetch || root.fetch.bind(root);
    var nowFn = opts.now || function () { return new Date(); };
    var manifestPromise = opts.manifest ? Promise.resolve(opts.manifest) : null;
    var ctx = null;
    var master = null;
    var duck = null;
    var tremolo = null;
    var lfo = null;
    var lfoDepth = null;
    var pulse = null;
    var pulseGain = null;
    var muted = readSharedMute();
    var musicMuted = false;
    var dialogue = false;
    var stingerOn = false;
    var stingerPriority = 0;
    var claimedPriority = 0;
    var stingerGen = 0;
    var stingerNode = null;
    var requestGen = 0;
    var active = null;
    var retiring = null;
    var cache = new Map();
    var loadMs = {};
    var loadedBytes = {};
    var errors = [];
    var manifestCache = null;
    var playing = true;

    function emitChange() {
      var target = root.document || root;
      if (typeof target.dispatchEvent !== "function" || typeof root.CustomEvent !== "function") return;
      target.dispatchEvent(new root.CustomEvent("planesbound-domain-music"));
    }

    function clock() {
      return reckon(nowFn());
    }

    function ensure() {
      if (ctx) return ctx;
      var AC = opts.AudioContext || root.AudioContext || root.webkitAudioContext;
      if (!AC) {
        var err = new Error("AudioContext missing");
        errors.push(err.message);
        throw err;
      }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      duck = ctx.createGain();
      duck.gain.value = duckGain(flags());
      duck.connect(master);
      tremolo = ctx.createGain();
      tremolo.gain.value = 1;
      tremolo.connect(duck);
      lfo = ctx.createOscillator();
      lfoDepth = ctx.createGain();
      lfo.frequency.value = clock().pulseHz;
      lfoDepth.gain.value = 0.12;
      lfo.connect(lfoDepth);
      lfoDepth.connect(tremolo.gain);
      lfo.start();
      pulse = ctx.createOscillator();
      pulseGain = ctx.createGain();
      pulse.frequency.value = 55;
      pulseGain.gain.value = 0.0001;
      pulse.connect(pulseGain);
      pulseGain.connect(duck);
      pulse.start();
      armPulse();
      return ctx;
    }

    var pulseTimer = 0;
    var armedBpm = 0;
    function armPulse() {
      if (pulseTimer) clearInterval(pulseTimer);
      armedBpm = clock().bpm;
      var beatMs = 60000 / armedBpm;
      pulseTimer = setInterval(function () {
        if (!ctx || !pulseGain) return;
        var bpmNow = clock().bpm;
        if (bpmNow !== armedBpm) {
          armPulse();
          return;
        }
        var audible = !muted && !musicMuted && !(active && active.id === "cross") && playing;
        var peak = audible ? (active && active.id === "dragon" ? 0.05 : 0.004) : 0.0001;
        var t0 = ctx.currentTime;
        try {
          pulseGain.gain.cancelScheduledValues(t0);
          pulseGain.gain.setValueAtTime(0.0001, t0);
          pulseGain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
          pulseGain.gain.linearRampToValueAtTime(0.0001, t0 + 0.12);
          lfo.frequency.setValueAtTime(clock().pulseHz, t0);
          if (active && (active.voice === "heartbeat" || active.voice === "machine")) {
            active.source.playbackRate.setValueAtTime(clock().bpm / 60, t0);
          }
        } catch (err) {
          errors.push(String(err.message || err));
        }
      }, beatMs);
    }

    function flags() {
      return { muted: muted, musicMuted: musicMuted, dialogue: dialogue, stinger: stingerOn };
    }

    function applyDuck() {
      if (!duck || !ctx) return;
      var target = duckGain(flags());
      var t0 = ctx.currentTime;
      duck.gain.cancelScheduledValues(t0);
      duck.gain.setValueAtTime(Math.max(0.0001, duck.gain.value), t0);
      duck.gain.linearRampToValueAtTime(Math.max(0.0001, target), t0 + (target < 1 ? 0.08 : 0.35));
      if (master) {
        master.gain.cancelScheduledValues(t0);
        master.gain.setTargetAtTime(muted ? 0 : 1, t0, 0.02);
      }
    }

    function loadManifest() {
      if (manifestCache) return Promise.resolve(manifestCache);
      if (!manifestPromise) {
        manifestPromise = fetchImpl(base + "domain-manifest.json").then(function (res) {
          if (!res.ok) throw new Error("manifest " + res.status);
          return res.json();
        }).then(function (data) {
          manifestCache = data;
          return data;
        }).catch(function (err) {
          manifestPromise = null;
          throw err;
        });
      }
      return manifestPromise;
    }

    function entryById(data, id) {
      if (id === "cross") return data.cross;
      var found = null;
      data.domains.forEach(function (domain) {
        if (domain.id === id) found = domain;
      });
      return found;
    }

    function fileFor(entry) {
      if (entry.id === "shift" || entry.id === "discover" || entry.id === "ascend") {
        return "stingers/" + entry.id + ".ogg";
      }
      return "loops/" + entry.id + ".ogg";
    }

    function loadBuffer(id, entry, alive) {
      var file = fileFor(entry);
      if (cache.has(file)) return Promise.resolve(cache.get(file));
      var started = root.performance ? root.performance.now() : Date.now();
      return fetchImpl(base + file).then(function (res) {
        if (!res.ok) throw new Error("audio " + file + " " + res.status);
        return res.arrayBuffer();
      }).then(function (bytes) {
        if (alive && !alive()) {
          var cancelled = new Error("cancelled");
          cancelled.cancelled = true;
          throw cancelled;
        }
        loadedBytes[id] = bytes.byteLength;
        var copy = bytes.slice(0);
        var decodedIn = ensure();
        return decodedIn.decodeAudioData(copy).then(function (audio) {
          return { audio: audio, context: decodedIn };
        });
      }).then(function (decoded) {
        loadMs[id] = (root.performance ? root.performance.now() : Date.now()) - started;
        if (ctx === decoded.context) cache.set(file, decoded.audio);
        return decoded.audio;
      }).catch(function (err) {
        if (err && err.cancelled) throw err;
        errors.push(String(err.message || err));
        throw err;
      });
    }

    function stopNode(node) {
      try {
        node.source.stop();
      } catch (_) {
        /* already stopped */
      }
      try {
        node.gain.disconnect();
      } catch (_) {
        /* already disconnected */
      }
    }

    function setDomain(id) {
      var gen = ++requestGen;
      playing = true;
      return loadManifest().then(function (data) {
        if (gen !== requestGen) return snapshot();
        var entry = entryById(data, id);
        if (!entry) {
          var missing = new Error("unknown domain " + id);
          errors.push(missing.message);
          throw missing;
        }
        if (active && active.id === id) {
          if (ctx && ctx.state === "suspended" && ctx.resume) ctx.resume().catch(function () {});
          emitChange();
          return snapshot();
        }
        return loadBuffer(id, entry, function () { return gen === requestGen && playing; }).then(function (buffer) {
          if (gen !== requestGen || !playing) return snapshot();
          var c = ensure();
          if (c.state === "suspended" && c.resume) c.resume().catch(function () {});
          var slot = c.createGain();
          slot.gain.value = 0.0001;
          slot.connect(tremolo);
          var src = c.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          var voice = entry.voice;
          if (voice === "heartbeat" || voice === "machine") {
            src.playbackRate.value = clock().bpm / 60;
          }
          src.connect(slot);
          var now = c.currentTime;
          var bed = flags().muted || flags().musicMuted ? 0.0001 : entry.bedGain;
          slot.gain.setValueAtTime(0.0001, now);
          slot.gain.linearRampToValueAtTime(Math.max(0.0001, bed), now + FADE_SEC);
          if (active) {
            var old = active;
            try {
              old.gain.linearRampToValueAtTime(0.0001, now + FADE_SEC);
            } catch (_) {
              /* node already gone */
            }
            retiring = old;
            var token = old;
            setTimeout(function () {
              stopNode(token);
              if (retiring === token) retiring = null;
            }, FADE_SEC * 1000 + 80);
          }
          src.start(now);
          active = { id: id, name: entry.name, voice: voice, source: src, gain: slot, bedGain: entry.bedGain };
          if (lfoDepth) lfoDepth.gain.setValueAtTime(voice === "silence" ? 0 : 0.12, c.currentTime);
          emitChange();
          return snapshot();
        }).catch(function (err) {
          if (err && err.cancelled) return snapshot();
          throw err;
        });
      });
    }

    function syncLocation(place) {
      if (place && (place === "cross" || LOCATION_DOMAIN[place] || REALM_DOMAIN[place])) {
        var mapped = place === "cross" ? "cross" : domainForPlace(place);
        return setDomain(mapped);
      }
      return loadManifest().then(function (data) {
        if (entryById(data, place)) return setDomain(place);
        return snapshot();
      });
    }

    function playStinger(id) {
      var priority = STINGER_PRIORITY[id];
      if (!priority) {
        var missing = new Error("unknown stinger " + id);
        errors.push(missing.message);
        throw missing;
      }
      if (priority < claimedPriority) return Promise.resolve(snapshot());
      var gen = ++stingerGen;
      claimedPriority = priority;
      playing = true;
      function releaseClaim() {
        if (gen === stingerGen && claimedPriority === priority) claimedPriority = 0;
      }
      return loadManifest().then(function (data) {
        if (gen !== stingerGen) return snapshot();
        var entry = null;
        data.stingers.forEach(function (row) {
          if (row.id === id) entry = row;
        });
        if (!entry) throw new Error("missing stinger " + id);
        return loadBuffer(id, entry, function () { return gen === stingerGen && playing; }).then(function (buffer) {
          if (gen !== stingerGen || priority < claimedPriority || !playing) return snapshot();
          if (stingerNode) {
            try { stingerNode.source.stop(); } catch (_) { /* already ended */ }
            try { stingerNode.gain.disconnect(); } catch (_) { /* already gone */ }
            stingerNode = null;
          }
          var c = ensure();
          if (c.state === "suspended" && c.resume) c.resume().catch(function () {});
          stingerOn = true;
          stingerPriority = priority;
          applyDuck();
          var g = c.createGain();
          g.gain.value = muted || musicMuted ? 0 : 0.2;
          g.connect(master);
          var src = c.createBufferSource();
          src.buffer = buffer;
          src.loop = false;
          src.connect(g);
          var dur = buffer.duration || entry.seconds || 0.8;
          src.start();
          stingerNode = { source: src, gain: g, gen: gen };
          setTimeout(function () {
            if (!stingerNode || stingerNode.gen !== gen) return;
            try { src.stop(); g.disconnect(); } catch (_) { /* ended */ }
            stingerNode = null;
            stingerOn = false;
            stingerPriority = 0;
            if (claimedPriority === priority) claimedPriority = 0;
            applyDuck();
          }, Math.ceil(dur * 1000) + 40);
          return snapshot();
        });
      }).catch(function (err) {
        releaseClaim();
        if (err && err.cancelled) return snapshot();
        throw err;
      });
    }

    function setDialogue(open) {
      dialogue = !!open;
      applyDuck();
      return dialogue;
    }

    function setMuted(on) {
      muted = !!on;
      applyDuck();
      return muted;
    }

    function setMusicMuted(on) {
      musicMuted = !!on;
      if (active && active.gain && ctx) {
        var level = musicMuted || muted ? 0.0001 : active.bedGain;
        active.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
      }
      applyDuck();
      return musicMuted;
    }

    function snapshot() {
      var cal = clock();
      var voices = [];
      if (active) voices.push({ id: active.id, fadingIn: true });
      if (retiring) voices.push({ id: retiring.id, fadingOut: true });
      return {
        domain: active ? active.id : null,
        domainName: active ? active.name : null,
        fading: !!(active && retiring),
        voices: voices,
        dialogue: dialogue,
        stinger: stingerOn,
        muted: muted,
        musicMuted: musicMuted,
        duck: duckGain(flags()),
        calendar: cal,
        pulseHz: cal.pulseHz,
        loadMs: Object.assign({}, loadMs),
        loadedBytes: Object.assign({}, loadedBytes),
        errors: errors.slice(),
      };
    }

    function stop() {
      requestGen += 1;
      stingerGen += 1;
      playing = false;
      claimedPriority = 0;
      stingerOn = false;
      stingerPriority = 0;
      if (pulseTimer) clearInterval(pulseTimer);
      pulseTimer = 0;
      if (stingerNode) {
        try { stingerNode.source.stop(); } catch (_) { /* already ended */ }
        try { stingerNode.gain.disconnect(); } catch (_) { /* already gone */ }
        stingerNode = null;
      }
      if (active) stopNode(active);
      if (retiring) stopNode(retiring);
      active = null;
      retiring = null;
      try {
        if (lfo) lfo.stop();
        if (pulse) pulse.stop();
      } catch (_) {
        /* already stopped */
      }
      lfo = null;
      lfoDepth = null;
      pulse = null;
      pulseGain = null;
      if (ctx && ctx.close) ctx.close();
      ctx = null;
      cache.clear();
      emitChange();
      return snapshot();
    }

    return {
      reckon: reckon,
      setDomain: setDomain,
      syncLocation: syncLocation,
      playStinger: playStinger,
      setDialogue: setDialogue,
      setMuted: setMuted,
      setMusicMuted: setMusicMuted,
      isMuted: function () { return muted; },
      snapshot: snapshot,
      stop: stop,
      dispose: stop,
      domainForPlace: domainForPlace,
    };
  }

  var api = createDomainMusic();
  api.create = createDomainMusic;
  api.reckon = reckon;
  api.duckGain = duckGain;
  api.domainForPlace = domainForPlace;
  api.LOCATION_DOMAIN = LOCATION_DOMAIN;
  api.REALM_DOMAIN = REALM_DOMAIN;
  api.MONTHS = MONTHS;
  root.PlanesboundDomainMusic = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
