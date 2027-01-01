/** Procedural surveyor skins. Original geometry; shared walk rig and staff grip. */

import * as THREE from 'three';
import { clothMaterial, leatherMaterial, sharedGlass, woodMaterial, brassMaterial } from './materials.js';
import { DEFAULT_SKIN_ID, KEPT_SKIN_ID, skinById } from './skins.js';

const staffWorld = new THREE.Quaternion();

const BODY = {
  human: { hipY: 0.78, bulk: 1, limb: 1, head: 1 },
  tall: { hipY: 0.88, bulk: 0.92, limb: 1.12, head: 0.96 },
  stocky: { hipY: 0.68, bulk: 1.18, limb: 0.9, head: 1.04 },
  squat: { hipY: 0.56, bulk: 1.14, limb: 0.78, head: 1.12 },
  lanky: { hipY: 0.84, bulk: 0.8, limb: 1.16, head: 0.94 },
  block: { hipY: 0.74, bulk: 1.08, limb: 0.96, head: 1 },
  round: { hipY: 0.66, bulk: 1.16, limb: 0.86, head: 1.08 },
  bone: { hipY: 0.8, bulk: 0.72, limb: 1.04, head: 0.98 },
  bulk: { hipY: 0.74, bulk: 1.28, limb: 0.94, head: 1.06 },
  petite: { hipY: 0.58, bulk: 0.82, limb: 0.82, head: 1.1 },
};

export function buildSkinAvatar(id = DEFAULT_SKIN_ID) {
  const spec = skinById(id);
  if (spec.id === KEPT_SKIN_ID) return null;
  const body = BODY[spec.body] || BODY.human;
  const pal = spec.palette;
  const cloth = clothMaterial(pal.cloth);
  const pants = clothMaterial(pal.pants);
  const accent = clothMaterial(pal.accent);
  const skin = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.62, metalness: 0.04 });
  const metal = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.38, metalness: 0.72 });
  const bootMat = leatherMaterial(pal.boot);
  const glow = new THREE.MeshStandardMaterial({
    color: pal.glow,
    emissive: new THREE.Color(pal.glow),
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  const extras = new Set(spec.extras);

  const group = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = body.hipY;
  group.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);
  addTorso(torso, spec, body, cloth, pants, accent, metal, skin);

  const neckMat = usesSolidTorso(spec) ? cloth : skin;
  const neck = mesh(new THREE.CylinderGeometry(0.046 * body.bulk, 0.056 * body.bulk, 0.12, 10), neckMat);
  neck.position.y = 0.56 * body.limb;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = headSeatY(spec, body);
  torso.add(head);
  addHead(head, spec.head, body, pal, skin, cloth, accent, metal, glow, extras);

  const cloakMat = clothMaterial(pal.cloth);
  cloakMat.side = THREE.DoubleSide;
  const cloak = addCloak(torso, spec, extras, cloakMat, accent);
  addTorsoExtras(torso, hips, head, spec, body, extras, cloth, accent, metal, glow, pal);
  reseatHeadOnNeck(head, body);

  const lilyPads = spec.head === 'lily' ? accent : null;
  const hipL = leg(pants, bootMat, -0.08 * body.bulk, body, extras, lilyPads);
  const hipR = leg(pants, bootMat, 0.08 * body.bulk, body, extras, lilyPads);
  hips.add(hipL, hipR);

  const armL = arm(cloth, skin, -1, body, extras);
  const armR = arm(cloth, leatherMaterial(pal.boot), 1, body, extras);
  torso.add(armL, armR);
  if (extras.has('arms-blade')) addBladeArms(armL, armR, metal);
  if (extras.has('branch-arms')) addBranchArms(armL, armR, cloth);

  const staffPivot = addStaff(armR);
  closeGrip(armR.userData.hand, leatherMaterial(pal.boot));

  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.035, 6, 22, Math.PI * 0.8),
    new THREE.MeshBasicMaterial({
      color: 0xf6e7cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  arc.rotation.x = Math.PI / 2;
  arc.position.set(0, 1.15, -0.2);
  group.add(arc);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 20),
    new THREE.MeshBasicMaterial({ color: 0x1a140f, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.04;
  group.add(ground);

  return {
    group,
    cloak,
    cloakMat,
    hips,
    torso,
    head,
    hipL,
    hipR,
    armL,
    armR,
    staffPivot,
    arc,
    hipY: body.hipY,
    skinId: spec.id,
  };
}

export function poseSkinAvatar(rig, time, walk, speed, swingU) {
  const step = Math.sin(walk);
  const stride = Math.min(0.5, speed * 0.065);
  const idle = speed < 0.35 ? 1 : 0;
  const hipY = rig.hipY ?? 0.78;

  rig.hips.position.y = hipY + Math.abs(step) * 0.018 * Math.min(1, speed) + Math.sin(time * 1.6) * 0.008 * idle;
  rig.torso.rotation.y = swingU * 0.22;
  rig.torso.rotation.x = speed * 0.02 + swingU * 0.05;
  rig.head.rotation.x = -0.02;

  rig.hipL.rotation.x = step * stride;
  rig.hipR.rotation.x = -step * stride;
  rig.hipL.userData.knee.rotation.x = -Math.max(0.05, Math.max(0, -step) * stride);
  rig.hipR.userData.knee.rotation.x = -Math.max(0.05, Math.max(0, step) * stride);
  keepLilyPadFlat(rig.hipL);
  keepLilyPadFlat(rig.hipR);

  rig.armL.rotation.x = -step * stride * 0.45 + 0.04;
  rig.armL.rotation.z = -0.26;
  rig.armL.userData.elbow.rotation.x = 0.22;

  rig.armR.rotation.x = 0.02 + swingU * 0.85;
  rig.armR.rotation.z = 0.3;
  rig.armR.userData.elbow.rotation.x = 0.12 + swingU * 0.35;

  const hand = rig.armR.userData.hand;
  rig.group.updateWorldMatrix(true, true);
  hand.getWorldQuaternion(staffWorld);
  rig.staffPivot.quaternion.copy(staffWorld.invert());

  if (rig.cloak) {
    rig.cloak.rotation.x = 0.04 + speed * 0.02;
    rig.cloak.rotation.z = Math.sin(walk) * 0.03 * Math.min(1, speed);
  }

  rig.arc.material.opacity = swingU * 0.9;
  rig.arc.rotation.z = -0.4 + swingU * 1.4;

  const orbs = rig.orbs || rig.torso?.userData?.orbs;
  if (orbs) orbs.rotation.y = time * 1.4;
}

function usesBlockTorso(spec) {
  return spec.body === 'block' || spec.head === 'golem' || spec.head === 'idol' || spec.head === 'salt' || spec.head === 'totem' || spec.head === 'obelisk' || spec.head === 'wall' || spec.head === 'kiln' || spec.head === 'chimney' || spec.head === 'lighthouse' || spec.head === 'windmill' || spec.head === 'brick' || spec.head === 'slate';
}

function usesRoundTorso(spec) {
  return spec.body === 'round' || spec.head === 'barrel' || spec.head === 'chest' || spec.head === 'urchin' || spec.head === 'jelly' || spec.head === 'sheet' || spec.head === 'millstone' || spec.head === 'drum' || spec.head === 'octopus' || spec.head === 'snail' || spec.head === 'turtle';
}

function usesSolidTorso(spec) {
  return usesBlockTorso(spec) || usesRoundTorso(spec);
}

const OVERLAY_HEADS = new Set([
  'point-hat', 'hood', 'helm', 'great-helm', 'mask', 'horns', 'brim-hat', 'coral', 'kelp', 'fern', 'vine',
  'reed', 'acorn', 'pine', 'brush', 'tricorn', 'quill', 'bonnet', 'straw-hat', 'cap', 'souwester', 'wide-brim',
  'veil-hat', 'hardhat', 'flat-cap', 'circlet', 'wing-helm', 'crest-helm', 'coif', 'lamellar-helm', 'kettle-helm',
  'fur-helm', 'veil', 'beak-mask', 'jester', 'beret', 'witch-hat', 'star-hat', 'crescent', 'snow-hood',
  'desert-wrap', 'night-hood', 'orchard-wreath', 'bell-cap', 'rain-hood', 'kelp-cut', 'tide-hat', 'glass-visor',
  'meridia-cap', 'binder-hat', 'dusk-hood', 'moss-hood', 'moon-hood', 'storm-hood', 'ledger-hat', 'chef',
  'potter', 'glass-pipe', 'thatch', 'falcon', 'spyglass', 'rake', 'cairn', 'lantern-pole', 'bell-rope',
  'compass-tools', 'spire-needle', 'ink-helm', 'salt-helm', 'reed-helm',
  'coral-helm', 'ember-helm', 'frost-helm', 'sun-helm', 'thorn-helm', 'pearl-helm', 'amber-helm', 'quartz-helm',
  'drowned', 'prayer-wheel', 'helm-glass',
  'orchard-picker', 'tide-cartographer', 'orchard-surveyor', 'cairn-surveyor', 'glass-surveyor',
  'salt-surveyor', 'vellum-scribe', 'ledger-runner', 'chart-holder', 'sextant-reader',
  'compass-walker', 'ink-courier', 'map-courier',
  'coral-fan', 'quill-stand', 'willow', 'ivy', 'lotus', 'heather',
  'lily', 'sextant-arc',
]);

function headSeatY(spec, body) {
  const neckTop = 0.56 * body.limb + 0.06;
  return neckTop + headBottomOffset(spec.head, body) - 0.028;
}

function headBottomOffset(kind, body) {
  const s = body.head;
  switch (kind) {
    case 'golem':
    case 'salt':
      return 0.09 * s;
    case 'idol':
      return 0.11 * s;
    case 'totem':
      return 0.1 * s;
    case 'gear-head':
      return 0.08 * s;
    case 'obelisk':
      return 0.04 * s;
    case 'chest':
      return 0.07 * s;
    case 'barrel':
      return 0.08 * s;
    case 'kiln':
    case 'chimney':
      return 0.1 * s;
    case 'lighthouse':
    case 'windmill':
      return 0.12 * s;
    case 'millstone':
      return 0.08 * s;
    case 'swan':
    case 'flamingo':
    case 'heron':
      return 0.06 * s;
    case 'flame':
    case 'candle':
      return 0.08 * s;
    case 'obelisk-needle':
      return 0.04 * s;
    default:
      return 0.118 * s;
  }
}

function addTorso(torso, spec, body, cloth, pants, accent, metal, skin) {
  const b = body.bulk;
  if (addConstructTorso(torso, spec, body, cloth, accent, metal)) return;
  if (usesBlockTorso(spec)) {
    const bottom = 0.02;
    const top = 0.56 * body.limb + 0.02;
    const height = Math.max(0.42 * body.limb, top - bottom);
    const chest = mesh(new THREE.BoxGeometry(0.34 * b, height, 0.22 * b), spec.head === 'salt' ? accent : cloth);
    chest.position.y = bottom + height / 2;
    torso.add(chest);
    return;
  }
  if (usesRoundTorso(spec)) {
    const radius = 0.2 * b;
    const bottom = 0.04;
    const top = 0.56 * body.limb + 0.05;
    const chest = mesh(new THREE.SphereGeometry(radius, 14, 12), cloth);
    chest.scale.set(1.05, (top - bottom) / (radius * 2), 0.9);
    chest.position.y = (top + bottom) / 2;
    torso.add(chest);
    return;
  }
  if (spec.body === 'bone') {
    const spine = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.5 * body.limb, 8), skin);
    spine.position.y = 0.28 * body.limb;
    torso.add(spine);
    for (let i = 0; i < 4; i += 1) {
      const rib = mesh(new THREE.TorusGeometry(0.09 + i * 0.008, 0.012, 6, 12, Math.PI), skin);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = 0.16 + i * 0.08;
      torso.add(rib);
    }
    return;
  }
  const chest = mesh(latheTorso(b, body.limb), cloth);
  torso.add(chest);
  if (spec.extras.includes('robe') || spec.extras.includes('coat')) {
    const skirt = mesh(new THREE.CylinderGeometry(0.16 * b, 0.22 * b, 0.34 * body.limb, 12, 1, true), cloth);
    skirt.position.y = 0.02;
    torso.add(skirt);
  }
}

function addHead(head, kind, body, pal, skin, cloth, accent, metal, glow, extras) {
  const s = body.head;
  if (OVERLAY_HEADS.has(kind)) {
    const skull = mesh(new THREE.SphereGeometry(0.12 * s, 14, 12), skin);
    skull.scale.set(0.94, 1.05, 0.96);
    skull.userData.defaultSkull = true;
    head.add(skull);
  }

  if (SHAPED_HEADS.has(kind)) {
    drawShapedHead(head, kind, pal, skin, cloth, accent, metal, glow);
    if (extras.has('hat-wide') && kind === 'beak-mask') {
      brim(head, cloth, 0.26);
    }
    if (extras.has('ear-tufts') && kind === 'owl') {
      tallEars(head, accent, 0.12);
    }
    if (extras.has('crown')) {
      circlet(head, metal);
      const tip = mesh(new THREE.ConeGeometry(0.03, 0.08, 5), metal);
      tip.position.y = 0.16;
      head.add(tip);
    }
    addHeadExtras(head, kind, extras, cloth, accent, metal, glow, skin, pal);
    return;
  }

  switch (kind) {
    case 'point-hat':
      hatCone(head, cloth, 0.16, 0.34, 0.08);
      brim(head, cloth, 0.2);
      face(head, skin, pal);
      break;
    case 'hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'helm':
    case 'great-helm':
      helm(head, metal, kind === 'great-helm');
      break;
    case 'mask':
      face(head, skin, pal);
      wrap(head, cloth);
      break;
    case 'horns':
      face(head, skin, pal);
      horns(head, accent, 0.16, 0.04);
      break;
    case 'skull':
      skullHead(head, skin);
      break;
    case 'brim-hat':
      brim(head, cloth, 0.28);
      hatCone(head, cloth, 0.12, 0.16, 0.1);
      face(head, skin, pal);
      break;
    case 'wolf':
      beastHead(head, skin, accent, 'wolf');
      break;
    case 'stag':
      beastHead(head, skin, accent, 'stag');
      antlers(head, accent);
      break;
    case 'owl':
      owlHead(head, skin, accent, glow);
      break;
    case 'fox':
      beastHead(head, skin, accent, 'fox');
      break;
    case 'bear':
      beastHead(head, skin, accent, 'bear');
      break;
    case 'ram':
      beastHead(head, skin, accent, 'ram');
      curlHorns(head, accent);
      break;
    case 'hare':
      beastHead(head, skin, accent, 'hare');
      tallEars(head, skin, 0.28);
      break;
    case 'boar':
      beastHead(head, skin, accent, 'boar');
      tusks(head, accent);
      break;
    case 'cat':
      beastHead(head, skin, accent, 'cat');
      tallEars(head, skin, 0.16);
      break;
    case 'crow':
      birdHead(head, skin, accent, 0.16);
      break;
    case 'goat':
      beastHead(head, skin, accent, 'goat');
      horns(head, accent, 0.18, 0.035);
      break;
    case 'lizard':
      beastHead(head, skin, accent, 'lizard');
      crest(head, accent);
      break;
    case 'frog':
      frogHead(head, skin, glow);
      break;
    case 'fish':
      fishHead(head, skin, accent);
      break;
    case 'beetle':
    case 'scarab':
      bugHead(head, skin, metal, kind === 'scarab');
      break;
    case 'moth':
      bugHead(head, skin, accent, false);
      antennae(head, accent, true);
      break;
    case 'mantis':
      mantisHead(head, skin, accent);
      break;
    case 'spider':
      spiderHead(head, skin, glow);
      break;
    case 'golem':
      blockHead(head, cloth, accent);
      break;
    case 'gear-head':
      gearHead(head, metal, accent);
      break;
    case 'idol':
      idolHead(head, cloth, accent);
      break;
    case 'crystal':
      crystalHead(head, glow, accent);
      break;
    case 'flame':
      flameHead(head, glow);
      break;
    case 'ice':
      iceHead(head, accent, glow);
      break;
    case 'cloud':
      cloudHead(head, accent);
      break;
    case 'salt':
      blockHead(head, accent, cloth);
      crystalCrown(head, glow);
      break;
    case 'helm-glass':
      glassHelm(head, glow, metal);
      break;
    case 'coral':
      face(head, skin, pal);
      branchCrown(head, accent);
      break;
    case 'kelp':
      face(head, skin, pal);
      fronds(head, accent);
      break;
    case 'urchin':
      urchinHead(head, cloth, accent);
      break;
    case 'lantern-head':
      lanternHead(head, metal, glow);
      break;
    case 'bell-head':
      bellHead(head, metal);
      break;
    case 'rite-mask':
      riteMask(head, cloth, accent);
      break;
    case 'candle':
      candleHead(head, accent, glow);
      break;
    case 'censer':
      censerHead(head, metal, glow);
      break;
    case 'mushroom':
      mushroomHead(head, cloth, accent);
      break;
    case 'fern':
      face(head, skin, pal);
      fernCrown(head, accent);
      break;
    case 'bark':
      barkHead(head, cloth, accent);
      break;
    case 'vine':
      face(head, skin, pal);
      vineHair(head, accent);
      break;
    case 'pumpkin':
      pumpkinHead(head, cloth, glow);
      break;
    case 'cactus':
      cactusHead(head, cloth, accent);
      break;
    case 'reed':
      face(head, skin, pal);
      reedHair(head, accent);
      break;
    case 'acorn':
      face(head, skin, pal);
      acornCap(head, cloth);
      break;
    case 'pine':
      face(head, skin, pal);
      pineNeedles(head, accent);
      break;
    case 'origami':
      origamiHead(head, cloth);
      break;
    case 'brush':
      face(head, skin, pal);
      brushTuft(head, accent);
      break;
    case 'scroll-head':
      scrollHead(head, cloth, accent);
      break;
    case 'compass':
      cranium(head, metal, 0.9, 0.95, 0.9);
      compassHead(head, metal, accent);
      break;
    case 'tricorn':
      face(head, skin, pal);
      tricorn(head, cloth);
      break;
    case 'quill':
      face(head, skin, pal);
      quill(head, accent);
      break;
    case 'seal':
      sealHead(head, cloth, accent);
      break;
    case 'hourglass':
      hourglassHead(head, metal, glow);
      break;
    case 'kettle':
      kettleHead(head, metal);
      break;
    case 'spool':
      spoolHead(head, cloth, accent);
      break;
    case 'bonnet':
      face(head, skin, pal);
      bonnet(head, cloth);
      break;
    case 'straw-hat':
      face(head, skin, pal);
      brim(head, accent, 0.26);
      hatCone(head, accent, 0.12, 0.1, 0.08);
      break;
    case 'cap':
      face(head, skin, pal);
      cap(head, cloth);
      break;
    case 'souwester':
      face(head, skin, pal);
      souwester(head, cloth);
      break;
    case 'wide-brim':
      face(head, skin, pal);
      brim(head, cloth, 0.26);
      break;
    case 'veil-hat':
      face(head, skin, pal);
      brim(head, cloth, 0.22);
      veil(head, accent);
      break;
    case 'hardhat':
      face(head, skin, pal);
      hardhat(head, metal);
      break;
    case 'flat-cap':
      face(head, skin, pal);
      flatCap(head, cloth);
      break;
    case 'circlet':
      face(head, skin, pal);
      circlet(head, metal);
      break;
    case 'wing-helm':
      helm(head, metal, false);
      helmWings(head, accent);
      break;
    case 'crest-helm':
      helm(head, metal, false);
      crest(head, accent);
      break;
    case 'coif':
      coif(head, metal, skin, pal);
      break;
    case 'lamellar-helm':
      helm(head, metal, false);
      lamellarFlaps(head, metal);
      break;
    case 'kettle-helm':
      kettleHelm(head, metal);
      break;
    case 'fur-helm':
      furHelm(head, cloth, skin, pal);
      break;
    case 'wraps':
      wrapHead(head, cloth);
      break;
    case 'veil':
      face(head, skin, pal);
      veil(head, cloth);
      break;
    case 'sheet':
      sheetHead(head, cloth, glow);
      break;
    case 'beak-mask':
      beakMask(head, cloth, metal);
      break;
    case 'jester':
      face(head, skin, pal);
      jester(head, cloth, accent);
      break;
    case 'beret':
      face(head, skin, pal);
      beret(head, cloth);
      break;
    case 'doll':
      dollHead(head, skin, accent, glow);
      break;
    case 'totem':
      totemHead(head, cloth, accent);
      break;
    case 'obelisk':
      obeliskHead(head, cloth, glow);
      break;
    case 'chest':
      chestHead(head, cloth, metal);
      break;
    case 'barrel':
      barrelHead(head, cloth, metal);
      break;
    case 'witch-hat':
      face(head, skin, pal);
      hatCone(head, cloth, 0.14, 0.42, 0.1);
      brim(head, cloth, 0.24);
      break;
    case 'star-hat':
      face(head, skin, pal);
      hatCone(head, cloth, 0.13, 0.3, 0.1);
      star(head, glow);
      break;
    case 'crescent':
      face(head, skin, pal);
      crescent(head, metal);
      break;
    case 'snail':
      snailHead(head, cloth, accent, glow);
      break;
    case 'crab':
      crabHead(head, cloth, accent);
      break;
    case 'turtle':
      turtleHead(head, cloth, accent);
      break;
    case 'hedgehog':
      hedgehogHead(head, cloth, accent);
      break;
    case 'bat':
      beastHead(head, skin, accent, 'bat');
      tallEars(head, accent, 0.22);
      break;
    case 'swan':
      swanHead(head, cloth, accent);
      break;
    case 'penguin':
      penguinHead(head, cloth, accent);
      break;
    case 'octopus':
      octopusHead(head, cloth, glow);
      break;
    case 'jelly':
      jellyHead(head, glow, accent);
      break;
    case 'seahorse':
      seahorseHead(head, cloth, accent);
      break;
    case 'lobster':
      lobsterHead(head, cloth, accent);
      break;
    case 'camel':
      beastHead(head, skin, accent, 'camel');
      break;
    case 'yak':
      beastHead(head, skin, accent, 'yak');
      horns(head, accent, 0.14, 0.03);
      break;
    case 'moose':
      beastHead(head, skin, accent, 'moose');
      palmAntlers(head, accent);
      break;
    case 'otter':
      beastHead(head, skin, accent, 'otter');
      break;
    case 'sealion':
      beastHead(head, skin, accent, 'sealion');
      break;
    case 'flamingo':
      longNeckBird(head, cloth, accent, 0.26, 0.12);
      break;
    case 'heron':
      longNeckBird(head, cloth, accent, 0.2, 0.18);
      crest(head, accent);
      break;
    case 'peacock':
      birdHead(head, cloth, accent, 0.12);
      crest(head, glow);
      break;
    case 'dragonfly':
      bugHead(head, skin, accent, false);
      break;
    case 'firefly':
      bugHead(head, skin, glow, false);
      break;
    case 'anemone':
      anemoneHead(head, cloth, accent, glow);
      break;
    case 'kiln':
      kilnHead(head, cloth, glow);
      break;
    case 'millstone':
      millstoneHead(head, cloth, accent);
      break;
    case 'bellows':
      bellowsHead(head, cloth, metal);
      break;
    case 'lighthouse':
      lighthouseHead(head, cloth, accent, glow);
      break;
    case 'windmill':
      windmillHead(head, cloth, accent);
      break;
    case 'sundial':
      sundialHead(head, metal, accent);
      break;
    case 'astrolabe':
      ringHead(head, metal, glow, 3);
      break;
    case 'orrery':
      ringHead(head, metal, glow, 4);
      break;
    case 'chimney':
      chimneyHead(head, cloth, accent);
      break;
    case 'brick':
      brickHead(head, cloth, accent);
      break;
    case 'slate':
      slateHead(head, cloth, accent);
      break;
    case 'bust':
      bustHead(head, cloth, accent);
      break;
    case 'anvil-head':
      anvilHead(head, metal);
      break;
    case 'well':
      wellHead(head, cloth, metal);
      break;
    case 'clock':
      clockHead(head, metal, accent, glow);
      break;
    case 'gong':
      gongHead(head, metal, accent);
      break;
    case 'drum':
      drumHead(head, cloth, accent);
      break;
    case 'chime':
      chimeHead(head, metal, accent);
      break;
    case 'rain':
      rainHead(head, accent, glow);
      break;
    case 'hail':
      hailHead(head, glow, accent);
      break;
    case 'mist':
      mistHead(head, cloth, glow);
      break;
    case 'magma':
      magmaHead(head, cloth, glow);
      break;
    case 'sand':
      sandHead(head, cloth, accent);
      break;
    case 'aurora':
      auroraHead(head, glow, accent);
      break;
    case 'comet':
      cometHead(head, glow, accent);
      break;
    case 'chef':
      face(head, skin, pal);
      hatCone(head, cloth, 0.12, 0.28, 0.1);
      break;
    case 'potter':
      face(head, skin, pal);
      wrap(head, cloth);
      break;
    case 'glass-pipe':
      face(head, skin, pal);
      gogglesOnHead(head, metal);
      break;
    case 'thatch':
      face(head, skin, pal);
      brim(head, accent, 0.24);
      break;
    case 'falcon':
      face(head, skin, pal);
      hood(head, cloth);
      break;
    case 'spyglass':
      face(head, skin, pal);
      cap(head, cloth);
      break;
    case 'rake':
      face(head, skin, pal);
      brim(head, accent, 0.22);
      break;
    case 'cairn':
      face(head, skin, pal);
      mossCap(head, accent);
      break;
    case 'lantern-pole':
      face(head, skin, pal);
      hood(head, cloth);
      break;
    case 'bell-rope':
      face(head, skin, pal);
      circlet(head, metal);
      break;
    case 'folded-map':
      foldedMapHead(head, cloth, accent);
      break;
    case 'ink-vat':
      inkVatHead(head, cloth, accent);
      break;
    case 'wax-block':
      waxBlockHead(head, cloth, accent);
      break;
    case 'compass-tools':
      face(head, skin, pal);
      compassHead(head, metal, accent);
      break;
    case 'wight':
      skullHead(head, skin);
      mossCap(head, accent);
      break;
    case 'salt-ghost':
      sheetHead(head, cloth, glow);
      break;
    case 'drowned':
      face(head, skin, pal);
      fronds(head, accent);
      break;
    case 'barnacle':
      barnacleHead(head, cloth, accent);
      break;
    case 'rust':
      helm(head, metal, true);
      break;
    case 'prayer-wheel':
      face(head, skin, pal);
      circlet(head, metal);
      break;
    case 'snow-hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'desert-wrap':
      face(head, skin, pal);
      wrap(head, cloth);
      veil(head, accent);
      break;
    case 'night-hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'orchard-wreath':
      face(head, skin, pal);
      fernCrown(head, accent);
      break;
    case 'bell-cap':
      face(head, skin, pal);
      bellHead(head, metal);
      break;
    case 'spire-needle':
      face(head, skin, pal);
      hatCone(head, cloth, 0.08, 0.36, 0.08);
      break;
    case 'rain-hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'kelp-cut':
      face(head, skin, pal);
      souwester(head, cloth);
      break;
    case 'tide-hat':
      face(head, skin, pal);
      tricorn(head, cloth);
      break;
    case 'glass-visor':
      face(head, skin, pal);
      glassHelm(head, glow, metal);
      break;
    case 'meridia-cap':
      face(head, skin, pal);
      cap(head, cloth);
      break;
    case 'binder-hat':
      face(head, skin, pal);
      flatCap(head, cloth);
      break;
    case 'ink-helm':
      helm(head, metal, false);
      break;
    case 'salt-helm':
      helm(head, metal, false);
      crystalCrown(head, glow);
      break;
    case 'dusk-hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'moss-hood':
      hood(head, cloth);
      face(head, skin, pal);
      fernCrown(head, accent);
      break;
    case 'reed-helm':
      helm(head, metal, false);
      reedHair(head, accent);
      break;
    case 'coral-helm':
      helm(head, metal, false);
      branchCrown(head, accent);
      break;
    case 'ember-helm':
      helm(head, metal, false);
      break;
    case 'frost-helm':
      helm(head, metal, false);
      iceHead(head, accent, glow);
      break;
    case 'storm-hood':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'moon-hood':
      hood(head, cloth);
      face(head, skin, pal);
      crescent(head, metal);
      break;
    case 'sun-helm':
      helm(head, metal, false);
      star(head, glow);
      break;
    case 'root-head':
      barkHead(head, cloth, accent);
      branchCrown(head, accent);
      break;
    case 'spore-cap':
      mushroomHead(head, cloth, accent);
      break;
    case 'thorn-helm':
      helm(head, metal, false);
      horns(head, accent, 0.12, 0.025);
      break;
    case 'pearl-helm':
      helm(head, metal, false);
      break;
    case 'amber-helm':
      helm(head, metal, false);
      break;
    case 'quartz-helm':
      helm(head, metal, false);
      crystalCrown(head, glow);
      break;
    case 'ledger-hat':
      face(head, skin, pal);
      brim(head, cloth, 0.2);
      hatCone(head, cloth, 0.12, 0.14, 0.08);
      break;
    default:
      if (!OVERLAY_HEADS.has(kind)) cranium(head, skin, 0.94, 1.05, 0.96);
      face(head, skin, pal);
      break;
  }

  if (extras.has('hat-wide') && kind === 'beak-mask') {
    brim(head, cloth, 0.26);
  }
  if (extras.has('ear-tufts') && kind === 'owl') {
    tallEars(head, accent, 0.12);
  }
  if (extras.has('crown')) {
    circlet(head, metal);
    const tip = mesh(new THREE.ConeGeometry(0.03, 0.08, 5), metal);
    tip.position.y = 0.16;
    head.add(tip);
  }
  addHeadExtras(head, kind, extras, cloth, accent, metal, glow, skin, pal);
}

function addCloak(torso, spec, extras, cloakMat, accent) {
  const wants = extras.has('cloak') || extras.has('cape') || extras.has('leaf-cape') || extras.has('cinder-cape')
    || extras.has('rime-cloak') || extras.has('feather-cape') || extras.has('crease-cape') || extras.has('map-cape')
    || extras.has('thread-cape') || extras.has('sand-cape') || extras.has('coat') || extras.has('robe')
    || extras.has('tatter') || extras.has('sheet-body');
  const cloak = mesh(cloakGeometry(extras.has('tatter') ? 0.5 : 0.62), wants ? cloakMat : accent);
  cloak.position.set(0, 0.48, 0.03);
  cloak.visible = wants;
  torso.add(cloak);
  return cloak;
}

function addTorsoExtras(torso, hips, head, spec, body, extras, cloth, accent, metal, glow, pal) {
  const b = body.bulk;
  if (extras.has('scarf') || extras.has('fleece') || extras.has('fur-collar') || extras.has('ruff')) {
    const scarf = mesh(new THREE.TorusGeometry(0.08 * b, 0.024, 8, 14), extras.has('fur-collar') || extras.has('fleece') ? accent : cloth);
    scarf.rotation.x = Math.PI / 2.15;
    scarf.position.set(0, 0.54 * body.limb, -0.01);
    torso.add(scarf);
  }
  if (extras.has('pauldrons') || extras.has('pauldrons-spike')) {
    for (const side of [-1, 1]) {
      const pad = mesh(new THREE.SphereGeometry(0.09 * b, 10, 8), metal);
      pad.scale.set(1.2, 0.7, 1);
      pad.position.set(side * 0.2 * b, 0.5 * body.limb, 0);
      torso.add(pad);
      if (extras.has('pauldrons-spike')) {
        const spike = mesh(new THREE.ConeGeometry(0.03, 0.1, 6), metal);
        spike.position.set(side * 0.24 * b, 0.58 * body.limb, 0);
        torso.add(spike);
      }
    }
  }
  if (extras.has('one-pauldron')) {
    const pad = mesh(new THREE.SphereGeometry(0.1, 10, 8), metal);
    pad.scale.set(1.25, 0.7, 1);
    pad.position.set(0.22 * b, 0.52 * body.limb, 0);
    torso.add(pad);
  }
  if (extras.has('sash') || extras.has('belt-wide')) {
    const sash = mesh(new THREE.TorusGeometry(0.15 * b, extras.has('belt-wide') ? 0.03 : 0.018, 6, 14), accent);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.04;
    hips.add(sash);
  }
  if (extras.has('satchel') || extras.has('basket') || extras.has('ink-pot')) {
    const bag = mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), leatherMaterial(pal.boot));
    bag.position.set(-0.18 * b, -0.02, -0.12);
    hips.add(bag);
  }
  if (extras.has('pack') || extras.has('scroll-pack') || extras.has('cone-pack') || extras.has('hive-pack') || extras.has('cauldron-pack')) {
    const pack = mesh(
      extras.has('cauldron-pack') ? new THREE.SphereGeometry(0.1, 10, 8) : new THREE.BoxGeometry(0.18, 0.2, 0.1),
      extras.has('hive-pack') ? accent : cloth,
    );
    pack.position.set(0, 0.32 * body.limb, 0.16);
    torso.add(pack);
  }
  if (extras.has('tail-bushy') || extras.has('tail-puff') || extras.has('tail-thin') || extras.has('tail-thick')) {
    const thick = extras.has('tail-thick') || extras.has('tail-bushy');
    const tail = mesh(
      new THREE.CapsuleGeometry(thick ? 0.05 : 0.025, thick ? 0.28 : 0.34, 4, 8),
      accent,
    );
    tail.position.set(0, 0.02, 0.2);
    tail.rotation.x = 1.1;
    hips.add(tail);
  }
  if (extras.has('tail-fan')) {
    addPlumeFan(hips, cloth, accent, { count: 9, length: 0.36, spread: 1.85, lift: 0.04, eyes: false });
  }
  if (extras.has('wings-fold')) {
    for (const side of [-1, 1]) {
      const wing = mesh(new THREE.SphereGeometry(0.12, 10, 8), accent);
      wing.scale.set(0.35, 1.1, 0.7);
      wing.position.set(side * 0.12, 0.34 * body.limb, 0.14);
      torso.add(wing);
    }
  }
  if (extras.has('shell')) {
    const shell = mesh(new THREE.SphereGeometry(0.2 * b, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), accent);
    shell.position.set(0, 0.3 * body.limb, 0.08);
    shell.rotation.x = 0.4;
    torso.add(shell);
  }
  if (extras.has('abdomen')) {
    const belly = mesh(new THREE.SphereGeometry(0.14, 10, 8), cloth);
    belly.position.set(0, 0.12, 0.16);
    hips.add(belly);
  }
  if (extras.has('extra-legs')) {
    for (const side of [-1, 1]) {
      const limb = mesh(new THREE.CapsuleGeometry(0.018, 0.22, 3, 6), cloth);
      limb.position.set(side * 0.16, 0.08, 0.12);
      limb.rotation.z = side * 0.8;
      hips.add(limb);
    }
  }
  if (extras.has('fins')) {
    for (const side of [-1, 1]) {
      const fin = mesh(new THREE.ConeGeometry(0.05, 0.16, 6), accent);
      fin.position.set(side * 0.18 * b, 0.28 * body.limb, 0.02);
      fin.rotation.z = side * 1.2;
      torso.add(fin);
    }
  }
  if (extras.has('tank')) {
    const tank = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 10), metal);
    tank.position.set(0, 0.34 * body.limb, 0.16);
    torso.add(tank);
  }
  if (extras.has('spikes') || extras.has('ice-spikes') || extras.has('spines') || extras.has('bristle') || extras.has('needles')) {
    for (let i = 0; i < 7; i += 1) {
      const spike = mesh(new THREE.ConeGeometry(0.02, 0.1, 5), extras.has('ice-spikes') ? glow : accent);
      const a = (i / 7) * Math.PI - Math.PI / 2;
      spike.position.set(Math.sin(a) * 0.16, 0.28 * body.limb + (i % 2) * 0.06, 0.12 + Math.cos(a) * 0.04);
      spike.rotation.x = 0.8;
      torso.add(spike);
    }
  }
  if (extras.has('shards')) {
    for (const side of [-1, 1]) {
      const shard = mesh(new THREE.OctahedronGeometry(0.06, 0), glow);
      shard.position.set(side * 0.18 * b, 0.5 * body.limb, 0.02);
      torso.add(shard);
    }
  }
  if (extras.has('glow-core')) {
    const core = mesh(new THREE.SphereGeometry(0.05, 10, 8), glow);
    core.position.set(0, 0.32 * body.limb, -0.12);
    torso.add(core);
  }
  if (extras.has('tabard') || extras.has('overalls') || extras.has('smock') || extras.has('apron') || extras.has('brigandine') || extras.has('lamellar') || extras.has('scales') || extras.has('bone-plates') || extras.has('bandages') || extras.has('motley') || extras.has('stripes')) {
    const plate = mesh(new THREE.BoxGeometry(0.22 * b, 0.32 * body.limb, 0.04), extras.has('motley') || extras.has('stripes') ? accent : cloth);
    plate.position.set(0, 0.28 * body.limb, -0.12);
    torso.add(plate);
  }
  if (extras.has('beads') || extras.has('amulet') || extras.has('bell-collar')) {
    const bead = mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 12), extras.has('bell-collar') ? metal : accent);
    bead.rotation.x = Math.PI / 2;
    bead.position.y = 0.5 * body.limb;
    torso.add(bead);
  }
  if (extras.has('banner-back')) {
    const pole = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), metal);
    pole.position.set(0.08, 0.5, 0.14);
    torso.add(pole);
    const flag = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.01), accent);
    flag.position.set(0.16, 0.72, 0.14);
    torso.add(flag);
  }
  if (extras.has('hammer-back') || extras.has('axe-back') || extras.has('trowel-back')) {
    const haft = mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.4, 6), woodMaterial(0xc4a574, 1, 2));
    haft.position.set(-0.1, 0.36, 0.14);
    haft.rotation.z = 0.4;
    torso.add(haft);
  }
  if (extras.has('pipes')) {
    for (let i = 0; i < 4; i += 1) {
      const pipe = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), accent);
      pipe.position.set(-0.06 + i * 0.04, 0.4, 0.14);
      torso.add(pipe);
    }
  }
  if (extras.has('net')) {
    const net = mesh(new THREE.TorusGeometry(0.12, 0.01, 6, 12), accent);
    net.position.set(-0.16, 0.1, 0.04);
    hips.add(net);
  }
  if (extras.has('lamp')) {
    const lamp = mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
    lamp.position.set(0, 0.12, -0.14);
    torso.add(lamp);
  }
  if (extras.has('key-back')) {
    const key = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10), metal);
    key.position.set(0, 0.34, 0.14);
    torso.add(key);
  }
  if (extras.has('strings')) {
    const bar = mesh(new THREE.BoxGeometry(0.28, 0.02, 0.02), woodMaterial(0xc4a574, 1, 2));
    bar.position.set(0, 0.7, 0.1);
    torso.add(bar);
  }
  if (extras.has('lid')) {
    const lid = mesh(new THREE.BoxGeometry(0.22, 0.035, 0.16), cloth);
    lid.position.set(0, 0.07, 0.02);
    lid.rotation.x = -0.55;
    head.add(lid);
  }
  if (extras.has('hoops')) {
    for (const y of [0.16, 0.32, 0.46]) {
      const hoop = mesh(new THREE.TorusGeometry(0.18 * b, 0.012, 6, 14), metal);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y * body.limb;
      torso.add(hoop);
    }
  }
  if (extras.has('wisp-orbs') || extras.has('orbs')) {
    const orbs = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const orb = mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
      const a = (i / 3) * Math.PI * 2;
      orb.position.set(Math.cos(a) * 0.22, 0.4, Math.sin(a) * 0.22);
      orbs.add(orb);
    }
    torso.add(orbs);
    torso.userData.orbs = orbs;
  }
  if (extras.has('sun-disc')) {
    const disc = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), glow);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0.7, 0.08);
    torso.add(disc);
  }
  if (extras.has('vane')) {
    const vane = mesh(new THREE.BoxGeometry(0.18, 0.02, 0.04), metal);
    vane.position.set(0, 0.78, 0.02);
    torso.add(vane);
  }
  if (extras.has('rope')) {
    const rope = mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 12), accent);
    rope.position.set(0.16, 0.1, 0);
    hips.add(rope);
  }
  if (extras.has('scope')) {
    const scope = mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.16, 8), metal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0.1, 0.42, -0.12);
    torso.add(scope);
  }
  if (extras.has('goggles') && spec.head !== 'glass-pipe') {
    const g = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10), metal);
    g.position.set(0, 0.78, -0.1);
    torso.add(g);
  }
  if (extras.has('sack')) {
    const sack = mesh(new THREE.SphereGeometry(0.1, 10, 8), accent);
    sack.scale.set(0.8, 1.1, 0.7);
    sack.position.set(-0.16, 0.08, 0.08);
    hips.add(sack);
  }
  if (extras.has('kilt')) {
    const kilt = mesh(new THREE.CylinderGeometry(0.16 * b, 0.2 * b, 0.22, 10, 1, true), cloth);
    kilt.position.y = -0.04;
    hips.add(kilt);
  }
  if (extras.has('leaves') || extras.has('fronds')) {
    for (let i = 0; i < 5; i += 1) {
      const leaf = mesh(new THREE.SphereGeometry(0.05, 8, 6), accent);
      leaf.scale.set(0.5, 1.2, 0.3);
      leaf.position.set((i - 2) * 0.05, 0.5, 0.1);
      torso.add(leaf);
    }
  }
  if (extras.has('coils')) {
    const coil = mesh(new THREE.TorusGeometry(0.16 * b, 0.02, 6, 14), accent);
    coil.rotation.x = Math.PI / 2.4;
    coil.position.y = 0.28;
    torso.add(coil);
  }
  if (extras.has('wide-feet')) {
    /* boots already scaled in leg() */
  }
  if (extras.has('arms-pad')) {
    for (const side of [-1, 1]) {
      const pad = mesh(new THREE.SphereGeometry(0.07 * b, 8, 6), cloth);
      pad.scale.set(0.7, 1.3, 0.7);
      pad.position.set(side * 0.22 * b, 0.28 * body.limb, 0);
      torso.add(pad);
    }
  }
  addNamedExtras(torso, hips, head, spec, body, extras, cloth, accent, metal, glow, pal);
}

function addStaff(armR) {
  const wood = woodMaterial(0xe4d2b4, 1, 4);
  const brass = brassMaterial();
  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.02, 0.02, -0.02);
  const shaft = mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.68, 10), wood);
  shaft.position.y = 0.28;
  const staffCap = mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.06, 10), brass);
  staffCap.position.y = 1.12;
  const finial = mesh(new THREE.OctahedronGeometry(0.055, 0), sharedGlass());
  finial.position.y = 1.2;
  staffPivot.add(shaft, staffCap, finial);
  armR.userData.hand.add(staffPivot);
  return staffPivot;
}

function leg(cloth, bootMat, x, body, extras, lilyPadMat = null) {
  const hip = new THREE.Group();
  hip.position.set(x, -0.02, 0);
  const len = 0.4 * body.limb;
  const thick = 0.062 * body.bulk * (extras.has('wide-feet') ? 1.15 : 1);
  const thigh = mesh(new THREE.CylinderGeometry(thick, thick * 1.1, len, 10), cloth);
  thigh.position.y = -len * 0.5;
  hip.add(thigh);
  const knee = new THREE.Group();
  knee.position.y = -len;
  hip.add(knee);
  hip.userData.knee = knee;
  const shinLen = 0.34 * body.limb;
  const shin = mesh(new THREE.CylinderGeometry(thick * 0.82, thick * 0.92, shinLen, 10), cloth);
  shin.position.y = -shinLen * 0.45;
  knee.add(shin);
  if (lilyPadMat) {
    // Squat legs reach past the floor, so the usual boot sits underground.
    // Seat a wide pad on the floor instead, matching the lily-pad hat.
    // Keep the discs inside half the stance so the left and right pads do not overlap.
    const kneeY = body.hipY - 0.02 - len;
    const padH = 0.032;
    const pad = mesh(new THREE.CylinderGeometry(0.078, 0.086, padH, 12), lilyPadMat);
    // Keep the stance narrow, but stretch the pad along the foot so the squat shin stays covered.
    pad.scale.z = 1.4;
    pad.position.set(Math.sign(x) * 0.012, padH * 0.5 - kneeY, -0.02);
    knee.add(pad);
    hip.userData.pad = pad;
  } else {
    const boot = mesh(new THREE.SphereGeometry(0.06 * body.bulk * (extras.has('wide-feet') ? 1.35 : 1), 10, 8), bootMat);
    boot.scale.set(1, 0.55, extras.has('boots-high') ? 1.5 : 1.3);
    boot.position.set(0, -shinLen - 0.02, -0.02);
    knee.add(boot);
  }
  return hip;
}

function keepLilyPadFlat(hip) {
  const pad = hip.userData.pad;
  if (!pad) return;
  pad.rotation.x = -(hip.rotation.x + hip.userData.knee.rotation.x);
}

function arm(sleeve, handMat, side, body, extras) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.158 * body.bulk, 0.48 * body.limb, 0);
  const cap = mesh(new THREE.SphereGeometry(0.06 * body.bulk, 10, 8), sleeve);
  shoulder.add(cap);
  const upperLen = 0.3 * body.limb;
  const upper = mesh(new THREE.CylinderGeometry(0.042 * body.bulk, 0.05 * body.bulk, upperLen, 10), sleeve);
  upper.position.y = -upperLen * 0.5;
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = -upperLen;
  shoulder.add(elbow);
  shoulder.userData.elbow = elbow;
  const foreLen = 0.28 * body.limb;
  const forearm = mesh(new THREE.CylinderGeometry(0.034 * body.bulk, 0.04 * body.bulk, foreLen, 10), sleeve);
  forearm.position.y = -foreLen * 0.45;
  elbow.add(forearm);
  const hand = new THREE.Group();
  hand.position.y = -foreLen;
  elbow.add(hand);
  shoulder.userData.hand = hand;
  if (side < 0) {
    const palm = mesh(new THREE.SphereGeometry(0.036, 8, 6), handMat);
    palm.scale.set(0.8, 1.05, 0.65);
    hand.add(palm);
  }
  if (extras.has('block-fists') && side < 0) {
    const fist = mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), sleeve);
    hand.add(fist);
  }
  return shoulder;
}

function addBladeArms(armL, armR, metal) {
  for (const arm of [armL, armR]) {
    const blade = mesh(new THREE.BoxGeometry(0.02, 0.22, 0.06), metal);
    blade.position.set(0, -0.2, -0.04);
    arm.userData.elbow.add(blade);
  }
}

function addBranchArms(armL, armR, cloth) {
  for (const arm of [armL, armR]) {
    const twig = mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.16, 6), cloth);
    twig.position.set(0.04, -0.1, 0);
    twig.rotation.z = 0.8;
    arm.add(twig);
  }
}

function closeGrip(hand, glove) {
  const palm = mesh(new THREE.SphereGeometry(0.036, 8, 6), glove);
  palm.scale.set(0.75, 1.1, 0.7);
  palm.position.set(0.01, 0, -0.012);
  hand.add(palm);
}

function mesh(geometry, material) {
  const item = new THREE.Mesh(geometry, material);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function latheTorso(bulk, limb) {
  const points = [
    new THREE.Vector2(0.13 * bulk, 0.0),
    new THREE.Vector2(0.15 * bulk, 0.22 * limb),
    new THREE.Vector2(0.17 * bulk, 0.46 * limb),
    new THREE.Vector2(0.12 * bulk, 0.56 * limb),
    new THREE.Vector2(0.06 * bulk, 0.6 * limb),
  ];
  return new THREE.LatheGeometry(points, 14);
}

function cloakGeometry(drop) {
  const rings = 10;
  const segs = 12;
  const positions = [];
  const uvs = [];
  const indices = [];
  const start = -1.15;
  const span = 2.3;
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const y = 0.0 - t * drop;
    const radius = 0.16 + t * 0.06;
    for (let j = 0; j <= segs; j += 1) {
      const u = j / segs;
      const ang = start + u * span;
      positions.push(Math.sin(ang) * radius, y, Math.cos(ang) * radius + 0.02);
      uvs.push(u, 1 - t);
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < segs; j += 1) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function face(head, skin, pal) {
  const eye = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.4 });
  for (const side of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.016, 8, 6), eye);
    e.position.set(side * 0.04, 0.01, -0.11);
    head.add(e);
  }
  const nose = mesh(new THREE.SphereGeometry(0.018, 8, 6), skin);
  nose.position.set(0, -0.02, -0.115);
  head.add(nose);
}

function hatCone(head, mat, r, h, y) {
  const hat = mesh(new THREE.ConeGeometry(r, h, 10), mat);
  hat.position.y = y + h * 0.45;
  head.add(hat);
}

function brim(head, mat, r) {
  const disc = mesh(new THREE.CylinderGeometry(r, r, 0.02, 16), mat);
  disc.position.y = 0.08;
  head.add(disc);
}

function hood(head, mat) {
  const h = mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), mat);
  h.scale.set(1.02, 1.12, 1.14);
  h.position.set(0, 0.02, 0.03);
  head.add(h);
}

function helm(head, mat, great) {
  const h = mesh(new THREE.SphereGeometry(great ? 0.15 : 0.135, 12, 10), mat);
  h.scale.set(1, great ? 1.15 : 1.05, 1.05);
  h.position.y = 0.02;
  head.add(h);
  const slit = mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  slit.position.set(0, 0.01, -0.13);
  head.add(slit);
}

function wrap(head, mat) {
  const band = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12), mat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.01;
  head.add(band);
}

function horns(head, mat, h, r) {
  for (const side of [-1, 1]) {
    const horn = mesh(new THREE.ConeGeometry(r, h, 7), mat);
    horn.position.set(side * 0.08, 0.14, 0);
    horn.rotation.z = side * -0.4;
    head.add(horn);
  }
}

function curlHorns(head, mat) {
  for (const side of [-1, 1]) {
    const horn = mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI * 1.2), mat);
    horn.position.set(side * 0.1, 0.08, 0);
    horn.rotation.y = side * 0.6;
    head.add(horn);
  }
}

function antlers(head, mat) {
  for (const side of [-1, 1]) {
    const beam = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 6), mat);
    beam.position.set(side * 0.07, 0.2, 0);
    beam.rotation.z = side * -0.35;
    head.add(beam);
    const tine = mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 6), mat);
    tine.position.set(side * 0.14, 0.28, 0);
    tine.rotation.z = side * -0.9;
    head.add(tine);
  }
}

function cranium(head, mat, sx = 0.94, sy = 1.05, sz = 0.96, y = 0) {
  const skull = mesh(new THREE.SphereGeometry(0.12, 12, 10), mat);
  skull.scale.set(sx, sy, sz);
  skull.position.y = y;
  head.add(skull);
  return skull;
}

function skullHead(head, mat) {
  cranium(head, mat, 0.9, 1.12, 0.88, 0.01);
  const jaw = mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), mat);
  jaw.position.set(0, -0.08, -0.04);
  head.add(jaw);
  const eye = new THREE.MeshStandardMaterial({ color: 0x111111 });
  for (const side of [-1, 1]) {
    const socket = mesh(new THREE.SphereGeometry(0.028, 8, 6), eye);
    socket.position.set(side * 0.04, 0.02, -0.1);
    head.add(socket);
  }
}

function beastHead(head, skin, accent, kind) {
  const wide = kind === 'bear' || kind === 'yak' || kind === 'frog' ? 1.12 : kind === 'fox' || kind === 'cat' ? 0.9 : 1;
  cranium(head, skin, 0.92 * wide, kind === 'hare' ? 1.12 : 1.02, kind === 'lizard' ? 1.15 : 0.98);
  const snoutLen = kind === 'fox' || kind === 'wolf' ? 0.12 : kind === 'hare' ? 0.06 : 0.09;
  const snout = mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
  snout.scale.set(0.8, 0.7, 1.3);
  snout.position.set(0, -0.03, -0.12 - snoutLen * 0.2);
  head.add(snout);
  if (kind !== 'hare' && kind !== 'cat') {
    const earH = kind === 'bear' ? 0.06 : 0.1;
    for (const side of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.035, earH, 6), accent);
      ear.position.set(side * 0.08, 0.12, 0);
      head.add(ear);
    }
  }
  const eye = new THREE.MeshStandardMaterial({ color: 0x1a1612 });
  for (const side of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.016, 8, 6), eye);
    e.position.set(side * 0.045, 0.02, -0.11);
    head.add(e);
  }
}

function owlHead(head, skin, accent, glow) {
  cranium(head, skin, 1.08, 1.02, 0.96);
  const disc = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), accent);
  disc.rotation.x = Math.PI / 2;
  disc.position.z = -0.04;
  head.add(disc);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.035, 8, 6), glow);
    eye.position.set(side * 0.05, 0.02, -0.12);
    head.add(eye);
  }
  const beak = mesh(new THREE.ConeGeometry(0.025, 0.06, 6), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, -0.14);
  head.add(beak);
}

function birdHead(head, skin, accent, beakLen) {
  cranium(head, skin, 0.92, 1.0, 1.05);
  const beak = mesh(new THREE.ConeGeometry(0.03, beakLen, 6), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.01, -0.14);
  head.add(beak);
}

function tallEars(head, mat, h) {
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.CapsuleGeometry(0.025, h, 3, 6), mat);
    ear.position.set(side * 0.06, 0.12 + h * 0.4, 0);
    head.add(ear);
  }
}

function tusks(head, mat) {
  for (const side of [-1, 1]) {
    const tusk = mesh(new THREE.ConeGeometry(0.015, 0.1, 6), mat);
    tusk.position.set(side * 0.05, -0.06, -0.12);
    tusk.rotation.x = 0.6;
    head.add(tusk);
  }
}

function crest(head, mat) {
  const c = mesh(new THREE.ConeGeometry(0.04, 0.16, 6), mat);
  c.position.set(0, 0.16, 0.02);
  head.add(c);
}

function frogHead(head, skin, glow) {
  cranium(head, skin, 1.2, 0.82, 1.05);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.04, 8, 6), glow);
    eye.position.set(side * 0.07, 0.1, -0.04);
    head.add(eye);
  }
}

function fishHead(head, skin, accent) {
  cranium(head, skin, 0.85, 1.05, 1.2);
  const snout = mesh(new THREE.SphereGeometry(0.07, 10, 8), skin);
  snout.scale.set(0.7, 0.8, 1.4);
  snout.position.set(0, -0.02, -0.12);
  head.add(snout);
  const fin = mesh(new THREE.ConeGeometry(0.05, 0.12, 6), accent);
  fin.position.set(0, 0.14, 0);
  head.add(fin);
}

function bugHead(head, skin, accent, scarab) {
  cranium(head, skin, 1.05, 0.82, 1);
  const plate = mesh(new THREE.SphereGeometry(0.13, 10, 8), accent);
  plate.scale.set(1.1, 0.8, 1);
  plate.position.y = 0.02;
  head.add(plate);
  antennae(head, accent, false);
  if (scarab) {
    const horn = mesh(new THREE.ConeGeometry(0.02, 0.08, 6), accent);
    horn.position.set(0, 0.02, -0.14);
    horn.rotation.x = Math.PI / 2;
    head.add(horn);
  }
}

function antennae(head, mat, moth) {
  for (const side of [-1, 1]) {
    const a = mesh(new THREE.CylinderGeometry(0.008, 0.008, moth ? 0.16 : 0.12, 5), mat);
    a.position.set(side * 0.05, 0.16, -0.02);
    a.rotation.z = side * -0.4;
    head.add(a);
    if (moth) {
      const tip = mesh(new THREE.SphereGeometry(0.02, 6, 5), mat);
      tip.position.set(side * 0.1, 0.24, -0.02);
      head.add(tip);
    }
  }
}

function mantisHead(head, skin, accent) {
  cranium(head, skin, 0.8, 1.1, 0.9);
  const tri = mesh(new THREE.ConeGeometry(0.1, 0.16, 3), skin);
  tri.rotation.x = Math.PI;
  tri.position.y = 0.04;
  head.add(tri);
  antennae(head, accent, false);
}

function spiderHead(head, skin, glow) {
  cranium(head, skin, 1.05, 0.9, 1);
  for (let i = 0; i < 6; i += 1) {
    const eye = mesh(new THREE.SphereGeometry(0.014, 6, 5), glow);
    const a = (i / 6) * Math.PI - Math.PI / 2;
    eye.position.set(Math.sin(a) * 0.08, 0.04 + (i % 2) * 0.03, -0.11);
    head.add(eye);
  }
}

function blockHead(head, mat, accent) {
  const box = mesh(new THREE.BoxGeometry(0.2, 0.18, 0.18), mat);
  box.position.y = 0.0;
  head.add(box);
  const brow = mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), accent);
  brow.position.set(0, 0.02, -0.1);
  head.add(brow);
}

function gearHead(head, metal, accent) {
  const block = mesh(new THREE.BoxGeometry(0.2, 0.16, 0.18), metal);
  block.position.y = 0.0;
  head.add(block);
  const gear = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), metal);
  gear.rotation.x = Math.PI / 2;
  gear.position.set(0, 0.02, -0.1);
  head.add(gear);
  const eye = mesh(new THREE.SphereGeometry(0.03, 8, 6), accent);
  eye.position.set(0, 0.02, -0.13);
  head.add(eye);
}

function idolHead(head, mat, accent) {
  const clay = mesh(new THREE.SphereGeometry(0.13, 12, 10), mat);
  clay.scale.set(0.95, 1.15, 0.9);
  clay.position.y = 0.02;
  head.add(clay);
  const brow = mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), accent);
  brow.position.set(0, 0.04, -0.11);
  head.add(brow);
  const mouth = mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), accent);
  mouth.position.set(0, -0.04, -0.11);
  head.add(mouth);
  const spiral = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), accent);
  spiral.position.set(0, 0.02, 0.11);
  head.add(spiral);
}

function crystalHead(head, glow, accent) {
  const gem = mesh(new THREE.OctahedronGeometry(0.13, 0), glow);
  gem.position.y = 0.04;
  head.add(gem);
}

function flameHead(head, glow) {
  const wick = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 8), glow);
  wick.position.y = -0.02;
  head.add(wick);
  const flame = mesh(new THREE.ConeGeometry(0.1, 0.22, 8), glow);
  flame.position.y = 0.12;
  head.add(flame);
}

function iceHead(head, accent, glow) {
  const ice = mesh(new THREE.OctahedronGeometry(0.12, 0), glow);
  ice.scale.set(1, 1.2, 1);
  ice.position.y = 0.04;
  head.add(ice);
}

function cloudHead(head, accent) {
  for (const [x, y, z, s] of [[0, 0.06, 0, 0.12], [-0.08, 0.04, 0, 0.08], [0.08, 0.05, 0.02, 0.09]]) {
    const puff = mesh(new THREE.SphereGeometry(s, 8, 6), accent);
    puff.position.set(x, y, z);
    head.add(puff);
  }
}

function crystalCrown(head, glow) {
  for (let i = 0; i < 5; i += 1) {
    const c = mesh(new THREE.ConeGeometry(0.02, 0.08, 5), glow);
    const a = (i / 5) * Math.PI * 2;
    c.position.set(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08);
    head.add(c);
  }
}

function glassHelm(head, glow, metal) {
  const dome = mesh(new THREE.SphereGeometry(0.15, 12, 10), glow);
  dome.material = glow.clone();
  dome.material.transparent = true;
  dome.material.opacity = 0.45;
  head.add(dome);
  const ring = mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 14), metal);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.04;
  head.add(ring);
}

function branchCrown(head, mat) {
  for (let i = 0; i < 6; i += 1) {
    const b = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.16, 5), mat);
    const a = (i / 6) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08);
    b.rotation.z = Math.cos(a) * 0.4;
    head.add(b);
  }
}

function fronds(head, mat) {
  for (let i = 0; i < 5; i += 1) {
    const f = mesh(new THREE.CapsuleGeometry(0.015, 0.2, 3, 6), mat);
    f.position.set((i - 2) * 0.04, 0.16, 0.04);
    f.rotation.x = 0.4;
    head.add(f);
  }
}

function urchinHead(head, cloth, accent) {
  cranium(head, cloth, 1.1, 1.05, 1.1);
  for (let i = 0; i < 10; i += 1) {
    const spike = mesh(new THREE.ConeGeometry(0.015, 0.1, 5), accent);
    const a = (i / 10) * Math.PI * 2;
    spike.position.set(Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1);
    spike.lookAt(spike.position.clone().multiplyScalar(2));
    head.add(spike);
  }
}

function lanternHead(head, metal, glow) {
  const body = mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 8), glow);
  body.position.y = 0.04;
  head.add(body);
  const cap = mesh(new THREE.ConeGeometry(0.1, 0.06, 8), metal);
  cap.position.y = 0.14;
  head.add(cap);
}

function bellHead(head, metal) {
  const bell = mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.16, 10), metal);
  bell.position.y = 0.04;
  head.add(bell);
}

function riteMask(head, cloth, accent) {
  cranium(head, cloth, 0.95, 1.15, 0.9);
  const mask = mesh(new THREE.BoxGeometry(0.16, 0.24, 0.06), cloth);
  mask.position.set(0, 0.02, -0.1);
  head.add(mask);
  const mark = mesh(new THREE.BoxGeometry(0.04, 0.1, 0.02), accent);
  mark.position.set(0, 0.04, -0.14);
  head.add(mark);
}

function candleHead(head, accent, glow) {
  const stem = mesh(new THREE.CylinderGeometry(0.04, 0.052, 0.28, 8), accent);
  stem.position.y = -0.12;
  head.add(stem);
  const wax = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 10), accent);
  wax.position.y = 0.08;
  head.add(wax);
  const flame = mesh(new THREE.ConeGeometry(0.03, 0.08, 6), glow);
  flame.position.y = 0.2;
  head.add(flame);
}

function censerHead(head, metal, glow) {
  const ball = mesh(new THREE.SphereGeometry(0.1, 10, 8), metal);
  ball.position.y = 0.04;
  head.add(ball);
  const smoke = mesh(new THREE.SphereGeometry(0.06, 8, 6), glow);
  smoke.position.y = 0.16;
  head.add(smoke);
}

function mushroomHead(head, cloth, accent) {
  const stem = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 10), cloth);
  stem.position.y = -0.02;
  head.add(stem);
  const cap = mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth);
  cap.position.y = 0.08;
  head.add(cap);
  for (let i = 0; i < 5; i += 1) {
    const spot = mesh(new THREE.SphereGeometry(0.02, 6, 5), accent);
    const a = (i / 5) * Math.PI * 2;
    spot.position.set(Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1);
    head.add(spot);
  }
}

function fernCrown(head, mat) {
  for (let i = 0; i < 6; i += 1) {
    const leaf = mesh(new THREE.SphereGeometry(0.05, 8, 6), mat);
    leaf.scale.set(0.4, 1.3, 0.25);
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08);
    head.add(leaf);
  }
}

function barkHead(head, cloth, accent) {
  const bark = mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.2, 8), cloth);
  bark.position.y = 0.04;
  head.add(bark);
}

function vineHair(head, mat) {
  for (let i = 0; i < 4; i += 1) {
    const v = mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), mat);
    v.position.set((i - 1.5) * 0.04, 0.1, 0.04);
    head.add(v);
  }
}

function pumpkinHead(head, cloth, glow) {
  const pump = mesh(new THREE.SphereGeometry(0.14, 12, 10), cloth);
  pump.scale.set(1.1, 0.9, 1.1);
  head.add(pump);
  const eye = mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), glow);
  eye.position.set(-0.04, 0.02, -0.13);
  head.add(eye);
  const eye2 = eye.clone();
  eye2.position.x = 0.04;
  head.add(eye2);
}

function cactusHead(head, cloth, accent) {
  const col = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.22, 8), cloth);
  col.position.y = 0.06;
  head.add(col);
}

function reedHair(head, mat) {
  for (let i = 0; i < 4; i += 1) {
    const r = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.2, 5), mat);
    r.position.set((i - 1.5) * 0.04, 0.16, 0.02);
    head.add(r);
  }
}

function acornCap(head, mat) {
  const cap = mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
  cap.position.y = 0.06;
  head.add(cap);
}

function pineNeedles(head, mat) {
  const cone = mesh(new THREE.ConeGeometry(0.14, 0.22, 8), mat);
  cone.position.y = 0.12;
  head.add(cone);
}

function origamiHead(head, mat) {
  const fold = mesh(new THREE.OctahedronGeometry(0.12, 0), mat);
  fold.position.y = 0.02;
  head.add(fold);
}

function brushTuft(head, mat) {
  const tuft = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), mat);
  tuft.position.y = 0.16;
  head.add(tuft);
}

function scrollHead(head, cloth, accent) {
  const roll = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10), cloth);
  roll.rotation.z = Math.PI / 2;
  roll.position.y = 0.06;
  head.add(roll);
}

function compassHead(head, metal, accent) {
  const disc = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), metal);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 0.04, -0.08);
  head.add(disc);
  const needle = mesh(new THREE.ConeGeometry(0.02, 0.1, 4), accent);
  needle.position.set(0, 0.04, -0.1);
  head.add(needle);
}

function tricorn(head, mat) {
  brim(head, mat, 0.2);
  const crown = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 3), mat);
  crown.position.y = 0.12;
  head.add(crown);
}

function quill(head, mat) {
  const q = mesh(new THREE.ConeGeometry(0.015, 0.22, 5), mat);
  q.position.set(0.08, 0.16, 0.04);
  q.rotation.z = -0.5;
  head.add(q);
}

function sealHead(head, cloth, accent) {
  cranium(head, cloth, 0.92, 1, 0.92);
  const disc = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12), cloth);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 0.04, -0.06);
  head.add(disc);
}

function hourglassHead(head, metal, glow) {
  const collar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), metal);
  collar.position.y = 0.06;
  head.add(collar);
  const top = mesh(new THREE.ConeGeometry(0.08, 0.1, 8), glow);
  top.position.y = 0.12;
  head.add(top);
  const bot = mesh(new THREE.ConeGeometry(0.08, 0.1, 8), metal);
  bot.rotation.x = Math.PI;
  bot.position.y = 0.02;
  head.add(bot);
}

function kettleHead(head, metal) {
  const pot = mesh(new THREE.SphereGeometry(0.12, 10, 8), metal);
  pot.scale.set(1, 0.85, 1);
  pot.position.y = 0.04;
  head.add(pot);
  const spout = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.1, 6), metal);
  spout.rotation.z = 0.8;
  spout.position.set(0.12, 0.04, 0);
  head.add(spout);
}

function spoolHead(head, cloth, accent) {
  cranium(head, cloth, 0.85, 0.9, 0.85);
  const spool = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), cloth);
  spool.rotation.z = Math.PI / 2;
  spool.position.y = 0.06;
  head.add(spool);
}

function bonnet(head, mat) {
  const b = mesh(new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mat);
  b.position.set(0, 0.04, 0.02);
  head.add(b);
}

function cap(head, mat) {
  const c = mesh(new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
  c.position.y = 0.04;
  head.add(c);
}

function souwester(head, mat) {
  brim(head, mat, 0.2);
  cap(head, mat);
  const back = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), mat);
  back.position.set(0, 0.02, 0.12);
  head.add(back);
}

function veil(head, mat) {
  const v = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 10, 1, true), mat);
  v.position.y = -0.02;
  head.add(v);
}

function dewVeil(head, mat) {
  // The stock veil is sized for a skull and would swallow the droplet.
  // Drape a sheer cloth just outside the dew so the droplet stays readable.
  const sheer = mat.clone();
  sheer.transparent = true;
  sheer.opacity = 0.7;
  sheer.depthWrite = false;
  sheer.side = THREE.DoubleSide;
  const v = mesh(new THREE.CylinderGeometry(0.128, 0.168, 0.24, 14, 1, true), sheer);
  v.position.y = -0.06;
  v.userData.seatIgnore = true;
  head.add(v);
}

function hardhat(head, mat) {
  const h = mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  h.position.y = 0.04;
  head.add(h);
  brim(head, mat, 0.15);
}

function flatCap(head, mat) {
  cap(head, mat);
  const bill = mesh(new THREE.BoxGeometry(0.12, 0.015, 0.08), mat);
  bill.position.set(0, 0.04, -0.12);
  head.add(bill);
}

function circlet(head, mat) {
  const c = mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14), mat);
  c.rotation.x = Math.PI / 2;
  c.position.y = 0.08;
  head.add(c);
}

function helmWings(head, mat) {
  for (const side of [-1, 1]) {
    const wing = mesh(new THREE.ConeGeometry(0.04, 0.12, 5), mat);
    wing.position.set(side * 0.14, 0.08, 0);
    wing.rotation.z = side * -1.1;
    head.add(wing);
  }
}

function coif(head, metal, skin, pal) {
  face(head, skin, pal);
  const c = mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.7), metal);
  c.position.y = 0.02;
  head.add(c);
}

function lamellarFlaps(head, metal) {
  for (const side of [-1, 1]) {
    const flap = mesh(new THREE.BoxGeometry(0.04, 0.12, 0.08), metal);
    flap.position.set(side * 0.12, -0.02, 0);
    head.add(flap);
  }
}

function kettleHelm(head, metal) {
  const h = mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), metal);
  h.position.y = 0.04;
  head.add(h);
  brim(head, metal, 0.16);
}

function furHelm(head, cloth, skin, pal) {
  face(head, skin, pal);
  const fur = mesh(new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), cloth);
  fur.position.y = 0.03;
  head.add(fur);
}

function wrapHead(head, mat) {
  const w = mesh(new THREE.SphereGeometry(0.13, 10, 8), mat);
  w.position.y = 0.02;
  head.add(w);
}

function sheetHead(head, cloth, glow) {
  const sheet = mesh(new THREE.SphereGeometry(0.15, 10, 8), cloth);
  sheet.scale.set(1, 1.2, 1);
  head.add(sheet);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.02, 6, 5), glow);
    eye.position.set(side * 0.04, 0.02, -0.13);
    head.add(eye);
  }
}

function beakMask(head, cloth, metal) {
  hood(head, cloth);
  const beak = mesh(new THREE.ConeGeometry(0.04, 0.18, 6), metal);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, -0.16);
  head.add(beak);
}

function jester(head, cloth, accent) {
  for (const side of [-1, 0, 1]) {
    const point = mesh(new THREE.ConeGeometry(0.04, 0.16, 6), side === 0 ? accent : cloth);
    point.position.set(side * 0.1, 0.16, 0);
    point.rotation.z = side * -0.5;
    head.add(point);
  }
}

function beret(head, mat) {
  const b = mesh(new THREE.SphereGeometry(0.13, 10, 8), mat);
  b.scale.set(1.15, 0.4, 1.15);
  b.position.set(0.02, 0.1, 0);
  head.add(b);
}

function dollHead(head, skin, accent, glow) {
  cranium(head, skin, 1.02, 1.08, 0.98);
  face(head, skin, { glow });
  const blush = mesh(new THREE.SphereGeometry(0.02, 6, 5), accent);
  blush.position.set(-0.07, -0.02, -0.1);
  head.add(blush);
}

function totemHead(head, cloth, accent) {
  const low = mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), cloth);
  low.position.y = -0.02;
  head.add(low);
  const mid = mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), accent);
  mid.position.y = 0.12;
  head.add(mid);
  const top = mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), cloth);
  top.position.y = 0.26;
  head.add(top);
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.08, 5), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.12, -0.1);
  head.add(beak);
}

function obeliskHead(head, cloth, glow) {
  const needle = mesh(new THREE.ConeGeometry(0.1, 0.28, 4), cloth);
  needle.position.y = 0.12;
  head.add(needle);
  const glyph = mesh(new THREE.BoxGeometry(0.04, 0.08, 0.02), glow);
  glyph.position.set(0, 0.08, -0.08);
  head.add(glyph);
}

function chestHead(head, cloth, metal) {
  const box = mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), cloth);
  box.position.y = 0.0;
  head.add(box);
}

function barrelHead(head, cloth, metal) {
  const barrel = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), cloth);
  barrel.position.y = 0.0;
  head.add(barrel);
}

function star(head, glow) {
  const s = mesh(new THREE.OctahedronGeometry(0.05, 0), glow);
  s.position.y = 0.28;
  head.add(s);
}

function crescent(head, metal) {
  const c = mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI), metal);
  c.position.y = 0.16;
  head.add(c);
}

function addConstructTorso(torso, spec, body, cloth, accent, metal) {
  const b = body.bulk;
  const limb = body.limb;
  if (spec.head === 'golem' || spec.id === 'golem-cairn') {
    const sizes = [[0.36, 0.16, 0.24], [0.3, 0.16, 0.2], [0.24, 0.14, 0.18]];
    let y = 0.08;
    for (const [w, h, d] of sizes) {
      const stone = mesh(new THREE.BoxGeometry(w * b, h * limb, d * b), cloth);
      stone.position.y = y + h * limb * 0.5;
      stone.rotation.y = (y - 0.08) * 0.4;
      torso.add(stone);
      y += h * limb * 0.92;
    }
    return true;
  }
  if (spec.head === 'idol' || spec.id === 'clay-idol') {
    const belly = mesh(new THREE.SphereGeometry(0.18 * b, 12, 10), cloth);
    belly.scale.set(1.05, 1.35, 0.85);
    belly.position.y = 0.28 * limb;
    torso.add(belly);
    for (const y of [0.16, 0.28, 0.4]) {
      const band = mesh(new THREE.TorusGeometry(0.16 * b, 0.014, 6, 14), accent);
      band.rotation.x = Math.PI / 2;
      band.position.y = y * limb;
      torso.add(band);
    }
    const groove = mesh(new THREE.BoxGeometry(0.04, 0.28 * limb, 0.03), accent);
    groove.position.set(0, 0.28 * limb, 0.16 * b);
    torso.add(groove);
    return true;
  }
  if (spec.head === 'totem' || spec.id === 'totem-stack') {
    const widths = [0.28, 0.24, 0.2];
    widths.forEach((w, i) => {
      const block = mesh(new THREE.BoxGeometry(w * b, 0.16 * limb, 0.18 * b), i === 1 ? accent : cloth);
      block.position.y = 0.1 + i * 0.16 * limb;
      torso.add(block);
      const face = mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), accent);
      face.position.set(0, 0.1 + i * 0.16 * limb, -0.1 * b);
      torso.add(face);
    });
    return true;
  }
  if (spec.head === 'salt' || spec.id === 'salt-pillar') {
    const col = mesh(new THREE.CylinderGeometry(0.12 * b, 0.16 * b, 0.52 * limb, 6), accent);
    col.position.y = 0.28 * limb;
    torso.add(col);
    return true;
  }
  if (spec.head === 'obelisk' || spec.id === 'obelisk-walker') {
    const needle = mesh(new THREE.CylinderGeometry(0.08 * b, 0.16 * b, 0.58 * limb, 4), cloth);
    needle.position.y = 0.3 * limb;
    needle.rotation.y = Math.PI / 4;
    torso.add(needle);
    return true;
  }
  if (spec.head === 'gear-head' && spec.id === 'iron-automaton') {
    const chest = mesh(new THREE.BoxGeometry(0.34 * b, 0.48 * limb, 0.22 * b), metal);
    chest.position.y = 0.28 * limb;
    torso.add(chest);
    for (const [x, y] of [[-0.12, 0.18], [0.12, 0.18], [-0.12, 0.38], [0.12, 0.38]]) {
      const rivet = mesh(new THREE.SphereGeometry(0.018, 6, 5), accent);
      rivet.position.set(x * b, y * limb, -0.12 * b);
      torso.add(rivet);
    }
    return true;
  }
  if (spec.head === 'chest' || spec.id === 'chest-mimic') {
    const height = 0.52 * limb;
    const box = mesh(new THREE.BoxGeometry(0.36 * b, height, 0.24 * b), cloth);
    box.position.y = 0.04 + height * 0.5;
    torso.add(box);
    return true;
  }
  if (spec.head === 'barrel' || spec.id === 'barrel-stout') {
    const height = 0.52 * limb;
    const barrel = mesh(new THREE.CylinderGeometry(0.18 * b, 0.16 * b, height, 12), cloth);
    barrel.position.y = 0.04 + height * 0.5;
    torso.add(barrel);
    return true;
  }
  if (spec.head === 'kiln') {
    const kiln = mesh(new THREE.CylinderGeometry(0.16 * b, 0.18 * b, 0.46 * limb, 8), cloth);
    kiln.position.y = 0.26 * limb;
    torso.add(kiln);
    return true;
  }
  if (spec.head === 'chimney') {
    const stack = mesh(new THREE.BoxGeometry(0.22 * b, 0.56 * limb, 0.2 * b), cloth);
    stack.position.y = 0.3 * limb;
    torso.add(stack);
    return true;
  }
  if (spec.head === 'lighthouse' || spec.head === 'windmill') {
    const tower = mesh(new THREE.CylinderGeometry(0.12 * b, 0.18 * b, 0.56 * limb, 8), cloth);
    tower.position.y = 0.3 * limb;
    torso.add(tower);
    return true;
  }
  return false;
}

function addHeadExtras(head, kind, extras, cloth, accent, metal, glow, skin, pal) {
  if (SHAPED_HEADS.has(kind) && !OVERLAY_HEADS.has(kind)) {
    if (kind === 'dew' && extras.has('veil')) dewVeil(head, accent);
    return;
  }
  if (extras.has('antlers') && kind !== 'stag') antlers(head, accent);
  if (extras.has('antlers-palm')) palmAntlers(head, accent);
  if (extras.has('horns-curl') && kind !== 'ram') curlHorns(head, accent);
  if (extras.has('horns') && kind !== 'goat' && kind !== 'yak') horns(head, accent, 0.16, 0.035);
  if (extras.has('ears-tall') && kind !== 'hare' && kind !== 'cat' && kind !== 'bat') tallEars(head, accent, 0.22);
  if (extras.has('tusks') && kind !== 'boar') tusks(head, accent);
  if (extras.has('beak') && kind !== 'crow') birdHead(head, skin, accent, 0.14);
  if (extras.has('crest') && kind !== 'lizard' && kind !== 'crest-helm' && kind !== 'heron' && kind !== 'peacock' && kind !== 'seahorse') crest(head, accent);
  if (extras.has('antennae') && kind !== 'beetle' && kind !== 'scarab' && kind !== 'moth' && kind !== 'mantis' && kind !== 'lobster' && kind !== 'dragonfly' && kind !== 'firefly') antennae(head, accent, false);
  if (extras.has('moss-cap') && kind !== 'cairn' && kind !== 'wight') mossCap(head, accent);
  if (extras.has('crystal-crown') && kind !== 'salt' && kind !== 'salt-helm' && kind !== 'quartz-helm') crystalCrown(head, glow);
  if (extras.has('branch-crown') && kind !== 'coral' && kind !== 'coral-helm' && kind !== 'root-head') branchCrown(head, accent);
  if (extras.has('wax-drip')) waxDrip(head, accent);
  if (extras.has('smoke-cap') && kind !== 'censer') {
    const smoke = mesh(new THREE.SphereGeometry(0.06, 8, 6), glow);
    smoke.position.y = 0.18;
    head.add(smoke);
  }
  if (extras.has('gills')) {
    for (const side of [-1, 1]) {
      const gill = mesh(new THREE.BoxGeometry(0.02, 0.06, 0.08), accent);
      gill.position.set(side * 0.1, -0.04, -0.04);
      head.add(gill);
    }
  }
  if (extras.has('stem')) {
    const stem = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.08, 6), accent);
    stem.position.y = 0.16;
    head.add(stem);
  }
  if (extras.has('cap-helm') && kind !== 'acorn') acornCap(head, cloth);
  if (extras.has('needle') && kind !== 'compass' && kind !== 'sundial') {
    const needle = mesh(new THREE.ConeGeometry(0.015, 0.12, 4), accent);
    needle.position.set(0, 0.16, 0);
    head.add(needle);
  }
  if (extras.has('veil') && kind !== 'veil' && kind !== 'veil-hat' && kind !== 'desert-wrap' && kind !== 'mist') veil(head, cloth);
  if (extras.has('throat')) {
    const throat = mesh(new THREE.SphereGeometry(0.06, 8, 6), accent);
    throat.scale.set(1.1, 0.7, 0.8);
    throat.position.set(0, -0.1, -0.08);
    throat.userData.seatIgnore = true;
    head.add(throat);
  }
  if (extras.has('carved-face') && kind !== 'idol') {
    const mark = mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), accent);
    mark.position.set(0, -0.03, -0.12);
    head.add(mark);
  }
}

function addNamedExtras(torso, hips, head, spec, body, extras, cloth, accent, metal, glow, pal) {
  const b = body.bulk;
  const limb = body.limb;
  if (extras.has('lantern')) {
    const lamp = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 8), glow);
    lamp.position.set(-0.17, 0.0, 0.02);
    hips.add(lamp);
  }
  if (extras.has('ribs') && spec.body !== 'bone') {
    for (let i = 0; i < 4; i += 1) {
      const rib = mesh(new THREE.TorusGeometry(0.09 + i * 0.008, 0.012, 6, 12, Math.PI), accent);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = 0.16 + i * 0.08;
      torso.add(rib);
    }
  }
  if (extras.has('rivets')) {
    for (const [x, y] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, 0.36], [0.12, 0.36]]) {
      const rivet = mesh(new THREE.SphereGeometry(0.016, 6, 5), metal);
      rivet.position.set(x * b, y * limb, -0.12 * b);
      torso.add(rivet);
    }
  }
  if (extras.has('bands') && spec.head !== 'idol') {
    for (const y of [0.16, 0.3, 0.44]) {
      const band = mesh(new THREE.TorusGeometry(0.16 * b, 0.012, 6, 14), accent);
      band.rotation.x = Math.PI / 2;
      band.position.y = y * limb;
      torso.add(band);
    }
  }
  if (extras.has('spark')) {
    const spark = mesh(new THREE.OctahedronGeometry(0.035, 0), glow);
    spark.position.set(0.1, 0.62 * limb, 0.04);
    torso.add(spark);
  }
  if (extras.has('staff-charm')) {
    const charm = mesh(new THREE.OctahedronGeometry(0.03, 0), glow);
    charm.position.set(0.12, 0.2, -0.1);
    torso.add(charm);
  }
  if (extras.has('bark')) {
    for (const side of [-1, 1]) {
      const plate = mesh(new THREE.BoxGeometry(0.06, 0.22 * limb, 0.04), cloth);
      plate.position.set(side * 0.14 * b, 0.28 * limb, 0.02);
      torso.add(plate);
    }
  }
  if (extras.has('tab')) {
    const tab = mesh(new THREE.BoxGeometry(0.04, 0.08, 0.01), accent);
    tab.position.set(0.08, 0.5 * limb, 0.12);
    torso.add(tab);
  }
  if (extras.has('vest')) {
    const vest = mesh(new THREE.BoxGeometry(0.24 * b, 0.26 * limb, 0.05), accent);
    vest.position.set(0, 0.3 * limb, -0.1);
    torso.add(vest);
  }
  if (extras.has('ribbon')) {
    const ribbon = mesh(new THREE.BoxGeometry(0.04, 0.18, 0.01), accent);
    ribbon.position.set(0.1, 0.42 * limb, 0.1);
    torso.add(ribbon);
  }
  if (extras.has('tongs')) {
    const tongs = mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), metal);
    tongs.position.set(-0.12, 0.34, 0.12);
    tongs.rotation.z = 0.3;
    torso.add(tongs);
  }
  if (extras.has('kerchief')) {
    const kerchief = mesh(new THREE.ConeGeometry(0.08, 0.1, 4), accent);
    kerchief.position.set(0, 0.5 * limb, -0.08);
    kerchief.rotation.x = Math.PI;
    torso.add(kerchief);
  }
  if (extras.has('bells')) {
    for (const side of [-1, 1]) {
      const bell = mesh(new THREE.SphereGeometry(0.025, 6, 5), metal);
      bell.position.set(side * 0.1, 0.62 * limb, 0.02);
      torso.add(bell);
    }
  }
  if (extras.has('joints')) {
    for (const y of [0.18, 0.34]) {
      const joint = mesh(new THREE.SphereGeometry(0.03, 6, 5), metal);
      joint.position.set(0, y * limb, 0.12);
      torso.add(joint);
    }
  }
  if (extras.has('stack-heads') && spec.head !== 'totem') {
    const extra = mesh(new THREE.BoxGeometry(0.14, 0.1, 0.12), accent);
    extra.position.set(0, 0.7 * limb, 0.02);
    torso.add(extra);
  }
  if (extras.has('glyphs')) {
    const glyph = mesh(new THREE.BoxGeometry(0.05, 0.1, 0.02), glow);
    glyph.position.set(0, 0.34 * limb, -0.12 * b);
    torso.add(glyph);
  }
  if (extras.has('base')) {
    const base = mesh(new THREE.CylinderGeometry(0.18 * b, 0.2 * b, 0.06, 8), cloth);
    base.position.y = 0.02;
    torso.add(base);
  }
  if (extras.has('teeth')) {
    for (const x of [-0.06, 0, 0.06]) {
      const tooth = mesh(new THREE.ConeGeometry(0.015, 0.05, 5), accent);
      tooth.position.set(x, -0.04, -0.1);
      tooth.rotation.x = Math.PI;
      head.add(tooth);
    }
  }
  if (extras.has('tap')) {
    const tap = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 6), metal);
    tap.rotation.x = Math.PI / 2;
    tap.position.set(0, 0.12, -0.16 * b);
    torso.add(tap);
  }
  if (extras.has('claws')) {
    for (const side of [-1, 1]) {
      const claw = mesh(new THREE.BoxGeometry(0.08, 0.04, 0.1), accent);
      claw.position.set(side * 0.22 * b, 0.22 * limb, -0.08);
      torso.add(claw);
    }
  }
  if (extras.has('tentacles')) {
    for (let i = 0; i < 6; i += 1) {
      const t = mesh(new THREE.CapsuleGeometry(0.015, 0.22, 3, 6), accent);
      const a = (i / 6) * Math.PI * 2;
      t.position.set(Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12);
      t.rotation.x = 0.5;
      hips.add(t);
    }
  }
  if (extras.has('fan-tail')) {
    addPlumeFan(hips, accent, glow, { count: 11, length: 0.5, spread: 2.35, lift: 0.1, eyes: true });
  }
  if (extras.has('chimney')) {
    const pipe = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 8), cloth);
    pipe.position.set(0.08, 0.62 * limb, 0.08);
    torso.add(pipe);
  }
  if (extras.has('accordion')) {
    const bellows = mesh(new THREE.BoxGeometry(0.16, 0.22, 0.1), accent);
    bellows.position.set(0, 0.32 * limb, 0.16);
    torso.add(bellows);
  }
  if (extras.has('sails')) {
    const sail = mesh(new THREE.BoxGeometry(0.04, 0.36, 0.28), accent);
    sail.position.set(0, 0.5 * limb, 0.16);
    torso.add(sail);
  }
  if (extras.has('soot')) {
    const soot = mesh(new THREE.SphereGeometry(0.06, 8, 6), cloth);
    soot.position.set(0, 0.58 * limb, 0.04);
    torso.add(soot);
  }
  if (extras.has('kite-shield') || extras.has('tower-shield') || extras.has('round-shield')) {
    const tall = extras.has('tower-shield');
    const round = extras.has('round-shield');
    const shield = mesh(
      round ? new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12) : new THREE.BoxGeometry(tall ? 0.2 : 0.16, tall ? 0.42 : 0.3, 0.03),
      metal,
    );
    if (round) shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 0.32 * limb, 0.16);
    torso.add(shield);
  }
  if (extras.has('hammer-back') || extras.has('axe-back') || extras.has('trowel-back')) {
    const headBit = mesh(
      extras.has('trowel-back') ? new THREE.BoxGeometry(0.08, 0.02, 0.1) : extras.has('axe-back') ? new THREE.BoxGeometry(0.1, 0.08, 0.02) : new THREE.BoxGeometry(0.1, 0.06, 0.06),
      metal,
    );
    headBit.position.set(-0.16, 0.52, 0.14);
    torso.add(headBit);
  }
}

function mossCap(head, mat) {
  const cap = mesh(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
  cap.position.y = 0.1;
  head.add(cap);
}

function waxDrip(head, mat) {
  for (const x of [-0.05, 0.04]) {
    const drip = mesh(new THREE.CapsuleGeometry(0.012, 0.08, 3, 6), mat);
    drip.position.set(x, -0.02, -0.08);
    drip.userData.seatIgnore = true;
    head.add(drip);
  }
}

function palmAntlers(head, mat) {
  for (const side of [-1, 1]) {
    const palm = mesh(new THREE.BoxGeometry(0.12, 0.16, 0.03), mat);
    palm.position.set(side * 0.12, 0.2, 0);
    palm.rotation.z = side * -0.3;
    head.add(palm);
  }
}

function gogglesOnHead(head, metal) {
  const g = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10), metal);
  g.position.set(0, 0.04, -0.12);
  head.add(g);
}

function snailHead(head, cloth, accent, glow) {
  cranium(head, cloth, 0.9, 0.85, 1);
  const shell = mesh(new THREE.SphereGeometry(0.12, 10, 8), accent);
  shell.position.set(0, 0.06, 0.1);
  head.add(shell);
  for (const side of [-1, 1]) {
    const stalk = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.12, 5), cloth);
    stalk.position.set(side * 0.04, 0.14, -0.06);
    head.add(stalk);
    const eye = mesh(new THREE.SphereGeometry(0.018, 6, 5), glow);
    eye.position.set(side * 0.04, 0.2, -0.06);
    head.add(eye);
  }
}

function crabHead(head, cloth, accent) {
  const shell = mesh(new THREE.SphereGeometry(0.14, 10, 8), cloth);
  shell.scale.set(1.3, 0.7, 1);
  head.add(shell);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), accent);
    eye.position.set(side * 0.06, 0.1, -0.06);
    head.add(eye);
  }
}

function turtleHead(head, cloth, accent) {
  cranium(head, cloth, 0.9, 0.85, 1.05);
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.06, 5), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, -0.12);
  head.add(beak);
}

function hedgehogHead(head, cloth, accent) {
  cranium(head, cloth, 0.95, 0.95, 1);
  for (let i = 0; i < 8; i += 1) {
    const spike = mesh(new THREE.ConeGeometry(0.012, 0.08, 4), accent);
    const a = (i / 8) * Math.PI - Math.PI / 2;
    spike.position.set(Math.sin(a) * 0.08, 0.08, 0.06);
    spike.rotation.x = -0.6;
    head.add(spike);
  }
}

function longNeckBird(head, cloth, accent, neckH, beakLen) {
  const neck = mesh(new THREE.CylinderGeometry(0.04, 0.055, neckH, 8), cloth);
  neck.position.y = neckH * 0.42;
  head.add(neck);
  cranium(head, cloth, 0.82, 0.88, 0.92, neckH * 0.82);
  const beak = mesh(new THREE.ConeGeometry(0.022, beakLen, 5), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, neckH * 0.82, -0.1);
  head.add(beak);
}

function swanHead(head, cloth, accent) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.02),
    new THREE.Vector3(0.05, 0.16, 0.14),
    new THREE.Vector3(-0.07, 0.34, 0.02),
    new THREE.Vector3(0.06, 0.52, -0.16),
    new THREE.Vector3(0.04, 0.66, -0.28),
  ]);
  const neck = mesh(new THREE.TubeGeometry(curve, 24, 0.04, 8, false), cloth);
  head.add(neck);
  cranium(head, cloth, 0.7, 0.76, 1.08, 0.68);
  const skull = head.children[head.children.length - 1];
  skull.position.set(0.04, 0.68, -0.3);
  const mask = mesh(new THREE.SphereGeometry(0.048, 8, 6), accent);
  mask.scale.set(1.15, 0.7, 0.95);
  mask.position.set(0.04, 0.69, -0.4);
  head.add(mask);
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.22, 6), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0.04, 0.67, -0.54);
  head.add(beak);
}

function addPlumeFan(hips, primary, secondary, { count, length, spread, lift, eyes }) {
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const ang = (t - 0.5) * spread;
    const feather = mesh(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? secondary : primary);
    feather.scale.set(0.32, length / 0.1, 0.14);
    feather.position.set(Math.sin(ang) * 0.26, 0.1 + lift + Math.cos(ang * 0.7) * 0.1, 0.28);
    feather.rotation.z = -ang * 0.85;
    feather.rotation.x = 0.42;
    hips.add(feather);
    if (eyes) {
      const eye = mesh(new THREE.SphereGeometry(0.03, 8, 6), secondary);
      eye.scale.set(1, 1.15, 0.45);
      eye.position.set(Math.sin(ang) * 0.34, 0.22 + lift + Math.cos(ang * 0.7) * 0.12, 0.32);
      hips.add(eye);
    }
  }
}

const seatCorner = new THREE.Vector3();
const seatInv = new THREE.Matrix4();

function reseatHeadOnNeck(head, body) {
  head.position.y = 0;
  head.updateMatrixWorld(true);
  seatInv.copy(head.matrixWorld).invert();
  let minY = Infinity;
  head.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || obj.userData.seatIgnore) return;
    const geo = obj.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (!bb) return;
    for (const x of [bb.min.x, bb.max.x]) {
      for (const y of [bb.min.y, bb.max.y]) {
        for (const z of [bb.min.z, bb.max.z]) {
          seatCorner.set(x, y, z).applyMatrix4(obj.matrixWorld).applyMatrix4(seatInv);
          if (seatCorner.y < -0.22) continue;
          if (seatCorner.y < minY) minY = seatCorner.y;
        }
      }
    }
  });
  const neckTop = 0.56 * body.limb + 0.06;
  head.position.y = Number.isFinite(minY) ? neckTop - minY - 0.02 : neckTop + 0.09;
}

function penguinHead(head, cloth, accent) {
  cranium(head, cloth, 0.95, 1, 0.95);
  const beak = mesh(new THREE.ConeGeometry(0.025, 0.08, 5), accent);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, -0.12);
  head.add(beak);
}

function octopusHead(head, cloth, glow) {
  const bulb = mesh(new THREE.SphereGeometry(0.14, 12, 10), cloth);
  bulb.scale.set(1, 1.15, 1);
  bulb.position.y = 0.04;
  head.add(bulb);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.025, 6, 5), glow);
    eye.position.set(side * 0.05, 0.04, -0.12);
    head.add(eye);
  }
}

function jellyHead(head, glow, accent) {
  const bell = mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), glow);
  bell.position.y = 0.04;
  head.add(bell);
  for (let i = 0; i < 4; i += 1) {
    const thread = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), accent);
    thread.position.set((i - 1.5) * 0.04, -0.08, 0.02);
    thread.userData.seatIgnore = true;
    head.add(thread);
  }
}

function seahorseHead(head, cloth, accent) {
  cranium(head, cloth, 0.8, 1.1, 0.9);
  const snout = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 6), accent);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, -0.12);
  head.add(snout);
  crest(head, accent);
}

function lobsterHead(head, cloth, accent) {
  cranium(head, cloth, 1.05, 0.85, 1.1);
  antennae(head, accent, false);
}

function anemoneHead(head, cloth, accent, glow) {
  cranium(head, cloth, 0.9, 0.9, 0.9);
  for (let i = 0; i < 8; i += 1) {
    const tent = mesh(new THREE.CapsuleGeometry(0.012, 0.1, 3, 5), i % 2 ? glow : accent);
    const a = (i / 8) * Math.PI * 2;
    tent.position.set(Math.cos(a) * 0.08, 0.12, Math.sin(a) * 0.08);
    head.add(tent);
  }
}

function kilnHead(head, cloth, glow) {
  const pot = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 8), cloth);
  pot.position.y = 0.04;
  head.add(pot);
  const mouth = mesh(new THREE.SphereGeometry(0.04, 8, 6), glow);
  mouth.position.set(0, 0.02, -0.1);
  head.add(mouth);
}

function millstoneHead(head, cloth, accent) {
  const disc = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), cloth);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.04;
  head.add(disc);
  const hole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 8), accent);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 0.04, -0.01);
  head.add(hole);
}

function bellowsHead(head, cloth, metal) {
  const box = mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), cloth);
  box.position.y = 0.02;
  head.add(box);
  const nozzle = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.1, 6), metal);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 0.02, -0.12);
  head.add(nozzle);
}

function lighthouseHead(head, cloth, accent, glow) {
  const tower = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 8), cloth);
  tower.position.y = 0.08;
  head.add(tower);
  const band = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 8), accent);
  band.position.y = 0.08;
  head.add(band);
  const lamp = mesh(new THREE.SphereGeometry(0.05, 8, 6), glow);
  lamp.position.y = 0.22;
  head.add(lamp);
}

function windmillHead(head, cloth, accent) {
  cranium(head, cloth, 0.9, 0.9, 0.9);
  const hub = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), accent);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 0.04, -0.1);
  head.add(hub);
}

function sundialHead(head, metal, accent) {
  const disc = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), metal);
  disc.position.y = 0.06;
  head.add(disc);
  const gnomon = mesh(new THREE.ConeGeometry(0.02, 0.1, 4), accent);
  gnomon.position.y = 0.12;
  head.add(gnomon);
}

function ringHead(head, metal, glow, count) {
  cranium(head, metal, 0.7, 0.7, 0.7);
  for (let i = 0; i < count; i += 1) {
    const ring = mesh(new THREE.TorusGeometry(0.1 + i * 0.02, 0.01, 6, 14), i % 2 ? glow : metal);
    ring.rotation.x = Math.PI / 2 + i * 0.3;
    ring.position.y = 0.04;
    head.add(ring);
  }
}

function chimneyHead(head, cloth, accent) {
  const stack = mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), cloth);
  stack.position.y = 0.08;
  head.add(stack);
  const lip = mesh(new THREE.BoxGeometry(0.2, 0.04, 0.2), accent);
  lip.position.y = 0.2;
  head.add(lip);
}

function brickHead(head, cloth, accent) {
  const brick = mesh(new THREE.BoxGeometry(0.2, 0.12, 0.12), cloth);
  brick.position.y = 0.02;
  head.add(brick);
  const line = mesh(new THREE.BoxGeometry(0.2, 0.015, 0.13), accent);
  line.position.y = 0.02;
  head.add(line);
}

function slateHead(head, cloth, accent) {
  for (let i = 0; i < 3; i += 1) {
    const plate = mesh(new THREE.BoxGeometry(0.18 - i * 0.02, 0.04, 0.14), i === 1 ? accent : cloth);
    plate.position.y = i * 0.05;
    head.add(plate);
  }
}

function bustHead(head, cloth, accent) {
  cranium(head, cloth, 0.95, 1.15, 0.9);
  const neck = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 8), cloth);
  neck.position.y = -0.1;
  head.add(neck);
  const brow = mesh(new THREE.BoxGeometry(0.12, 0.02, 0.03), accent);
  brow.position.set(0, 0.04, -0.11);
  head.add(brow);
}

function anvilHead(head, metal) {
  const anvil = mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), metal);
  anvil.position.y = 0.04;
  head.add(anvil);
  const horn = mesh(new THREE.ConeGeometry(0.04, 0.1, 6), metal);
  horn.rotation.z = Math.PI / 2;
  horn.position.set(0.14, 0.04, 0);
  head.add(horn);
}

function wellHead(head, cloth, metal) {
  const bucket = mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 8), cloth);
  bucket.position.y = 0.04;
  head.add(bucket);
  const handle = mesh(new THREE.TorusGeometry(0.08, 0.01, 6, 10, Math.PI), metal);
  handle.position.y = 0.12;
  head.add(handle);
}

function clockHead(head, metal, accent, glow) {
  const facePlate = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14), metal);
  facePlate.rotation.x = Math.PI / 2;
  facePlate.position.set(0, 0.04, -0.06);
  head.add(facePlate);
  const hand = mesh(new THREE.BoxGeometry(0.015, 0.08, 0.01), glow);
  hand.position.set(0, 0.06, -0.09);
  head.add(hand);
  cranium(head, accent, 0.85, 0.9, 0.7);
}

function gongHead(head, metal, accent) {
  cranium(head, accent, 0.85, 0.9, 0.85);
  const disc = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 14), metal);
  disc.position.set(0, 0.06, 0.1);
  head.add(disc);
}

function drumHead(head, cloth, accent) {
  const drum = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12), cloth);
  drum.position.y = 0.04;
  head.add(drum);
  const hide = mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 12), accent);
  hide.position.y = 0.1;
  head.add(hide);
}

function chimeHead(head, metal, accent) {
  cranium(head, accent, 0.8, 0.85, 0.8);
  for (let i = 0; i < 4; i += 1) {
    const tube = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14 + i * 0.02, 6), metal);
    tube.position.set((i - 1.5) * 0.04, 0.16, 0.04);
    head.add(tube);
  }
}

function rainHead(head, accent, glow) {
  cloudHead(head, accent);
  for (let i = 0; i < 4; i += 1) {
    const drop = mesh(new THREE.SphereGeometry(0.015, 6, 5), glow);
    drop.position.set((i - 1.5) * 0.04, -0.08, -0.04);
    drop.userData.seatIgnore = true;
    head.add(drop);
  }
}

function hailHead(head, glow, accent) {
  cranium(head, accent, 0.95, 0.95, 0.95);
  for (let i = 0; i < 5; i += 1) {
    const pellet = mesh(new THREE.SphereGeometry(0.025, 6, 5), glow);
    const a = (i / 5) * Math.PI * 2;
    pellet.position.set(Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1);
    head.add(pellet);
  }
}

function mistHead(head, cloth, glow) {
  const mist = mesh(new THREE.SphereGeometry(0.14, 10, 8), cloth);
  mist.scale.set(1.15, 0.9, 1.1);
  head.add(mist);
  const core = mesh(new THREE.SphereGeometry(0.04, 8, 6), glow);
  core.position.z = -0.08;
  head.add(core);
}

function magmaHead(head, cloth, glow) {
  const rock = mesh(new THREE.DodecahedronGeometry(0.13, 0), cloth);
  rock.position.y = 0.02;
  head.add(rock);
  const crack = mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), glow);
  crack.position.set(0, 0.02, -0.1);
  head.add(crack);
}

function sandHead(head, cloth, accent) {
  cranium(head, cloth, 1, 0.9, 1);
  wrap(head, accent);
}

function auroraHead(head, glow, accent) {
  cranium(head, accent, 0.85, 0.9, 0.85);
  for (let i = 0; i < 3; i += 1) {
    const ribbon = mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 12, Math.PI), glow);
    ribbon.position.y = 0.1 + i * 0.03;
    ribbon.rotation.z = i * 0.4;
    head.add(ribbon);
  }
}

function cometHead(head, glow, accent) {
  const core = mesh(new THREE.SphereGeometry(0.1, 10, 8), glow);
  core.position.y = 0.04;
  head.add(core);
  const tail = mesh(new THREE.ConeGeometry(0.06, 0.22, 6), accent);
  tail.rotation.x = -0.8;
  tail.position.set(0, 0.04, 0.14);
  head.add(tail);
}

function foldedMapHead(head, cloth, accent) {
  const fold = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), cloth);
  fold.position.y = 0.04;
  fold.rotation.y = 0.3;
  head.add(fold);
  const crease = mesh(new THREE.BoxGeometry(0.02, 0.12, 0.11), accent);
  crease.position.y = 0.04;
  head.add(crease);
}

function inkVatHead(head, cloth, accent) {
  const vat = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 8), cloth);
  vat.position.y = 0.04;
  head.add(vat);
  const ink = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8), accent);
  ink.position.y = 0.1;
  head.add(ink);
}

function waxBlockHead(head, cloth, accent) {
  const wax = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.12), cloth);
  wax.position.y = 0.04;
  head.add(wax);
  const stamp = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8), accent);
  stamp.position.set(0, 0.04, -0.07);
  stamp.rotation.x = Math.PI / 2;
  head.add(stamp);
}

function barnacleHead(head, cloth, accent) {
  cranium(head, cloth, 1.05, 0.95, 1.05);
  for (let i = 0; i < 5; i += 1) {
    const barn = mesh(new THREE.ConeGeometry(0.025, 0.05, 5), accent);
    const a = (i / 5) * Math.PI * 2;
    barn.position.set(Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1);
    head.add(barn);
  }
}

const SHAPED_HEADS = new Set([
  'weasel', 'badger', 'lynx', 'panther', 'hyena', 'jackal', 'coyote', 'bison', 'elk', 'ibex',
  'gazelle', 'tapir', 'armadillo', 'porcupine', 'skunk', 'raccoon', 'lemur', 'koala', 'sloth',
  'pangolin', 'hawk', 'eagle', 'raven', 'magpie', 'parrot', 'toucan', 'pelican', 'stork', 'crane',
  'gull', 'starfish', 'eel', 'ray', 'walrus', 'manatee', 'narwhal', 'squid', 'clam', 'coral-fan',
  'kelp-eel', 'wasp', 'bee', 'ant', 'cricket', 'grasshopper', 'cicada', 'ladybug', 'scorpion',
  'teapot', 'lantern-box', 'crate', 'organ', 'gramophone', 'typewriter', 'inkwell', 'quill-stand',
  'compass-box', 'sextant-arc', 'telescope', 'pendulum', 'metronome', 'bellows-organ', 'thunder',
  'dew', 'pollen', 'ash-fall', 'steam', 'geode', 'amber-fossil', 'pearl-orb', 'moonstone',
  'sunstone', 'void-lantern', 'echo-bell', 'orchard-picker', 'tide-cartographer', 'orchard-surveyor',
  'cairn-surveyor', 'glass-surveyor', 'salt-surveyor', 'vellum-scribe', 'ledger-runner',
  'chart-holder', 'sextant-reader', 'compass-walker', 'ink-courier', 'map-courier', 'willow',
  'oak', 'birch', 'ivy', 'lotus', 'lily', 'thistle', 'heather', 'moss-stone', 'lichen', 'ibis',
  'puffin', 'albatross',
]);

function drawShapedHead(head, kind, pal, skin, cloth, accent, metal, glow) {
  const eye = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.4 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45 });
  switch (kind) {
    case 'weasel':
      beastSnout(head, skin, accent, eye, { skull: [0.78, 0.92, 1.18], snout: 0.18, ears: 'round', earH: 0.05 });
      break;
    case 'badger':
      beastSnout(head, skin, accent, eye, { skull: [1.08, 0.96, 1.02], snout: 0.1, ears: 'round', earH: 0.05 });
      stripeBand(head, cloth, 0.02);
      break;
    case 'lynx':
      beastSnout(head, skin, accent, eye, { skull: [0.92, 1.02, 0.96], snout: 0.08, ears: 'tuft', earH: 0.16 });
      break;
    case 'panther':
      beastSnout(head, cloth, accent, eye, { skull: [0.9, 0.94, 1.08], snout: 0.1, ears: 'round', earH: 0.06 });
      break;
    case 'hyena':
      beastSnout(head, skin, accent, eye, { skull: [1.02, 0.9, 1.1], snout: 0.12, ears: 'round', earH: 0.08 });
      maneRidge(head, accent);
      break;
    case 'jackal':
      beastSnout(head, skin, accent, eye, { skull: [0.86, 1.04, 1.04], snout: 0.14, ears: 'point', earH: 0.18 });
      break;
    case 'coyote':
      beastSnout(head, skin, accent, eye, { skull: [0.94, 1.0, 1.06], snout: 0.13, ears: 'point', earH: 0.14 });
      cheekPuffs(head, accent);
      break;
    case 'bison':
      beastSnout(head, cloth, accent, eye, { skull: [1.18, 1.02, 1.08], snout: 0.1, ears: 'round', earH: 0.05 });
      horns(head, accent, 0.12, 0.045);
      shagBrow(head, cloth);
      break;
    case 'elk':
      beastSnout(head, skin, accent, eye, { skull: [0.96, 1.04, 1.1], snout: 0.12, ears: 'point', earH: 0.1 });
      antlers(head, accent);
      break;
    case 'ibex':
      beastSnout(head, skin, accent, eye, { skull: [0.94, 1.0, 1.02], snout: 0.09, ears: 'point', earH: 0.08 });
      backHorns(head, accent, 0.28);
      break;
    case 'gazelle':
      beastSnout(head, skin, accent, eye, { skull: [0.84, 1.08, 0.98], snout: 0.08, ears: 'point', earH: 0.12 });
      lyreHorns(head, accent);
      break;
    case 'tapir':
      beastSnout(head, skin, accent, eye, { skull: [1.04, 0.96, 1.12], snout: 0.08, ears: 'round', earH: 0.06 });
      trunk(head, skin);
      break;
    case 'armadillo':
      beastSnout(head, cloth, accent, eye, { skull: [1.02, 0.88, 1.16], snout: 0.12, ears: 'round', earH: 0.04 });
      bandPlates(head, accent);
      break;
    case 'porcupine':
      beastSnout(head, skin, accent, eye, { skull: [0.96, 0.94, 1.0], snout: 0.08, ears: 'round', earH: 0.04 });
      quillCrown(head, accent);
      break;
    case 'skunk':
      beastSnout(head, cloth, accent, eye, { skull: [0.92, 0.96, 1.04], snout: 0.1, ears: 'round', earH: 0.06 });
      stripeBand(head, accent, 0.04);
      break;
    case 'raccoon':
      beastSnout(head, skin, accent, eye, { skull: [0.98, 0.98, 1.02], snout: 0.09, ears: 'round', earH: 0.07 });
      maskBand(head, ink);
      break;
    case 'lemur':
      beastSnout(head, skin, accent, eye, { skull: [0.9, 1.02, 0.96], snout: 0.07, ears: 'round', earH: 0.08 });
      wideEyes(head, glow);
      break;
    case 'koala':
      cranium(head, skin, 1.08, 1.0, 0.98);
      roundEars(head, accent, 0.07);
      ovalNose(head, cloth);
      pairEyes(head, eye, 0.05);
      break;
    case 'sloth':
      beastSnout(head, skin, accent, eye, { skull: [0.96, 0.9, 1.04], snout: 0.06, ears: 'none', earH: 0 });
      sleepyMask(head, accent);
      break;
    case 'pangolin':
      beastSnout(head, cloth, accent, eye, { skull: [0.92, 0.9, 1.14], snout: 0.14, ears: 'none', earH: 0 });
      scalePlates(head, accent);
      break;
    case 'hawk':
      birdBill(head, cloth, accent, 0.12, true);
      browRidge(head, accent);
      break;
    case 'eagle':
      birdBill(head, cloth, accent, 0.14, true);
      crest(head, accent);
      break;
    case 'raven':
      birdBill(head, cloth, accent, 0.16, false);
      break;
    case 'magpie':
      birdBill(head, cloth, accent, 0.12, false);
      stripeBand(head, accent, 0.0);
      break;
    case 'parrot':
      birdBill(head, cloth, accent, 0.1, true);
      crest(head, glow);
      break;
    case 'toucan':
      cranium(head, cloth, 0.96, 1.0, 0.94);
      hugeBill(head, accent, 0.28, 0.08);
      pairEyes(head, eye, 0.04);
      break;
    case 'pelican':
      birdBill(head, cloth, accent, 0.2, false);
      pouch(head, accent);
      break;
    case 'stork':
      longNeckBird(head, cloth, accent, 0.22, 0.22);
      break;
    case 'crane':
      longNeckBird(head, cloth, accent, 0.24, 0.16);
      crest(head, accent);
      break;
    case 'gull':
      birdBill(head, cloth, accent, 0.11, false);
      break;
    case 'starfish':
      starCrown(head, accent, glow);
      break;
    case 'eel':
      beastSnout(head, cloth, accent, eye, { skull: [0.78, 0.86, 1.28], snout: 0.2, ears: 'none', earH: 0 });
      break;
    case 'ray':
      flatHead(head, cloth, accent);
      break;
    case 'walrus':
      beastSnout(head, skin, accent, eye, { skull: [1.16, 0.96, 1.08], snout: 0.08, ears: 'none', earH: 0 });
      downTusks(head, accent);
      whiskerPad(head, cloth);
      break;
    case 'manatee':
      cranium(head, skin, 1.14, 0.92, 1.16);
      ovalNose(head, cloth);
      pairEyes(head, eye, 0.055);
      break;
    case 'narwhal':
      cranium(head, cloth, 0.92, 0.96, 1.12);
      spiralHorn(head, accent);
      pairEyes(head, eye, 0.045);
      break;
    case 'squid':
      mantleHead(head, cloth, glow);
      break;
    case 'clam':
      clamHead(head, cloth, accent);
      break;
    case 'coral-fan':
      face(head, skin, pal);
      fanCrown(head, accent);
      break;
    case 'kelp-eel':
      beastSnout(head, cloth, accent, eye, { skull: [0.8, 0.88, 1.22], snout: 0.18, ears: 'none', earH: 0 });
      fronds(head, accent);
      break;
    case 'wasp':
      bugHead(head, cloth, accent, false);
      stinger(head, accent);
      break;
    case 'bee':
      bugHead(head, cloth, glow, false);
      fuzzBands(head, accent);
      antennae(head, accent, false);
      break;
    case 'ant':
      bugHead(head, cloth, accent, false);
      mandibles(head, accent);
      antennae(head, accent, false);
      break;
    case 'cricket':
      bugHead(head, cloth, accent, false);
      antennae(head, accent, true);
      break;
    case 'grasshopper':
      bugHead(head, cloth, accent, false);
      antennae(head, accent, false);
      browRidge(head, accent);
      break;
    case 'cicada':
      bugHead(head, cloth, accent, false);
      wideEyes(head, glow);
      break;
    case 'ladybug':
      cranium(head, cloth, 1.12, 0.92, 1.08);
      spotDots(head, accent);
      pairEyes(head, eye, 0.05);
      break;
    case 'scorpion':
      bugHead(head, cloth, accent, false);
      mandibles(head, accent);
      break;
    case 'teapot':
      teapotHead(head, cloth, accent, glow);
      break;
    case 'lantern-box':
      lanternBoxHead(head, metal, glow);
      break;
    case 'crate':
      crateHead(head, cloth, accent);
      break;
    case 'organ':
      organHead(head, metal, accent);
      break;
    case 'gramophone':
      gramophoneHead(head, metal, accent);
      break;
    case 'typewriter':
      typewriterHead(head, cloth, metal);
      break;
    case 'inkwell':
      inkwellHead(head, cloth, accent);
      break;
    case 'quill-stand':
      face(head, skin, pal);
      quillStand(head, accent, cloth);
      break;
    case 'compass-box':
      compassBoxHead(head, metal, accent);
      break;
    case 'sextant-arc':
      face(head, skin, pal);
      sextantArcHead(head, metal, accent, true);
      break;
    case 'telescope':
      telescopeHead(head, metal, cloth);
      break;
    case 'pendulum':
      pendulumHead(head, metal, accent);
      break;
    case 'metronome':
      metronomeHead(head, cloth, accent);
      break;
    case 'bellows-organ':
      bellowsHead(head, cloth, metal);
      organPipes(head, accent, 3);
      break;
    case 'thunder':
      cloudHead(head, accent);
      boltCrown(head, glow);
      break;
    case 'dew':
      dewHead(head, glow, accent);
      break;
    case 'pollen':
      pollenHead(head, glow, accent);
      break;
    case 'ash-fall':
      ashHead(head, cloth, accent);
      break;
    case 'steam':
      steamHead(head, cloth, glow);
      break;
    case 'geode':
      geodeHead(head, cloth, glow);
      break;
    case 'amber-fossil':
      amberHead(head, glow, accent);
      break;
    case 'pearl-orb':
      pearlHead(head, glow, accent);
      break;
    case 'moonstone':
      moonstoneHead(head, glow, metal);
      break;
    case 'sunstone':
      sunstoneHead(head, glow, accent);
      break;
    case 'void-lantern':
      voidLanternHead(head, cloth, glow);
      break;
    case 'echo-bell':
      echoBellHead(head, metal, glow);
      break;
    case 'orchard-picker':
      face(head, skin, pal);
      basketHat(head, cloth, accent);
      break;
    case 'tide-cartographer':
      face(head, skin, pal);
      chartRollHat(head, cloth, accent);
      break;
    case 'orchard-surveyor':
      face(head, skin, pal);
      glassLeafHat(head, glow, accent);
      break;
    case 'cairn-surveyor':
      face(head, skin, pal);
      cairnHat(head, cloth, accent);
      break;
    case 'glass-surveyor':
      face(head, skin, pal);
      glassPane(head, glow, metal);
      break;
    case 'salt-surveyor':
      face(head, skin, pal);
      crystalCrown(head, glow);
      brim(head, cloth, 0.2);
      break;
    case 'vellum-scribe':
      hood(head, cloth);
      face(head, skin, pal);
      break;
    case 'ledger-runner':
      face(head, skin, pal);
      ledgerCap(head, cloth, accent);
      break;
    case 'chart-holder':
      face(head, skin, pal);
      openChart(head, cloth, accent);
      break;
    case 'sextant-reader':
      face(head, skin, pal);
      sextantArcHead(head, metal, accent);
      break;
    case 'compass-walker':
      face(head, skin, pal);
      brim(head, cloth, 0.22);
      compassHead(head, metal, accent);
      break;
    case 'ink-courier':
      face(head, skin, pal);
      cap(head, cloth);
      stripeBand(head, accent, 0.06);
      break;
    case 'map-courier':
      face(head, skin, pal);
      cap(head, cloth);
      foldedMapBit(head, accent);
      break;
    case 'willow':
      face(head, skin, pal);
      willowStrands(head, accent);
      break;
    case 'oak':
      barkHead(head, cloth, accent);
      oakCrown(head, accent);
      break;
    case 'birch':
      barkHead(head, cloth, accent);
      birchStripes(head, accent);
      break;
    case 'ivy':
      face(head, skin, pal);
      ivyCrown(head, accent);
      break;
    case 'lotus':
      face(head, skin, pal);
      lotusBloom(head, accent, glow);
      break;
    case 'lily':
      face(head, skin, pal);
      lilyPadHead(head, cloth, accent);
      break;
    case 'thistle':
      thistleHead(head, cloth, accent);
      break;
    case 'heather':
      face(head, skin, pal);
      heatherBells(head, accent, glow);
      break;
    case 'moss-stone':
      blockHead(head, cloth, accent);
      mossCap(head, accent);
      break;
    case 'lichen':
      lichenHead(head, cloth, accent);
      break;
    case 'ibis':
      longNeckBird(head, cloth, accent, 0.18, 0.2);
      curveBill(head, accent);
      break;
    case 'puffin':
      birdBill(head, cloth, accent, 0.1, true);
      cheekPuffs(head, accent);
      break;
    case 'albatross':
      birdBill(head, cloth, accent, 0.18, false);
      browRidge(head, accent);
      break;
    default: {
      const _never = kind;
      cranium(head, skin);
      face(head, skin, pal);
      void _never;
      break;
    }
  }
}

function beastSnout(head, skinMat, accent, eye, spec) {
  cranium(head, skinMat, spec.skull[0], spec.skull[1], spec.skull[2]);
  const snout = mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
  snout.scale.set(0.78, 0.68, 1.2 + spec.snout);
  snout.position.set(0, -0.03, -0.12 - spec.snout * 0.35);
  head.add(snout);
  if (spec.ears === 'round') roundEars(head, accent, spec.earH);
  if (spec.ears === 'point') pointEars(head, accent, spec.earH);
  if (spec.ears === 'tuft') tuftEars(head, accent, spec.earH);
  pairEyes(head, eye, 0.045);
}

function pairEyes(head, eye, spread) {
  for (const side of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.016, 8, 6), eye);
    e.position.set(side * spread, 0.02, -0.11);
    head.add(e);
  }
}

function roundEars(head, mat, h) {
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(Math.max(0.03, h), 8, 6), mat);
    ear.position.set(side * 0.09, 0.1, 0);
    head.add(ear);
  }
}

function pointEars(head, mat, h) {
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.032, h, 6), mat);
    ear.position.set(side * 0.08, 0.12 + h * 0.2, 0);
    head.add(ear);
  }
}

function tuftEars(head, mat, h) {
  pointEars(head, mat, h);
  for (const side of [-1, 1]) {
    const tuft = mesh(new THREE.ConeGeometry(0.012, 0.06, 5), mat);
    tuft.position.set(side * 0.08, 0.12 + h * 0.55, 0);
    head.add(tuft);
  }
}

function stripeBand(head, mat, y) {
  const band = mesh(new THREE.BoxGeometry(0.04, 0.16, 0.18), mat);
  band.position.set(0, y, -0.02);
  head.add(band);
}

function maneRidge(head, mat) {
  const ridge = mesh(new THREE.BoxGeometry(0.04, 0.08, 0.16), mat);
  ridge.position.set(0, 0.12, 0.02);
  head.add(ridge);
}

function cheekPuffs(head, mat) {
  for (const side of [-1, 1]) {
    const puff = mesh(new THREE.SphereGeometry(0.04, 8, 6), mat);
    puff.position.set(side * 0.09, -0.02, -0.06);
    head.add(puff);
  }
}

function shagBrow(head, mat) {
  const brow = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat);
  brow.scale.set(1.2, 0.45, 0.7);
  brow.position.set(0, 0.08, -0.06);
  head.add(brow);
}

function backHorns(head, mat, len) {
  for (const side of [-1, 1]) {
    const horn = mesh(new THREE.ConeGeometry(0.025, len, 6), mat);
    horn.position.set(side * 0.07, 0.12, 0.06);
    horn.rotation.x = 0.9;
    horn.rotation.z = side * 0.25;
    head.add(horn);
  }
}

function lyreHorns(head, mat) {
  for (const side of [-1, 1]) {
    const horn = mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 10, Math.PI), mat);
    horn.position.set(side * 0.06, 0.12, 0);
    horn.rotation.z = side * 0.4;
    head.add(horn);
  }
}

function trunk(head, mat) {
  const t = mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), mat);
  t.position.set(0, -0.08, -0.14);
  t.rotation.x = 0.7;
  t.userData.seatIgnore = true;
  head.add(t);
}

function bandPlates(head, mat) {
  for (let i = 0; i < 3; i += 1) {
    const band = mesh(new THREE.TorusGeometry(0.1 - i * 0.01, 0.012, 6, 12), mat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.02 + i * 0.04;
    head.add(band);
  }
}

function quillCrown(head, mat) {
  for (let i = 0; i < 9; i += 1) {
    const quill = mesh(new THREE.ConeGeometry(0.01, 0.12, 5), mat);
    const a = (i / 9) * Math.PI - Math.PI / 2;
    quill.position.set(Math.sin(a) * 0.08, 0.12, Math.cos(a) * 0.04);
    quill.rotation.x = -0.4;
    head.add(quill);
  }
}

function maskBand(head, mat) {
  const mask = mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), mat);
  mask.position.set(0, 0.02, -0.11);
  head.add(mask);
}

function wideEyes(head, glow) {
  for (const side of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.028, 8, 6), glow);
    e.position.set(side * 0.05, 0.03, -0.11);
    head.add(e);
  }
}

function ovalNose(head, mat) {
  const nose = mesh(new THREE.SphereGeometry(0.04, 8, 6), mat);
  nose.scale.set(1.2, 0.8, 0.9);
  nose.position.set(0, -0.03, -0.12);
  head.add(nose);
}

function sleepyMask(head, mat) {
  const mask = mesh(new THREE.SphereGeometry(0.08, 8, 6), mat);
  mask.scale.set(1.1, 0.45, 0.4);
  mask.position.set(0, 0.02, -0.1);
  head.add(mask);
}

function scalePlates(head, mat) {
  for (let i = 0; i < 4; i += 1) {
    const plate = mesh(new THREE.BoxGeometry(0.12 - i * 0.015, 0.03, 0.08), mat);
    plate.position.set(0, 0.08 - i * 0.035, 0.04);
    head.add(plate);
  }
}

function birdBill(head, cloth, accent, len, hook) {
  cranium(head, cloth, 0.94, 1.02, 0.96);
  const bill = mesh(new THREE.ConeGeometry(0.03, len, 6), accent);
  bill.rotation.x = Math.PI / 2;
  bill.position.set(0, -0.01, -0.12 - len * 0.35);
  head.add(bill);
  if (hook) {
    const tip = mesh(new THREE.ConeGeometry(0.018, 0.05, 5), accent);
    tip.rotation.x = Math.PI / 1.4;
    tip.position.set(0, -0.04, -0.12 - len * 0.7);
    head.add(tip);
  }
}

function browRidge(head, mat) {
  const brow = mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), mat);
  brow.position.set(0, 0.06, -0.1);
  head.add(brow);
}

function hugeBill(head, mat, len, thick) {
  const bill = mesh(new THREE.BoxGeometry(thick, thick * 0.7, len), mat);
  bill.position.set(0, -0.02, -0.1 - len * 0.4);
  head.add(bill);
}

function pouch(head, mat) {
  const bag = mesh(new THREE.SphereGeometry(0.06, 8, 6), mat);
  bag.scale.set(0.9, 0.7, 1.1);
  bag.position.set(0, -0.08, -0.12);
  bag.userData.seatIgnore = true;
  head.add(bag);
}

function starCrown(head, accent, glow) {
  cranium(head, glow, 0.7, 0.7, 0.7);
  for (let i = 0; i < 5; i += 1) {
    const arm = mesh(new THREE.ConeGeometry(0.035, 0.16, 5), accent);
    const a = (i / 5) * Math.PI * 2;
    arm.position.set(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1);
    arm.rotation.z = Math.cos(a) * 1.1;
    arm.rotation.x = Math.sin(a) * 1.1;
    head.add(arm);
  }
}

function flatHead(head, cloth, accent) {
  const disc = mesh(new THREE.SphereGeometry(0.14, 12, 8), cloth);
  disc.scale.set(1.35, 0.38, 1.05);
  head.add(disc);
  const tail = mesh(new THREE.ConeGeometry(0.03, 0.16, 5), accent);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0, 0.16);
  head.add(tail);
}

function downTusks(head, mat) {
  for (const side of [-1, 1]) {
    const tusk = mesh(new THREE.ConeGeometry(0.018, 0.14, 6), mat);
    tusk.position.set(side * 0.05, -0.1, -0.1);
    tusk.rotation.x = Math.PI;
    tusk.userData.seatIgnore = true;
    head.add(tusk);
  }
}

function whiskerPad(head, mat) {
  const pad = mesh(new THREE.SphereGeometry(0.07, 8, 6), mat);
  pad.scale.set(1.2, 0.6, 0.8);
  pad.position.set(0, -0.04, -0.12);
  head.add(pad);
}

function spiralHorn(head, mat) {
  const horn = mesh(new THREE.ConeGeometry(0.035, 0.38, 7), mat);
  horn.position.set(0, 0.24, -0.1);
  horn.rotation.x = -0.55;
  head.add(horn);
  const ridge = mesh(new THREE.TorusGeometry(0.028, 0.008, 5, 8), mat);
  ridge.position.set(0, 0.16, -0.12);
  ridge.rotation.x = Math.PI / 2.4;
  head.add(ridge);
}

function mantleHead(head, cloth, glow) {
  const mantle = mesh(new THREE.ConeGeometry(0.12, 0.22, 8), cloth);
  mantle.position.y = 0.06;
  head.add(mantle);
  const eye = mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
  eye.position.set(0.05, 0.02, -0.08);
  head.add(eye);
}

function clamHead(head, cloth, accent) {
  const top = mesh(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), cloth);
  top.position.y = 0.02;
  head.add(top);
  const lip = mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 12), accent);
  lip.rotation.x = Math.PI / 2;
  head.add(lip);
}

function fanCrown(head, mat) {
  for (let i = 0; i < 7; i += 1) {
    const blade = mesh(new THREE.BoxGeometry(0.02, 0.16, 0.06), mat);
    const a = (i / 6 - 0.5) * 1.4;
    blade.position.set(Math.sin(a) * 0.08, 0.14, Math.cos(a) * 0.02);
    blade.rotation.z = a;
    head.add(blade);
  }
}

function stinger(head, mat) {
  const sting = mesh(new THREE.ConeGeometry(0.016, 0.1, 5), mat);
  sting.position.set(0, -0.02, 0.12);
  sting.rotation.x = -1.1;
  head.add(sting);
}

function fuzzBands(head, mat) {
  for (const y of [-0.02, 0.04]) {
    const band = mesh(new THREE.TorusGeometry(0.1, 0.016, 6, 12), mat);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    head.add(band);
  }
}

function mandibles(head, mat) {
  for (const side of [-1, 1]) {
    const jaw = mesh(new THREE.ConeGeometry(0.016, 0.08, 5), mat);
    jaw.position.set(side * 0.04, -0.04, -0.12);
    jaw.rotation.x = Math.PI / 2;
    jaw.rotation.z = side * 0.4;
    head.add(jaw);
  }
}

function spotDots(head, mat) {
  for (const [x, y] of [[-0.05, 0.06], [0.05, 0.06], [0, 0.1], [-0.07, 0.0], [0.07, 0.0]]) {
    const dot = mesh(new THREE.SphereGeometry(0.018, 6, 5), mat);
    dot.position.set(x, y, -0.08);
    head.add(dot);
  }
}

function teapotHead(head, cloth, accent, glow) {
  const pot = mesh(new THREE.SphereGeometry(0.11, 12, 10), cloth);
  pot.scale.set(1.05, 0.9, 1);
  head.add(pot);
  const spout = mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.12, 8), accent);
  spout.rotation.z = 1.1;
  spout.position.set(-0.12, 0.02, -0.04);
  head.add(spout);
  const handle = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10, Math.PI), accent);
  handle.position.set(0.12, 0.02, 0);
  handle.rotation.y = Math.PI / 2;
  head.add(handle);
  const lid = mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
  lid.position.y = 0.1;
  head.add(lid);
}

function lanternBoxHead(head, metal, glow) {
  const box = mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), metal);
  box.position.y = 0.02;
  head.add(box);
  const pane = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), glow);
  pane.position.set(0, 0.02, -0.09);
  head.add(pane);
}

function crateHead(head, cloth, accent) {
  const box = mesh(new THREE.BoxGeometry(0.18, 0.16, 0.16), cloth);
  box.position.y = 0.02;
  head.add(box);
  const band = mesh(new THREE.BoxGeometry(0.19, 0.02, 0.17), accent);
  band.position.y = 0.02;
  head.add(band);
}

function organHead(head, metal, accent) {
  cranium(head, metal, 0.9, 0.85, 0.9);
  organPipes(head, accent, 5);
}

function organPipes(head, mat, count) {
  for (let i = 0; i < count; i += 1) {
    const pipe = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12 + i * 0.03, 6), mat);
    pipe.position.set((i - (count - 1) / 2) * 0.035, 0.14 + i * 0.015, 0.02);
    head.add(pipe);
  }
}

function gramophoneHead(head, metal, accent) {
  cranium(head, metal, 0.88, 0.9, 0.88);
  const horn = mesh(new THREE.ConeGeometry(0.1, 0.16, 10, 1, true), accent);
  horn.rotation.x = -0.8;
  horn.position.set(0, 0.12, -0.04);
  head.add(horn);
}

function typewriterHead(head, cloth, metal) {
  const body = mesh(new THREE.BoxGeometry(0.2, 0.1, 0.14), cloth);
  body.position.y = 0.02;
  head.add(body);
  for (let i = 0; i < 5; i += 1) {
    const key = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), metal);
    key.position.set((i - 2) * 0.03, 0.08, -0.04);
    head.add(key);
  }
}

function inkwellHead(head, cloth, accent) {
  const well = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 10), cloth);
  well.position.y = 0.02;
  head.add(well);
  const ink = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), accent);
  ink.position.y = 0.08;
  head.add(ink);
}

function quillStand(head, accent, cloth) {
  const stand = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 8), cloth);
  stand.position.set(0.08, 0.1, 0.04);
  head.add(stand);
  quill(head, accent);
}

function compassBoxHead(head, metal, accent) {
  const box = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), metal);
  box.position.y = 0.04;
  head.add(box);
  compassHead(head, metal, accent);
}

function sextantArcHead(head, metal, accent, raised = false) {
  // sextant-arc gained a skull in this change, so its crest sits on the crown.
  // sextant-reader already had that skull and keeps the original hat height.
  const arc = mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 12, Math.PI), metal);
  arc.position.y = raised ? 0.145 : 0.06;
  head.add(arc);
  const arm = mesh(new THREE.BoxGeometry(0.02, 0.12, 0.02), accent);
  arm.position.set(0, raised ? 0.165 : 0.08, -0.02);
  head.add(arm);
}

function telescopeHead(head, metal, cloth) {
  cranium(head, cloth, 0.86, 0.9, 0.86);
  const tube = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 8), metal);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 0.04, -0.08);
  head.add(tube);
}

function pendulumHead(head, metal, accent) {
  cranium(head, metal, 0.88, 0.92, 0.88);
  const rod = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), metal);
  rod.position.set(0, -0.1, 0.02);
  rod.userData.seatIgnore = true;
  head.add(rod);
  const bob = mesh(new THREE.SphereGeometry(0.035, 8, 6), accent);
  bob.position.set(0, -0.18, 0.02);
  bob.userData.seatIgnore = true;
  head.add(bob);
}

function metronomeHead(head, cloth, accent) {
  const body = mesh(new THREE.ConeGeometry(0.1, 0.2, 4), cloth);
  body.position.y = 0.04;
  head.add(body);
  const arm = mesh(new THREE.BoxGeometry(0.015, 0.16, 0.015), accent);
  arm.position.set(0.02, 0.1, -0.02);
  arm.rotation.z = 0.3;
  head.add(arm);
}

function boltCrown(head, glow) {
  const bolt = mesh(new THREE.ConeGeometry(0.03, 0.16, 4), glow);
  bolt.position.set(0.02, 0.16, 0);
  bolt.rotation.z = 0.4;
  head.add(bolt);
}

function dewHead(head, glow, accent) {
  const drop = mesh(new THREE.SphereGeometry(0.11, 12, 10), glow);
  drop.scale.set(0.9, 1.2, 0.9);
  drop.position.y = 0.02;
  head.add(drop);
  const drip = mesh(new THREE.SphereGeometry(0.03, 8, 6), accent);
  drip.position.set(0, -0.12, -0.02);
  drip.userData.seatIgnore = true;
  head.add(drip);
}

function pollenHead(head, glow, accent) {
  cranium(head, glow, 1.05, 1.0, 1.05);
  for (let i = 0; i < 6; i += 1) {
    const puff = mesh(new THREE.SphereGeometry(0.03, 6, 5), accent);
    const a = (i / 6) * Math.PI * 2;
    puff.position.set(Math.cos(a) * 0.1, 0.08, Math.sin(a) * 0.1);
    head.add(puff);
  }
}

function ashHead(head, cloth, accent) {
  cranium(head, cloth, 0.96, 0.94, 0.96);
  for (let i = 0; i < 5; i += 1) {
    const flake = mesh(new THREE.BoxGeometry(0.04, 0.01, 0.03), accent);
    flake.position.set((i - 2) * 0.03, 0.12, 0.02);
    flake.rotation.y = i * 0.4;
    head.add(flake);
  }
}

function steamHead(head, cloth, glow) {
  const stack = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8), cloth);
  stack.position.y = 0.04;
  head.add(stack);
  const puff = mesh(new THREE.SphereGeometry(0.06, 8, 6), glow);
  puff.position.y = 0.16;
  head.add(puff);
}

function geodeHead(head, cloth, glow) {
  const rock = mesh(new THREE.SphereGeometry(0.12, 8, 6), cloth);
  rock.scale.set(1.05, 0.95, 1);
  head.add(rock);
  const core = mesh(new THREE.OctahedronGeometry(0.06, 0), glow);
  core.position.set(0, 0.02, -0.08);
  head.add(core);
}

function amberHead(head, glow, accent) {
  const lump = mesh(new THREE.SphereGeometry(0.12, 10, 8), glow);
  lump.scale.set(1.05, 0.95, 1.1);
  head.add(lump);
  const bug = mesh(new THREE.SphereGeometry(0.025, 6, 5), accent);
  bug.position.set(0, 0.02, -0.06);
  head.add(bug);
}

function pearlHead(head, glow, accent) {
  const pearl = mesh(new THREE.SphereGeometry(0.12, 14, 12), glow);
  head.add(pearl);
  const band = mesh(new THREE.TorusGeometry(0.12, 0.01, 6, 14), accent);
  band.rotation.x = Math.PI / 2;
  head.add(band);
}

function moonstoneHead(head, glow, metal) {
  cranium(head, glow, 0.96, 1.0, 0.96);
  crescent(head, metal);
}

function sunstoneHead(head, glow, accent) {
  cranium(head, glow, 1.0, 1.0, 1.0);
  const disc = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12), accent);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 0.04, 0.1);
  head.add(disc);
}

function voidLanternHead(head, cloth, glow) {
  const box = mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), cloth);
  box.position.y = 0.02;
  head.add(box);
  const core = mesh(new THREE.SphereGeometry(0.04, 8, 6), glow);
  core.position.y = 0.02;
  head.add(core);
}

function echoBellHead(head, metal, glow) {
  bellHead(head, metal);
  for (const r of [0.12, 0.16]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.008, 6, 14), glow);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    head.add(ring);
  }
}

function basketHat(head, cloth, accent) {
  const basket = mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.1, 10), cloth);
  basket.position.y = 0.12;
  head.add(basket);
  brim(head, accent, 0.16);
}

function chartRollHat(head, cloth, accent) {
  const roll = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), cloth);
  roll.rotation.z = Math.PI / 2;
  roll.position.y = 0.12;
  head.add(roll);
  const band = mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 10), accent);
  band.rotation.y = Math.PI / 2;
  band.position.y = 0.12;
  head.add(band);
}

function glassLeafHat(head, glow, accent) {
  glassHelm(head, glow, accent);
  fernCrown(head, accent);
}

function cairnHat(head, cloth, accent) {
  for (let i = 0; i < 3; i += 1) {
    const stone = mesh(new THREE.SphereGeometry(0.07 - i * 0.012, 8, 6), i === 1 ? accent : cloth);
    stone.scale.set(1.1, 0.55, 1);
    stone.position.y = 0.1 + i * 0.05;
    head.add(stone);
  }
}

function glassPane(head, glow, metal) {
  const pane = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.02), glow);
  pane.position.set(0, 0.02, -0.12);
  head.add(pane);
  const frame = mesh(new THREE.BoxGeometry(0.18, 0.12, 0.015), metal);
  frame.position.set(0, 0.02, -0.11);
  head.add(frame);
}

function ledgerCap(head, cloth, accent) {
  const capMesh = mesh(new THREE.BoxGeometry(0.16, 0.04, 0.14), cloth);
  capMesh.position.y = 0.12;
  head.add(capMesh);
  const mark = mesh(new THREE.BoxGeometry(0.08, 0.01, 0.02), accent);
  mark.position.set(0, 0.145, -0.04);
  head.add(mark);
}

function openChart(head, cloth, accent) {
  const sheet = mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), cloth);
  sheet.position.y = 0.12;
  sheet.rotation.x = -0.2;
  head.add(sheet);
  const line = mesh(new THREE.BoxGeometry(0.16, 0.005, 0.01), accent);
  line.position.set(0, 0.132, -0.02);
  head.add(line);
}

function foldedMapBit(head, mat) {
  const bit = mesh(new THREE.BoxGeometry(0.08, 0.02, 0.06), mat);
  bit.position.set(0.06, 0.12, 0.02);
  head.add(bit);
}

function willowStrands(head, mat) {
  for (let i = 0; i < 7; i += 1) {
    const strand = mesh(new THREE.CapsuleGeometry(0.008, 0.16, 3, 6), mat);
    strand.position.set((i - 3) * 0.03, -0.04, 0.08);
    strand.userData.seatIgnore = true;
    head.add(strand);
  }
}

function oakCrown(head, mat) {
  for (let i = 0; i < 6; i += 1) {
    const leaf = mesh(new THREE.SphereGeometry(0.04, 6, 5), mat);
    leaf.scale.set(0.6, 1.1, 0.35);
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1);
    head.add(leaf);
  }
}

function birchStripes(head, mat) {
  for (const y of [-0.02, 0.04, 0.1]) {
    const stripe = mesh(new THREE.BoxGeometry(0.16, 0.015, 0.02), mat);
    stripe.position.set(0, y, -0.1);
    head.add(stripe);
  }
}

function ivyCrown(head, mat) {
  const coil = mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 12), mat);
  coil.rotation.x = Math.PI / 2.2;
  coil.position.y = 0.08;
  head.add(coil);
  fernCrown(head, mat);
}

function lotusBloom(head, accent, glow) {
  for (let i = 0; i < 6; i += 1) {
    const petal = mesh(new THREE.SphereGeometry(0.04, 6, 5), accent);
    petal.scale.set(0.5, 1.2, 0.3);
    const a = (i / 6) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.07, 0.12, Math.sin(a) * 0.07);
    head.add(petal);
  }
  const heart = mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
  heart.position.y = 0.12;
  head.add(heart);
}

function lilyPadHead(head, cloth, accent) {
  const pad = mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.028, 12), cloth);
  pad.position.y = 0.13;
  head.add(pad);
  const notch = mesh(new THREE.BoxGeometry(0.04, 0.032, 0.08), accent);
  notch.position.set(0, 0.13, -0.13);
  head.add(notch);
}

function thistleHead(head, cloth, accent) {
  cranium(head, cloth, 0.9, 0.95, 0.9);
  for (let i = 0; i < 8; i += 1) {
    const burr = mesh(new THREE.ConeGeometry(0.012, 0.08, 5), accent);
    const a = (i / 8) * Math.PI * 2;
    burr.position.set(Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08);
    head.add(burr);
  }
}

function heatherBells(head, accent, glow) {
  for (let i = 0; i < 6; i += 1) {
    const bell = mesh(new THREE.SphereGeometry(0.018, 6, 5), i % 2 ? glow : accent);
    const a = (i / 6) * Math.PI * 2;
    bell.position.set(Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1);
    head.add(bell);
  }
}

function lichenHead(head, cloth, accent) {
  cranium(head, cloth, 1.02, 0.96, 1.02);
  for (let i = 0; i < 5; i += 1) {
    const crust = mesh(new THREE.SphereGeometry(0.035, 6, 5), accent);
    crust.scale.set(1.2, 0.4, 1);
    const a = (i / 5) * Math.PI * 2;
    crust.position.set(Math.cos(a) * 0.08, 0.06, Math.sin(a) * 0.08);
    head.add(crust);
  }
}

function curveBill(head, mat) {
  const bill = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 10, Math.PI * 0.7), mat);
  bill.position.set(0, -0.04, -0.12);
  bill.rotation.y = Math.PI / 2;
  head.add(bill);
}
