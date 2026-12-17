/* Planesbound — Memory Isle reading (pure logic).
   The first quest used to complete by arriving at places.
   A bearing will not lock until the player commits one reading.
   The commitment sticks for the voyage and changes the bearing. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) root.PlanesboundIsleReading = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const READINGS = Object.freeze({
    hold: Object.freeze({
      id: "hold",
      label: "Hold the name",
      companionSide: true,
      bearingFatigueExtra: 0,
      journal:
        "Reading: you hold the name in the scar. The companion agrees. The Lighthouse pulse will lock clean.",
      companion: "Good. I will say it with you when the pulse asks.",
      isleAfter:
        "The scar keeps the name you chose. The Lighthouse pulse will lock clean from here.",
      bearingBlurb:
        "A clean Daystar pulse locks the Compass Orb on the name you kept. The hub road is straight.",
      bearingCompanion: "Name held. Home is a straight thought away.",
    }),
    release: Object.freeze({
      id: "release",
      label: "Let the memory go",
      companionSide: false,
      bearingFatigueExtra: 1,
      journal:
        "Reading: you let the memory go. The companion keeps the name anyway. The pulse will lock bent — the bearing costs extra fatigue.",
      companion: "I will keep it, then. You will feel the bend in the pulse.",
      isleAfter:
        "The scar is blank where the name was. The companion still has it. The Lighthouse pulse will lock bent, and the crossing costs.",
      bearingBlurb:
        "The Daystar pulse locks, but bent. The Compass Orb accepts a bearing you refused to hold. The crossing costs.",
      bearingCompanion: "You let it go. I still have the name. The pulse is bent.",
    }),
  });

  function reading(id) {
    return READINGS[id] || null;
  }

  function readingOf(flags) {
    return reading(flags && flags.isleReading);
  }

  function canLockBearing(flags) {
    return !!readingOf(flags);
  }

  function sceneBlurb(locationId, baseBlurb, flags) {
    const chosen = readingOf(flags);
    if (locationId === "lighthouse-bearing" && chosen) return chosen.bearingBlurb;
    if (locationId === "memory-isle" && chosen) return chosen.isleAfter;
    if (locationId === "memory-isle" && !chosen) {
      return `${baseBlurb} The Lighthouse bearing stays shut until you commit a reading.`;
    }
    return baseBlurb;
  }

  /**
   * Hint for the opening voyage, or null once the bearing is locked
   * (later objectives belong to the caller).
   */
  function sliceHint(objectives, flags, location) {
    const objs = objectives || {};
    if (!objs.embark || objs.bearing) return null;
    if (!objs.discover) {
      if (location === "memory-isle") return "Read the scars and commit";
      return "Seek a memory isle and read it";
    }
    const chosen = readingOf(flags);
    if (chosen && chosen.id === "release") return "Lock the bent Lighthouse bearing";
    if (chosen && chosen.id === "hold") return "Lock the clean Lighthouse bearing";
    return "Lock a Lighthouse bearing";
  }

  function bearingBlock() {
    return {
      journal:
        "Travel blocked: the Lighthouse will not lock a bearing until you commit a reading on the isle.",
      companion: "Read the scars. I will argue for the name. You choose, and it sticks.",
    };
  }

  function encounterCopy(companionName) {
    const who = companionName || "Your companion";
    return {
      title: "Isle scars — commit a reading",
      body: `${who} wants the name in the scar kept. You can refuse and let the memory go. Refusal still locks a bearing, but the pulse bends and the crossing costs 1 extra fatigue. This sticks for the voyage.`,
      choices: [
        { id: "hold", label: "Hold the name — agree", kind: "companion" },
        { id: "release", label: "Let the memory go", kind: "slip" },
      ],
    };
  }

  /**
   * Old saves completed "discover" by walking onto the isle.
   * Treat that as a held name so a bearing already in progress is not bricked.
   * Mutates and returns the save object.
   */
  function migrateSave(save) {
    if (!save || typeof save !== "object") return save;
    const flags = { ...(save.flags || {}) };
    if (reading(flags.isleReading)) {
      save.flags = flags;
      save.isleChecked = true;
      return save;
    }
    if (flags.isleReading) delete flags.isleReading;
    if (save.objectives && save.objectives.discover) {
      flags.isleReading = "hold";
      save.isleChecked = true;
    } else {
      // A skipped or garbage check is not a commitment. The isle can be read again.
      save.isleChecked = false;
    }
    save.flags = flags;
    return save;
  }

  return {
    READINGS,
    reading,
    readingOf,
    canLockBearing,
    sceneBlurb,
    sliceHint,
    bearingBlock,
    encounterCopy,
    migrateSave,
  };
});
