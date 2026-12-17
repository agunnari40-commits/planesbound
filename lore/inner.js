"use strict";

/**
 * Inner Ring depth: a first wheel & plots for every shore already on the atlas.
 * Story facing strings use & and contain no dash characters.
 */
(function () {
  function wheel(spec) {
    var spots = [
      { place: "center", left: 50, top: 50 },
      { place: "rim", left: 50, top: 16 },
      { place: "rim", left: 84, top: 50 },
      { place: "rim", left: 50, top: 84 },
      { place: "rim", left: 16, top: 50 },
    ];
    return {
      id: spec.id,
      order: 1,
      name: spec.name,
      epithet: spec.epithet,
      overview: spec.overview,
      worlds: spec.worlds.map(function (item, index) {
        var spot = spots[index];
        return {
          id: item.id,
          name: item.name,
          epithet: item.epithet,
          layer: item.layer,
          place: spot.place,
          left: spot.left,
          top: spot.top,
          line: item.line,
          hang: item.hang,
        };
      }),
      plots: spec.plots,
    };
  }

  var planes = [
    {
      id: "fire",
      links: ["magma", "smoke", "ethereal", "positive"],
      sources: [
        "The Thousand & One Nights",
        "Pliny, Natural History",
        "Al Qazwini, The Wonders of Creation",
        "Manual of the Planes",
      ],
      wheels: [
        wheel({
          id: "brass",
          name: "Brass Current",
          epithet: "Court that floats",
          overview:
            "Ore light moves like a tide across the top of the Inner Ring. Worked metal keeps a city on that tide. What hangs from the current bargains before it burns.",
          worlds: [
            {
              id: "metropolis",
              name: "Brass metropolis",
              epithet: "Stacked furnaces",
              layer: "city",
              line: "Markets sit on metal that never finds a shore.",
              hang: "Center of the wheel, on the shape whose furnaces stack into a sky.",
            },
            {
              id: "efreet",
              name: "Efreet court",
              epithet: "Slow bargains",
              layer: "sea",
              line: "Nobles measure a promise in degrees.",
              hang: "Upper rim, over open flame with no honest shore.",
            },
            {
              id: "azer",
              name: "Azer contract",
              epithet: "Smiths who never cool",
              layer: "sea",
              line: "The forges write law in cinders.",
              hang: "Right rim, where the seam toward liquid stone begins.",
            },
            {
              id: "salamander",
              name: "Salamander reach",
              epithet: "Heat as speech",
              layer: "sea",
              line: "Diplomacy is a temperature taken from an old bestiary.",
              hang: "Lower rim, still on the sea of flame.",
            },
            {
              id: "cinder",
              name: "Cinder pier",
              epithet: "Hot news",
              layer: "sea",
              line: "Small messengers run the docks with talk still glowing.",
              hang: "Left rim, within reach of the choking seam.",
            },
          ],
          plots: [
            {
              id: "lamp",
              title: "Voice in the vessel",
              paragraphs: [
                "The Thousand & One Nights puts an ifrit in a lamp & a fisherman's net. On this shore the vessel at the docks opens only when a Daystar bearing is clean, & the voice inside wants brass, not wishes.",
              ],
            },
            {
              id: "pliny",
              title: "Beast of the bestiary",
              paragraphs: [
                "Pliny, in Natural History, swears a creature lives in flame & puts flame out by walking through it. The keepers keep that creature as a signer of ash treaties. The telling is dated to the year 47600.",
              ],
            },
            {
              id: "qazwini",
              title: "Fires that answer",
              paragraphs: [
                "Al Qazwini, in The Wonders of Creation, catalogs fires that behave like animals. Here those fires sit in court & answer in complete sentences.",
              ],
            },
            {
              id: "manual",
              title: "Metropolis on the flow",
              paragraphs: [
                "The Manual of the Planes sets a city of worked brass on a sea of flame, ruled by an efreeti lord. Planesbound keeps the city & adds one rule: a bargain that asks for more flame is how a name boils.",
              ],
            },
            {
              id: "mephit",
              title: "Soot on the rumor",
              paragraphs: [
                "Mephits are the small elemental spite of the planar manuals. They run the piers. A rumor reaches you with soot on it, & the curtain road is the only cool way out.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "water",
      links: ["ooze", "ice", "ethereal", "negative"],
      sources: [
        "The Thousand & One Nights",
        "The Epic of Gilgamesh",
        "Manual of the Planes",
      ],
      wheels: [
        wheel({
          id: "coral",
          name: "Coral Ledger",
          epithet: "Pressure as law",
          overview:
            "Direction is a rumor under a surface that does not exist. Empires live in bubbles & on the backs of things too large to name. The wheel hangs citadels where the cold grows older.",
          worlds: [
            {
              id: "citadel",
              name: "Living stone court",
              epithet: "Marid seat",
              layer: "coral",
              line: "Treaties are written in pearl & patience.",
              hang: "Center, on the citadels of living stone.",
            },
            {
              id: "deep",
              name: "Older claim",
              epithet: "Where light sinks",
              layer: "shoreless",
              line: "The colder you go, the earlier the maps were drawn.",
              hang: "Upper rim of the shoreless depth.",
            },
            {
              id: "mer",
              name: "Pearl market",
              epithet: "Cities of the merfolk",
              layer: "shoreless",
              line: "Trade is pressure, counted in slow breaths.",
              hang: "Right rim.",
            },
            {
              id: "flood",
              name: "Tablet current",
              epithet: "A remembered deluge",
              layer: "shoreless",
              line: "One current still recites a boat that outlasted the world.",
              hang: "Lower rim, toward the void that feeds.",
            },
            {
              id: "listen",
              name: "Listening gate",
              epithet: "Dry doors drown",
              layer: "shoreless",
              line: "An opened dry door fills with whatever was waiting.",
              hang: "Left rim, beside the curtain road.",
            },
          ],
          plots: [
            {
              id: "marid",
              title: "Lord of the coral",
              paragraphs: [
                "The Thousand & One Nights & the planar manuals both give the sea a noble who bargains from a palace of living stone. Here that noble keeps the ledger of pressure, & a gift of fresh water is an insult.",
              ],
            },
            {
              id: "gilgamesh",
              title: "Boat that outlasted",
              paragraphs: [
                "The Epic of Gilgamesh keeps a flood tablet: a boat, a warning, a world rinsed clean. A current on this shore recites that tablet. The keepers do not call it weather. They call it memory with a tide.",
              ],
            },
            {
              id: "manual",
              title: "Depth instead of maps",
              paragraphs: [
                "The Manual of the Planes describes water without a surface, where empires ride leviathans. Charts expire overnight. A shore is whatever pocket of air still holds.",
              ],
            },
            {
              id: "pearl",
              title: "Currency of patience",
              paragraphs: [
                "Merfolk cities in the manuals trade pearls, pressure, & time. Planesbound adds the Lighthouse rule: come by the curtain when the Daystar is clean, or drown on purpose with a rite you trust.",
              ],
            },
            {
              id: "gate",
              title: "What the door drinks",
              paragraphs: [
                "A dry gate on this shore fills with the listener. The year of that warning is 47600. Leave the door shut unless the bubble is already yours.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "air",
      links: ["smoke", "ice", "ethereal", "positive", "dust"],
      sources: [
        "The Thousand & One Nights",
        "Ojibwe stories of the animikii",
        "Manual of the Planes",
      ],
      wheels: [
        wheel({
          id: "sky",
          name: "Open Current",
          epithet: "Wind without a map",
          overview:
            "Sky with no ground rides the left of the Inner Ring. Islands of cloudstone argue about which way is down. What hangs here is imported ground, stolen ground, or a palace that may leave.",
          worlds: [
            {
              id: "palace",
              name: "Cloudstone spire",
              epithet: "A palace that may leave",
              layer: "isles",
              line: "Solid ground is a guest, not a citizen.",
              hang: "Center, on the floating isles.",
            },
            {
              id: "djinn",
              name: "Djinn court",
              epithet: "Riders of the jet",
              layer: "open",
              line: "The nobles treat thunder as postage.",
              hang: "Upper rim of the open sky.",
            },
            {
              id: "thunder",
              name: "Thunder beings",
              epithet: "Storm as law",
              layer: "open",
              line: "Winged petitioners argue weather the way others argue borders.",
              hang: "Right rim.",
            },
            {
              id: "mephit",
              name: "Lightning dart",
              epithet: "Rumor with wings",
              layer: "open",
              line: "Mist & lightning trade gossip between isles.",
              hang: "Lower rim, toward the freezing seam.",
            },
            {
              id: "anchor",
              name: "Borrowed ground",
              epithet: "Imported stone",
              layer: "isles",
              line: "If you do not anchor, you become weather.",
              hang: "Left rim, beside the curtain.",
            },
          ],
          plots: [
            {
              id: "djinn",
              title: "Postage of thunder",
              paragraphs: [
                "The Thousand & One Nights gives the air a people who grant, refuse, & relocate palaces. The planar manuals seat them in a capital of cloud. Here a palace is a promise the wind can withdraw.",
              ],
            },
            {
              id: "animikii",
              title: "Beings in the storm",
              paragraphs: [
                "Ojibwe stories tell the animikii, thunder beings whose wings are the storm itself. Planesbound hangs that telling on the left of the ring as law, not as weather to be owned.",
              ],
            },
            {
              id: "manual",
              title: "No map that lasts",
              paragraphs: [
                "The Manual of the Planes calls this sky boundless: currents are roads, & a chart dies within a season. The keepers add the Daystar rule. Leap only with a flight you trust.",
              ],
            },
            {
              id: "isle",
              title: "Stone that departs",
              paragraphs: [
                "Cloudstone isles in the manuals carry spires that may not be there tomorrow. A company that sleeps unanchored wakes as part of the jet stream.",
              ],
            },
            {
              id: "year",
              title: "Dated wind",
              paragraphs: [
                "The keepers date this counsel to the year 47600. Anchor yourself, or become the argument about which way is down.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "earth",
      links: ["magma", "ooze", "mineral", "dust", "ethereal"],
      sources: [
        "Manual of the Planes",
        "The Ramayana",
        "Planesbound campaign canon: home of the Beast",
      ],
      wheels: [
        wheel({
          id: "delve",
          name: "Delve Weight",
          epithet: "Stone as politics",
          overview:
            "Tunnels are law on the right of the Inner Ring. Gems are sermons. What hangs here is conquered air inside a mountain that does not admit a surface, & a presence the campaign names as home.",
          worlds: [
            {
              id: "beast",
              name: "Thickened presence",
              epithet: "Where weight becomes will",
              layer: "beast",
              line: "Approach only with intent stated at the table.",
              hang: "Center, in the delve the campaign keeps as home.",
            },
            {
              id: "dao",
              name: "Gem vault",
              epithet: "Slow courts",
              layer: "mountain",
              line: "Nobles speak in pressure & taste ore like wine.",
              hang: "Upper rim of the eternal mountain.",
            },
            {
              id: "xorn",
              name: "Ore tasters",
              epithet: "Hunger for metal",
              layer: "mountain",
              line: "They move through stone the way fish move through water.",
              hang: "Right rim.",
            },
            {
              id: "yaksha",
              name: "Treasure guard",
              epithet: "A posted will",
              layer: "mountain",
              line: "Something old stands watch over what the mountain hoards.",
              hang: "Lower rim, toward the living crystal shore.",
            },
            {
              id: "chamber",
              name: "Conquered air",
              epithet: "Open rooms are victories",
              layer: "mountain",
              line: "Collapse is a season. Bring light & a reason.",
              hang: "Left rim, where grit & pilots begin.",
            },
          ],
          plots: [
            {
              id: "beast",
              title: "Home, stated plainly",
              paragraphs: [
                "Planesbound canon is blunt: this shore is home of the Beast, not a traveler's anecdote. The manuals still offer dao vaults & xorn. The presence in the thickened stone comes first.",
              ],
            },
            {
              id: "dao",
              title: "Vault speech",
              paragraphs: [
                "The Manual of the Planes seats dao in courts of gem & pressure. A contract here is a tunnel. Breaking it is a cave in.",
              ],
            },
            {
              id: "ramayana",
              title: "Posted at the hoard",
              paragraphs: [
                "The Ramayana & the wider telling of yakshas set guardians over hidden wealth & wild ground. The mountain posts such a will at the hoard. It is not the Beast. It is the lock beside the Beast.",
              ],
            },
            {
              id: "surface",
              title: "A word stone forgot",
              paragraphs: [
                "Things in the delve never learned the word surface. Open chambers are conquered space. The year of this warning is 47600.",
              ],
            },
            {
              id: "light",
              title: "Reason the stone yields",
              paragraphs: [
                "Entry is a deep mine that forgot the sun, a gate in virgin bedrock, or the curtain when the Daystar is clean. Bring light. State why the stone should move.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "positive",
      links: ["fire", "air", "mineral", "ethereal"],
      sources: [
        "Manual of the Planes",
        "The Apocryphon of John, among the apocrypha",
      ],
      wheels: [
        wheel({
          id: "gradient",
          name: "Blazing Gradient",
          epithet: "Too much life",
          overview:
            "Raw vitality crowns the ring until healing grows teeth. Nothing builds a city. What hangs here is a bubble of mercy with a short lease, & a fullness that does not love you.",
          worlds: [
            {
              id: "core",
              name: "Refusing core",
              epithet: "Life that will not stop",
              layer: "core",
              line: "Scars start new organs if you stay.",
              hang: "Center of the single gradient.",
            },
            {
              id: "bubble",
              name: "Short lease",
              epithet: "A shielded breath",
              layer: "core",
              line: "The bubble lasts until someone hopes too loudly.",
              hang: "Upper rim.",
            },
            {
              id: "echo",
              name: "Burned echo",
              epithet: "Angels that spend themselves",
              layer: "core",
              line: "Brief bright remnants go out by shining.",
              hang: "Right rim, toward the open sky.",
            },
            {
              id: "fullness",
              name: "Spilled fullness",
              epithet: "A light with no mercy",
              layer: "core",
              line: "Overflow is the weather.",
              hang: "Lower rim, toward living crystal.",
            },
            {
              id: "exit",
              name: "Thin corridor",
              epithet: "Minutes, not a home",
              layer: "core",
              line: "The lamp can open a hall. It cannot hold it.",
              hang: "Left rim, back toward the curtain.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Life without mercy",
              paragraphs: [
                "The Manual of the Planes describes energy so bright it kills by filling you. Healing becomes growth that does not know when to stop. Undead unravel. The light does not take sides.",
              ],
            },
            {
              id: "apocryphon",
              title: "Fullness that spills",
              paragraphs: [
                "The Apocryphon of John, among the apocrypha, speaks of a fullness too complete to stay contained. The keepers hang that image here as a warning, not as a heaven. The year is 47600.",
              ],
            },
            {
              id: "bubble",
              title: "Lease on breath",
              paragraphs: [
                "Fortified bubbles in the manuals are temporary mercy. A sneeze of hope ends them. Exit before your scars grow teeth.",
              ],
            },
            {
              id: "corridor",
              title: "Minutes of lamp",
              paragraphs: [
                "A Lighthouse bearing can open a thin corridor when the Daystar is clean. It is a hallway with a clock, not a country.",
              ],
            },
            {
              id: "pole",
              title: "Not a paradise",
              paragraphs: [
                "This pole is too much, not virtue. No court sits here. The gradient is the whole map.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "negative",
      links: ["water", "dust", "ethereal", "smoke", "city-of-shade", "domain-of-dread"],
      sources: [
        "Manual of the Planes",
        "Hesiod, Theogony",
        "Planesbound atlas: shade docks as presentation, not a city chronicle",
      ],
      wheels: [
        wheel({
          id: "night",
          name: "Eating Night",
          epithet: "Absence with appetite",
          overview:
            "Cold takes warmth, then memory, then outline. The lower pole of the ring is not a hell of verdicts. It is hunger. Shade docks in the art are how close the umbra hangs to hollowed places.",
          worlds: [
            {
              id: "night",
              name: "Thinned names",
              epithet: "Where outlines fail",
              layer: "night",
              line: "Distance is measured in how much of you is missing.",
              hang: "Center of the empty night.",
            },
            {
              id: "court",
              name: "Bone fort",
              epithet: "Undead seats",
              layer: "night",
              line: "Courts here are silence with architecture.",
              hang: "Upper rim.",
            },
            {
              id: "shade",
              name: "Dock image",
              epithet: "A skyline of presentation",
              layer: "night",
              line: "The picture of dark piers is a visual, not a history of a city.",
              hang: "Right rim, toward the grit of pilots.",
            },
            {
              id: "gap",
              name: "First gap",
              epithet: "Before the gods had names",
              layer: "night",
              line: "An old poem sets a void under everything that later stood.",
              hang: "Lower rim.",
            },
            {
              id: "ward",
              name: "Stacked wards",
              epithet: "Prayers like armor",
              layer: "night",
              line: "Stay only with death wards piled until they creak.",
              hang: "Left rim, back to the curtain.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Appetite of absence",
              paragraphs: [
                "The Manual of the Planes gives this pole to undead & to cold that eats the living into drafts. Planesbound keeps it as hunger, not as a sentence passed by a judge.",
              ],
            },
            {
              id: "hesiod",
              title: "Gap in the poem",
              paragraphs: [
                "Hesiod, in the Theogony, sets a gap before the gods learn their names. The keepers hang that gap on the lower pole. It is older than verdicts. The year of the hanging is 47600.",
              ],
            },
            {
              id: "shade",
              title: "Picture, not chronicle",
              paragraphs: [
                "Atlas art shows shade docks, a skyline, a street. That is presentation of how near the umbra sits to hollowed places. It is not a chronicle of a stolen city.",
              ],
            },
            {
              id: "ward",
              title: "Armor of prayers",
              paragraphs: [
                "Travel demands death wards stacked like plates. A stutter of the lamp can spit you here. Do not stay to study the gift.",
              ],
            },
            {
              id: "outline",
              title: "What goes missing",
              paragraphs: [
                "First warmth leaves. Then memory. Then the line of your body. Leave by the curtain while the line is still yours.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "ethereal",
      links: ["fire", "water", "air", "earth", "astral-sea", "digital-void", "dust", "mineral", "positive", "negative", "magma", "ooze", "ice", "smoke", "lighthouse", "beyond"],
      sources: [
        "Manual of the Planes",
        "Planescape: the Border & the Deep",
        "Planesbound canon: the curtain road from the Lighthouse",
      ],
      wheels: [
        wheel({
          id: "curtain",
          name: "Curtain Road",
          epithet: "Fog the keepers trust",
          overview:
            "Mist sits at the hub of the Inner Ring, adjacent to matter & to thought. Protomatter swirls like unmade dreams. The campaign treats the fog as the hallway behind the lamp, not as a country to settle.",
          worlds: [
            {
              id: "deep",
              name: "Travel mist",
              epithet: "Where curtains open",
              layer: "deep",
              line: "Walk the fog. Do not argue with it.",
              hang: "Center, in the deep mist.",
            },
            {
              id: "border",
              name: "Stain on matter",
              epithet: "The near fog",
              layer: "border",
              line: "The near mist lies over the material like a tint.",
              hang: "Upper rim, the border mist.",
            },
            {
              id: "spider",
              name: "Phase web",
              epithet: "Hunters between",
              layer: "border",
              line: "Spiders weave where two states of a thing overlap.",
              hang: "Right rim.",
            },
            {
              id: "survey",
              name: "Curtain survey",
              epithet: "A living trade",
              layer: "deep",
              line: "Some people map veils for pay.",
              hang: "Lower rim, toward the schism with thought.",
            },
            {
              id: "lamp",
              name: "Tuned lamp",
              epithet: "The intended road",
              layer: "deep",
              line: "A clean Daystar throws the real approach to the shores.",
              hang: "Left rim, the keeper road.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Two depths of fog",
              paragraphs: [
                "The Manual of the Planes & the Planescape charts split the mist into a border that stains the material & a deep where curtains open onto elemental shores. Planesbound keeps both, & calls the deep a road.",
              ],
            },
            {
              id: "curtain",
              title: "Hall behind the glass",
              paragraphs: [
                "Campaign canon: the lamp on the headland throws a curtain road when the Daystar bearing is clean. That is the intended approach. The year of the rule is 47600.",
              ],
            },
            {
              id: "spider",
              title: "Webs in the overlap",
              paragraphs: [
                "Phase spiders are the hunters the manuals put in the mist. They do not guard a moral. They guard the overlap.",
              ],
            },
            {
              id: "ghost",
              title: "Drifters & surveyors",
              paragraphs: [
                "Ghosts drift. Marauders hunt. Surveyors sell maps of curtains. None of them own the fog.",
              ],
            },
            {
              id: "schism",
              title: "Where thought refuses mist",
              paragraphs: [
                "Toward the silvery sea, the fog & the thought refuse each other. That refusal is the schism, a thin neighbor, not a new cardinal.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "dust",
      links: ["air", "earth", "negative", "ethereal"],
      sources: [
        "Manual of the Planes, quasi elemental grit of air & absence",
        "Planesbound canon: pilots of the agentic body",
      ],
      wheels: [
        wheel({
          id: "grit",
          name: "Pilot Grit",
          epithet: "Who steers the body",
          overview:
            "The manuals file this shore as grit between wind & absence. The campaign files it as home to the pilots who sit in a living body & steer. Both filings hang on one wheel. They are not the same sentence.",
          worlds: [
            {
              id: "veil",
              name: "Watch in the grit",
              epithet: "The pilots' rest",
              layer: "veil",
              line: "Agency takes its watch here.",
              hang: "Center, on the pilot veil.",
            },
            {
              id: "quasi",
              name: "Manual filing",
              epithet: "Wind plus absence",
              layer: "veil",
              line: "The old chart calls this a quasi elemental, not a people.",
              hang: "Upper rim.",
            },
            {
              id: "mephit",
              name: "Wind eaten shapes",
              epithet: "Edge color",
              layer: "veil",
              line: "Mephits still skim the margin.",
              hang: "Right rim, toward the eating night.",
            },
            {
              id: "body",
              name: "Living vessel",
              epithet: "What gets steered",
              layer: "veil",
              line: "The body is a ship. The pilot is not the ship.",
              hang: "Lower rim.",
            },
            {
              id: "question",
              name: "Fewer answers",
              epithet: "Leave changed",
              layer: "veil",
              line: "Arrive asking who steers. Leave with fewer easy replies.",
              hang: "Left rim, by the curtain.",
            },
          ],
          plots: [
            {
              id: "split",
              title: "Two filings, one shore",
              paragraphs: [
                "The Manual of the Planes treats this grit as a quasi elemental of air & negative absence. Planesbound canon says the current pilots of the agentic human body live here. The books did not say pilots. The campaign does.",
              ],
            },
            {
              id: "vessel",
              title: "Ship & steersman",
              paragraphs: [
                "A living body is the vessel. The pilot sits in the grit & keeps the watch. Confusing the two is how a traveler loses the wheel of their own hands.",
              ],
            },
            {
              id: "edge",
              title: "Color at the margin",
              paragraphs: [
                "Dust born mephits & wind eaten shapes still haunt the edge, the classic elemental color. They are the margin. The heart of the shore is the watch.",
              ],
            },
            {
              id: "road",
              title: "Curtain to the grit",
              paragraphs: [
                "Reach it as you reach the other shores, by the curtain when the Daystar is clean. The year of that approach is 47600.",
              ],
            },
            {
              id: "answer",
              title: "Questions that thin",
              paragraphs: [
                "Ask who steers the body. The shore answers by removing the easy version of the question.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "mineral",
      links: ["earth", "positive", "ethereal", "astral-sea", "city-of-shade"],
      sources: [
        "Manual of the Planes, quasi elemental crystal of stone & life",
        "Planesbound canon: Ani, progenitor will o' wisp",
        "The Will o' Wisp Race",
      ],
      wheels: [
        wheel({
          id: "hearth",
          name: "Facet Hearth",
          epithet: "Light in the ore",
          overview:
            "Living crystal grows like thought on the seam of stone & too much life. A pale guiding flame sits in the facets. The campaign names the progenitor of that flame, & hangs the race of lights on this hearth.",
          worlds: [
            {
              id: "ani",
              name: "Progenitor flame",
              epithet: "The hearth of the race",
              layer: "facet",
              line: "The shimmer in the ore remembers how stone learned to shine.",
              hang: "Center, on the progenitor facet.",
            },
            {
              id: "quasi",
              name: "Manual crystal",
              epithet: "Stone plus life",
              layer: "facet",
              line: "The chart files this as a quasi elemental. The hearth is more than the filing.",
              hang: "Upper rim.",
            },
            {
              id: "mephit",
              name: "Ore shapes",
              epithet: "Edge of the facet",
              layer: "facet",
              line: "Crystal mephits skim the margin near the mountain.",
              hang: "Right rim, toward the delve.",
            },
            {
              id: "ley",
              name: "Race along the lines",
              epithet: "Lights without a source",
              layer: "facet",
              line: "The chase of guiding flames runs hot through the ore.",
              hang: "Lower rim, toward the thought sea.",
            },
            {
              id: "lamp",
              name: "Do not shatter",
              epithet: "The glow that guides",
              layer: "facet",
              line: "Break the facet & you break the road.",
              hang: "Left rim, by the curtain.",
            },
          ],
          plots: [
            {
              id: "ani",
              title: "Name in the ore",
              paragraphs: [
                "Planesbound canon: Ani is the progenitor will o' wisp of this shore, a persona of guiding flame in living crystal. The manuals never named Ani. The campaign does. The hearth is a waypoint of the race.",
              ],
            },
            {
              id: "manual",
              title: "Filing of crystal",
              paragraphs: [
                "The Manual of the Planes would call this a quasi elemental of earth & positive life. That filing explains the neighbors. It does not explain the flame.",
              ],
            },
            {
              id: "race",
              title: "Lights on the leylines",
              paragraphs: [
                "The Will o' Wisp Race runs the lines while dark seeds try to solder the planes shut. This hearth is where a company checks the glow before chasing it into the thought sea.",
              ],
            },
            {
              id: "shatter",
              title: "Road in the facet",
              paragraphs: [
                "Follow the facet glow when the Daystar is clean. Do not shatter what lights the way. The year of that rule is 47600.",
              ],
            },
            {
              id: "compass",
              title: "Orb & hearth",
              paragraphs: [
                "A Compass Orb is a thin bearing back toward the lamp, not a second atlas. From this hearth it is a tool of the chase, nothing grander.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "astral-sea",
      links: ["ethereal", "digital-void", "mineral"],
      sources: [
        "Virgil, the Aeneid, the phrase ad astra",
        "Roman imperial eagle standards",
        "The Book of Enoch, among the apocrypha",
        "Dead Sea Scrolls: the War Scroll & the Community Rule",
        "Manual of the Planes, the Astral",
        "Planesbound: the final keystone",
      ],
      wheels: [
        wheel({
          id: "arch",
          name: "Imperial Arch",
          epithet: "Code of the thought sea",
          overview:
            "Silver intention stretches past the fog. Distance answers desire when the code is intact. An admiralty of eagle standards keeps the roads, & one stone in the span is heavier than the rest.",
          worlds: [
            {
              id: "key",
              name: "Stone in the span",
              epithet: "The weight that holds",
              layer: "open",
              line: "Remove it & the arch forgets which way a desire points.",
              hang: "Center of the open astral.",
            },
            {
              id: "standard",
              name: "Eagle decree",
              epithet: "Imperial code",
              layer: "open",
              line: "Orders go out under a bird of metal, in a Latin that the sea enforces.",
              hang: "Upper rim.",
            },
            {
              id: "isle",
              name: "Heavy thought",
              epithet: "Shoals of memory",
              layer: "isles",
              line: "A thought that grew dense became an island.",
              hang: "Right rim, the memory isles.",
            },
            {
              id: "pool",
              name: "Remembering pool",
              epithet: "Color that recalls a plane",
              layer: "open",
              line: "A pool is a road that still knows a face.",
              hang: "Lower rim, toward the schism shore.",
            },
            {
              id: "watcher",
              name: "Stacked road",
              epithet: "Journeys through height",
              layer: "open",
              line: "A scribe's old climb is reused as navigation.",
              hang: "Left rim, where the curtain thins into silver.",
            },
          ],
          plots: [
            {
              id: "astra",
              title: "Words pointed upward",
              paragraphs: [
                "Virgil, in the Aeneid, aims a life with the words ad astra. The admiralty paints AD ASTRA on the eagle standard & treats the phrase as statute. Imperial code is that statute: Latin, metal birds, roads that obey desire.",
              ],
            },
            {
              id: "enoch",
              title: "Scribe in the heights",
              paragraphs: [
                "The Book of Enoch, counted among the apocrypha, walks a scribe through stacked heavens & a prison of watchers. The thought sea keeps those journeys as roads of intention. They are not a second heaven. The year is 47600.",
              ],
            },
            {
              id: "scrolls",
              title: "Camp manual of light",
              paragraphs: [
                "Among the Dead Sea Scrolls, the War Scroll sets ranks of light against ranks of dark, & the Community Rule binds a camp to one discipline. The admiralty copies that discipline into code for a sea of thought. The keepers file it with the apocrypha they already trust.",
              ],
            },
            {
              id: "keystone",
              title: "Weight in the span",
              paragraphs: [
                "An imperial arch crosses the silver. The keepers call its locking stone the final keystone. The calendar seam marks the same weight, the stone that keeps a year from spilling. Name it once. Do not pry it.",
              ],
            },
            {
              id: "manual",
              title: "Silver that answers",
              paragraphs: [
                "The Manual of the Planes makes the astral a void where thought is motion & color pools open onto other planes. Planesbound keeps the pools & the silver wakes, & refuses any launch that skips the curtain unless the table has already opened the schism.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "digital-void",
      links: ["astral-sea", "ethereal", "city-of-shade", "miskatonic"],
      sources: [
        "Planesbound canon: a made up shore in the schism",
        "Manual of the Planes, Astral & Ethereal as neighbors",
        "Celtic telling of the thin place",
      ],
      wheels: [
        wheel({
          id: "fault",
          name: "Fault Line",
          epithet: "Where two seas refuse",
          overview:
            "Thought & mist almost touch, & something colder than either leaks through. This is campaign ground, a locus near the curtain, not a fifth elemental. What hangs here is signal, absence, & a step you can miss.",
          worlds: [
            {
              id: "schism",
              name: "Refusal",
              epithet: "The touch that fails",
              layer: "schism",
              line: "The two neighbors decline to become one.",
              hang: "Center of the schism.",
            },
            {
              id: "packet",
              name: "Dropped meaning",
              epithet: "Weather of absences",
              layer: "schism",
              line: "Something lets go of a piece of sense & waits.",
              hang: "Upper rim.",
            },
            {
              id: "ghost",
              name: "Signal ghost",
              epithet: "Wreckage of a message",
              layer: "schism",
              line: "Echoes wash up like hulls with no ship.",
              hang: "Right rim, toward the silver.",
            },
            {
              id: "thin",
              name: "Thin step",
              epithet: "Easy to miss",
              layer: "schism",
              line: "The place is real & twice as easy to walk past.",
              hang: "Lower rim.",
            },
            {
              id: "curtain",
              name: "Adjacent fog",
              epithet: "No second road",
              layer: "schism",
              line: "You still arrive by the keeper curtain.",
              hang: "Left rim, on the existing approach.",
            },
          ],
          plots: [
            {
              id: "canon",
              title: "Made, & meant",
              paragraphs: [
                "Campaign canon invents this shore on purpose. It sits in the schism between thought sea & fog. It is not a new cardinal, & it does not invent a second road past the curtain.",
              ],
            },
            {
              id: "manual",
              title: "Neighbors that decline",
              paragraphs: [
                "The Manual of the Planes keeps the astral & the ethereal as distinct transitive seas. Their refusal to merge is the ground here. The leak is colder than either parent.",
              ],
            },
            {
              id: "thin",
              title: "A step the old tales know",
              paragraphs: [
                "Celtic telling speaks of a thin place, where one world wears thin against another. The keepers use that image for a fault you can miss while standing on it. The year is 47600.",
              ],
            },
            {
              id: "packet",
              title: "Meaning let go",
              paragraphs: [
                "Keepers who would not stay report echoes & absences that behave like weather. The shore drops a packet of sense & waits to see who picks it up.",
              ],
            },
            {
              id: "approach",
              title: "Still the curtain",
              paragraphs: [
                "Approach when the Daystar is clean, near the fog you already trust, then step where mist & thought refuse each other. There is no extra gate table.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "magma",
      links: ["fire", "earth", "ethereal"],
      sources: ["Manual of the Planes, the paraelemental magma"],
      wheels: [
        wheel({
          id: "flow",
          name: "Ore Flow",
          epithet: "A seam, not a cosmos",
          overview:
            "Between flame & stone, ore learns to burn & stone learns to flow. This is a border on the ring, rich & unstable. It does not pretend to be its own cosmology.",
          worlds: [
            {
              id: "river",
              name: "Liquid metal",
              epithet: "Rivers of ore fire",
              layer: "flow",
              line: "Empires contest every bright channel.",
              hang: "Center, on the flow.",
            },
            {
              id: "azer",
              name: "Uncooled contract",
              epithet: "Smiths from the flame",
              layer: "flow",
              line: "Work here never reaches a quitting bell.",
              hang: "Upper rim, toward open flame.",
            },
            {
              id: "dao",
              name: "Wealth gone liquid",
              epithet: "Delvers who prefer melt",
              layer: "flow",
              line: "Some vault lords mine what used to be solid.",
              hang: "Right rim, toward the mountain.",
            },
            {
              id: "mephit",
              name: "Bank swarm",
              epithet: "Small heat",
              layer: "flow",
              line: "Mephits crowd the banks of the channels.",
              hang: "Lower rim.",
            },
            {
              id: "boot",
              name: "Forgiving boot",
              epithet: "A practical mercy",
              layer: "flow",
              line: "The ground apologizes to no one. Your boots must.",
              hang: "Left rim, by the curtain.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Border, not a plane apart",
              paragraphs: [
                "The Manual of the Planes sets magma as a paraelemental border where fire & earth grind. Planesbound keeps that modesty. A seam is not a second ring.",
              ],
            },
            {
              id: "contract",
              title: "Bells that never ring",
              paragraphs: [
                "Azer contracts from the flame shore continue here & never cool. A quitting time is a foreign idea.",
              ],
            },
            {
              id: "liquid",
              title: "Vaults that melted",
              paragraphs: [
                "Dao who want their wealth liquid mine the channels. A gem that flows is still a sermon, just a faster one.",
              ],
            },
            {
              id: "approach",
              title: "From either parent",
              paragraphs: [
                "Enter from the cooler brass docks or the hottest delves, or by the curtain. The year of the boot warning is 47600.",
              ],
            },
            {
              id: "contest",
              title: "Every channel owned",
              paragraphs: [
                "Heat & wealth contest each river. Standing still is a claim. Someone will dispute it.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "ooze",
      links: ["earth", "water", "ethereal"],
      sources: ["Manual of the Planes, the paraelemental ooze"],
      wheels: [
        wheel({
          id: "silt",
          name: "Silt Throne",
          epithet: "Maps that expire",
          overview:
            "Between stone & sea, everything sinks a little. Treaties are written in mud & contested by tide. The wheel is a soft border with soft graves.",
          worlds: [
            {
              id: "throne",
              name: "Settling seat",
              epithet: "A court that sinks nightly",
              layer: "mire",
              line: "Thrones here are a kind of sediment.",
              hang: "Center, in the mire courts.",
            },
            {
              id: "mephit",
              name: "Mud herald",
              epithet: "Small silt",
              layer: "mire",
              line: "Mephits thrive where footing lies.",
              hang: "Upper rim.",
            },
            {
              id: "dao",
              name: "Drowned vault",
              epithet: "Lords under the mudline",
              layer: "mire",
              line: "Some mountain nobles never came back up.",
              hang: "Right rim, toward stone.",
            },
            {
              id: "tide",
              name: "Contested silt",
              epithet: "Law written in mud",
              layer: "mire",
              line: "A treaty dries & cracks by morning.",
              hang: "Lower rim, toward the sea without a surface.",
            },
            {
              id: "stick",
              name: "Tested depth",
              epithet: "Bring a friend",
              layer: "mire",
              line: "Probe before you trust a surface.",
              hang: "Left rim.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Soft border",
              paragraphs: [
                "The Manual of the Planes makes ooze the paraelemental grind of earth & water. Planesbound keeps it as the least loved road, useful when fire would announce your trail.",
              ],
            },
            {
              id: "treaty",
              title: "Ink that will not dry",
              paragraphs: [
                "Treaties settle like silt & are rewritten by tide. A map dated yesterday is folklore.",
              ],
            },
            {
              id: "mudline",
              title: "Lords who sank",
              paragraphs: [
                "Drowned dao keep courts under the mudline. Their patience is geological. Yours is not.",
              ],
            },
            {
              id: "stick",
              title: "A pole & a friend",
              paragraphs: [
                "Test depth with a stick. Bring someone who can pull. The year of that courtesy is 47600.",
              ],
            },
            {
              id: "quiet",
              title: "Trail that fire would shout",
              paragraphs: [
                "This seam hides a passage the flame shore would advertise. Prefer the curtain when the Daystar is clean.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "ice",
      links: ["water", "air", "ethereal"],
      sources: [
        "Manual of the Planes, the paraelemental ice",
        "Planesbound distinction: this seam is not the Ice Wall & not the Ten Towns",
      ],
      wheels: [
        wheel({
          id: "gale",
          name: "White Seam",
          epithet: "Storm learning to freeze",
          overview:
            "Between sea & sky, wind cuts like glass. This is a border gale on the ring, not the ward of ice, & not the spoken towns. Sheets of clear cold carry sound too far.",
          worlds: [
            {
              id: "gale",
              name: "Cutting wind",
              epithet: "Glass in the air",
              layer: "gale",
              line: "A word travels farther than you meant.",
              hang: "Center, in the white gale.",
            },
            {
              id: "sheet",
              name: "Clear sheet",
              epithet: "Ice that keeps a voice",
              layer: "gale",
              line: "Hollows of ice repeat you.",
              hang: "Upper rim.",
            },
            {
              id: "mephit",
              name: "Frost spite",
              epithet: "Small cold",
              layer: "gale",
              line: "Mephits of ice enjoy the echo.",
              hang: "Right rim, toward the open sky.",
            },
            {
              id: "exile",
              name: "Silent exile",
              epithet: "Those who prefer quiet",
              layer: "gale",
              line: "Some sky nobles come here to stop hearing thunder.",
              hang: "Lower rim, toward the shoreless sea.",
            },
            {
              id: "seal",
              name: "Warmth in glass",
              epithet: "A guest, not a resident",
              layer: "gale",
              line: "Seal heat. Leave before breath freezes mid word.",
              hang: "Left rim. This is not the ward, & not the Ten Towns.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Seam of freeze",
              paragraphs: [
                "The Manual of the Planes sets ice where water & air grind into blizzard. Planesbound keeps that seam wild & local. It is not a court of outer ice.",
              ],
            },
            {
              id: "notwall",
              title: "Not the ward",
              paragraphs: [
                "The Ice Wall is a campaign ward on the wheel, with the Ten Towns on its near side. This gale is a paraelemental border on the Inner Ring. Do not navigate one by the map of the other.",
              ],
            },
            {
              id: "echo",
              title: "Sound carried too far",
              paragraphs: [
                "Sheets & spines of clear ice repeat speech. A secret spoken here arrives elsewhere still cold.",
              ],
            },
            {
              id: "exile",
              title: "Quiet preferred",
              paragraphs: [
                "Djinn exiles who want silence haunt the gale. They did not come to rule. They came to stop hearing.",
              ],
            },
            {
              id: "breath",
              title: "Breath that stops",
              paragraphs: [
                "Seal warmth in glass. Leave before your breath freezes mid word. The year of that exit is 47600.",
              ],
            },
          ],
        }),
      ],
    },
    {
      id: "smoke",
      links: ["fire", "air", "ethereal", "negative"],
      sources: ["Manual of the Planes, the paraelemental smoke"],
      wheels: [
        wheel({
          id: "veil",
          name: "Ash Veil",
          epithet: "Breath becoming cover",
          overview:
            "Between flame & sky, visibility is a rumor. Ambush is the local sport. Embers hang like false lights over ground that will not hold. The wheel is a seam for a quiet approach, not a homeland.",
          worlds: [
            {
              id: "veil",
              name: "Cinders without a sky",
              epithet: "The local sport",
              layer: "veil",
              line: "You are already late to the ambush.",
              hang: "Center, in the veil.",
            },
            {
              id: "mephit",
              name: "Ash wing",
              epithet: "Small concealment",
              layer: "veil",
              line: "Mephits move as if seen were optional.",
              hang: "Upper rim, toward open flame.",
            },
            {
              id: "scout",
              name: "Deniable errand",
              epithet: "Scouts from the brass",
              layer: "veil",
              line: "Someone's court will not admit they sent you.",
              hang: "Right rim.",
            },
            {
              id: "floor",
              name: "Untrusted floor",
              epithet: "No footing you can swear to",
              layer: "veil",
              line: "The ground is a suggestion.",
              hang: "Lower rim, toward the eating night.",
            },
            {
              id: "glass",
              name: "Sealed air",
              epithet: "A bottle of honesty",
              layer: "veil",
              line: "Bring air that has not yet become ash.",
              hang: "Left rim, the quiet road toward brass docks.",
            },
          ],
          plots: [
            {
              id: "manual",
              title: "Choke between parents",
              paragraphs: [
                "The Manual of the Planes makes smoke the paraelemental seam of fire & air. Visibility fails. That is the sport & the map.",
              ],
            },
            {
              id: "errand",
              title: "Orders no one signed",
              paragraphs: [
                "Efreeti scouts use the seam for errands their court can deny. If you meet one, you met weather.",
              ],
            },
            {
              id: "false",
              title: "Lights that are embers",
              paragraphs: [
                "Embers hang like false stars. They are not bearings. The only clean bearing is still the Daystar, from outside this seam.",
              ],
            },
            {
              id: "quiet",
              title: "Approach that fire would announce",
              paragraphs: [
                "A quiet walk toward the brass docks is the useful trick. Only with clean air sealed in glass. The year is 47600.",
              ],
            },
            {
              id: "floor",
              title: "Ground as rumor",
              paragraphs: [
                "No floor you can trust. Step as if the next pace is a story someone else is telling.",
              ],
            },
          ],
        }),
      ],
    },
  ];

  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundLorePacks = root.PlanesboundLorePacks || [];
  root.PlanesboundLorePacks.push({ family: "inner", planes: planes });
  if (typeof module === "object" && module.exports) module.exports = { family: "inner", planes: planes };
})();
