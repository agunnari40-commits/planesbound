import * as THREE from 'three';
import {
  add,
  diffuseColor,
  float,
  mrt,
  normalView,
  output,
  packNormalToRGB,
  pass,
  sample,
  unpackRGBToNormal,
  vec4,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
import { createAudio } from './audio.js';
import {
  CHART_SECONDS,
  IFRAMES,
  VITALITY_MAX,
  facingFromYaw,
  swingHits,
} from './combat.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import {
  COPY,
  PLACES,
  WHITE_ROOM,
  heightAt,
  inArch,
  inChartRange,
  insideWhiteRoom,
  nearFire,
  pullCamera,
  roomInner,
  siteAt,
  smoothstep,
  stairFloorAt,
} from './level.js';
import {
  DEFAULT_STYLE,
  cloneStyle,
  loadRoomStyle,
  nearDesk,
  saveRoomStyle,
} from './room-style.js';
import { createParticles } from './particles.js';
import { createHazards } from './hazards.js';
import { applyPlayerSkin, createPlayer, resetPlayer, staffActive, staffFacing, updatePlayer } from './player.js';
import { SKINS, cycleSkinId, loadSkinId, skinById } from './skins.js';
import { createWorld } from './world.js';

const INTRO_SECONDS = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.7 : 5.5;
const BRINE = new THREE.Color(0xd9fff0);

export async function createGame(canvas, root) {
  const forceWebGL = new URLSearchParams(window.location.search).has('webgl');
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    forceWebGL,
  });
  await renderer.init();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const webgpu = renderer.backend?.isWebGPUBackend === true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, webgpu ? 1.25 : 1));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.12, 520);
  const particles = createParticles(scene);
  const world = createWorld(scene, renderer, camera, particles);
  const player = createPlayer();
  scene.add(player.group);
  const hazards = createHazards(scene);
  world.bindShadows(scene);
  const frameState = createFrame(renderer, scene, camera, webgpu);
  const framePipe = frameState.pipeline;
  const depthless = frameState.depthless;
  const audio = createAudio();
  const input = createInput(canvas);
  const hud = createHud(root);

  const charted = new Set();
  const chartOrder = [];
  const hints = { wisp: false, vent: false };
  const camDesired = new THREE.Vector3();
  const lookDesired = new THREE.Vector3();
  const lookCurrent = new THREE.Vector3(0, 2, -8);
  const introFrom = new THREE.Vector3();
  const introLookFrom = new THREE.Vector3();
  const endingFrom = new THREE.Vector3();
  const endingLookFrom = new THREE.Vector3();
  const endingPos = new THREE.Vector3(6, 22, 46);
  const endingLook = new THREE.Vector3(0, 3, -12);

  let phase = 'title';
  let time = 0;
  let orbit = 0.4;
  let cameraYaw = 0;
  let cameraPitch = 0.42;
  let introT = 0;
  let endingT = 0;
  let downedT = 0;
  let skipLock = 0;
  let bannerT = 0;
  let lessonT = 0;
  let vitalT = 0;
  let vitalLabel = 'Vitality';
  let centerT = 0;
  let channel = 0;
  let channelBroken = false;
  let journal = false;
  let furnish = false;
  let skinsOpen = false;
  let roomStyle = loadRoomStyle();
  let skinId = loadSkinId();
  let sticky = null;
  let trauma = 0;
  let stepAcc = 0;
  let healAcc = 0;
  let prevJournal = false;
  let prevFurnish = false;
  let prevSkins = false;
  let prevSkinPrev = false;
  let prevSkinNext = false;
  let prevMute = false;
  let prevEnter = false;
  let prevEscape = false;

  const beginButton = root.querySelector('#begin');
  const againButton = root.querySelector('#again');
  beginButton.addEventListener('click', begin);
  againButton.addEventListener('click', restart);

  function applyRoom(next) {
    roomStyle = saveRoomStyle(next);
    world.applyRoomStyle(roomStyle);
    hud.setFurnish(furnish, roomStyle);
  }

  function setFurnish(open) {
    furnish = open && phase === 'play' && insideWhiteRoom(player.x, player.z, player.y);
    if (furnish) {
      journal = false;
      skinsOpen = false;
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    hud.setFurnish(furnish, roomStyle);
    hud.setSkins(skinsOpen, SKINS, skinId);
  }

  function setSkins(open) {
    skinsOpen = open && phase === 'play';
    if (skinsOpen) {
      journal = false;
      furnish = false;
      hud.setFurnish(false, roomStyle);
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    hud.setSkins(skinsOpen, SKINS, skinId);
  }

  function pickSkin(id) {
    const previous = player.group;
    skinId = applyPlayerSkin(player, id, scene);
    refreshDepthless(depthless, previous, player.group);
    hud.setSkins(skinsOpen, SKINS, skinId);
  }

  hud.bindFurnish({
    onOpen: () => setFurnish(true),
    onClose: () => setFurnish(false),
    onReset: () => applyRoom(cloneStyle(DEFAULT_STYLE)),
    onPick: (kind, id) => applyRoom({ ...roomStyle, [kind]: id }),
  });
  hud.bindSkins({
    onOpen: () => setSkins(true),
    onClose: () => setSkins(false),
    onPrev: () => pickSkin(cycleSkinId(skinId, -1)),
    onNext: () => pickSkin(cycleSkinId(skinId, 1)),
    onPick: (id) => pickSkin(id),
  });
  world.applyRoomStyle(roomStyle);
  world.syncIsleLight(false);
  const beforeSkin = player.group;
  applyPlayerSkin(player, skinId, scene);
  refreshDepthless(depthless, beforeSkin, player.group);

  resize();
  hud.setPhase('title');
  hud.setHealth(VITALITY_MAX, 'Vitality', false);

  function begin() {
    if (phase !== 'title') return;
    audio.start();
    phase = 'intro';
    introT = 0;
    skipLock = 0.45;
    introFrom.copy(camera.position);
    introLookFrom.copy(lookCurrent);
    hud.setPhase('intro');
    hud.setCaption('A white room above the beastlands. The north stair leads down. Enter skips the approach.');
    beginButton.blur();
  }

  function enterPlay() {
    phase = 'play';
    hud.setPhase('play');
    hud.setCaption('');
    refreshObjective();
    const site = siteAt(player.x, player.z, player.y);
    if (site) rememberSite(site);
  }

  function restart() {
    charted.clear();
    chartOrder.length = 0;
    hints.wisp = false;
    hints.vent = false;
    channel = 0;
    channelBroken = false;
    journal = false;
    furnish = false;
    skinsOpen = false;
    sticky = null;
    trauma = 0;
    healAcc = 0;
    vitalLabel = 'Vitality';
    resetPlayer(player);
    hazards.reset();
    cameraYaw = 0;
    cameraPitch = 0.42;
    phase = 'play';
    endingT = 0;
    hud.setFade(false);
    hud.setPhase('play');
    hud.setCenter('');
    hud.setJournal(false, []);
    hud.setFurnish(false, roomStyle);
    hud.setFurnishButton(false);
    hud.setSkins(false, SKINS, skinId);
    hud.setSkinsButton(false);
    hud.setLesson('');
    hud.hideBanner();
    refreshObjective();
    againButton.blur();
  }

  function refreshObjective() {
    if (charted.size >= 3) {
      hud.setObjective(COPY.objectiveDone, COPY.objectiveDoneDetail);
    } else {
      const left = PLACES.filter((place) => !charted.has(place.id)).map((place) => place.name);
      hud.setObjective(COPY.objective, `${charted.size} of 3 in the ledger. Unwritten: ${left.join(' · ')}`);
    }
    hud.setSeals(charted);
  }

  function announce(kicker, name, line, seconds = 3.5) {
    hud.showBanner(kicker, name, line);
    bannerT = seconds;
  }

  function rememberSite(site) {
    sticky = site;
    if (site.id === 'arch') {
      const open = charted.size >= 3;
      announce(open ? 'The way home' : 'Sealed', site.name, open ? site.openEpithet : site.epithet);
    } else if (site.chart) {
      const written = charted.has(site.id);
      announce(written ? 'In the ledger' : 'Unwritten', site.name, site.epithet);
    } else {
      announce('Margin', site.name, site.epithet);
    }
    audio.discover();
  }

  function lesson(text) {
    hud.setLesson(text);
    lessonT = 5.2;
  }

  function hurt(hit) {
    if (player.iframes > 0 || phase !== 'play') return;
    player.health = Math.max(0, player.health - hit.amount);
    player.iframes = IFRAMES;
    player.vx += hit.knockX;
    player.vz += hit.knockZ;
    player.hurt = 0.28;
    channel = 0;
    channelBroken = true;
    trauma = hit.cause === 'vent' ? 1 : 0.7;
    vitalLabel = hit.cause === 'vent' ? COPY.scald : COPY.sting;
    vitalT = 1;
    audio.hurt();
    if (hit.cause === 'vent') audio.ventBurst();
    if (player.health <= 0) {
      phase = 'downed';
      downedT = 0;
      centerT = 3.2;
      hud.setFade(true);
      hud.setCenter(COPY.downed);
      hud.setPhase('downed');
      audio.downed();
    }
  }

  function cameraInsideWhiteRoom() {
    const p = camera.position;
    return p.y >= WHITE_ROOM.floor
      && p.y <= WHITE_ROOM.ceiling
      && Math.abs(p.x - WHITE_ROOM.x) <= WHITE_ROOM.halfX
      && Math.abs(p.z - WHITE_ROOM.z) <= WHITE_ROOM.halfZ;
  }

  function poseCamera(yaw, pitch) {
    const indoors = insideWhiteRoom(player.x, player.z, player.y);
    const face = facingFromYaw(yaw);
    const dist = indoors ? 3.7 : 7.6;
    const distH = dist * Math.cos(pitch);
    const lift = (indoors ? 1.35 : 1.7) + Math.sin(pitch) * (indoors ? 1.45 : 3.35);
    lookDesired.set(player.x, player.y + 1.15, player.z);
    camDesired.set(player.x - face.x * distH, player.y + lift, player.z - face.z * distH);
    const pulled = pullCamera(
      lookDesired.x,
      lookDesired.y,
      lookDesired.z,
      camDesired.x,
      camDesired.y,
      camDesired.z,
    );
    camDesired.set(pulled.x, pulled.y, pulled.z);
    if (indoors) {
      const inner = roomInner();
      const pad = 0.4;
      camDesired.x = Math.min(inner.maxX - pad, Math.max(inner.minX + pad, camDesired.x));
      camDesired.z = Math.min(inner.maxZ - pad, Math.max(inner.minZ + pad, camDesired.z));
      camDesired.y = Math.min(WHITE_ROOM.ceiling - 0.4, Math.max(WHITE_ROOM.floor + 0.5, camDesired.y));
    }
  }

  function frame(dt) {
    time += dt;
    const pointer = input.consumePointer();
    const taps = input.consumeTaps();
    const enter = input.held('Enter') || taps.has('Enter');
    if (phase === 'title' && enter && !prevEnter) begin();
    if (phase === 'intro') {
      introT += dt;
      skipLock = Math.max(0, skipLock - dt);
      const skip = skipLock <= 0 && (pointer.primary || enter || input.held('Space') || taps.has('Space'));
      if (skip) introT = INTRO_SECONDS;
    }
    if (phase === 'ending' && enter && !prevEnter && endingT > 1.2) restart();
    prevEnter = enter;

    if (phase === 'play') {
      const journalKey = input.held('KeyJ') || taps.has('KeyJ');
      if (journalKey && !prevJournal) {
        journal = !journal;
        if (journal) {
          setFurnish(false);
          setSkins(false);
        }
      }
      prevJournal = journalKey;
      const furnishKey = input.held('KeyC') || taps.has('KeyC');
      if (furnishKey && !prevFurnish) setFurnish(!furnish);
      prevFurnish = furnishKey;
      const skinsKey = input.held('KeyK') || taps.has('KeyK');
      if (skinsKey && !prevSkins) setSkins(!skinsOpen);
      prevSkins = skinsKey;
      const skinPrev = input.held('BracketLeft') || taps.has('BracketLeft');
      if (skinPrev && !prevSkinPrev) pickSkin(cycleSkinId(skinId, -1));
      prevSkinPrev = skinPrev;
      const skinNext = input.held('BracketRight') || taps.has('BracketRight');
      if (skinNext && !prevSkinNext) pickSkin(cycleSkinId(skinId, 1));
      prevSkinNext = skinNext;
      const escape = input.held('Escape') || taps.has('Escape');
      if (escape && !prevEscape && furnish) setFurnish(false);
      if (escape && !prevEscape && skinsOpen) setSkins(false);
      prevEscape = escape;
      if (
        taps.has('KeyE')
        && !furnish
        && insideWhiteRoom(player.x, player.z, player.y)
        && nearDesk(player.x, player.z)
      ) {
        setFurnish(true);
      }
      if (furnish && !insideWhiteRoom(player.x, player.z, player.y)) setFurnish(false);
    } else {
      prevJournal = false;
      prevFurnish = false;
      prevSkins = false;
      prevSkinPrev = false;
      prevSkinNext = false;
      prevEscape = false;
      if (furnish) setFurnish(false);
      if (skinsOpen) setSkins(false);
    }

    const muteKey = input.held('KeyM') || taps.has('KeyM');
    if (muteKey && !prevMute && phase !== 'title') hud.setSound(audio.toggleMute());
    prevMute = muteKey;

    const inWhiteRoom = phase === 'play' && insideWhiteRoom(player.x, player.z, player.y);
    if (inWhiteRoom && input.locked()) document.exitPointerLock?.();

    let attack = false;
    if (phase === 'play' && !journal && !furnish && !skinsOpen) {
      if (pointer.primary && !input.locked() && !inWhiteRoom) input.lock();
      else if (pointer.primary) attack = true;
      cameraYaw -= pointer.x * 0.0022;
      cameraPitch -= pointer.y * 0.0016;
      cameraPitch = Math.max(0.2, Math.min(1.05, cameraPitch + pointer.wheel * 0.0007));
      if (input.held('ArrowLeft') || input.held('KeyQ')) cameraYaw += dt * 1.7;
      if (input.held('ArrowRight')) cameraYaw -= dt * 1.7;
      if (input.held('KeyR')) cameraPitch = Math.max(0.2, cameraPitch - dt * 0.55);
      if (input.held('KeyF')) cameraPitch = Math.min(1.05, cameraPitch + dt * 0.55);
      if (input.held('Space') || taps.has('Space')) attack = true;
    }

    const face = facingFromYaw(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    let ix = 0;
    let iz = 0;
    if (input.held('KeyW') || input.held('ArrowUp')) {
      ix += face.x;
      iz += face.z;
    }
    if (input.held('KeyS') || input.held('ArrowDown')) {
      ix -= face.x;
      iz -= face.z;
    }
    if (input.held('KeyA')) {
      ix -= rightX;
      iz -= rightZ;
    }
    if (input.held('KeyD')) {
      ix += rightX;
      iz += rightZ;
    }
    const wishLen = Math.hypot(ix, iz);
    const allow = phase === 'play' && !journal && !furnish;
    const moved = updatePlayer(player, dt, {
      allow,
      sprint: input.sprint(),
      attack,
      ix,
      iz,
      wishLen,
    }, cameraYaw);
    if (moved.swung) audio.swing();

    const active = allow && player.health > 0;
    const events = hazards.update(dt, player, time, active);
    if (active && staffActive(player)) {
      const swing = staffFacing(player);
      for (const wisp of events.wisps) {
        if (wisp.dead || player.swingHit.has(wisp.id)) continue;
        if (!swingHits(player.x, player.z, swing.x, swing.z, wisp.x, wisp.z)) continue;
        hazards.noteHit(wisp, player.x, player.z, time);
        const blow = hazards.strike(wisp);
        if (!blow.hit) continue;
        player.swingHit.add(wisp.id);
        trauma = Math.max(trauma, 0.35);
        audio.hit();
        particles.burst(blow.x, blow.y, blow.z, BRINE, blow.dispersed ? 22 : 8, 2.2, 0.5);
        if (blow.dispersed) audio.disperse();
      }
    }
    if (active) {
      for (const hit of events.damage) hurt(hit);
    }
    if (events.aggro && !hints.wisp && phase === 'play') {
      hints.wisp = true;
      lesson(COPY.wispHint);
    }
    if (events.ventWarn && phase === 'play') {
      const near = Math.hypot(player.x - events.ventWarn.x, player.z - events.ventWarn.z);
      if (near < 12) {
        audio.ventWarn();
        if (!hints.vent) {
          hints.vent = true;
          lesson(COPY.ventHint);
        }
      }
    }

    if (active && player.speed > 1.3) {
      stepAcc += player.speed * dt;
      if (stepAcc > 1.75) {
        stepAcc = 0;
        audio.footstep();
      }
    }

    if (active) updateChart(dt);
    if (active && player.health > 0 && player.health < VITALITY_MAX && nearFire(player.x, player.z, player.y) && !events.aggro) {
      healAcc += dt;
      if (healAcc >= 2.3) {
        healAcc = 0;
        player.health += 1;
        audio.heal();
      }
    } else if (!nearFire(player.x, player.z, player.y)) healAcc = 0;

    if (active) {
      const site = siteAt(player.x, player.z, player.y);
      if (site && (!sticky || site.id !== sticky.id)) rememberSite(site);
      else if (!site && sticky) {
        const left = Math.hypot(player.x - sticky.x, player.z - sticky.z);
        if (left > sticky.radius + 1.5) sticky = null;
      }
      if (charted.size >= 3 && inArch(player.x, player.z)) startEnding();
    }

    if (phase === 'downed') {
      downedT += dt;
      if (downedT > 0.75 && player.health <= 0) {
        resetPlayer(player);
        hazards.reset();
        channel = 0;
        hud.setFade(false);
      }
      if (downedT > 1.45) {
        phase = 'play';
        hud.setPhase('play');
      }
    }

    bannerT = Math.max(0, bannerT - dt);
    if (bannerT === 0) hud.hideBanner();
    lessonT = Math.max(0, lessonT - dt);
    if (lessonT === 0) hud.setLesson('');
    vitalT = Math.max(0, vitalT - dt);
    if (vitalT === 0) vitalLabel = 'Vitality';
    centerT = Math.max(0, centerT - dt);
    if (centerT === 0 && phase === 'play') hud.setCenter('');
    trauma = Math.max(0, trauma - dt * 1.7);

    updateCamera(dt);
    const indoors = insideWhiteRoom(player.x, player.z, player.y);
    const approachInside = phase === 'intro' && cameraInsideWhiteRoom();
    const indoorMood = indoors && (phase === 'play' || phase === 'downed' || approachInside);
    world.syncIsleLight(indoorMood);
    world.update(dt, {
      time,
      charted,
      channel,
      channelId: channelPlace()?.id ?? null,
      complete: charted.size >= 3,
      focus: player,
    });
    particles.update(dt);
    audio.update(dt, {
      danger: events.aggro,
      complete: charted.size >= 3,
      healthRatio: player.health / VITALITY_MAX,
    });

    const healing = phase === 'play' && nearFire(player.x, player.z, player.y) && player.health < VITALITY_MAX && player.health > 0;
    hud.setHealth(player.health, vitalLabel, healing);
    hud.setVignette(0.18 + Math.min(1, trauma) * 0.55 + (player.health > 0 && player.health <= 2 ? 0.15 : 0));
    if (phase === 'play' || phase === 'downed') {
      hud.setPrompt(promptText(events));
      hud.setChannel(channel > 0, channel, 'Charting');
      hud.setJournal(journal, entries());
      hud.setFurnishButton(phase === 'play' && insideWhiteRoom(player.x, player.z, player.y) && !furnish);
      hud.setFurnish(furnish, roomStyle);
      hud.setSkinsButton(phase === 'play' && !skinsOpen);
      hud.setSkins(skinsOpen, SKINS, skinId);
      hud.drawMap({
        player,
        charted,
        wisps: events.wisps,
        yaw: cameraYaw,
        complete: charted.size >= 3,
      });
    }
    if (phase === 'ending') {
      endingT += dt;
      hud.setEndingReady(endingT > 1.05);
    }
  }

  function channelPlace() {
    return PLACES.find((place) => !charted.has(place.id) && inChartRange(player.x, player.z, place)) || null;
  }

  function updateChart(dt) {
    const place = channelPlace();
    const holding = input.held('KeyE');
    if (!holding) {
      channel = 0;
      channelBroken = false;
      return;
    }
    if (furnish) {
      channel = 0;
      return;
    }
    if (!place || channelBroken) {
      channel = 0;
      return;
    }
    channel += dt / CHART_SECONDS;
    if (Math.floor((channel - dt / CHART_SECONDS) * 8) !== Math.floor(channel * 8)) audio.chartTick();
    if (channel >= 1) {
      channel = 0;
      charted.add(place.id);
      chartOrder.push(place.id);
      audio.charted();
      announce('Entered in the ledger', place.name, place.epithet, 4.4);
      particles.burst(place.x, player.y + 1.1, place.z, new THREE.Color(place.tint), 26, 2.4, 0.85);
      refreshObjective();
    }
  }

  function promptText(events) {
    if (journal) return 'J — close the field notes';
    if (furnish) return 'C — close the furnish panel';
    if (skinsOpen) return `K — close skins · ${skinById(skinId).name}`;
    if (insideWhiteRoom(player.x, player.z, player.y)) {
      if (nearDesk(player.x, player.z)) return 'E — furnish the room';
      return 'North stair — down into the beastlands · C furnish';
    }
    const tread = stairFloorAt(player.x, player.z);
    if (tread != null && player.y > heightAt(player.x, player.z) + 1.5) return 'Follow the stair down';
    const place = PLACES.find((item) => inChartRange(player.x, player.z, item));
    if (place && !charted.has(place.id)) {
      return channelBroken ? 'The line broke. Hold E again.' : 'Hold E — chart this place';
    }
    if (place && charted.has(place.id)) return COPY.charted;
    if (inArch(player.x, player.z)) return charted.size >= 3 ? COPY.archOpen : COPY.archShut;
    const threat = events.wisps.some((wisp) => !wisp.dead && Math.hypot(wisp.x - player.x, wisp.z - player.z) < 5);
    if (threat) return 'Space — strike';
    return '';
  }

  function entries() {
    return chartOrder.map((id) => PLACES.find((place) => place.id === id));
  }

  function startEnding() {
    phase = 'ending';
    endingT = 0;
    journal = false;
    furnish = false;
    skinsOpen = false;
    hud.setFurnish(false, roomStyle);
    hud.setFurnishButton(false);
    hud.setSkins(false, SKINS, skinId);
    hud.setSkinsButton(false);
    endingFrom.copy(camera.position);
    endingLookFrom.copy(lookCurrent);
    hud.setPhase('ending');
    hud.setLedger(entries());
    audio.ending();
  }

  function updateCamera(dt) {
    if (phase === 'title') {
      orbit += dt * 0.075;
      camera.position.set(Math.sin(orbit) * 64, 19 + Math.sin(orbit * 0.6) * 1.8, Math.cos(orbit) * 50);
      lookCurrent.set(0, 2.2, -8);
      camera.lookAt(lookCurrent);
      return;
    }
    poseCamera(cameraYaw, cameraPitch);
    if (phase === 'intro') {
      const u = smoothstep(0, 1, introT / INTRO_SECONDS);
      camera.position.lerpVectors(introFrom, camDesired, u);
      lookCurrent.lerpVectors(introLookFrom, lookDesired, u);
      camera.lookAt(lookCurrent);
      if (introT >= INTRO_SECONDS) enterPlay();
      return;
    }
    if (phase === 'ending') {
      const u = smoothstep(0, 1, Math.min(1, endingT / 4.2));
      camera.position.lerpVectors(endingFrom, endingPos, u);
      lookCurrent.lerpVectors(endingLookFrom, endingLook, u);
      camera.lookAt(lookCurrent);
      return;
    }
    const k = 1 - Math.exp(-6.2 * dt);
    camera.position.lerp(camDesired, k);
    lookCurrent.lerp(lookDesired, k);
    if (trauma > 0) {
      camera.position.x += (Math.random() - 0.5) * trauma * trauma * 0.38;
      camera.position.y += (Math.random() - 0.5) * trauma * trauma * 0.22;
    }
    camera.lookAt(lookCurrent);
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (world.csm.mainFrustum) world.csm.updateFrustums();
  }

  let last = 0;
  function tick(now) {
    if (!last) last = now;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    frame(dt);
    camera.updateMatrixWorld();
    framePipe.render();
  }

  return {
    resize,
    tick,
    snapshot() {
      return {
        phase,
        health: player.health,
        charted: [...charted],
        x: player.x,
        z: player.z,
        y: player.y,
        yaw: cameraYaw,
        journal,
        furnish,
        skinsOpen,
        skinId,
        skinName: skinById(skinId).name,
        skinCount: SKINS.length,
        roomStyle: cloneStyle(roomStyle),
      };
    },
  };
}

function createFrame(renderer, scene, camera, webgpu) {
  const effectPass = pass(scene, camera);
  effectPass.setMRT(mrt({
    output,
    diffuseColor,
    normal: packNormalToRGB(normalView),
    bloomIntensity: float(0),
  }));
  const depthless = depthlessObjects(scene);
  hideDuring(effectPass, depthless);

  const beautyPass = pass(scene, camera);
  beautyPass.setMRT(mrt({
    output,
    diffuseColor,
    normal: packNormalToRGB(normalView),
    bloomIntensity: float(0),
  }));

  const sceneColor = beautyPass.getTextureNode('output');
  const sceneDiffuse = effectPass.getTextureNode('diffuseColor');
  const sceneDepth = effectPass.getTextureNode('depth');
  const sceneNormal = sample((sampleUv) => unpackRGBToNormal(effectPass.getTextureNode('normal').sample(sampleUv)));
  const bloomMask = beautyPass.getTextureNode('bloomIntensity');

  effectPass.getTexture('diffuseColor').type = THREE.UnsignedByteType;
  effectPass.getTexture('normal').type = THREE.UnsignedByteType;
  beautyPass.getTexture('bloomIntensity').type = THREE.UnsignedByteType;

  const gtao = ao(sceneDepth, sceneNormal, camera);
  gtao.resolutionScale = webgpu ? 0.7 : 0.5;
  gtao.radius.value = 0.35;
  gtao.scale.value = 1;

  const giPass = ssgi(sceneColor, sceneDepth, sceneNormal, camera);
  giPass.sliceCount.value = 1;
  giPass.stepCount.value = webgpu ? 8 : 6;
  giPass.resolutionScale = webgpu ? 0.55 : 0.4;
  giPass.radius.value = 8;
  giPass.thickness.value = 0.55;
  giPass.giIntensity.value = webgpu ? 4.5 : 3.2;
  giPass.aoIntensity.value = 0.3;
  const occlusion = gtao.getTextureNode().r.mul(giPass.getAONode().r.mul(0.3).add(0.7));
  const lit = sceneColor.rgb.mul(occlusion).add(sceneDiffuse.rgb.mul(giPass.getGINode().rgb));

  const glow = bloom(sceneColor.mul(bloomMask), 0.55, 0.45, 0.12);
  const pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputNode = vec4(add(lit, glow.rgb), sceneColor.a);
  return { pipeline, depthless };
}

function refreshDepthless(list, previous, next) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (!list[i].parent || belongsTo(previous, list[i])) list.splice(i, 1);
  }
  if (!next) return;
  next.traverse((obj) => {
    if (!obj.isMesh && !obj.isPoints) return;
    const listed = obj.material;
    const materials = Array.isArray(listed) ? listed : [listed];
    if (materials.some((material) => material && material.depthWrite === false)) list.push(obj);
  });
}

function belongsTo(root, obj) {
  let node = obj;
  while (node) {
    if (node === root) return true;
    node = node.parent;
  }
  return false;
}

function depthlessObjects(scene) {
  const found = [];
  scene.traverse((obj) => {
    if (!obj.isMesh && !obj.isPoints) return;
    const listed = obj.material;
    const materials = Array.isArray(listed) ? listed : [listed];
    if (materials.some((material) => material && material.depthWrite === false)) found.push(obj);
  });
  return found;
}

/** Depthless surfaces do not write depth, so they would stamp normals into the occlusion buffers while the depth still belongs to whatever is behind them. The beauty pass keeps them, so a transparent surface in front of a highlight clears that highlight from the bloom mask. */
function hideDuring(renderPass, objects) {
  const updateBefore = renderPass.updateBefore.bind(renderPass);
  renderPass.updateBefore = (frame) => {
    const hidden = [];
    for (const obj of objects) {
      if (!obj.visible) continue;
      obj.visible = false;
      hidden.push(obj);
    }
    try {
      return updateBefore(frame);
    } finally {
      for (const obj of hidden) obj.visible = true;
    }
  };
}
