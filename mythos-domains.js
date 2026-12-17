/* Thirteen domains, each with its own bones. Ani named the months and the guides.
 * Umactilis is Custom. December is Elemental. June is Alien.
 * Year Day and Leap Day have no domain. Era 47600. Towns are the Ten Towns.
 */
(function (root) {
  "use strict";

  const MELODY = ["coldharrow", "kettlecross", "owlgate", "drumrest"];
  const ARROWS = ["ember", "touch", "thorn", "ear", "anchor", "star", "mirror", "scale"];
  const VERA_BASE = [
    {
      prompt: "What are you, here at the lip of the water?",
      choices: ["A wisp peeled out of a skin", "A soldier of the ice", "A name in a ledger"],
      answer: 0,
    },
    {
      prompt: "What hangs over the roads when the star is awake?",
      choices: ["A circle of markets", "A blank coin", "The eight arrowed star"],
      answer: 2,
    },
    {
      prompt: "What does the quiet peel keep?",
      choices: ["A marketplace", "Silence", "A drum from the towns"],
      answer: 1,
    },
    {
      prompt: "Where does Ani stand while the peel is quiet?",
      choices: ["In the center, singing", "On the lip, outside the silence", "She does not exist"],
      answer: 1,
    },
    {
      prompt: "What count do the keepers give the era?",
      choices: ["47600", "The year the lamp was new", "A blank year"],
      answer: 0,
    },
    {
      prompt: "How many towns keep their speech on the near side of the ice?",
      choices: ["Twelve", "Ten", "The roads have no towns"],
      answer: 1,
    },
  ];
  const VERA_ORDINARY = {
    prompt: "What walks back to you when you rise out of the thorns?",
    choices: ["The cost you paid", "A new town", "A gear"],
    answer: 0,
  };
  const VERA_DECEMBER = {
    prompt: "What morning is this?",
    choices: ["Year 2026, December 2, Elemental", "The first morning of the womb", "A morning with no number"],
    answer: 0,
  };

  const DOMAINS = [
    {
      id: "umactilis",
      name: "Umactilis",
      epithet: "The Womb Cipher",
      form: "quiet",
      soundSlot: "silence",
      puzzleId: "peel-the-cipher",
      ruleId: "speak-one-new-truth",
      palette: { fog: "#c8c2b4", bg: "#e6e1d6", key: "#f7f1e4", accent: "#8a93a3", ground: "#d9d3c6" },
      guide: null,
      weenie: "The only stone with a pulse is the month that is awake.",
      bones:
        "A membrane, then an intersection. Four roads of pale stone meet where color has not been invented yet. Above them a ring of thirteen stones. No horizon. The ground is faintly warm.",
      rule:
        "You cannot see the roads until you peel. The peel is the shift into quiet. After that, the only true act is one sentence you have not spent before. The same truth will not open the ring twice.",
      look: "Severe and enormous. Fog eats the ends of the roads. After the peel the color drains and the sound goes with it.",
      soul: "The moment before a word. Everything later borrows its silence from here.",
      unready: "The membrane is still on you.",
      reveal:
        "The intersection answers. Thirteen roads were always here. You only needed to be thin enough to see them.",
      ani: {
        arrive: "I stay on the lip. The cross does not take a second voice.",
        shift: "There. The skin came away. I still will not step onto the stone.",
        discover: "You said it. The roads heard a truth that was not a repeat.",
        ascend: "Come back to the lip. I kept your name where the silence could not take it.",
      },
    },
    {
      id: "solmaris",
      name: "Solmaris",
      epithet: "The Unlit Sun",
      form: "touch",
      soundSlot: "muffled-heart",
      puzzleId: "town-melody",
      ruleId: "sight-is-a-liar",
      palette: { fog: "#140e09", bg: "#070504", key: "#e7b15a", accent: "#3a2414", ground: "#1a120c" },
      guide: {
        id: "vestra",
        name: "Vestra",
        voice: "Where are you going? You already know. But you do not. Not yet.",
      },
      weenie: "Four of the Ten Towns sing. The slowest is the first.",
      bones:
        "You stand inside a hollow sphere. A black sun the size of a house turns in the middle and gives no light. The inner skin is a shallow sea you can walk. Ten towns are carved in relief, each with its own pulse.",
      rule:
        "Eyes report a void until the body has already been somewhere. Shift into touch. The towns you have not touched are not dark. They are absent. Memory, not sight, draws them back.",
      look: "Scale misbehaves. A wall is at your hand, then a mile off. Shadows walk without owners. Candle gold is the only warm thing, and it belongs to Vestra, who burns from the feet upward.",
      soul: "A memory you are sure you have, and cannot open with your mind.",
      unready: "Sight reports a void. The towns are in the hands.",
      reveal:
        "The unlit sun does not catch fire. It catches a note. The sphere falls away and the thirteen domains sit on the dark as constellations.",
      ani: {
        arrive: "Do not ask me to look for you. Vestra already asked, and then she answered herself.",
        shift: "Good. You put the eyes away. The sea will tell the hands.",
        discover: "That was the melody. Coldharrow first, because it is the patient one.",
        ascend: "I can see the map now, and I still do not trust it without your hands.",
      },
    },
    {
      id: "thraen",
      name: "Thraen",
      epithet: "The Thorn Month",
      form: "thorn",
      soundSlot: "growth",
      puzzleId: "three-honest-costs",
      ruleId: "every-step-is-priced",
      palette: { fog: "#0c1610", bg: "#07110c", key: "#b7d6b0", accent: "#1d3a28", ground: "#102016" },
      guide: {
        id: "corvus",
        name: "Corvus",
        voice: "You will pay the red first. Everyone does. Or the memory of rain. I did that one.",
      },
      weenie: "Three gates, each one labeled with a price, not a riddle.",
      bones:
        "A forest that grows downward. Trunks leave the sky and take root in the ground, or the other way. The geometry refuses to sign the contract. Thorns are the walls, the paths, and the doors.",
      rule:
        "Forward motion spends something you are. Not your light. A color, a second form, the memory of rain. The gate tells you the price before you pay. What you pay comes back only when you ascend.",
      look: "Deep green, black sap, a silver edge where a thorn takes the little light there is. The ground breathes. Growth is visible, and fast, and not unkind.",
      soul: "Pruning. Honest about the cut. It asks. It does not steal.",
      unready: "The thorns will not price a shape that is still only a wisp.",
      reveal: "The three prices were the path. The center of the wood is a quiet stump that has already grown back.",
      ani: {
        arrive: "Corvus is what is left after too many honest payments. Listen, and do not try to fill him in.",
        shift: "You grew a barb. The gates can read you now.",
        discover: "Red, then the second form, then the rain. I watched. I did not pay for you.",
        ascend: "The costs are walking back. Do not spend them twice in the same hour.",
      },
    },
    {
      id: "voynich",
      name: "Voynich",
      epithet: "The Unreadable",
      form: "ear",
      soundSlot: "quill",
      puzzleId: "three-hum-locks",
      ruleId: "script-will-not-yield",
      palette: { fog: "#24180f", bg: "#140e0a", key: "#e6d2a4", accent: "#5c3a22", ground: "#2a1c12" },
      guide: {
        id: "cypher",
        name: "Cypher",
        voice: "The letters move because you looked. Stop looking. The hum does not move.",
      },
      weenie: "Three rings. Count the ripples, not the ink.",
      bones:
        "A scriptorium with no floor you trust. Slabs stand in a drift of vellum. Every mark rearranges when it is read. The only stable things are three rings that hum.",
      rule:
        "Ink is a liar here. Shift into the ear. Locks open when their ripple count matches the room, not when a letter is named. What you learn, you keep: later domains may still hide words, and you will feel them instead.",
      look: "Brown black, bone colored slabs, ink that never sits. The quill sound walks around the head. Cypher is a small flame writing on himself.",
      soul: "A book that stays a book only if you stop demanding it be language.",
      unready: "The quill writes nothing a mouth can use.",
      reveal: "The manuscript opens on a page with no letters, and the hum stays in your chest for the roads ahead.",
      ani: {
        arrive: "I will not read this to you. Cypher tried that. The page ate the sentence.",
        shift: "Ears, then. I will stand where the hum is loudest and say nothing.",
        discover: "Three, then five, then two. You felt it. I am proud and I am not going to write it down.",
        ascend: "Keep the hum. Some later door will pretend to be a word.",
      },
    },
    {
      id: "astralis",
      name: "Astralis",
      epithet: "The Sea Between",
      form: "anchor",
      soundSlot: "held-note",
      puzzleId: "chronology-tethers",
      ruleId: "drift-unless-anchored",
      palette: { fog: "#16304a", bg: "#071018", key: "#d5e6f5", accent: "#7eb0c8", ground: "#0c1a28" },
      guide: {
        id: "tidal",
        name: "Tidal",
        voice: "Click. The long click is a pier. The short click is a mistake you are already leaving.",
      },
      weenie: "Five fragments, lit in the order of the months you have already been.",
      bones:
        "No floor. Pieces of other domains drift in a silver dark. A single note is held so long it becomes a place. Tidal is a wisp poured into the shape of a whale, and speaks in clicks.",
      rule:
        "Unanchored, the sea keeps whatever you offer and puts you somewhere else. Shift into the anchor, then tether the fragments in calendar order. If you have already ascended the unlit sun, your hands remember, and the drift will take an offering even from the wrong skin.",
      look: "Weightless, vast, a stomach drop with nothing under it. Fragments tumble: a thorn, a slab, a town relief, a scrap of membrane, a chord of sea.",
      soul: "The distance between promises. You cross it by agreeing to be heavy for a moment.",
      unready: "The drift takes the tether before it can knot.",
      reveal: "The sea crystallizes. The fragments become a chart you can walk, not a chart you can only mourn.",
      ani: {
        arrive: "Tidal is kinder than the sea. That is not the same as safe.",
        shift: "You made a weight. Hold it. I am tying my light to yours.",
        discover: "Umactilis, Solmaris, Thraen, Voynich, and this sea. In that order. The note changed key.",
        ascend: "We can come back here without falling through. I want you to know I was afraid.",
      },
    },
    {
      id: "khaos",
      name: "Khaos",
      epithet: "The Star",
      form: "star",
      soundSlot: "all-noise",
      puzzleId: "eight-arrow-order",
      ruleId: "every-shift-misfires",
      palette: { fog: "#1a1020", bg: "#07060c", key: "#f2e2ff", accent: "#c45a2c", ground: "#120e18" },
      guide: {
        id: "eris",
        name: "Eris",
        voice: "All thirteen voices at once, and then one of them is laughing.",
      },
      weenie: "Eight arrows. Not a point more. Walk them in the order they were drawn.",
      bones:
        "The eight arrowed star, large enough to stand inside. Each arrow is a road and a mistake. The noise contains every other domain's sound, playing together, badly, beautifully.",
      rule:
        "A shift never does only what you asked. Each arrow adds a side effect: color runs, weight flips, a memory speaks out of turn. The order of the eight forms is the only stable law. Miss one and the star starts the count again.",
      look: "Flicker. No two frames share a palette for long. The arrows stay, which is how you know you have not been thrown out of the world.",
      soul: "Wonder with its teeth in. The star is not chaos as a mess. It is chaos as a signature.",
      unready: "The star has not finished its eight.",
      reveal: "The eighth arrow locks. You keep the misfire, and it will ride along with later peels, adding one extra truth you did not request.",
      ani: {
        arrive: "Eris is all of us, badly layered. I am in there. Do not answer every voice.",
        shift: "That one took. Something else came with it. Leave the something else. Take the arrow.",
        discover: "Eight. I counted on my fingers and then I remembered I am a light.",
        ascend: "You can carry a little of this. Not all of it. I will not let you carry all of it.",
      },
    },
    {
      id: "vera",
      name: "Vera",
      epithet: "The True Voice",
      form: "mirror",
      soundSlot: "delayed-voice",
      puzzleId: "seven-unflinching-answers",
      ruleId: "a-lie-expels",
      palette: { fog: "#efe6d4", bg: "#1c140c", key: "#f6e7b2", accent: "#8a6a32", ground: "#cbb892" },
      guide: {
        id: "veer",
        name: "Veer",
        voice: "I say the sentence you almost did. Then I wait to see if you flinch.",
      },
      weenie: "Your double, standing in the water, asking with your mouth.",
      bones:
        "A still pool under a pale vault. Veer is your shape, one pace ahead, made of the same light. Whatever you almost say, the water says three heartbeats later.",
      rule:
        "Only the true answer may stand on the pool. A lie does not wound you to nothing. It puts you back on the lip, and it may dim you, and it will not put you out. On the second morning of Vera the seventh question is the December door, and on every other day it is not.",
      look: "Gold on dark water. Two wisps. Seven thin stones. No ornament but the eight arrows, small, inlaid in the near lip, where Ani can see them and the silence cannot.",
      soul: "Being known, without being hunted for it.",
      unready: "Veer will not ask a shape that is not your mirror.",
      reveal: "Veer steps out of the pool and remains. The delay in the voice becomes a thing you can use on other roads: the truth arrives a little late, and still arrives.",
      ani: {
        arrive: "Veer is the second wisp. I am not jealous. I am careful.",
        shift: "There you are, twice. Answer the one in the water. I will keep the one on the stone.",
        discover: "You did not flinch. I felt the December door in that last answer, if it is that morning.",
        ascend: "Veer is coming with us. Say so if you did not want company. I will not pretend I cannot hear you.",
      },
    },
    {
      id: "ixcore",
      name: "Ixcore",
      epithet: "The Machine Heart",
      form: "gear",
      soundSlot: "tick",
      puzzleId: "calendar-gears",
      ruleId: "every-act-moves-the-works",
      palette: { fog: "#2a2418", bg: "#12100c", key: "#e0a15a", accent: "#8a8478", ground: "#3a3428" },
      guide: {
        id: "icore",
        name: "Icore",
        voice: "One, then one, then the count you already are.",
      },
      weenie: "Three gears. They want the month, the day, and the eight.",
      bones:
        "A heart made of gears large enough to walk through. Teeth pass like doors. Icore speaks in counts that become words if you stay for the whole revolution.",
      rule:
        "Nothing here is still. A touch advances a gear. The works are solved when the three great wheels show the awake month, the awake day, and eight, for the star. Set them wrong and the whole heart takes one step you did not choose.",
      look: "Brass, iron, oil shine kept matte. One warm lamp inside the axle. The tick is the room.",
      soul: "Arithmetic as devotion. The calendar is not a decoration. It is the mechanism.",
      unready: "A bare wisp does not catch the teeth.",
      reveal: "The axle lines up with the day you are actually in. Icore says your name in ordinary speech, once, and then goes back to counting, out of shyness.",
      ani: {
        arrive: "Icore is the third wisp. He will pretend not to know me. He knows me.",
        shift: "You have teeth now. Put them on the wheels.",
        discover: "Month, day, eight. The heart believed you.",
        ascend: "We can leave the tick running. It does not need us to watch, which is a kindness.",
      },
    },
    {
      id: "myrthos",
      name: "Myrthos",
      epithet: "Found Memory",
      form: "memory",
      soundSlot: "choir-whisper",
      puzzleId: "five-memories-one-story",
      ruleId: "inhabit-what-is-not-yours",
      palette: { fog: "#3a2a30", bg: "#140c10", key: "#f0d0c8", accent: "#6a4050", ground: "#2a1820" },
      guide: {
        id: "mnemosyne",
        name: "Mnemosyne",
        voice: "This face is the sea. This face is the thorn. I wear the one you are about to enter.",
      },
      weenie: "Five frames, hung in the air, each one a memory that does not belong to you.",
      bones:
        "A gallery with no walls. Frames drift. Inside them: the wound before the roads, the peel, the ten towns under an unlit sun, the true voice in the water, the tooth that counts.",
      rule:
        "Shift into memory and you stop being the visitor. You are the room's recollection for a moment. Put the five in the order the domains themselves remember, or they remain other people's weather.",
      look: "Ash rose, layered translucent faces, whisper sized sound. The frames are huge when you face them and small when you look away.",
      soul: "The tenderness of inheriting a story you did not earn, and telling it straight anyway.",
      unready: "These memories will not open for a light that is still only itself.",
      reveal: "The five frames become one corridor. You can walk back into any domain's memory from here, and it will be the same corridor.",
      ani: {
        arrive: "Mnemosyne has my face in the stack. Be gentle with it. It is not the best one.",
        shift: "You are wearing a memory. It is heavier than it looks.",
        discover: "Wound, peel, towns, voice, tooth. That is the story the rooms tell when they think no one is keeping score.",
        ascend: "You can come back for the parts you skipped. They will still be true.",
      },
    },
    {
      id: "dreama",
      name: "Dreama",
      epithet: "The Sleep Walk",
      form: "dream",
      soundSlot: "music-box",
      puzzleId: "emotion-walls",
      ruleId: "the-dreamer-is-stronger-and-less-obedient",
      palette: { fog: "#1a2740", bg: "#0a1020", key: "#f7e1a8", accent: "#35507a", ground: "#12182a" },
      guide: {
        id: "soma",
        name: "Soma",
        voice: "We are asleep. That is why the ceiling is so far. Do not wake the part that argues.",
      },
      weenie: "A corridor too tall. The walls open for a feeling, not a key.",
      bones:
        "You are asleep and also walking. The labyrinth is the sleep. Walls the height of weather. A music box repeats, and the repeat is never quite the same melody.",
      rule:
        "The dream self can pass doors the waking light cannot, and it will not always take the turn you picked. Shift into the dream. The walls answer a sequence of feelings: tide, then coal, then bone. Any other order and the corridor grows a new corner.",
      look: "Vast vertical dark, a low camera, soft lamps like moons that forgot to be round. Not a nursery. A place your stomach notices.",
      soul: "Power with the reins in the other hand. You trust it because the music box tells the truth a little wrong, on purpose.",
      unready: "The walls ignore a wisp that is still awake.",
      reveal: "The last wall folds. You can fall asleep on purpose, later, on other roads, and find the layer that was behind them.",
      ani: {
        arrive: "Soma is half here. I will speak slowly so the asleep half can catch up.",
        shift: "Your edges went soft. I have you by the bright part.",
        discover: "Tide, coal, bone. The corridor agreed to be a corridor.",
        ascend: "Wake up on the rise, not before. I want you to see the height once more.",
      },
    },
    {
      id: "hortus",
      name: "Hortus",
      epithet: "The Hidden Garden",
      form: "root",
      soundSlot: "rain-glass",
      puzzleId: "feed-the-awake-month",
      ruleId: "the-garden-answers-the-flame",
      palette: { fog: "#102018", bg: "#07140e", key: "#d7f2c8", accent: "#c5a059", ground: "#163024" },
      guide: {
        id: "eden",
        name: "Eden",
        voice: "I am the leaves. Speak to the rain if you want me. I hear it better.",
      },
      weenie: "One stalk in the spiral is awake. It is the month you are actually in.",
      bones:
        "The garden at the center, which is also nowhere near the center until you are in it. Thirteen stalks in a spiral. Rain on a glass sky. Eden is rooted and will not walk, so the leaves do the talking.",
      rule:
        "The plants take the color of your flame and they take the date. Feed them glass, then ember, then the name of the month that is awake. A different month wants a different last meal. If the thorns have already given your costs back, the garden lets the first feeding be a gift you already paid.",
      look: "Wet green, brass seed heads, rain you can see as strokes of light. The spiral is large. You are the size of a spark in a greenhouse that has no walls, only weather.",
      soul: "A promise kept in dirt. Every domain's bone is asleep under a stalk.",
      unready: "Roots will not take a flame that has not gone into the ground.",
      reveal: "The awake stalk opens. Under it, not a treasure: the white seam of the world's skeleton, close enough to touch.",
      ani: {
        arrive: "Eden will not come to you. That is fine. I was tired of guides who hover.",
        shift: "You went down instead of up. I did not know you could. I am delighted.",
        discover: "The month ate. I heard the rain change, which is Eden saying yes.",
        ascend: "Look down once while we rise. The bones are really there. I was not being poetic.",
      },
    },
    {
      id: "skelos",
      name: "Skelos",
      epithet: "The Skeleton",
      form: "bone",
      soundSlot: "bone-dry",
      puzzleId: "trace-the-spine",
      ruleId: "the-architecture-is-visible",
      palette: { fog: "#1a1c20", bg: "#07080a", key: "#f4efe6", accent: "#9aa3ad", ground: "#121418" },
      guide: {
        id: "marrow",
        name: "Marrow",
        voice: "You have been walking the spaces between us. Now you are on the bone.",
      },
      weenie: "A spine the size of a nave. Three ribs are marked: silence, voice, tooth.",
      bones:
        "The skeleton of the whole game, admitted. Vertebrae the size of chapels. Ribs overhead like a pale cathedral. Between them, tiny, the other domains glow in their own colors, too far to be copies and too exact to be decorations.",
      rule:
        "Shift into bone and you can walk the spine without falling into a rib's world. Trace silence, then voice, then tooth. That is the order the body remembers. Any other order and the spine flexes and puts you back at the skull.",
      look: "Bone white on almost black. Dry sound, close, like a finger on a cup. No flesh. The wonder is the scale, and the fact that you recognize every rib.",
      soul: "Seeing the making, and not being reduced by it. The bones are beautiful because the rooms were.",
      unready: "The spine will not hold a soft shape.",
      reveal: "The ribs lock. Through the last one you can hear a heartbeat that is not yours, and it is in your teeth.",
      ani: {
        arrive: "Marrow does not comfort. I will do that, quietly, from this vertebra.",
        shift: "You are a thin light on a long bone. I can see every domain from here. Do not rush.",
        discover: "Silence, voice, tooth. The body agreed.",
        ascend: "The heartbeat is the next road. If you are afraid, be afraid next to me.",
      },
    },
    {
      id: "vyrn",
      name: "Vyrn",
      epithet: "The Dragon",
      form: "scale",
      soundSlot: "heartbeat",
      puzzleId: "four-beats-in-the-teeth",
      ruleId: "the-heart-is-the-clock",
      palette: { fog: "#2a0c0c", bg: "#140606", key: "#ffb089", accent: "#6a1a14", ground: "#1a0808" },
      guide: {
        id: "vesryl",
        name: "Vesryl",
        voice: "Count it in your teeth. The ears lie about the size.",
      },
      weenie: "The heart, filling the mouth of the world, and the beat you can feel.",
      bones:
        "You are inside the mouth and also inside the chest. Teeth like pillars. A heart the color of a coal that refused to die, pulsing so large the ribs disappear when it swells. This domain is not a month. The calendar only leans on it.",
      rule:
        "Shift into scale. The heart accepts four beats matched to its own. A slightly late beat still counts once, the way a hand still catches a door. A wild slap does not. Nothing you do here can put your light out. The dragon is not hungry for you. It is keeping time.",
      look: "Crimson black, tooth ivory, the heart as the sun of this place. The camera sits between two teeth. When the heart crests, the whole mouth is a lantern.",
      soul: "Awe with a pulse. Not a monster to kill. A vast animal whose heartbeat is the metronome under the thirteen months.",
      unready: "Bare light slips on the tooth. Grow a scale.",
      reveal:
        "The eye opens, far up, a gold slit. You are the reflection in it. The beat stays in your teeth on every road after this one.",
      ani: {
        arrive: "Vesryl lives in the enamel. I am not going to pretend I am calm.",
        shift: "Scales. Good. When the heart is largest, answer it.",
        discover: "Four. I felt them in my teeth too. I did not know I had teeth.",
        ascend: "We can go. The eye will still be open when we look back. That is the promise.",
      },
    },
  ];

  const CANON = {
    umactilis: "Custom",
    solmaris: "Archfey",
    thraen: "Fiend",
    voynich: "Celestial",
    astralis: "Undead",
    khaos: "Aberration",
    vera: "Elemental",
    ixcore: "Construct",
    myrthos: "Dragon",
    dreama: "Giant",
    hortus: "Monstrosity",
    skelos: "Outsider",
    vyrn: "Alien",
  };
  const CELESTIAL_EMBLEM = { id: "star_of_chaos", rays: 8 };

  const BY_ID = Object.create(null);
  for (const d of DOMAINS) {
    d.canon = CANON[d.id] || d.name;
    BY_ID[d.id] = d;
  }

  function questionSet(cal) {
    const last = cal && cal.monthId === "vera" && cal.day === 2 ? VERA_DECEMBER : VERA_ORDINARY;
    return VERA_BASE.concat([last]);
  }

  function turnGear(index, value) {
    const span = index === 1 ? 29 : 14;
    return ((value || 0) + 1) % span;
  }

  function membraneAction(state) {
    if (!state || state.domainId !== "umactilis" || state.form !== "quiet") return null;
    if (state.phase === "discovered" || state.phase === "ascended") return null;
    return { type: "discover", truth: solution("umactilis", state).truth };
  }

  function solution(domainId, state) {
    const cal = (state && state.calendar) || { monthIndex: 6, day: 2, monthId: "vera" };
    switch (domainId) {
      case "umactilis":
        return { kind: "truth", truth: "i am a light that was inside a skin" };
      case "solmaris":
        return { kind: "seq", key: "order", seq: MELODY.slice() };
      case "thraen":
        return { kind: "seq", key: "pay", seq: ["red", "second", "rain"] };
      case "voynich":
        return { kind: "seq", key: "rings", seq: [3, 5, 2] };
      case "astralis":
        return {
          kind: "seq",
          key: "tether",
          seq: ["umactilis", "solmaris", "thraen", "voynich", "astralis"],
        };
      case "khaos":
        return { kind: "shifts", seq: ARROWS.slice() };
      case "vera":
        return { kind: "choices", seq: questionSet(cal).map((q) => q.answer) };
      case "ixcore":
        return { kind: "seq", key: "gears", seq: [cal.monthIndex + 1, cal.day, 8] };
      case "myrthos":
        return { kind: "seq", key: "memories", seq: ["wound", "peel", "towns", "voice", "tooth"] };
      case "dreama":
        return { kind: "seq", key: "hues", seq: ["tide", "coal", "bone"] };
      case "hortus":
        return { kind: "seq", key: "grow", seq: ["glass", "ember", cal.domainId || "quiet"] };
      case "skelos":
        return { kind: "seq", key: "trace", seq: ["silence", "voice", "tooth"] };
      case "vyrn":
        return { kind: "beats", count: 4 };
      default:
        return { kind: "none" };
    }
  }

  function secretFor(domainId, cal) {
    if (!cal) return null;
    if (domainId === "vera" && cal.monthId === "vera" && cal.day === 2) {
      return {
        id: "december-door",
        line: "The second morning of the true voice. The December door is only this wide today.",
      };
    }
    if (domainId === "vyrn" && (cal.monthId === "skelos" || cal.silent)) {
      return {
        id: "tooth-calendar",
        line: cal.silent
          ? (cal.monthId === "leap" ? "Leap Day" : "Year Day") + " keeps no domain. The heart does not count this morning."
          : "Bone month. The dragon counts your ribs with you.",
      };
    }
    if ((domainId === "dreama" || domainId === "umactilis") && cal.silent) {
      return {
        id: "cross-silence",
        line: (cal.monthId === "leap" ? "Leap Day" : "Year Day") + " keeps no domain. The morning stays quiet.",
      };
    }
    if (cal.monthId === domainId && cal.day === 1 && domainId !== "vyrn") {
      const row = BY_ID[domainId];
      return {
        id: domainId + "-opening",
        line: "The first morning of " + (row ? row.name : domainId) + " opens a door that is shut on every other day.",
      };
    }
    return null;
  }

  const api = {
    DOMAINS,
    CANON,
    CELESTIAL_EMBLEM,
    ORDER: DOMAINS.map((d) => d.id),
    byId: (id) => BY_ID[id] || null,
    MELODY,
    ARROWS,
    questionSet,
    solution,
    secretFor,
    turnGear,
    membraneAction,
  };

  root.PlanesboundMythosDomains = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
