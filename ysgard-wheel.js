"use strict";

/**
 * Yggdrasil, first wheel of the outer plane Ysgard.
 * Story facing strings use & with no dash characters.
 * World hangs follow the modelled layers: crown on the first,
 * fire root on the second, forge root on the third, trunk between,
 * cold & downward roots below the named layers.
 */
(function () {
  var CHROME = {
    section: "Wheels",
    kicker: "First wheel",
    plots: "Plots",
    back: "Return to the wheel",
    prompt: "Tap a world on the rim or the trunk.",
  };

  var plane = {
    id: "ysgard",
    name: "Ysgard",
    epithet: "The Heroic Domains",
    kind: "Outer plane",
    alignment: "CG / CN",
    alignmentLong: "Chaotic Good leaning Chaotic Neutral",
    accent: "#9a7a38",
    art: "",
    artSlot: "ysgard",
    overview:
      "Broken earthbergs sail a sky of battle light. Death is a pause. Cowards do not stay. Courage is loved the way a forge loves heat, & it is just as willing to use a hero up.",
    inhabitants:
      "Petitioners who die well & wake hungry for the next fight. Giants, valkyries, & dwarven smiths in the roots. Kord & the Aesir keep halls on the crown.",
    layers: [
      { id: "ysgard", name: "Ysgard", epithet: "The earthbergs of glory" },
      { id: "muspelheim", name: "Muspelheim", epithet: "The fire peaks" },
      { id: "nidavellir", name: "Nidavellir", epithet: "The deep forges" },
    ],
    structure:
      "The first layer is continents that collide. The second is volcanic mountain. The third is cavern & anvil. Together they are one argument about how a life should be spent.",
    travel:
      "Arrive by falling, climbing, or being thrown. Gates favor mead halls & the moment before a charge. Healing that prevents a glorious scar is considered theft.",
    wheels: [
      {
        id: "yggdrasil",
        order: 1,
        name: "Yggdrasil",
        epithet: "Hung on the same stack",
        overview:
          "A living trunk turns as the first wheel of this outer plane. Halls sit in the leaves. Wells sit under the bark. Nine worlds hang from the rim & from the wood, each where the layers already say they belong.",
        worlds: [
          {
            id: "asgard",
            name: "Asgard",
            epithet: "Halls of the crown",
            layer: "ysgard",
            place: "rim",
            left: 50,
            top: 16,
            line: "Anyone who died well wakes hungry for the next fight.",
            hang: "Crown of the wheel, on the first layer, over the earthbergs of glory.",
          },
          {
            id: "vanaheim",
            name: "Vanaheim",
            epithet: "Fields beside the halls",
            layer: "ysgard",
            place: "rim",
            left: 80,
            top: 28,
            line: "The Vanir keep fields that never quite become guests of the crown.",
            hang: "Next crown bough, sunward, still on the first layer.",
          },
          {
            id: "alfheim",
            name: "Álfheim",
            epithet: "A country of light",
            layer: "ysgard",
            place: "rim",
            left: 20,
            top: 28,
            line: "Leaves hold a brightness that does not wait on a season.",
            hang: "Upper left of the wheel, with the first layer.",
          },
          {
            id: "midgard",
            name: "Midgard",
            epithet: "Bark of the span",
            layer: "trunk",
            place: "center",
            left: 50,
            top: 50,
            line: "Speech, harvest, & a short life sit on the bark.",
            hang: "On the trunk, between crown & root, in the middle of the wheel.",
          },
          {
            id: "jotunheim",
            name: "Jötunheim",
            epithet: "Shared sky",
            layer: "ysgard",
            place: "rim",
            left: 84,
            top: 50,
            line: "Giants walk where the ground turns wild & the halls stop.",
            hang: "Outer limb of the first layer.",
          },
          {
            id: "svartalfheim",
            name: "Svartálfheim",
            epithet: "Niðavellir",
            layer: "nidavellir",
            place: "rim",
            left: 24,
            top: 74,
            line: "Dwarven smiths keep the dark under the forges.",
            hang: "Low on the wheel, into the third layer.",
          },
          {
            id: "niflheim",
            name: "Niflheim",
            epithet: "Mist & ice",
            layer: "root",
            place: "rim",
            left: 16,
            top: 50,
            line: "Mist pools, & the ice has a throat.",
            hang: "Cold root, below the three named layers.",
          },
          {
            id: "muspelheim",
            name: "Muspelheim",
            epithet: "Peaks that burn",
            layer: "muspelheim",
            place: "rim",
            left: 76,
            top: 74,
            line: "Flame is the ground & the sky at once.",
            hang: "Fire root, into the second layer.",
          },
          {
            id: "helheim",
            name: "Helheim",
            epithet: "Kept below",
            layer: "root",
            place: "rim",
            left: 50,
            top: 84,
            line: "Names go down & do not all come back.",
            hang: "Downward root, at the bottom of the wheel, past the cold.",
          },
        ],
        plots: [
          {
            id: "wells",
            title: "Roots & wells",
            paragraphs: [
              "Urðarbrunnr is where the Norns stand, & fate is a thread they do not apologize for. Mímisbrunnr keeps Mímir under the water, & wisdom there is a drink with a price. Hvergelmir breaks upward through the cold, & Níðhöggr has been chewing the same root since before the halls had names.",
            ],
          },
          {
            id: "creatures",
            title: "Creatures",
            paragraphs: [
              "An eagle keeps the crown, & Veðrfölnir sits between its eyes as a hawk who watches the watcher. Ratatoskr runs the trunk with insults in both directions, a messenger who likes the work. Four stags browse the boughs: Dáinn, Dvalinn, Duneyrr, & Duraþrór. Serpents work beneath, & the one with a name that bites is Níðhöggr.",
            ],
          },
          {
            id: "nights",
            title: "Nine nights",
            paragraphs: [
              "The Allfather hangs on a windy bough, wounded by a spear of his own, given to himself. He stays until nine have passed & no fewer. He looks down, takes up the runes, & falls back with the shapes screaming in his hands. The keepers date the telling to the year 47600.",
            ],
            runes: "ᚠᚢᚦᚨᚱᚲᚷᚹ",
          },
          {
            id: "trembling",
            title: "Ragnarök",
            paragraphs: [
              "The last battle shakes every world at once, & the trunk trembles from root to crown. A bridge breaks. A serpent rises from the sea at the roots. A wolf runs the sky. The ash holds long enough for every hanger to feel it, & the wheel learns what an ending weighs.",
            ],
          },
          {
            id: "oak",
            title: "Iso tammi",
            paragraphs: [
              "A Finnish telling keeps a world tree of its own, the maailmanpuu, & a great oak that grew until it stole the light. On Lighthouse Island the keepers set that oak beside this ash. Two trunks, one idea, & the lamp remains the last true bearing. The parallel is flavor hung on this wheel, not a second country.",
            ],
          },
        ],
      },
    ],
  };

  function pushText(bucket, value) {
    if (typeof value === "string") {
      bucket.push(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(function (item) {
        pushText(bucket, item);
      });
      return;
    }
    if (value && typeof value === "object") {
      Object.keys(value).forEach(function (key) {
        if (key === "id" || key === "layer" || key === "place" || key === "artSlot" || key === "art") return;
        if (typeof value[key] === "number") return;
        pushText(bucket, value[key]);
      });
    }
  }

  function collectCopy() {
    var bucket = [];
    Object.keys(CHROME).forEach(function (key) {
      pushText(bucket, CHROME[key]);
    });
    pushText(bucket, plane);
    return bucket;
  }

  var api = {
    chrome: CHROME,
    plane: plane,
    collectCopy: collectCopy,
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundYsgard = api;
})();
