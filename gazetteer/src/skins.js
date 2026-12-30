/** Playable surveyor skins. Catalog only — no Three.js — so tests can load it. */

export const STORAGE_KEY = 'gazetteer.avatarSkin.v1';
export const DEFAULT_SKIN_ID = 'vellum-cartographer';
export const KEPT_SKIN_ID = 'roblox-surveyor';

const P = {
  dusk: pal(0x9e6657, 0x66707a, 0x7d8566, 0xc49a78, 0xc6a15a, 0x3a332c, 0xffb15a),
  ink: pal(0x2c3338, 0x1c2226, 0x8a6a52, 0xb08968, 0x9aa3a8, 0x1a1612, 0x9ad0ff),
  sage: pal(0x5d6b4e, 0x3e4636, 0xc4b07a, 0xc4a484, 0xb5894a, 0x3a332c, 0xd4f0a8),
  bone: pal(0xede0c7, 0x8d7b66, 0xa33b24, 0xe8d2b8, 0xc6a15a, 0x4a3a2c, 0xf6e7cf),
  sea: pal(0x1f6d62, 0x1d4c56, 0xd9fff0, 0x7aa8a0, 0x8fb8b0, 0x1a2c2c, 0x7dffd4),
  ember: pal(0xa33b24, 0x4a2418, 0xf0d2b0, 0xc47858, 0xd4a05a, 0x2a1810, 0xff7a3a),
  moon: pal(0x3d4a5c, 0x2a3340, 0xc5d8f0, 0xd8c8b8, 0xb8c4d0, 0x1c2028, 0xa8c8ff),
  brass: pal(0x6b4630, 0x3a2a20, 0xb5894a, 0xc49a78, 0xe0c070, 0x2a2018, 0xffd27a),
  moss: pal(0x3f5a38, 0x2a3824, 0x8fbc6a, 0x8aaa70, 0x6a7a48, 0x243018, 0xb8ff7a),
  ash: pal(0x5a534c, 0x3a3632, 0xc4b8a8, 0xa89888, 0x8a847c, 0x221e1a, 0xffc090),
  wine: pal(0x6a2438, 0x3a1824, 0xe8b0c0, 0xc49888, 0xc6a15a, 0x241018, 0xff90b0),
  frost: pal(0xd8e4ee, 0x8aa0b4, 0x4a6a88, 0xe8eef4, 0xc0d0dc, 0x3a4858, 0xd0f0ff),
  clay: pal(0xb56a42, 0x6a4030, 0xede0c7, 0xc48462, 0x8a5a38, 0x3a2418, 0xffb070),
  night: pal(0x1a1424, 0x120e18, 0x7a5cff, 0x8a7898, 0x6a5a88, 0x0e0a12, 0xb090ff),
  gold: pal(0xc4a05a, 0x6a5430, 0xf6efe4, 0xd4b48a, 0xf0d080, 0x3a2c18, 0xffe08a),
  kelp: pal(0x2a4a38, 0x1a3028, 0x6aaa78, 0x6a8a70, 0x4a6a58, 0x142018, 0x80ffb0),
};

function pal(cloth, pants, accent, skin, metal, boot, glow) {
  return { cloth, pants, accent, skin, metal, boot, glow };
}

function skin(id, name, family, body, head, extras, palette, note) {
  return { id, name, family, body, head, extras, palette, note, unlockableLater: false };
}

export const SKINS = [
  skin('vellum-cartographer', 'Vellum cartographer', 'surveyor', 'tall', 'point-hat', ['coat', 'satchel', 'scarf'], P.bone, 'Default play figure: tall hat, long coat, staff.'),
  { ...skin(KEPT_SKIN_ID, 'Block surveyor', 'kept', 'human', 'hood', ['cloak', 'hood', 'lantern'], P.dusk, 'The original block-built surveyor. Kept for later unlock; still selectable.'), unlockableLater: true },
  skin('hooded-wayfinder', 'Hooded wayfinder', 'surveyor', 'human', 'hood', ['cloak', 'scarf'], P.sage, 'Deep hood and short cape.'),
  skin('pauldron-warden', 'Pauldron warden', 'armor', 'bulk', 'helm', ['pauldrons', 'tabard'], P.brass, 'Broad matched shoulders.'),
  skin('masked-runner', 'Masked runner', 'scout', 'lanky', 'mask', ['sash', 'one-pauldron'], P.ink, 'Narrow body and one high shoulder.'),
  skin('horn-walker', 'Horn walker', 'wild', 'human', 'horns', ['leaf-cape'], P.moss, 'Twin horns on a walking figure.'),
  skin('bone-revenant', 'Bone revenant', 'undead', 'bone', 'skull', ['ribs', 'tatter'], P.ash, 'Thin limbs and a skull.'),
  skin('brim-sage', 'Brim sage', 'caster', 'tall', 'brim-hat', ['robe', 'beads'], P.moon, 'Wide hat and hanging robe.'),
  skin('wolf-scout', 'Wolf scout', 'beast', 'human', 'wolf', ['tail-bushy', 'fur-collar'], P.ash, 'Wolf head, bushy tail.'),
  skin('stag-herald', 'Stag herald', 'beast', 'tall', 'stag', ['antlers', 'cloak'], P.clay, 'Tall antlers above a coat.'),
  skin('owl-reader', 'Owl reader', 'beast', 'petite', 'owl', ['feather-cape', 'ear-tufts'], P.night, 'Round owl head and tufts.'),
  skin('fox-courier', 'Fox courier', 'beast', 'lanky', 'fox', ['tail-bushy', 'satchel'], P.ember, 'Fox ears and a courier bag.'),
  skin('bear-porter', 'Bear porter', 'beast', 'bulk', 'bear', ['pack', 'fur-collar'], P.clay, 'Heavy bear head and pack.'),
  skin('ram-guard', 'Ram guard', 'beast', 'stocky', 'ram', ['horns-curl', 'pauldrons'], P.ash, 'Curled ram horns.'),
  skin('hare-runner', 'Hare runner', 'beast', 'lanky', 'hare', ['ears-tall', 'tail-puff'], P.bone, 'Tall hare ears.'),
  skin('boar-breaker', 'Boar breaker', 'beast', 'stocky', 'boar', ['tusks', 'bristle'], P.clay, 'Tusks and a bristled back.'),
  skin('cat-shadow', 'Cat shadow', 'beast', 'lanky', 'cat', ['ears-tall', 'tail-thin'], P.ink, 'Cat ears and a thin tail.'),
  skin('crow-caller', 'Crow caller', 'beast', 'tall', 'crow', ['beak', 'feather-cape'], P.night, 'Crow beak and feather mantle.'),
  skin('goat-bell', 'Goat bell', 'beast', 'stocky', 'goat', ['horns', 'bell-collar'], P.sage, 'Goat horns and a neck bell.'),
  skin('lizard-scale', 'Lizard scale', 'beast', 'human', 'lizard', ['tail-thick', 'crest'], P.kelp, 'Snout, crest, thick tail.'),
  skin('frog-mire', 'Frog mire', 'beast', 'squat', 'frog', ['wide-feet', 'throat'], P.moss, 'Wide frog head on a squat body.'),
  skin('fish-tide', 'Fish tide', 'beast', 'human', 'fish', ['fins', 'tail-fan'], P.sea, 'Fish head and side fins.'),
  skin('beetle-plate', 'Beetle plate', 'insect', 'stocky', 'beetle', ['shell', 'antennae'], P.moss, 'Domed shell and antennae.'),
  skin('moth-lamp', 'Moth lamp', 'insect', 'petite', 'moth', ['wings-fold', 'antennae'], P.bone, 'Folded moth wings, lamp glow.'),
  skin('mantis-reed', 'Mantis reed', 'insect', 'lanky', 'mantis', ['arms-blade', 'antennae'], P.sage, 'Long mantis head and thin limbs.'),
  skin('spider-silk', 'Spider silk', 'insect', 'squat', 'spider', ['extra-legs', 'abdomen'], P.night, 'Abdomen and extra rear legs.'),
  skin('scarab-sun', 'Scarab sun', 'insect', 'stocky', 'scarab', ['shell', 'sun-disc'], P.gold, 'Scarab shell and a sun disc.'),
  skin('golem-cairn', 'Cairn golem', 'construct', 'block', 'golem', ['block-fists', 'moss-cap'], P.ash, 'Stacked stone blocks.'),
  skin('iron-automaton', 'Iron automaton', 'construct', 'block', 'gear-head', ['pipes', 'rivets'], P.brass, 'Riveted iron body.'),
  skin('clay-idol', 'Clay idol', 'construct', 'block', 'idol', ['carved-face', 'bands'], P.clay, 'Carved clay idol.'),
  skin('crystal-survey', 'Crystal survey', 'element', 'tall', 'crystal', ['shards', 'glow-core'], P.frost, 'Crystal head and shoulder shards.'),
  skin('ember-wick', 'Ember wick', 'element', 'human', 'flame', ['cinder-cape', 'glow-core'], P.ember, 'Flame head, cinder cape.'),
  skin('frost-rime', 'Frost rime', 'element', 'human', 'ice', ['ice-spikes', 'rime-cloak'], P.frost, 'Ice spikes along the back.'),
  skin('storm-vane', 'Storm vane', 'element', 'tall', 'cloud', ['vane', 'spark'], P.moon, 'Cloud head and a weather vane.'),
  skin('salt-pillar', 'Salt pillar', 'element', 'block', 'salt', ['crystal-crown', 'bands'], P.bone, 'Salt-block body.'),
  skin('brine-diver', 'Brine diver', 'sea', 'human', 'helm-glass', ['tank', 'fins'], P.sea, 'Glass helm and a back tank.'),
  skin('coral-warden', 'Coral warden', 'sea', 'stocky', 'coral', ['branch-crown', 'shell'], P.sea, 'Coral branches for a crown.'),
  skin('kelp-weaver', 'Kelp weaver', 'sea', 'tall', 'kelp', ['fronds', 'rope'], P.kelp, 'Kelp fronds hanging from the head.'),
  skin('urchin-guard', 'Urchin guard', 'sea', 'round', 'urchin', ['spikes', 'shell'], P.wine, 'Spiked round silhouette.'),
  skin('lantern-monk', 'Lantern monk', 'rite', 'human', 'lantern-head', ['robe', 'beads'], P.ember, 'Lantern for a head.'),
  skin('bell-keeper', 'Bell keeper', 'rite', 'stocky', 'bell-head', ['rope', 'tabard'], P.brass, 'Bell-shaped helm.'),
  skin('mask-rite', 'Rite mask', 'rite', 'tall', 'rite-mask', ['robe', 'staff-charm'], P.wine, 'Tall carved rite mask.'),
  skin('candle-choir', 'Candle choir', 'rite', 'petite', 'candle', ['wax-drip', 'robe'], P.bone, 'Candle head with drips.'),
  skin('incense-walker', 'Incense walker', 'rite', 'human', 'censer', ['smoke-cap', 'robe'], P.gold, 'Censer helm and smoke cap.'),
  skin('mushroom-cap', 'Mushroom cap', 'wild', 'squat', 'mushroom', ['spots', 'gills'], P.clay, 'Wide mushroom cap.'),
  skin('fern-dryad', 'Fern dryad', 'wild', 'tall', 'fern', ['leaves', 'bark'], P.moss, 'Fern crown and bark limbs.'),
  skin('bark-sentinel', 'Bark sentinel', 'wild', 'bulk', 'bark', ['branch-arms', 'moss-cap'], P.clay, 'Bark plates and branch stubs.'),
  skin('vine-binder', 'Vine binder', 'wild', 'lanky', 'vine', ['coils', 'leaves'], P.kelp, 'Vine coils around the torso.'),
  skin('pumpkin-lantern', 'Pumpkin lantern', 'wild', 'round', 'pumpkin', ['stem', 'glow-core'], P.ember, 'Carved pumpkin head.'),
  skin('cactus-pike', 'Cactus pike', 'wild', 'tall', 'cactus', ['spines', 'arms-pad'], P.sage, 'Column body with spines.'),
  skin('reed-piper', 'Reed piper', 'wild', 'lanky', 'reed', ['pipes', 'sash'], P.sage, 'Reed pipes on the back.'),
  skin('acorn-knight', 'Acorn knight', 'wild', 'petite', 'acorn', ['cap-helm', 'leaf-cape'], P.clay, 'Acorn-cap helm.'),
  skin('pine-warden', 'Pine warden', 'wild', 'tall', 'pine', ['needles', 'cone-pack'], P.moss, 'Pine-needle mantle.'),
  skin('paper-fold', 'Paper fold', 'craft', 'human', 'origami', ['crease-cape', 'tab'], P.bone, 'Folded-paper head and cape.'),
  skin('ink-brush', 'Ink brush', 'craft', 'tall', 'brush', ['scroll-pack', 'sash'], P.ink, 'Brush-tuft head.'),
  skin('map-roll', 'Map roll', 'craft', 'human', 'scroll-head', ['map-cape', 'satchel'], P.bone, 'Rolled-map helm.'),
  skin('compass-rose', 'Compass rose', 'craft', 'human', 'compass', ['needle', 'coat'], P.brass, 'Compass-rose helm.'),
  skin('sextant-mate', 'Sextant mate', 'craft', 'human', 'tricorn', ['coat', 'scope'], P.sea, 'Tricorn and a long coat.'),
  skin('quill-clerk', 'Quill clerk', 'craft', 'lanky', 'quill', ['vest', 'ink-pot'], P.ink, 'Quill tucked behind the head.'),
  skin('wax-seal', 'Wax seal', 'craft', 'stocky', 'seal', ['ribbon', 'coat'], P.wine, 'Wax-seal helm.'),
  skin('hourglass-step', 'Hourglass step', 'craft', 'tall', 'hourglass', ['sand-cape', 'bands'], P.gold, 'Hourglass silhouette on the head.'),
  skin('gear-tinker', 'Gear tinker', 'craft', 'stocky', 'gear-head', ['goggles', 'pack'], P.brass, 'Goggles and a gear helm.'),
  skin('kettle-smith', 'Kettle smith', 'craft', 'stocky', 'kettle', ['apron', 'tongs'], P.ash, 'Kettle helm and apron.'),
  skin('anvil-hand', 'Anvil hand', 'craft', 'bulk', 'helm', ['apron', 'hammer-back'], P.ash, 'Smith bulk with a back hammer.'),
  skin('loom-weaver', 'Loom weaver', 'craft', 'human', 'spool', ['thread-cape', 'sash'], P.wine, 'Spool helm and thread cape.'),
  skin('basket-gather', 'Basket gather', 'craft', 'petite', 'bonnet', ['basket', 'apron'], P.sage, 'Bonnet and a hip basket.'),
  skin('plow-hand', 'Plow hand', 'folk', 'stocky', 'straw-hat', ['overalls', 'kerchief'], P.clay, 'Straw hat and overalls.'),
  skin('mill-hand', 'Mill hand', 'folk', 'human', 'cap', ['apron', 'sack'], P.bone, 'Soft cap and a flour sack.'),
  skin('fisher-net', 'Fisher net', 'folk', 'human', 'souwester', ['net', 'boots-high'], P.sea, 'Rain hat and a slung net.'),
  skin('shepherd-crook', 'Shepherd crook', 'folk', 'human', 'wide-brim', ['cloak', 'fleece'], P.sage, 'Wide brim and fleece collar.'),
  skin('beekeeper-veil', 'Beekeeper veil', 'folk', 'human', 'veil-hat', ['smock', 'hive-pack'], P.gold, 'Veiled hat and hive pack.'),
  skin('miner-lamp', 'Miner lamp', 'folk', 'stocky', 'hardhat', ['lamp', 'pack'], P.ash, 'Hard hat with a brow lamp.'),
  skin('mason-cap', 'Mason cap', 'folk', 'stocky', 'flat-cap', ['apron', 'trowel-back'], P.clay, 'Flat cap and stone apron.'),
  skin('scribe-hood', 'Scribe hood', 'folk', 'lanky', 'hood', ['robe', 'ink-pot'], P.moon, 'Narrow scribe hood.'),
  skin('herald-tabard', 'Herald tabard', 'folk', 'tall', 'circlet', ['tabard', 'banner-back'], P.gold, 'Tabard and a short back banner.'),
  skin('knight-great', 'Great helm knight', 'armor', 'bulk', 'great-helm', ['pauldrons', 'cape'], P.ash, 'Great helm and cape.'),
  skin('knight-wing', 'Wing helm knight', 'armor', 'human', 'wing-helm', ['pauldrons', 'tabard'], P.moon, 'Winged helm, still camera-safe.'),
  skin('crest-helm', 'Crest helm', 'armor', 'human', 'crest-helm', ['pauldrons', 'kilt'], P.ember, 'Tall crest on a helm.'),
  skin('scale-hauberk', 'Scale hauberk', 'armor', 'human', 'coif', ['scales', 'cloak'], P.sea, 'Scale shirt and coif.'),
  skin('lamellar-east', 'Lamellar coat', 'armor', 'stocky', 'lamellar-helm', ['lamellar', 'sash'], P.brass, 'Lamellar plates and sash.'),
  skin('brigandine', 'Brigandine', 'armor', 'human', 'kettle-helm', ['brigandine', 'belt-wide'], P.clay, 'Studded brigandine.'),
  skin('fur-raider', 'Fur raider', 'armor', 'bulk', 'fur-helm', ['fur-collar', 'axe-back'], P.ash, 'Fur helm and heavy collar.'),
  skin('bone-armor', 'Bone armor', 'undead', 'bone', 'skull', ['bone-plates', 'tatter'], P.ash, 'Bone plates over a thin frame.'),
  skin('mummy-wrap', 'Mummy wrap', 'undead', 'human', 'wraps', ['bandages', 'amulet'], P.bone, 'Full bandage wraps.'),
  skin('wraith-veil', 'Wraith veil', 'undead', 'tall', 'veil', ['tatter', 'glow-core'], P.night, 'Veiled head and torn hem.'),
  skin('lich-crown', 'Crown lich', 'undead', 'tall', 'skull', ['crown', 'robe'], P.night, 'Skull under a thin crown.'),
  skin('ghost-sheet', 'Sheet ghost', 'undead', 'round', 'sheet', ['sheet-body', 'glow-core'], P.frost, 'Sheet silhouette that still walks.'),
  skin('jack-o-wisp', 'Wisp jack', 'undead', 'petite', 'pumpkin', ['wisp-orbs', 'tatter'], P.ember, 'Small pumpkin with orbiting wisps.'),
  skin('plague-doctor', 'Beak doctor', 'rite', 'tall', 'beak-mask', ['coat', 'hat-wide'], P.ink, 'Beak mask and long coat.'),
  skin('harlequin', 'Harlequin', 'folk', 'lanky', 'jester', ['motley', 'bells'], P.wine, 'Jester points and bells.'),
  skin('mime-stripe', 'Stripe mime', 'folk', 'human', 'beret', ['stripes', 'scarf'], P.ink, 'Beret and striped shirt.'),
  skin('clockwork-doll', 'Clockwork doll', 'construct', 'petite', 'doll', ['key-back', 'joints'], P.bone, 'Doll head and a back key.'),
  skin('marionette', 'Marionette', 'construct', 'lanky', 'doll', ['strings', 'joints'], P.wine, 'Visible control bar, still grounded.'),
  skin('totem-stack', 'Totem stack', 'rite', 'block', 'totem', ['stack-heads', 'bands'], P.clay, 'Stacked carved heads.'),
  skin('obelisk-walker', 'Obelisk walker', 'construct', 'tall', 'obelisk', ['glyphs', 'base'], P.ash, 'Tall stone needle body.'),
  skin('chest-mimic', 'Chest mimic', 'construct', 'squat', 'chest', ['lid', 'teeth'], P.brass, 'Walking chest with a lid.'),
  skin('barrel-stout', 'Barrel stout', 'construct', 'round', 'barrel', ['hoops', 'tap'], P.clay, 'Barrel body on short legs.'),
  skin('cauldron-witch', 'Cauldron witch', 'caster', 'petite', 'witch-hat', ['cauldron-pack', 'cloak'], P.night, 'Tall witch hat, small frame.'),
  skin('star-reader', 'Star reader', 'caster', 'tall', 'star-hat', ['robe', 'orbs'], P.moon, 'Star-point hat and orbiting orbs.'),
  skin('moon-veil', 'Moon veil', 'caster', 'tall', 'crescent', ['veil', 'robe'], P.frost, 'Crescent helm and veil.'),
];

const BY_ID = new Map(SKINS.map((item) => [item.id, item]));

export function skinById(id) {
  return BY_ID.get(id) || BY_ID.get(DEFAULT_SKIN_ID);
}

export function skinIndex(id) {
  const index = SKINS.findIndex((item) => item.id === id);
  return index < 0 ? SKINS.findIndex((item) => item.id === DEFAULT_SKIN_ID) : index;
}

export function cycleSkinId(id, dir) {
  const index = skinIndex(id);
  const next = (index + dir + SKINS.length) % SKINS.length;
  return SKINS[next].id;
}

export function sanitizeSkinId(id) {
  return BY_ID.has(id) ? id : DEFAULT_SKIN_ID;
}

function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadSkinId(storage) {
  try {
    const store = storage === undefined ? browserStorage() : storage;
    const raw = store?.getItem?.(STORAGE_KEY);
    if (!raw) return DEFAULT_SKIN_ID;
    return sanitizeSkinId(raw);
  } catch {
    return DEFAULT_SKIN_ID;
  }
}

export function saveSkinId(id, storage) {
  const clean = sanitizeSkinId(id);
  try {
    const store = storage === undefined ? browserStorage() : storage;
    store?.setItem?.(STORAGE_KEY, clean);
  } catch {
    /* private mode or missing storage */
  }
  return clean;
}

export function silhouetteKey(item) {
  return [item.body, item.head, [...item.extras].sort().join('+')].join('|');
}
