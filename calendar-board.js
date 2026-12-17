/* Calendar Board Party — headless rules.
 * The 13-month wheel is the metronome. Each month is its own domain.
 * The year opens on Umactilis/Custom 1. Year 0 is that opening.
 * 17 Dec 2026 is Year 2026, December 2, Elemental.
 * Era 47600. Year Day and Leap Day have no domain and stay quiet.
 * February, the Dragon month, is the heartbeat.
 */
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

  var DOMAIN_NAMES = [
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

  var QUIET = { domain: null, silent: true };

  function domainName(monthIndex) {
    if (monthIndex == null || monthIndex < 0 || monthIndex >= DOMAIN_NAMES.length) return null;
    return DOMAIN_NAMES[monthIndex];
  }

  function shownDomain(cal) {
    if (!cal || cal.kind === "reset" || cal.kind === "leap" || cal.kind === "yearday") return null;
    var index = cal && typeof cal.monthIndex === "number" ? cal.monthIndex : cal;
    return domainName(index);
  }

  var SLOTS = [
    "umactilis-glass",
    "july-kiln",
    "august-antler",
    "september-sieve",
    "october-lamp",
    "november-ice",
    "elemental-tithe",
    "january-bell",
    "dragon-heart",
    "march-bells",
    "april-crystal",
    "may-soup",
    "june-spiral",
  ];

  var DAY_MS = 86400000;
  var EPOCH_SHIFT = 0;

  function isLeap(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function utcDays(year, month, day) {
    var d = new Date(Date.UTC(2000, month - 1, day));
    d.setUTCFullYear(year);
    return Math.round(d.getTime() / DAY_MS);
  }

  function readGregorian(input) {
    if (input instanceof Date) {
      return { year: input.getFullYear(), month: input.getMonth() + 1, day: input.getDate() };
    }
    if (input && typeof input.year === "number") {
      return { year: input.year | 0, month: input.month | 0, day: input.day | 0 };
    }
    return { year: 2026, month: 12, day: 17 };
  }

  /** Living reckoning. Year 0 opens on Umactilis/Custom 1. */
  function reckon(input) {
    var g = readGregorian(input);
    var yearG = g.month >= 7 ? g.year : g.year - 1;
    var displayYear = yearG - EPOCH_SHIFT;
    if (g.month === 6 && g.day === 30) {
      return { kind: "reset", year: displayYear, month: null, monthName: null, day: null, gregorian: g, gameYearGregorian: yearG };
    }
    if (g.month === 2 && g.day === 29) {
      return { kind: "leap", year: displayYear, month: null, monthName: null, day: null, gregorian: g, gameYearGregorian: yearG };
    }
    var offset = utcDays(g.year, g.month, g.day) - utcDays(yearG, 7, 1);
    if (isLeap(yearG + 1) && g.month > 2 && g.month < 7) offset -= 1;
    var month = Math.floor(offset / 28) + 1;
    var day = (offset % 28) + 1;
    return {
      kind: "month",
      year: displayYear,
      month: month,
      monthName: MONTHS[month - 1],
      day: day,
      gregorian: g,
      gameYearGregorian: yearG,
    };
  }

  function ratioTier(beat, pity, dim) {
    var t = beat <= 9 ? 0 : beat <= 18 ? 1 : 2;
    if ((pity || 0) >= 2) t += 1;
    if (dim) t -= 1;
    if (t < 0) return 0;
    if (t > 2) return 2;
    return t;
  }

  function tierName(t) {
    return t <= 0 ? "common" : t === 1 ? "uncommon" : "rare";
  }

  function say(state, line) {
    state.log.push(line);
    if (state.log.length > 80) state.log.shift();
  }

  function block(state, why) {
    say(state, "Blocked — " + why);
  }

  function harmWarmth(state, amount) {
    var before = state.resources.warmth;
    var loss = Math.max(0, amount | 0);
    if (before > 2) loss = Math.min(loss, before - 1);
    state.resources.warmth = Math.max(0, before - loss);
  }

  function pay(state, key, n) {
    if ((state.resources[key] || 0) < n) return false;
    state.resources[key] -= n;
    state.meta.cal.sunk += n;
    return true;
  }

  function clampRes(state) {
    var r = state.resources;
    var keys = ["timber", "stone", "food", "ember", "lightshard", "hide", "warmth", "chill", "stamina", "mana", "raidDefense", "bearing"];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (typeof r[k] !== "number" || !Number.isFinite(r[k]) || r[k] < 0) r[k] = 0;
    }
    r.warmth = Math.max(0, Math.min(20, r.warmth));
    r.mana = Math.max(0, Math.min(r.manaMax || 10, r.mana));
    r.stamina = Math.max(0, Math.min(r.staminaMax || 4, r.stamina));
  }

  function freshScratch(index) {
    switch (index) {
      case 0:
        return { peels: 0, wound: false, silenceHeard: false, underlight: 0 };
      case 1:
        return { lit: 0, heat: [0, 0, 0, 0], cool: -1, cracked: false };
      case 2:
        return { sheds: 0, stopped: false, struck: false };
      case 3:
        return { dissolved: 0, names: 0, clog: false, needle: false, threaded: false };
      case 4:
        return { landings: 0, oil: 10, skipped: false, rejoined: false };
      case 5:
        return { losses: 0, known: false, fair: 0 };
      case 6:
        return { pulsed: false, ribs: 0, gap: false, jaw: 0 };
      case 7:
        return { bank: 0, rooted: false, refused: false };
      case 8:
        return { witnessed: false, sealed: false, offRing: false };
      case 9:
        return { sentence: false, crush: false, refusedHunt: false };
      case 10:
        return { facets: 0, nursery: false, rested: false };
      case 11:
        return { shape: null, permanent: 0, solder: false, weather: 0 };
      case 12:
        return { sunkWeek: false, refused: false, seen: false };
      default: {
        var unknown = index;
        throw new Error("No scratch for month " + unknown);
      }
    }
  }

  function director(state) {
    var c = state.meta.cal;
    if ((state.resources.warmth || 0) <= 4 || c.pity >= 2 || c.spills > 0) {
      c.director = "lean";
      c.weenie = true;
      return;
    }
    if (c.purse.rare >= 2) {
      c.director = "weather";
      harmWarmth(state, 1);
      return;
    }
    c.director = "listen";
  }

  function finishMonth(state) {
    var c = state.meta.cal;
    var name = tierName(ratioTier(c.beat, c.pity, c.dim));
    c.purse[name] += 1;
    c.granted = (c.granted || 0) + 1;
    if (c.storedLight > 1) {
      c.storedLight -= 1;
      c.sunk += 1;
    } else {
      harmWarmth(state, 1);
      c.sunk += 1;
    }
    c.cleared[c.monthIndex] = true;
    c.boast += 1;
    if (c.cleared.every(Boolean)) {
      state.done = true;
      state.won = true;
      c.phase = "ascended";
      c.silence = true;
      c.audioSlot = "silence";
      c.powers = "wisp";
      c.form = "wisp";
      say(state, "Thirteen promises kept. The days outside the months stay quiet.");
      return true;
    }
    var leaving = MONTHS[c.monthIndex];
    c.monthIndex = (c.monthIndex + 1) % 13;
    c.monthName = MONTHS[c.monthIndex];
    c.beat = 1;
    c.shifted = false;
    c.form = "wisp";
    c.powers = "wisp";
    c.pity = 0;
    c.coyote = 0;
    c.momentum = 0;
    c.weenie = c.monthIndex === 4;
    c.d = freshScratch(c.monthIndex);
    if (c.monthIndex === 0) {
      c.silence = true;
      c.audioSlot = "silence";
      c.phase = "silence";
      say(state, leaving + " clears. The seam before Umactilis stays quiet.");
    } else {
      c.silence = false;
      c.audioSlot = SLOTS[c.monthIndex];
      c.phase = "shift";
      say(state, leaving + " clears. " + c.monthName + " opens on bones of its own.");
    }
    director(state);
    if (c.director === "lean") say(state, "Ani leans. A sightline opens. She does not take the rite.");
    if (c.director === "weather") say(state, "Ani draws weather across a purse that grew too bright.");
    return true;
  }

  function slotGate(last, id, muted) {
    if (muted) return { play: false, last: "" };
    if (id === last) return { play: false, last: last };
    return { play: true, last: id };
  }

  function spill(state) {
    var c = state.meta.cal;
    c.spills += 1;
    c.pity = 0;
    c.beat = 1;
    c.shifted = false;
    c.form = "wisp";
    c.powers = "wisp";
    c.phase = c.monthIndex === 0 ? "silence" : "shift";
    c.silence = c.monthIndex === 0;
    c.audioSlot = c.monthIndex === 0 ? "silence" : SLOTS[c.monthIndex];
    c.d = freshScratch(c.monthIndex);
    state.resources.stamina = state.resources.staminaMax || 4;
    harmWarmth(state, 1);
    c.sunk += 1;
    say(state, "The month spills. The domain is dreamt again from its first bone. Pity resets.");
  }

  function actUmactilis(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (c.phase === "silence" || !d.silenceHeard) {
      if (action.type !== "listen") {
        block(state, "this opening is quiet. Listen, or do not move.");
        return false;
      }
      d.silenceHeard = true;
      c.silence = false;
      c.phase = "shift";
      c.audioSlot = SLOTS[0];
      say(state, "Quiet holds, then one glass tick. Umactilis is the first peel of the year.");
      return true;
    }
    if (action.type === "shift") {
      d.peels += 1;
      d.underlight += 1;
      c.shifted = true;
      c.form = "underlight";
      c.powers = "vertical";
      c.phase = "discover";
      c.beat = Math.min(28, c.beat + 1);
      say(state, "Peel " + d.peels + ". The shaft is only up. Underlight pools on the rung you left.");
      return true;
    }
    if (action.type === "wound") {
      if (d.peels >= 7 || (c.pity >= 3 && d.peels >= 4)) {
        d.wound = true;
        c.phase = "ascend";
        c.weenie = true;
        say(state, "The rung shows its wound: a luminous scar, not a door.");
        return true;
      }
      c.pity += 1;
      say(state, "The scar is not ripe. The shaft keeps its skin.");
      return true;
    }
    if (action.type === "ascend") {
      if (!d.wound || !d.silenceHeard || d.peels < 4) {
        block(state, "Umactilis does not open for an unpeeled wisp");
        return false;
      }
      c.sunk += d.underlight;
      d.underlight = 0;
      say(state, "Underlight is eaten by the seam. Nothing luminous carries past it.");
      return finishMonth(state);
    }
    block(state, "the shaft has no such step");
    return false;
  }

  function actJuly(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "flame";
      c.powers = "scorch-jump";
      c.phase = "discover";
      say(state, "You become the wick. Chambers wait in a row, and heat wants to migrate.");
      return true;
    }
    if (action.type === "stoke") {
      if (d.lit <= 0) {
        block(state, "there is no mouth to overfeed");
        return false;
      }
      d.heat[d.lit - 1] += 4;
      if (d.heat[d.lit - 1] >= 7) d.cracked = true;
      say(state, d.cracked ? "The kiln cracks. Heat has a ceiling." : "The chamber roars.");
      return true;
    }
    if (action.type === "vent") {
      if (!pay(state, "ember", 1)) {
        block(state, "no ember-glass to vent the kiln");
        return false;
      }
      if (d.lit > 0) d.heat[d.lit - 1] = Math.max(0, d.heat[d.lit - 1] - 3);
      d.cracked = false;
      say(state, "Ember-glass drinks the overflow. The crack closes.");
      return true;
    }
    if (action.type === "seek") {
      if (d.lit < 2) {
        c.pity += 1;
        say(state, "Every mouth is still cold. The wick hides from an empty kiln.");
        return true;
      }
      d.cool = 3;
      c.weenie = true;
      c.phase = "discover";
      say(state, "The unburned wick is the last chamber. It is cooler, and that is the whole clue.");
      return true;
    }
    if (action.type === "chamber") {
      if (!c.shifted) {
        block(state, "a wisp cannot light a mouth. Become flame.");
        return false;
      }
      if (d.cracked) {
        block(state, "the crack must be vented before another mouth");
        return false;
      }
      if (d.lit >= 4) {
        block(state, "all four mouths are already lit");
        return false;
      }
      d.heat[d.lit] = 3;
      d.lit += 1;
      c.beat = Math.min(28, c.beat + 1);
      say(state, "Mouth " + d.lit + " kindles at a heat that does not crack.");
      return true;
    }
    if (action.type === "ascend") {
      var safe = d.heat.every(function (h) { return h < 7; });
      if (d.lit === 4 && d.cool === 3 && safe && !d.cracked) {
        say(state, "Four mouths burn and the cool wick was found, not forced.");
        return finishMonth(state);
      }
      block(state, "the kiln will not clear until the cool wick is known and no mouth is cracked");
      return false;
    }
    block(state, "the kiln does not answer that");
    return false;
  }

  function actAugust(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "strike") {
      d.struck = true;
      d.stopped = false;
      c.phase = "shift";
      say(state, "You struck. The prey will not choose to stop. The month refuses the gate.");
      return true;
    }
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "shed-antler";
      c.powers = "root-arch";
      c.phase = "discover";
      say(state, "You are not the hunter. You are the antler the arch casts off.");
      return true;
    }
    if (action.type === "root") {
      if (d.struck) {
        spill(state);
        return true;
      }
      if (!c.shifted) {
        block(state, "root the arch only after you have shed your hunter-skin");
        return false;
      }
      d.sheds += 1;
      c.beat = Math.min(28, c.beat + 1);
      c.momentum = 1;
      if ((state.resources.food || 0) > 0 && c.beat % 7 === 0) {
        pay(state, "food", 1);
        say(state, "The ring's hunger takes a bite. A shed is rooted anyway.");
      }
      if (d.sheds >= 3) {
        d.stopped = true;
        c.phase = "ascend";
        say(state, "The prey stops. You never chased it. Three sheds were enough.");
      } else {
        say(state, "Arch rooted. The prey is already one beat ahead, and that is where it should be.");
      }
      return true;
    }
    if (action.type === "ascend") {
      if (d.stopped && d.sheds >= 3 && !d.struck) {
        say(state, "Antlerwild keeps the contract. The prey remains.");
        return finishMonth(state);
      }
      block(state, "the prey has not chosen to stop");
      return false;
    }
    block(state, "the ring has no such step");
    return false;
  }

  function actSeptember(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "dust";
      c.powers = "read-unflipped";
      c.phase = "discover";
      say(state, "You become dust. You can read a card without turning it, and the reading writes your name.");
      return true;
    }
    if (action.type === "dissolve") {
      if (d.clog) {
        block(state, "a named card cannot dissolve. It clogs the sieve.");
        return false;
      }
      d.dissolved += 1;
      c.beat = Math.min(28, c.beat + 1);
      if (d.dissolved >= 3 && d.names === 0) {
        d.needle = true;
        c.weenie = true;
        say(state, "Three unnamed cards are gone. The absence is the Needlesphere.");
      } else {
        say(state, "The bottom card becomes grit and is gone.");
      }
      return true;
    }
    if (action.type === "read") {
      if (!c.shifted) {
        block(state, "only dust can read an unturned card");
        return false;
      }
      d.names += 1;
      d.clog = true;
      if (c.purse.common > 0) {
        c.purse.common -= 1;
        c.sunk += 1;
      } else {
        c.pity += 1;
      }
      say(state, "Your name is on the card. A memory blanks to pay for it. The sieve clogs.");
      return true;
    }
    if (action.type === "thread") {
      if (!(d.needle && d.clog && c.shifted)) {
        block(state, "the needle threads only through a clog you yourself made, while you are still dust");
        return false;
      }
      d.threaded = true;
      d.clog = false;
      c.shifted = false;
      c.form = "wisp";
      c.powers = "wisp";
      c.phase = "ascend";
      say(state, "You pull the nameless card through your own clog, then you stop being dust.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.threaded && !c.shifted) {
        say(state, "The Sifting lets the needle go. A wisp who stayed dust would have been sifted out.");
        return finishMonth(state);
      }
      block(state, "the sieve has not been threaded");
      return false;
    }
    block(state, "the falling column ignores that");
    return false;
  }

  function actOctober(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    c.weenie = true;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "lantern";
      c.powers = "split";
      c.phase = "discover";
      say(state, "Flame stays. Wick walks. The summit lamp is already a prick of light from the first landing.");
      return true;
    }
    if (action.type === "climb") {
      if (!c.shifted) {
        block(state, "the stair wants a split lantern, not a whole wisp");
        return false;
      }
      if (d.oil <= 0) {
        block(state, "a lit landing with no oil gutters");
        return false;
      }
      if (d.landings >= 7) {
        block(state, "there is no eighth landing");
        return false;
      }
      d.oil -= 1;
      c.sunk += 1;
      d.landings += 1;
      c.beat = Math.min(28, c.beat + 1);
      say(state, "Landing " + d.landings + " takes its oil. You did not skip.");
      return true;
    }
    if (action.type === "skip") {
      d.skipped = true;
      say(state, "You skipped a landing. The stair cracks. Law does not negotiate.");
      return true;
    }
    if (action.type === "rejoin") {
      if (d.landings >= 7 && c.shifted && !d.skipped) {
        d.rejoined = true;
        c.shifted = false;
        c.form = "wisp";
        c.powers = "wisp";
        c.phase = "ascend";
        say(state, "Flame and wick are one again on the summit.");
        return true;
      }
      block(state, "rejoin only at the seventh lamp, unskipped");
      return false;
    }
    if (action.type === "ascend") {
      if (d.skipped) {
        spill(state);
        return true;
      }
      if (d.rejoined && d.landings >= 7) {
        say(state, "Lanternmere keeps the mountain. Seven lamps, none skipped.");
        return finishMonth(state);
      }
      block(state, "the summit is not yours yet");
      return false;
    }
    block(state, "the stair has no such step");
    return false;
  }

  function actNovember(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "reflection";
      c.powers = "one-ahead";
      c.coyote = 1;
      c.phase = "discover";
      say(state, "You become the reflection under the ice. Trade with the Ten Towns is a beat you can still catch.");
      return true;
    }
    if (action.type === "loss") {
      if (!c.shifted) {
        block(state, "the panes will not trade with a wisp who has not become reflection");
        return false;
      }
      if (!pay(state, "food", 1)) {
        block(state, "nothing left to lose at the ford");
        return false;
      }
      d.losses += 1;
      if (d.losses >= 2) d.known = true;
      say(state, d.known ? "The painted price was a lie. The true price is the loss you already paid." : "A bad trade. The pane smiles.");
      return true;
    }
    if (action.type === "walk") {
      c.momentum = 1;
      c.beat = Math.min(28, c.beat + 1);
      say(state, "You are already walking. Goods in motion can cross a shut beat.");
      return true;
    }
    if (action.type === "carry") {
      var shut = c.beat % 2 === 0;
      var coyote = c.coyote > 0 && c.momentum > 0;
      if (!(d.known && c.momentum > 0 && (shut || coyote))) {
        block(state, "the ford takes anything that stands still on a shut beat");
        return false;
      }
      d.fair += 1;
      c.momentum = 0;
      c.coyote = 0;
      c.beat = Math.min(28, c.beat + 1);
      say(state, "Fair crossing " + d.fair + " of 3. The ice does not take the goods.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.fair >= 3 && d.known) {
        say(state, "Three towns, three fair crossings. Glasswater opens the seal and closes the lie.");
        return finishMonth(state);
      }
      block(state, "the Ten Towns seal is not earned");
      return false;
    }
    block(state, "the ice ignores that");
    return false;
  }

  function nextDownbeat(beat) {
    if (beat < 8) return 8;
    if (beat < 15) return 15;
    if (beat < 22) return 22;
    return Math.min(28, beat + 1);
  }

  function actDecember(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      if (d.jaw > 0) {
        d.jaw = 0;
        d.gap = false;
        c.shifted = false;
        c.form = "rejected";
        c.powers = "wisp";
        c.phase = "shift";
        say(state, "You shifted while the jaw held. The tooth rejects you.");
        return true;
      }
      d.pulsed = true;
      c.shifted = true;
      c.form = "pulse";
      c.powers = "downbeat";
      c.phase = "discover";
      c.audioSlot = "elemental-tithe";
      say(state, "Skin peels. Under it, a heartbeat you can feel in the teeth.");
      return true;
    }
    if (action.type === "approach") {
      if (!d.pulsed) {
        block(state, "the ribs are shut to an unshifted wisp");
        return false;
      }
      c.beat = nextDownbeat(c.beat);
      d.ribs += 1;
      c.momentum = 1;
      harmWarmth(state, 1);
      c.sunk += 1;
      say(state, "Downbeat. Rib " + d.ribs + " opens, and warmth leaves through the teeth.");
      return true;
    }
    if (action.type === "still") {
      var down = c.beat === 1 || c.beat === 8 || c.beat === 15 || c.beat === 22;
      if (d.pulsed && d.ribs >= 1 && (down || c.pity >= 2)) {
        d.gap = true;
        c.phase = "gap";
        c.weenie = true;
        say(state, "You do not enter. The tooth is the silence between two beats.");
        return true;
      }
      c.pity += 1;
      c.beat = Math.min(28, c.beat + 1);
      harmWarmth(state, 1);
      say(state, "You stood where the heart was not listening.");
      return true;
    }
    if (action.type === "jaw") {
      if (!d.gap) {
        block(state, "there is no tooth to hold");
        return false;
      }
      d.jaw += 1;
      c.beat = Math.min(28, c.beat + 1);
      c.phase = "jaw";
      c.momentum = 0;
      say(state, "The jaw holds for beat " + c.beat + ". Do not become anything else.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.gap && d.jaw >= 4 && d.ribs >= 1 && c.shifted) {
        say(state, "The tooth sits back in the jaw. December clears.");
        return finishMonth(state);
      }
      block(state, "the tooth is not seated");
      return false;
    }
    block(state, "the ribcage has no such step");
    return false;
  }

  function actJanuary(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "hold";
      c.powers = "bank-one";
      c.phase = "held";
      say(state, "You become a hold. The clock does not want to move, and neither do you.");
      return true;
    }
    if (action.type === "bank") {
      if (!c.shifted) {
        block(state, "only a hold can bank a day");
        return false;
      }
      if (d.bank >= 1) {
        d.bank = 0;
        c.beat = Math.min(28, c.beat + 2);
        say(state, "You spent the bank. The held day hits twice.");
        return true;
      }
      d.bank = 1;
      c.phase = "banked";
      say(state, "One day is banked. The beat does not advance. You may keep only one.");
      return true;
    }
    if (action.type === "listen") {
      if (d.bank >= 1) {
        d.rooted = true;
        c.phase = "rooted";
        c.weenie = true;
        say(state, "The Nightburr shows, because you have a hold it wants. You do not give the hold.");
        return true;
      }
      c.pity += 1;
      say(state, "Nothing roots. There is no bank for it to spend.");
      return true;
    }
    if (action.type === "refuse") {
      if (!d.rooted || d.bank < 1) {
        block(state, "there is nothing to refuse");
        return false;
      }
      d.refused = true;
      c.phase = "ascend";
      say(state, "You refuse the last hold. The clock stays.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.refused && d.bank >= 1 && d.rooted) {
        say(state, "Stillmarrow clears because the clock did not move and the hold is still in your hand.");
        return finishMonth(state);
      }
      block(state, "January clears only if the last hold is still unspent");
      return false;
    }
    block(state, "the frozen rooms ignore that");
    return false;
  }

  function actFebruary(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "extra-day";
      c.powers = "step-off";
      c.phase = "discover";
      say(state, c.leap ? "You become the extra day. The door off the ring is open." : "You become the extra day. The door off the ring is only paint.");
      return true;
    }
    if (action.type === "door") {
      if (!c.shifted) {
        block(state, "only the extra day can step off the ring");
        return false;
      }
      if (c.leap) {
        d.offRing = true;
        d.witnessed = true;
        c.phase = "witness";
        say(state, "The door opens. You stand outside the month.");
        return true;
      }
      d.offRing = false;
      d.witnessed = true;
      c.phase = "witness";
      c.weenie = true;
      say(state, "The paint pushes you back. The day is missing. That is the discovery.");
      return true;
    }
    if (action.type === "return") {
      if (!d.offRing) {
        block(state, "you are already on the ring");
        return false;
      }
      d.offRing = false;
      c.momentum = 1;
      say(state, "You come back with one extra beat in your pocket.");
      return true;
    }
    if (action.type === "seal") {
      if (!d.witnessed || d.offRing) {
        block(state, "seal the door only after you have seen it and returned to the ring");
        return false;
      }
      if (!pay(state, "bearing", 1)) {
        block(state, "sealing costs a point of bearing");
        return false;
      }
      d.sealed = true;
      c.phase = "ascend";
      say(state, "The painting is sealed. February keeps its length.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.sealed && d.witnessed && !d.offRing) {
        say(state, "The ring is whole. The day outside it has been witnessed.");
        return finishMonth(state);
      }
      block(state, "February is not sealed");
      return false;
    }
    block(state, "the ring ignores that");
    return false;
  }

  function actMarch(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "hunt") {
      d.refusedHunt = false;
      c.pity += 1;
      harmWarmth(state, 1);
      say(state, "You hunted. The Beast is insulted. A guest does not do this. You can still refuse.");
      return true;
    }
    if (action.type === "risk") {
      if (c.form === "stone") {
        c.pity += 1;
        say(state, "Stone cannot hear. The sentence passes you.");
        return true;
      }
      if (c.beat % 6 !== 1 && c.pity < 2) {
        c.pity += 1;
        c.beat = Math.min(28, c.beat + 1);
        say(state, "The ceiling is quiet. The sentence is not in this chamber.");
        return true;
      }
      d.sentence = true;
      d.crush = true;
      c.coyote = 1;
      c.phase = "discover";
      c.weenie = true;
      say(state, "You hear the Beast. The ceiling will close. Coyote: become stone on the next beat or be crushed.");
      return true;
    }
    if (action.type === "shift") {
      var saving = d.crush && c.coyote > 0 && c.form !== "stone";
      if (!saving && (state.resources.stamina || 0) < 1 && c.form !== "stone") {
        block(state, "stone costs stamina that will not return until you leave the deep");
        return false;
      }
      if (c.form !== "stone" && !saving) {
        state.resources.stamina -= 1;
        c.sunk += 1;
      }
      c.form = "stone";
      c.shifted = true;
      c.powers = "uncrushable";
      if (d.crush && c.coyote > 0) {
        d.crush = false;
        c.coyote = 0;
        say(state, "Stone takes the crush. You heard the sentence first, and that order matters.");
      } else {
        say(state, "You are stone. Safe, and deaf.");
      }
      return true;
    }
    if (action.type === "guest") {
      c.form = "guest";
      c.shifted = false;
      c.powers = "ear";
      say(state, "You leave the stone. You are a guest again.");
      return true;
    }
    if (action.type === "refuse") {
      d.refusedHunt = true;
      c.phase = "ascend";
      say(state, "You leave one chamber unentered. The Beast respects a guest who does not hunt.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.sentence && c.form !== "stone" && d.refusedHunt && !d.crush) {
        state.resources.stamina = Math.min(state.resources.staminaMax || 4, (state.resources.stamina || 0) + 1);
        say(state, "Underheart lets the guest go. The sentence stays intact. Stamina begins to return.");
        return finishMonth(state);
      }
      block(state, "the deep is not finished");
      return false;
    }
    block(state, "the ceiling ignores that");
    return false;
  }

  function actApril(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "facet";
      c.powers = "store";
      c.phase = "discover";
      say(state, "You become a facet. Light can be stored. While you are a facet, you cannot see the nursery.");
      return true;
    }
    if (action.type === "store") {
      if (!c.shifted) {
        block(state, "only a facet stores light");
        return false;
      }
      d.facets += 1;
      c.storedLight = Math.min(12, c.storedLight + 1);
      say(state, "Facet " + d.facets + " holds a little light. The center stays dim while you do.");
      return true;
    }
    if (action.type === "seat") {
      c.shifted = false;
      c.form = "wisp";
      c.powers = "approach";
      say(state, "You step toward the seat. Ani is already resting in the geode, small and exact.");
      return true;
    }
    if (action.type === "nursery") {
      if (c.shifted || d.facets < 2) {
        block(state, "the nursery shows only after stored facets, and never while you are one");
        return false;
      }
      d.nursery = true;
      c.storedLight = Math.max(1, c.storedLight - 1);
      c.weenie = true;
      c.phase = "discover";
      say(state, "Stored light drops. That drop is the Dim Nursery, drinking what the facets saved.");
      return true;
    }
    if (action.type === "rest") {
      if (!d.nursery || c.shifted || c.storedLight < 1) {
        block(state, "Ani rests only when the nursery is known and you are not a facet");
        return false;
      }
      c.storedLight = 1;
      c.dim = true;
      d.rested = true;
      c.phase = "ascend";
      c.sunk += 1;
      say(state, "You spend every stored light except the one Ani will not go below. Later months open dim.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.rested && c.storedLight === 1 && !c.shifted) {
        say(state, "Geodehall clears. The floor of light remains. It is not loot.");
        return finishMonth(state);
      }
      block(state, "the seat is not kept");
      return false;
    }
    block(state, "the geode ignores that");
    return false;
  }

  function actMay(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "weather") {
      d.weather += 1;
      d.shape = null;
      c.form = "weather";
      c.powers = "none";
      c.shifted = false;
      c.beat = Math.min(28, c.beat + 1);
      say(state, d.weather >= 4 ? "Four beats of weather. The month will not clear until you hold a shape." : "You let go. The soup has you.");
      return true;
    }
    if (action.type === "shape") {
      var shape = action.shape;
      if (shape !== "riddle" && shape !== "stone" && shape !== "bird" && shape !== "lamp") {
        block(state, "the churn accepts riddle, stone, bird, or lamp");
        return false;
      }
      if (shape === "stone") {
        if (!pay(state, "mana", 1)) {
          block(state, "a permanent hex costs mana or it melts");
          return false;
        }
        d.permanent += 1;
        c.beat = Math.min(28, c.beat + 1);
        c.powers = "solidify";
      } else if (shape === "riddle") {
        c.powers = "east";
        if (d.permanent >= 1) d.solder = true;
        say(state, "You do not move. The board slides east, toward the answer.");
      } else if (shape === "bird") {
        if (d.permanent > 0 && c.powers === "solidify") {
          block(state, "a bird cannot land on a hex you just made permanent");
          return false;
        }
        c.beat = Math.min(28, c.beat + 2);
        c.powers = "two-hex";
      } else {
        c.weenie = true;
        c.powers = "sight";
        say(state, "The lamp does not move you. Adjacent soup is visible for one beat.");
      }
      d.shape = shape;
      d.weather = 0;
      c.shifted = true;
      c.form = shape;
      c.phase = d.solder ? "ascend" : "discover";
      if (shape !== "riddle" && shape !== "lamp") {
        say(state, "Shape: " + shape + ". This law is the only law until you change.");
      }
      return true;
    }
    if (action.type === "ascend") {
      if (d.solder && d.shape === "riddle" && d.permanent >= 1 && d.weather < 4) {
        say(state, "The Nightburr comes up where soup was also stone, and you are a riddle when you pull it.");
        return finishMonth(state);
      }
      block(state, "the seam is still soldered");
      return false;
    }
    block(state, "the soup ignores that");
    return false;
  }

  function actJune(state, action) {
    var c = state.meta.cal;
    var d = c.d;
    if (action.type === "shift") {
      c.shifted = true;
      c.form = "year-closing";
      c.powers = "see-ahead";
      c.weenie = true;
      c.phase = "discover";
      say(state, "You become the year closing. Next year's shaft ghosts over the spiral. You cannot act there.");
      return true;
    }
    if (action.type === "week") {
      if (c.purse.common > 0) {
        c.purse.common -= 1;
        c.sunk += 1;
        d.sunkWeek = true;
      } else if (pay(state, "food", 1)) {
        d.sunkWeek = true;
      } else {
        block(state, "the spiral will not turn unless you sink something");
        return false;
      }
      c.beat = Math.min(28, c.beat + 4);
      say(state, "A week tightens. What you refused to spend is eaten. What you sank is safe.");
      return true;
    }
    if (action.type === "spiral") {
      c.beat = 28;
      d.seen = true;
      say(state, "Day 28. The center is the reset, and it is not a space.");
      return true;
    }
    if (action.type === "refuse") {
      if (c.beat < 28) {
        block(state, "you have not reached the last day");
        return false;
      }
      d.refused = true;
      d.seen = true;
      c.phase = "ascend";
      say(state, "You do not step into the center. The reset day belongs to no month.");
      return true;
    }
    if (action.type === "ascend") {
      if (d.seen && d.refused && d.sunkWeek && c.shifted && c.beat >= 28) {
        say(state, "June seals. The ghost of Umactilis was a promise, not a shortcut.");
        return finishMonth(state);
      }
      block(state, "the year does not close");
      return false;
    }
    block(state, "the spiral ignores that");
    return false;
  }

  var ACT = [
    actUmactilis,
    actJuly,
    actAugust,
    actSeptember,
    actOctober,
    actNovember,
    actDecember,
    actJanuary,
    actFebruary,
    actMarch,
    actApril,
    actMay,
    actJune,
  ];

  function guideUmactilis(state) {
    var d = state.meta.cal.d;
    if (state.meta.cal.phase === "silence" || !d.silenceHeard) return { type: "listen" };
    if (d.peels < 7) return { type: "shift" };
    if (!d.wound) return { type: "wound" };
    return { type: "ascend" };
  }
  function guideJuly(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (d.cracked) return { type: "vent" };
    if (!c.shifted) return { type: "shift" };
    if (d.lit < 2) return { type: "chamber" };
    if (d.cool < 0) return { type: "seek" };
    if (d.lit < 4) return { type: "chamber" };
    return { type: "ascend" };
  }
  function guideAugust(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted) return { type: "shift" };
    if (!d.stopped) return { type: "root" };
    return { type: "ascend" };
  }
  function guideSeptember(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (d.threaded) return { type: "ascend" };
    if (!c.shifted) return { type: "shift" };
    if (d.dissolved < 3) return { type: "dissolve" };
    if (!d.clog) return { type: "read" };
    return { type: "thread" };
  }
  function guideOctober(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (d.skipped) return { type: "ascend" };
    if (!c.shifted && !d.rejoined) return { type: "shift" };
    if (d.landings < 7) return { type: "climb" };
    if (!d.rejoined) return { type: "rejoin" };
    return { type: "ascend" };
  }
  function guideNovember(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted) return { type: "shift" };
    if (d.losses < 2) return { type: "loss" };
    if (d.fair < 3 && !(c.momentum > 0)) return { type: "walk" };
    if (d.fair < 3) return { type: "carry" };
    return { type: "ascend" };
  }
  function guideDecember(state) {
    var d = state.meta.cal.d;
    if (!d.pulsed) return { type: "shift" };
    if (d.ribs < 1) return { type: "approach" };
    if (!d.gap) return { type: "still" };
    if (d.jaw < 4) return { type: "jaw" };
    return { type: "ascend" };
  }
  function guideJanuary(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted) return { type: "shift" };
    if (d.bank < 1) return { type: "bank" };
    if (!d.rooted) return { type: "listen" };
    if (!d.refused) return { type: "refuse" };
    return { type: "ascend" };
  }
  function guideFebruary(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted) return { type: "shift" };
    if (!d.witnessed) return { type: "door" };
    if (d.offRing) return { type: "return" };
    if (!d.sealed) return { type: "seal" };
    return { type: "ascend" };
  }
  function guideMarch(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!d.sentence) return { type: "risk" };
    if (d.crush) return { type: "shift" };
    if (c.form === "stone") return { type: "guest" };
    if (!d.refusedHunt) return { type: "refuse" };
    return { type: "ascend" };
  }
  function guideApril(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted && d.facets < 2 && !d.rested) return { type: "shift" };
    if (c.shifted && d.facets < 2) return { type: "store" };
    if (c.shifted) return { type: "seat" };
    if (!d.nursery) return { type: "nursery" };
    if (!d.rested) return { type: "rest" };
    return { type: "ascend" };
  }
  function guideMay(state) {
    var d = state.meta.cal.d;
    if (d.permanent < 1) return { type: "shape", shape: "stone" };
    if (!d.solder || d.shape !== "riddle") return { type: "shape", shape: "riddle" };
    return { type: "ascend" };
  }
  function guideJune(state) {
    var c = state.meta.cal;
    var d = c.d;
    if (!c.shifted) return { type: "shift" };
    if (!d.sunkWeek) return { type: "week" };
    if (c.beat < 28) return { type: "spiral" };
    if (!d.refused) return { type: "refuse" };
    return { type: "ascend" };
  }

  var GUIDE = [
    guideUmactilis,
    guideJuly,
    guideAugust,
    guideSeptember,
    guideOctober,
    guideNovember,
    guideDecember,
    guideJanuary,
    guideFebruary,
    guideMarch,
    guideApril,
    guideMay,
    guideJune,
  ];

  var VERBS = [
    [
      { type: "listen", label: "Keep the silence" },
      { type: "shift", label: "Peel the shaft" },
      { type: "wound", label: "Read the scar" },
      { type: "ascend", label: "Leave the underlight" },
    ],
    [
      { type: "shift", label: "Become the wick" },
      { type: "chamber", label: "Kindle a mouth" },
      { type: "seek", label: "Find the cool wick" },
      { type: "stoke", label: "Overfeed the kiln" },
      { type: "vent", label: "Vent with ember-glass" },
      { type: "ascend", label: "Seal the kiln" },
    ],
    [
      { type: "shift", label: "Become the shed antler" },
      { type: "root", label: "Root an arch" },
      { type: "strike", label: "Strike the prey" },
      { type: "ascend", label: "Let the prey stop" },
    ],
    [
      { type: "shift", label: "Become dust" },
      { type: "dissolve", label: "Let a card dissolve" },
      { type: "read", label: "Read without turning" },
      { type: "thread", label: "Thread the needle" },
      { type: "ascend", label: "Leave the sieve" },
    ],
    [
      { type: "shift", label: "Split into flame and wick" },
      { type: "climb", label: "Climb one landing" },
      { type: "skip", label: "Skip a landing" },
      { type: "rejoin", label: "Rejoin at the summit" },
      { type: "ascend", label: "Keep the mountain" },
    ],
    [
      { type: "shift", label: "Become the reflection" },
      { type: "loss", label: "Trade at the painted price" },
      { type: "walk", label: "Already be walking" },
      { type: "carry", label: "Carry across the shut beat" },
      { type: "ascend", label: "Take the Ten Towns seal" },
    ],
    [
      { type: "shift", label: "Become the pulse" },
      { type: "approach", label: "Enter on the downbeat" },
      { type: "still", label: "Stand in the gap" },
      { type: "jaw", label: "Hold the jaw" },
      { type: "ascend", label: "Seat the tooth" },
    ],
    [
      { type: "shift", label: "Become a hold" },
      { type: "bank", label: "Bank the day" },
      { type: "listen", label: "Hear the burr" },
      { type: "refuse", label: "Refuse the last hold" },
      { type: "ascend", label: "Leave the clock unmoved" },
    ],
    [
      { type: "shift", label: "Become the extra day" },
      { type: "door", label: "Step at the painted door" },
      { type: "return", label: "Return to the ring" },
      { type: "seal", label: "Seal the painting" },
      { type: "ascend", label: "Keep February's length" },
    ],
    [
      { type: "risk", label: "Hear the ceiling" },
      { type: "shift", label: "Become stone" },
      { type: "guest", label: "Become a guest again" },
      { type: "refuse", label: "Leave a chamber unentered" },
      { type: "hunt", label: "Hunt the deep" },
      { type: "ascend", label: "Carry the sentence out" },
    ],
    [
      { type: "shift", label: "Become a facet" },
      { type: "store", label: "Store light" },
      { type: "seat", label: "Approach the seat" },
      { type: "nursery", label: "Notice the drop" },
      { type: "rest", label: "Rest Ani at the seat" },
      { type: "ascend", label: "Keep the floor of light" },
    ],
    [
      { type: "shape", shape: "stone", label: "Hold stone" },
      { type: "shape", shape: "riddle", label: "Hold a riddle" },
      { type: "shape", shape: "bird", label: "Hold a bird" },
      { type: "shape", shape: "lamp", label: "Hold a lamp" },
      { type: "weather", label: "Become weather" },
      { type: "ascend", label: "Pull the solder" },
    ],
    [
      { type: "shift", label: "Become the year closing" },
      { type: "week", label: "Let a week eat" },
      { type: "spiral", label: "Tighten to day 28" },
      { type: "refuse", label: "Refuse the center" },
      { type: "ascend", label: "Seal June" },
    ],
  ];

  function sameVerb(a, b) {
    if (!a || !b) return false;
    if (a.type !== b.type) return false;
    if (a.shape || b.shape) return a.shape === b.shape;
    return true;
  }

  function guided(state) {
    if (!state || state.done || !state.meta || !state.meta.cal) return { type: "ascend" };
    return GUIDE[state.meta.cal.monthIndex](state);
  }

  function verbs(state) {
    if (!state || !state.meta || !state.meta.cal) return [];
    var c = state.meta.cal;
    var g = state.done ? { type: "ascend" } : GUIDE[c.monthIndex](state);
    return VERBS[c.monthIndex].map(function (v) {
      return {
        type: v.type,
        shape: v.shape || null,
        label: v.label,
        lean: !!c.leaning && sameVerb(v, g),
      };
    });
  }

  function sync(state) {
    var c = state.meta.cal;
    state.meta.round = state.meta.turn || 0;
    state.meta.phase = c.phase;
    state.season = c.monthIndex + 1;
    state.clockStage = 0;
    state.meta.audioSlot = c.audioSlot;
    clampRes(state);
  }

  function open(state, opts) {
    opts = opts || {};
    var date = reckon(opts.now);
    if (date.kind !== "month") {
      date = reckon({ year: date.gregorian.year, month: date.kind === "leap" ? 2 : 6, day: date.kind === "leap" ? 28 : 29 });
    }
    state.filler = false;
    state.clockStage = 0;
    state.resources.warmth = 16;
    state.resources.food = 8;
    state.resources.ember = 4;
    state.resources.mana = 6;
    state.meta.turn = 0;
    state.meta.cal = {
      era: 47600,
      year: date.year,
      monthIndex: date.month - 1,
      monthName: date.monthName,
      beat: date.day,
      openedOn: date,
      leap: isLeap(date.gameYearGregorian + 1),
      shifted: false,
      powers: "wisp",
      form: "wisp",
      phase: "shift",
      cleared: [false, false, false, false, false, false, false, false, false, false, false, false, false],
      pity: 0,
      purse: { common: 0, uncommon: 0, rare: 0 },
      granted: 0,
      sunk: 0,
      storedLight: 8,
      dim: false,
      audioSlot: SLOTS[date.month - 1],
      silence: false,
      weenie: date.month - 1 === 4,
      leaning: false,
      boast: 0,
      director: "listen",
      coyote: 0,
      momentum: 0,
      spills: 0,
      party: ["Wisp", "Ani"],
      d: freshScratch(date.month - 1),
    };
    sync(state);
    say(
      state,
      "Year " +
        date.year +
        ", " +
        date.monthName +
        " " +
        date.day +
        ". Era 47600. The Ten Towns keep the wheel. The wisp leans in."
    );
    return state;
  }

  function accept(state) {
    state.meta.turn = (state.meta.turn || 0) + 1;
    if (state.meta.turn % 4 === 0) director(state);
  }

  function step(state, action, rng) {
    if (!state || state.done) return state;
    if (!state.meta || !state.meta.cal) return state;
    void rng;
    var c = state.meta.cal;
    if (!action || typeof action.type !== "string") {
      block(state, "that verb is not on this month");
      return state;
    }
    if (c.beat >= 28 && action.type !== "ascend" && action.type !== "refuse" && action.type !== "spiral" && action.type !== "seal") {
      spill(state);
      accept(state);
      sync(state);
      return state;
    }
    var ok = ACT[c.monthIndex](state, action, rng);
    if (!ok) return state;
    accept(state);
    sync(state);
    return state;
  }

  function noteIdle(state, ms) {
    if (!state || !state.meta || !state.meta.cal) return state;
    if (ms >= 40000) {
      state.meta.cal.leaning = true;
      state.meta.cal.director = "lean";
    }
    return state;
  }

  var api = {
    MONTHS: MONTHS,
    DOMAIN_NAMES: DOMAIN_NAMES,
    QUIET: QUIET,
    CROSS: QUIET,
    domainName: domainName,
    shownDomain: shownDomain,
    SLOTS: SLOTS,
    EPOCH_SHIFT: EPOCH_SHIFT,
    reckon: reckon,
    ratioTier: ratioTier,
    tierName: tierName,
    open: open,
    step: step,
    guided: guided,
    verbs: verbs,
    noteIdle: noteIdle,
    chaosRays: 8,
    slotGate: slotGate,
  };

  root.PlanesboundCalendarBoard = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
