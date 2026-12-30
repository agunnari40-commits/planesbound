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
  skin('snail-shell', 'Snail shell', 'beast', 'squat', 'snail', ['shell', 'wide-feet'], P.moss, 'Coiled shell and eyestalks.'),
  skin('crab-claw', 'Crab claw', 'beast', 'stocky', 'crab', ['claws', 'shell'], P.ember, 'Wide crab shell and claws.'),
  skin('turtle-dome', 'Turtle dome', 'beast', 'squat', 'turtle', ['shell', 'wide-feet'], P.kelp, 'Domed turtle shell.'),
  skin('hedgehog-spine', 'Hedgehog spine', 'beast', 'petite', 'hedgehog', ['spines', 'tail-puff'], P.clay, 'Spine coat on a small frame.'),
  skin('bat-dusk', 'Bat dusk', 'beast', 'lanky', 'bat', ['wings-fold', 'ears-tall'], P.night, 'Tall bat ears and folded wings.'),
  skin('swan-reed', 'Swan reed', 'beast', 'tall', 'swan', ['cloak', 'tail-fan'], P.bone, 'Long swan neck and fan tail.'),
  skin('penguin-tide', 'Penguin tide', 'beast', 'squat', 'penguin', ['scarf', 'wide-feet'], P.ink, 'Tuxedo body and short beak.'),
  skin('octopus-ink', 'Octopus ink', 'sea', 'round', 'octopus', ['tentacles', 'glow-core'], P.wine, 'Bulb head and hanging tentacles.'),
  skin('jelly-drift', 'Jelly drift', 'sea', 'round', 'jelly', ['tentacles', 'glow-core'], P.frost, 'Bell head with trailing threads.'),
  skin('seahorse-coil', 'Seahorse coil', 'sea', 'lanky', 'seahorse', ['fins', 'crest'], P.sea, 'Curled snout and back crest.'),
  skin('lobster-reef', 'Lobster reef', 'sea', 'stocky', 'lobster', ['claws', 'antennae'], P.ember, 'Claws and long antennae.'),
  skin('camel-dune', 'Camel dune', 'beast', 'tall', 'camel', ['pack', 'sash'], P.gold, 'Hump pack and long neck.'),
  skin('yak-wool', 'Yak wool', 'beast', 'bulk', 'yak', ['fleece', 'horns'], P.ash, 'Shaggy yak coat and horns.'),
  skin('moose-marsh', 'Moose marsh', 'beast', 'tall', 'moose', ['antlers-palm', 'cloak'], P.clay, 'Palmate antlers above a coat.'),
  skin('otter-brook', 'Otter brook', 'beast', 'lanky', 'otter', ['tail-thick', 'scarf'], P.sea, 'Sleek otter head and thick tail.'),
  skin('sealion-surf', 'Sealion surf', 'sea', 'stocky', 'sealion', ['fins', 'wide-feet'], P.sea, 'Flipper arms and a round head.'),
  skin('flamingo-marsh', 'Flamingo marsh', 'beast', 'tall', 'flamingo', ['tail-fan', 'sash'], P.wine, 'Long neck and one raised knee.'),
  skin('heron-still', 'Heron still', 'beast', 'tall', 'heron', ['cloak', 'crest'], P.moon, 'Long heron beak and crest.'),
  skin('peacock-fan', 'Peacock fan', 'beast', 'human', 'peacock', ['fan-tail', 'crest'], P.sea, 'Eye-spot fan behind the hips.'),
  skin('dragonfly-reed', 'Dragonfly reed', 'insect', 'lanky', 'dragonfly', ['wings-fold', 'tail-thin'], P.sage, 'Long body and folded wings.'),
  skin('firefly-glow', 'Firefly glow', 'insect', 'petite', 'firefly', ['glow-core', 'wings-fold'], P.gold, 'Lit abdomen and small wings.'),
  skin('anemone-crown', 'Anemone crown', 'sea', 'human', 'anemone', ['fronds', 'glow-core'], P.wine, 'Tentacle crown and glow core.'),
  skin('kiln-stack', 'Kiln stack', 'construct', 'block', 'kiln', ['chimney', 'bands'], P.clay, 'Brick kiln body and chimney.'),
  skin('millstone-roll', 'Millstone roll', 'construct', 'round', 'millstone', ['bands', 'base'], P.ash, 'Disc head on a round mill body.'),
  skin('bellows-lung', 'Bellows lung', 'construct', 'stocky', 'bellows', ['accordion', 'apron'], P.brass, 'Accordion bellows on the back.'),
  skin('lighthouse-keep', 'Lighthouse keep', 'construct', 'tall', 'lighthouse', ['lamp', 'bands'], P.bone, 'Striped tower head and lamp.'),
  skin('windmill-sail', 'Windmill sail', 'construct', 'tall', 'windmill', ['sails', 'base'], P.sage, 'Sail cross on a mill body.'),
  skin('sundial-noon', 'Sundial noon', 'craft', 'human', 'sundial', ['coat', 'needle'], P.gold, 'Disc helm and a gnomon.'),
  skin('astrolabe-ring', 'Astrolabe ring', 'craft', 'tall', 'astrolabe', ['robe', 'orbs'], P.moon, 'Nested rings around the head.'),
  skin('orrery-orbit', 'Orrery orbit', 'craft', 'tall', 'orrery', ['orbs', 'coat'], P.brass, 'Orbiting rings and beads.'),
  skin('chimney-brick', 'Chimney brick', 'construct', 'tall', 'chimney', ['soot', 'bands'], P.ash, 'Brick chimney stack body.'),
  skin('brick-hod', 'Brick hod', 'folk', 'stocky', 'brick', ['pack', 'apron'], P.clay, 'Brick hod on the back.'),
  skin('slate-layer', 'Slate layer', 'construct', 'human', 'slate', ['cloak', 'bands'], P.ash, 'Layered slate plates.'),
  skin('marble-bust', 'Marble bust', 'rite', 'human', 'bust', ['robe', 'base'], P.bone, 'Carved bust head on a plinth collar.'),
  skin('anvil-walker', 'Anvil walker', 'construct', 'bulk', 'anvil-head', ['apron', 'hammer-back'], P.ash, 'Anvil for a head.'),
  skin('well-bucket', 'Well bucket', 'folk', 'stocky', 'well', ['rope', 'apron'], P.sea, 'Bucket helm and a well rope.'),
  skin('clock-face', 'Clock face', 'craft', 'human', 'clock', ['coat', 'key-back'], P.brass, 'Clock-face helm and back key.'),
  skin('gong-rite', 'Gong rite', 'rite', 'stocky', 'gong', ['robe', 'beads'], P.gold, 'Gong disc behind the shoulders.'),
  skin('drum-rite', 'Drum rite', 'rite', 'stocky', 'drum', ['sash', 'beads'], P.wine, 'Drum body and hide head.'),
  skin('chime-rite', 'Chime rite', 'rite', 'tall', 'chime', ['robe', 'bells'], P.frost, 'Hanging chime tubes.'),
  skin('rain-veil', 'Rain veil', 'element', 'tall', 'rain', ['cloak', 'spark'], P.moon, 'Rain-cloud head and drips.'),
  skin('hail-rattle', 'Hail rattle', 'element', 'human', 'hail', ['ice-spikes', 'rime-cloak'], P.frost, 'Hail pellets along the back.'),
  skin('mist-walker', 'Mist walker', 'element', 'tall', 'mist', ['tatter', 'veil'], P.frost, 'Soft mist head and torn hem.'),
  skin('magma-crack', 'Magma crack', 'element', 'bulk', 'magma', ['glow-core', 'shards'], P.ember, 'Cracked rock with a hot core.'),
  skin('sand-dune', 'Sand dune', 'element', 'human', 'sand', ['sand-cape', 'sash'], P.gold, 'Dune wrap and sand cape.'),
  skin('aurora-ribbon', 'Aurora ribbon', 'element', 'tall', 'aurora', ['cloak', 'glow-core'], P.night, 'Ribbon crown of night light.'),
  skin('comet-tail', 'Comet tail', 'element', 'lanky', 'comet', ['tatter', 'glow-core'], P.moon, 'Comet head with a trailing tail.'),
  skin('baker-oven', 'Baker oven', 'folk', 'stocky', 'chef', ['apron', 'sack'], P.bone, 'Tall chef hat and oven apron.'),
  skin('potter-wheel', 'Potter wheel', 'craft', 'human', 'potter', ['apron', 'bands'], P.clay, 'Clay-smeared potter wrap.'),
  skin('glass-blower', 'Glass blower', 'craft', 'lanky', 'glass-pipe', ['apron', 'goggles'], P.sea, 'Blowpipe and glass goggles.'),
  skin('thatcher-roof', 'Thatcher roof', 'folk', 'stocky', 'thatch', ['pack', 'sash'], P.gold, 'Straw bundle on the back.'),
  skin('falcon-perch', 'Falcon perch', 'folk', 'human', 'falcon', ['cloak', 'one-pauldron'], P.clay, 'Falcon perched on one shoulder.'),
  skin('tide-watcher', 'Tide watcher', 'folk', 'tall', 'spyglass', ['coat', 'scope'], P.sea, 'Spyglass helm and long coat.'),
  skin('salt-raker', 'Salt raker', 'folk', 'human', 'rake', ['sack', 'boots-high'], P.bone, 'Salt rake slung on the back.'),
  skin('cairn-builder', 'Cairn builder', 'folk', 'stocky', 'cairn', ['pack', 'moss-cap'], P.ash, 'Stacked stone pack and moss cap.'),
  skin('lantern-bearer', 'Lantern bearer', 'folk', 'tall', 'lantern-pole', ['cloak', 'lamp'], P.ember, 'Pole lantern above the shoulder.'),
  skin('bell-ringer', 'Bell ringer', 'rite', 'stocky', 'bell-rope', ['tabard', 'rope'], P.brass, 'Bell rope and tabard.'),
  skin('map-folder', 'Map folder', 'craft', 'lanky', 'folded-map', ['satchel', 'sash'], P.bone, 'Folded-map helm.'),
  skin('ink-mixer', 'Ink mixer', 'craft', 'human', 'ink-vat', ['apron', 'ink-pot'], P.ink, 'Ink vat helm and hip pot.'),
  skin('wax-dipper', 'Wax dipper', 'craft', 'petite', 'wax-block', ['apron', 'ribbon'], P.wine, 'Wax block helm and ribbon.'),
  skin('compass-maker', 'Compass maker', 'craft', 'human', 'compass-tools', ['vest', 'pack'], P.brass, 'Tool rack and compass bits.'),
  skin('kite-shield', 'Kite shield', 'armor', 'bulk', 'helm', ['kite-shield', 'tabard'], P.ember, 'Kite shield on the back.'),
  skin('tower-shield', 'Tower shield', 'armor', 'bulk', 'great-helm', ['tower-shield', 'pauldrons'], P.ash, 'Tall tower shield from behind.'),
  skin('round-shield', 'Round shield', 'armor', 'human', 'crest-helm', ['round-shield', 'cloak'], P.moon, 'Round shield and crest helm.'),
  skin('cairn-wight', 'Cairn wight', 'undead', 'bone', 'wight', ['tatter', 'moss-cap'], P.ash, 'Stone-crowned wight.'),
  skin('salt-ghost', 'Salt ghost', 'undead', 'tall', 'salt-ghost', ['glow-core', 'tatter'], P.frost, 'Salt-white ghost sheet.'),
  skin('drowned-tide', 'Drowned tide', 'undead', 'human', 'drowned', ['fronds', 'tatter'], P.sea, 'Kelp-hung drowned figure.'),
  skin('barnacle-hull', 'Barnacle hull', 'undead', 'stocky', 'barnacle', ['shell', 'spikes'], P.kelp, 'Barnacle crust on a hull body.'),
  skin('rust-knight', 'Rust knight', 'armor', 'bulk', 'rust', ['pauldrons', 'tatter'], P.clay, 'Rusted plates and torn cloth.'),
  skin('prayer-wheel', 'Prayer wheel', 'rite', 'human', 'prayer-wheel', ['robe', 'beads'], P.gold, 'Spinning prayer wheel on the back.'),
  skin('snow-surveyor', 'Snow surveyor', 'surveyor', 'tall', 'snow-hood', ['cloak', 'scarf'], P.frost, 'Snow hood and long cloak.'),
  skin('desert-surveyor', 'Desert surveyor', 'surveyor', 'human', 'desert-wrap', ['sash', 'sand-cape'], P.gold, 'Desert wrap and sand cape.'),
  skin('night-surveyor', 'Night surveyor', 'surveyor', 'lanky', 'night-hood', ['cloak', 'lamp'], P.night, 'Night hood and a hip lamp.'),
  skin('orchard-warden', 'Orchard warden', 'wild', 'human', 'orchard-wreath', ['leaf-cape', 'satchel'], P.moss, 'Glass-leaf wreath and satchel.'),
  skin('bell-acolyte', 'Bell acolyte', 'rite', 'stocky', 'bell-cap', ['tabard', 'beads'], P.brass, 'Small bell cap and tabard.'),
  skin('spire-climber', 'Spire climber', 'surveyor', 'tall', 'spire-needle', ['rope', 'pack'], P.bone, 'Needle helm and climbing rope.'),
  skin('rain-surveyor', 'Rain surveyor', 'surveyor', 'human', 'rain-hood', ['cloak', 'boots-high'], P.sea, 'Rain hood and high boots.'),
  skin('kelp-cutter', 'Kelp cutter', 'folk', 'human', 'kelp-cut', ['net', 'boots-high'], P.kelp, 'Kelp knife and slung net.'),
  skin('tide-pilot', 'Tide pilot', 'folk', 'human', 'tide-hat', ['coat', 'scope'], P.sea, 'Tide hat and long coat.'),
  skin('glass-orchardist', 'Glass orchardist', 'wild', 'petite', 'glass-visor', ['leaf-cape', 'basket'], P.sea, 'Glass visor and hip basket.'),
  skin('meridia-scout', 'Meridia scout', 'scout', 'lanky', 'meridia-cap', ['satchel', 'sash'], P.moon, 'Narrow meridia cap and satchel.'),
  skin('vellum-binder', 'Vellum binder', 'craft', 'human', 'binder-hat', ['scroll-pack', 'vest'], P.bone, 'Binder hat and scroll pack.'),
  skin('ink-warden', 'Ink warden', 'armor', 'bulk', 'ink-helm', ['pauldrons', 'tabard'], P.ink, 'Ink-dark helm and pauldrons.'),
  skin('salt-warden', 'Salt warden', 'armor', 'stocky', 'salt-helm', ['tabard', 'crystal-crown'], P.bone, 'Salt helm and crystal crown.'),
  skin('dusk-courier', 'Dusk courier', 'scout', 'lanky', 'dusk-hood', ['satchel', 'scarf'], P.dusk, 'Dusk hood and courier bag.'),
  skin('moss-hermit', 'Moss hermit', 'wild', 'human', 'moss-hood', ['pack', 'leaves'], P.moss, 'Moss hood and leaf fringe.'),
  skin('reed-warden', 'Reed warden', 'wild', 'tall', 'reed-helm', ['cloak', 'pipes'], P.sage, 'Reed helm and back pipes.'),
  skin('coral-diver', 'Coral diver', 'sea', 'human', 'coral-helm', ['tank', 'fins'], P.sea, 'Coral helm and back tank.'),
  skin('ember-smith', 'Ember smith', 'craft', 'stocky', 'ember-helm', ['apron', 'tongs'], P.ember, 'Ember helm and tongs.'),
  skin('frost-sentry', 'Frost sentry', 'armor', 'bulk', 'frost-helm', ['pauldrons', 'ice-spikes'], P.frost, 'Frost helm and ice spikes.'),
  skin('storm-caller', 'Storm caller', 'caster', 'tall', 'storm-hood', ['robe', 'vane'], P.moon, 'Storm hood and weather vane.'),
  skin('moon-scribe', 'Moon scribe', 'folk', 'lanky', 'moon-hood', ['robe', 'ink-pot'], P.moon, 'Moon hood and ink pot.'),
  skin('sun-herald', 'Sun herald', 'folk', 'tall', 'sun-helm', ['banner-back', 'tabard'], P.gold, 'Sun helm and back banner.'),
  skin('root-walker', 'Root walker', 'wild', 'bulk', 'root-head', ['branch-arms', 'bark'], P.clay, 'Root head and bark limbs.'),
  skin('spore-monk', 'Spore monk', 'wild', 'petite', 'spore-cap', ['robe', 'spots'], P.clay, 'Spore cap and robe.'),
  skin('thorn-guard', 'Thorn guard', 'wild', 'stocky', 'thorn-helm', ['spikes', 'pauldrons'], P.moss, 'Thorn helm and back spikes.'),
  skin('pearl-diver', 'Pearl diver', 'sea', 'human', 'pearl-helm', ['tank', 'net'], P.sea, 'Pearl helm and dive tank.'),
  skin('amber-keeper', 'Amber keeper', 'rite', 'human', 'amber-helm', ['lantern', 'robe'], P.gold, 'Amber helm and hanging lantern.'),
  skin('quartz-mason', 'Quartz mason', 'folk', 'stocky', 'quartz-helm', ['apron', 'trowel-back'], P.frost, 'Quartz helm and stone apron.'),
  skin('ledger-keeper', 'Ledger keeper', 'craft', 'tall', 'ledger-hat', ['coat', 'satchel'], P.ink, 'Ledger hat and long coat.'),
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
