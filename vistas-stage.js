/* Planesbound vistas — stylized 3D stage. The rules in vistas-rules.js are the world. */
(function () {
  "use strict";

  const V = window.PlanesboundVistas;
  const bootAt = performance.now();
  const TODAY = { year: 2026, month: 12, day: 17 };
  const canvas = document.getElementById("vistas");
  const nameEl = document.getElementById("vistasName");
  const lineEl = document.getElementById("vistasLine");
  const whenEl = document.getElementById("vistasWhen");
  const liveEl = document.getElementById("vistasLive");

  const report = {
    loadMs: null,
    fps: 0,
    frames: 0,
    errors: [],
    domains: {},
    tourDone: false,
  };

  const params = new URLSearchParams(location.search);
  const touring = params.get("tour") === "1";
  const only = params.get("domain");

  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let world = null;
  let player = null;
  let shell = null;
  let wisp = null;
  let wispLight = null;
  let weenieLight = null;
  let state = null;
  let domain = null;
  let yaw = 0;
  let shiftEdge = false;
  let audio = null;
  const keys = new Set();
  const frameTimes = [];

  window.addEventListener("error", function (ev) {
    report.errors.push(String(ev.message || ev.error || "error"));
  });
  window.addEventListener("unhandledrejection", function (ev) {
    report.errors.push(String(ev.reason || "rejection"));
  });

  function mat(color, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.86, metalness: 0.04 }, extra || {}));
  }

  function add(parent, geo, color, extra) {
    const mesh = new THREE.Mesh(geo, mat(color, extra));
    parent.add(mesh);
    return mesh;
  }

  function disc(parent, radius, color, extra) {
    const mesh = add(parent, new THREE.CircleGeometry(radius, 48), color, extra);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  function starOfChaos(radius) {
    const g = new THREE.Group();
    const brass = mat(0xc6a15a, { emissive: 0x6a4a18, emissiveIntensity: 0.35, roughness: 0.45 });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, radius * 0.72), brass);
      shaft.position.set(Math.cos(a) * radius * 0.42, 0.12, Math.sin(a) * radius * 0.42);
      shaft.lookAt(Math.cos(a) * radius, 0.12, Math.sin(a) * radius);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 4), brass);
      head.position.set(Math.cos(a) * radius * 0.82, 0.12, Math.sin(a) * radius * 0.82);
      head.lookAt(Math.cos(a) * radius * 2, 0.12, Math.sin(a) * radius * 2);
      g.add(shaft, head);
    }
    return g;
  }

  function banner(url, w, h) {
    const geo = new THREE.PlaneGeometry(w, h);
    const material = mat(0xd9d0c0, { roughness: 0.72, metalness: 0 });
    const mesh = new THREE.Mesh(geo, material);
    if (url) {
      const loader = new THREE.TextureLoader();
      loader.load(url, function (tex) {
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        material.map = tex;
        material.color.set(0xffffff);
        material.needsUpdate = true;
      });
    }
    return mesh;
  }

  function buildCross() {
    const g = new THREE.Group();
    const snow = disc(g, 1800, 0xf4f0e6);
    snow.position.x = 700;
    const sigil = starOfChaos(9);
    sigil.position.set(42, 0.25, 0);
    g.add(sigil);
    const seam = add(g, new THREE.BoxGeometry(3, 90, 14), 0x16130f, { emissive: 0x000000 });
    seam.position.set(1280, 45, 0);
    scene.fog = new THREE.FogExp2(0xf3efe6, 0.0045);
    scene.background = new THREE.Color(0xf7f3ea);
    return g;
  }

  function buildDragon() {
    const g = new THREE.Group();
    const slate = disc(g, 1800, 0x242a34);
    slate.position.x = 700;
    for (let i = 0; i < 20; i += 1) {
      const rib = add(g, new THREE.TorusGeometry(16, 1.15, 8, 28), 0xd5dde6, {
        roughness: 0.42,
        metalness: 0.18,
        emissive: 0x2a313c,
        emissiveIntensity: 0.2,
      });
      rib.position.set(i * 68, 16, 0);
      rib.rotation.y = Math.PI / 2;
      rib.userData.rib = i;
    }
    const throat = add(g, new THREE.SphereGeometry(9, 24, 16), 0xf0b429, {
      emissive: 0xf0b429,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    });
    throat.position.set(1280, 8, 0);
    scene.fog = new THREE.FogExp2(0x121820, 0.007);
    scene.background = new THREE.Color(0x0e141c);
    return g;
  }

  function buildFlame() {
    const g = new THREE.Group();
    const lava = disc(g, 1800, 0xe25a1c, { emissive: 0xc2410c, emissiveIntensity: 0.7, roughness: 0.55 });
    lava.position.x = 700;
    lava.userData.lava = true;
    [0, 320, 640, 960].forEach(function (x, i) {
      const tooth = add(g, new THREE.ConeGeometry(10 + i, 7 + i * 2, 6), 0x2a160f);
      tooth.position.set(x, 2, 0);
    });
    const spire = add(g, new THREE.CylinderGeometry(2.2, 8, 36, 8), 0xe6c27a, { metalness: 0.45, roughness: 0.32, emissive: 0x8a5a18, emissiveIntensity: 0.4 });
    spire.position.set(1280, 18, 0);
    const flag = banner("art/fire.png", 16, 22);
    flag.position.set(1280, 28, 0);
    g.add(flag);
    scene.fog = new THREE.FogExp2(0x2a100c, 0.006);
    scene.background = new THREE.Color(0x1a0a08);
    return g;
  }

  function buildDeep() {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i += 1) {
      const shaft = add(g, new THREE.CylinderGeometry(1.4, 2.4, 340, 10, 1, true), 0xd7e7f2, {
        transparent: true,
        opacity: 0.18,
        emissive: 0x9ec4e0,
        emissiveIntensity: 0.5,
        side: THREE.DoubleSide,
      });
      const ang = (i / 7) * Math.PI * 2;
      shaft.position.set(Math.cos(ang) * 18, 160, Math.sin(ang) * 18);
    }
    const coin = banner("art/water.png", 28, 28);
    coin.position.set(0, 320, 0);
    coin.rotation.x = Math.PI / 2;
    g.add(coin);
    scene.fog = new THREE.FogExp2(0x061018, 0.012);
    scene.background = new THREE.Color(0x041018);
    return g;
  }

  function buildBlue() {
    const g = new THREE.Group();
    [8, 380, 740, 1100, 1460].forEach(function (x, i) {
      const cloud = add(g, new THREE.SphereGeometry(16 + (i % 3), 16, 10), 0xf7f4ef, { roughness: 1 });
      cloud.scale.set(1.8, 0.28, 1.1);
      cloud.position.set(x, 2, Math.sin(i) * 4);
    });
    const lamp = add(g, new THREE.ConeGeometry(4, 18, 8), 0xf2d48a, { emissive: 0xf2d48a, emissiveIntensity: 0.7 });
    lamp.position.set(1460, 34, 0);
    lamp.rotation.x = Math.PI;
    const art = banner("art/air.png", 14, 18);
    art.position.set(1460, 22, 0);
    g.add(art);
    scene.fog = new THREE.FogExp2(0xb7d4ea, 0.0035);
    scene.background = new THREE.Color(0x9ec4e0);
    return g;
  }

  function buildRibs() {
    const g = new THREE.Group();
    const tube = add(g, new THREE.CylinderGeometry(18, 18, 1500, 20, 1, true), 0x6a5344, { side: THREE.BackSide, roughness: 0.92 });
    tube.rotation.z = Math.PI / 2;
    tube.position.set(700, 4, 0);
    for (let i = 0; i < 16; i += 1) {
      const ring = add(g, new THREE.TorusGeometry(17.2, 0.7, 6, 20), 0x3a2c24);
      ring.position.set(40 + i * 80, 4, 0);
      ring.rotation.y = Math.PI / 2;
    }
    const eye = add(g, new THREE.SphereGeometry(11, 24, 16), 0xd8c7a2, { roughness: 0.55 });
    eye.scale.set(1, 0.55, 1);
    eye.position.set(1280, 6, 0);
    const lid = banner("art/earth-beast.png", 18, 12);
    lid.position.set(1268, 8, 0);
    g.add(lid);
    scene.fog = new THREE.FogExp2(0x1a120e, 0.01);
    scene.background = new THREE.Color(0x140e0c);
    return g;
  }

  function buildOvergrowth() {
    const g = new THREE.Group();
    disc(g, 80, 0xe7eedc);
    for (let i = 0; i < 9; i += 1) {
      const far = add(g, new THREE.ConeGeometry(3, 70 + (i % 3) * 30, 6), 0xe7f0dc, {
        transparent: true,
        opacity: 0.35,
        roughness: 0.15,
        emissive: 0xf7fbe8,
        emissiveIntensity: 0.2,
      });
      const a = (i / 9) * Math.PI * 2;
      far.position.set(Math.cos(a) * 48, 30, Math.sin(a) * 48);
    }
    for (let i = 0; i < 4; i += 1) {
      const stalk = add(g, new THREE.CylinderGeometry(0.6, 1.4, 40, 6), 0xd5e2c4, {
        transparent: true,
        opacity: 0.55,
        roughness: 0.2,
        emissive: 0xf4f8e8,
        emissiveIntensity: 0.15,
      });
      stalk.position.set(0, 20 + i * 40, 0);
      stalk.userData.stalk = i;
    }
    const fruit = add(g, new THREE.IcosahedronGeometry(4.5, 0), 0xfff6d0, { emissive: 0xfff1b8, emissiveIntensity: 1.1, roughness: 0.25 });
    fruit.position.set(0, 168, 0);
    fruit.userData.fruit = true;
    scene.fog = new THREE.FogExp2(0xf4f7ee, 0.01);
    scene.background = new THREE.Color(0xeef3e4);
    return g;
  }

  function buildShade() {
    const g = new THREE.Group();
    for (let i = 0; i < 18; i += 1) {
      const plank = add(g, new THREE.BoxGeometry(70, 0.4, 7), 0x1a140f);
      plank.position.set(i * 74, 0, (i % 2 === 0 ? -1 : 1) * 1.5);
    }
    const lantern = add(g, new THREE.SphereGeometry(2.2, 16, 12), 0xffb25a, { emissive: 0xffb25a, emissiveIntensity: 2 });
    lantern.position.set(1280, 10, 0);
    const city = banner("art/negative-docks.jpg", 80, 36);
    city.position.set(1360, 18, 0);
    g.add(city);
    scene.fog = new THREE.FogExp2(0x05060a, 0.02);
    scene.background = new THREE.Color(0x05060a);
    return g;
  }

  function buildGeode() {
    const g = new THREE.Group();
    const shellGeo = add(g, new THREE.IcosahedronGeometry(36, 0), 0xe7dcc8, {
      transparent: true,
      opacity: 0.28,
      roughness: 0.15,
      metalness: 0.05,
      side: THREE.DoubleSide,
      emissive: 0xf6e2a8,
      emissiveIntensity: 0.08,
    });
    shellGeo.userData.geode = true;
    for (let i = 0; i < 10; i += 1) {
      const spike = add(g, new THREE.ConeGeometry(1.2, 8, 5), 0xc9bfae, { roughness: 0.3 });
      const phi = Math.acos(1 - 2 * (i + 0.5) / 10);
      const th = Math.PI * (1 + Math.sqrt(5)) * i;
      spike.position.set(Math.cos(th) * Math.sin(phi) * 22, Math.cos(phi) * 22, Math.sin(th) * Math.sin(phi) * 22);
      spike.lookAt(0, 0, 0);
      spike.rotateX(Math.PI);
    }
    const ani = banner("art/mineral-progenitor.png", 8, 11);
    ani.position.set(0, 2.2, 0);
    ani.rotation.y = 0;
    g.add(ani);
    const floor = add(g, new THREE.CircleGeometry(14, 20), 0xd9d0be);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.2;
    scene.fog = new THREE.FogExp2(0x1c1914, 0.02);
    scene.background = new THREE.Color(0x16130e);
    return g;
  }

  function buildHulls() {
    const g = new THREE.Group();
    const grit = disc(g, 1800, 0xcbbfa6);
    grit.position.x = 700;
    [[0, 280], [320, 600], [640, 920], [960, 1300]].forEach(function (span, i) {
      const len = span[1] - span[0];
      const hull = add(g, new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(16, len * 0.45, 4, 10) : new THREE.CylinderGeometry(16, 16, len * 0.55, 12), 0x3e4650, {
        metalness: 0.35,
        roughness: 0.48,
      });
      hull.rotation.z = Math.PI / 2;
      hull.position.set((span[0] + span[1]) / 2, 10, 0);
      hull.scale.set(1, 1, i % 2 === 0 ? 1 : 0.8);
    });
    const glass = banner("art/dust-pilots.png", 12, 8);
    glass.position.set(1240, 8, 14);
    g.add(glass);
    const star = add(g, new THREE.SphereGeometry(1.2, 12, 8), 0xffe9a8, { emissive: 0xffe9a8, emissiveIntensity: 2 });
    star.position.set(1240, 9, 16);
    scene.fog = new THREE.FogExp2(0xd9d0c2, 0.006);
    scene.background = new THREE.Color(0xcfc3ae);
    return g;
  }

  function buildRime() {
    const g = new THREE.Group();
    const ice = disc(g, 1800, 0xd5e6f0, { roughness: 0.18, metalness: 0.08 });
    ice.position.x = 700;
    ice.userData.ice = true;
    for (let i = 0; i < 14; i += 1) {
      const col = add(g, new THREE.BoxGeometry(2.2, 16 + (i % 4) * 4, 2.2), 0xe7f2f8, { roughness: 0.12, transparent: true, opacity: 0.85 });
      col.position.set(i * 96, 8, i % 2 === 0 ? 18 : -16);
    }
    const spire = add(g, new THREE.ConeGeometry(5, 40, 6), 0xf0d78c, { emissive: 0xf0d78c, emissiveIntensity: 0.55, roughness: 0.3 });
    spire.position.set(1280, 22, 0);
    const cloth = banner("art/ice.png", 12, 20);
    cloth.position.set(1280, 16, 2);
    g.add(cloth);
    scene.fog = new THREE.FogExp2(0xd5e4ef, 0.004);
    scene.background = new THREE.Color(0xc5d7e4);
    return g;
  }

  function buildThroat() {
    const g = new THREE.Group();
    const chasm = disc(g, 1800, 0xff6a2a, { emissive: 0xc2410c, emissiveIntensity: 0.85 });
    chasm.position.x = 700;
    chasm.position.y = -8;
    for (let i = 0; i < 16; i += 1) {
      const arch = add(g, new THREE.BoxGeometry(36, 0.8, 8), 0x6a3a28, { roughness: 0.9 });
      arch.position.set(i * 84, 0, 0);
      arch.userData.arch = i;
    }
    const gate = add(g, new THREE.TorusGeometry(8, 0.45, 8, 24), 0xc9e4ea, {
      transparent: true,
      opacity: 0.55,
      emissive: 0x9fd0dc,
      emissiveIntensity: 0.4,
      roughness: 0.15,
    });
    gate.position.set(1280, 8, 0);
    gate.rotation.y = Math.PI / 2;
    const heat = banner("art/magma.png", 14, 14);
    heat.position.set(1280, 8, 0);
    g.add(heat);
    scene.fog = new THREE.FogExp2(0x3a140e, 0.008);
    scene.background = new THREE.Color(0x2a0c08);
    return g;
  }

  function buildCurtain() {
    const g = new THREE.Group();
    const dust = disc(g, 1800, 0xb7b2a8);
    dust.position.x = 700;
    const beam = add(g, new THREE.BoxGeometry(1280, 0.4, 0.8), 0xf7f1e4, { emissive: 0xf7f1e4, emissiveIntensity: 0.9, transparent: true, opacity: 0.0 });
    beam.position.set(640, 1.2, 0);
    beam.userData.beam = true;
    const house = add(g, new THREE.CylinderGeometry(3, 4.5, 22, 8), 0xe7c56a, { roughness: 0.6 });
    house.position.set(1280, 11, 0);
    const door = banner("art/ethereal.png", 8, 14);
    door.position.set(1274, 8, 0);
    g.add(door);
    scene.fog = new THREE.FogExp2(0xc5c0b8, 0.018);
    scene.background = new THREE.Color(0xbdb8b0);
    return g;
  }

  const BUILDERS = {
    cross: buildCross,
    glimmerhusk: buildDragon,
    flame: buildFlame,
    deep: buildDeep,
    blue: buildBlue,
    ribs: buildRibs,
    overgrowth: buildOvergrowth,
    shade: buildShade,
    geode: buildGeode,
    hulls: buildHulls,
    rime: buildRime,
    throat: buildThroat,
    curtain: buildCurtain,
  };

  function mount(id) {
    domain = V.domainById(id);
    state = V.create(id, { date: TODAY });
    yaw = 0;
    if (world) scene.remove(world);
    world = BUILDERS[id]();
    scene.add(world);
    weenieLight.position.set(domain.weenie.x, domain.weenie.y + 6, domain.weenie.z);
    weenieLight.color.set(domain.id === "cross" ? 0x222018 : 0xffe1a8);
    weenieLight.intensity = domain.id === "cross" ? 0.15 : domain.id === "shade" ? 4 : 2.2;
    say(domain.name + ". " + domain.inscription);
  }

  function say(text) {
    if (liveEl.textContent !== text) liveEl.textContent = text;
  }

  function visualWhere() {
    if (domain.id === "geode") {
      const along = Math.min(1, Math.max(0, state.x / 1280));
      return { x: 0, y: -2 + along * 5, z: -22 + along * 20 };
    }
    return { x: state.x, y: state.y + 1.1, z: state.z };
  }

  function syncWorld() {
    if (!world || !state) return;
    world.traverse(function (obj) {
      if (!obj.userData) return;
      if (obj.userData.rib != null) {
        obj.position.y = 16 + Math.sin(state.time * 1.15 + obj.userData.rib) * 1.1;
      }
      if (obj.userData.lava) {
        obj.material.emissiveIntensity = 0.55 + Math.sin(state.time * 1.7) * 0.15;
      }
      if (obj.userData.stalk != null) {
        const grown = Math.min(1, state.y / 40 - obj.userData.stalk);
        obj.scale.y = Math.max(0.05, grown);
        obj.visible = state.floorY + 1 >= obj.userData.stalk * 40;
      }
      if (obj.userData.fruit) obj.position.y = 150 + Math.sin(state.time * 0.8) * 1.2;
      if (obj.userData.arch != null) {
        const behind = state.x - obj.position.x;
        obj.position.y = behind > 40 ? Math.max(-7, -behind * 0.02) : 0;
      }
      if (obj.userData.beam) {
        const open = state.bearingLock != null;
        obj.material.opacity = open ? 0.85 : 0.02;
        if (scene.fog) scene.fog.density = open ? 0.0045 : 0.02;
      }
    });
    if (domain.id === "geode") world.rotation.z = (state.face || 0) * (Math.PI / 3);
    else world.rotation.z = 0;

    const where = visualWhere();
    player.position.set(where.x, where.y, where.z);
    const luminous = state.form === 1;
    wisp.material.emissiveIntensity = luminous ? 2.4 : 0.7;
    wisp.material.color.set(luminous ? 0xfff6df : 0xf0c48a);
    wispLight.intensity = luminous ? 3.2 : 1.1;
    wispLight.color.set(luminous ? 0xfff4d2 : 0xf0b56a);
    const peeling = state.peel > 0;
    shell.visible = peeling || luminous;
    const k = peeling ? 1 + (1 - state.peel / 0.42) * 2.4 : 1.6;
    shell.scale.setScalar(k);
    shell.material.opacity = peeling ? 0.42 : 0.08;

    const lure = state.director === "lure" ? 3.4 : 1;
    weenieLight.intensity = (domain.id === "cross" ? 0.2 : 2) * (state.inSeason ? 1.45 : 1) * lure;

    nameEl.textContent = domain.name;
    lineEl.textContent = domain.inscription;
    const ep = state.epoch;
    const when = ep.monthName
      ? "Year " + ep.year + ", " + ep.monthName + " " + ep.day + (ep.domain ? ", " + ep.domain : "")
      : (ep.kind === "leap" ? "Leap Day, Year " + ep.year : "Year Day, Year " + ep.year);
    whenEl.textContent = when + (state.inSeason ? "  ·  the month leans here" : "") + "  ·  telling " + ep.telling;
  }

  function placeCamera() {
    const s = state;
    const w = domain.weenie;
    const where = visualWhere();
    if (domain.id === "geode") {
      camera.position.set(where.x + 8, where.y + 4, where.z + 14);
      camera.lookAt(0, 1, 0);
      return;
    }
    if (domain.verb === "rise" || domain.verb === "bloom") {
      camera.position.set(where.x + 14, where.y - 1, where.z + 16);
      camera.lookAt(where.x, Math.max(where.y + 36, w.y), where.z);
      return;
    }
    const back = 18;
    const up = 7.2;
    camera.position.set(where.x - back, where.y + up, where.z + 10);
    const lookX = where.x + 55;
    const lookY = where.y + 2 + (w.y - s.y) * 0.15;
    camera.lookAt(lookX, lookY, where.z * 0.3);
    if (domain.id === "glimmerhusk") {
      camera.position.y += Math.sin((s.heartbeat || 0) * Math.PI * 2) * 0.45;
    }
  }

  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || audio) return;
    try {
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      const bed = ctx.createOscillator();
      const bedGain = ctx.createGain();
      bed.type = "sine";
      bedGain.gain.value = 0;
      bed.connect(bedGain);
      bedGain.connect(master);
      bed.start();
      const heart = ctx.createOscillator();
      const heartGain = ctx.createGain();
      heart.type = "sine";
      heart.frequency.value = 48;
      heartGain.gain.value = 0;
      heart.connect(heartGain);
      heartGain.connect(master);
      heart.start();
      audio = { ctx: ctx, bed: bed, bedGain: bedGain, heart: heart, heartGain: heartGain };
    } catch (err) {
      report.errors.push("audio " + err.message);
    }
  }

  function syncAudio() {
    if (!audio || !state) return;
    const mix = V.mix(state);
    const t = audio.ctx.currentTime;
    if (mix.silence) {
      audio.bedGain.gain.setTargetAtTime(0.0001, t, 0.05);
      audio.heartGain.gain.setTargetAtTime(0.0001, t, 0.05);
      return;
    }
    audio.bed.frequency.setTargetAtTime(mix.hz || 220, t, 0.1);
    audio.bedGain.gain.setTargetAtTime(Math.max(0.0001, mix.bed), t, 0.08);
    let heart = mix.heartbeat || 0;
    if (domain.id === "glimmerhusk") {
      heart = state.heartbeat < 0.09 ? 0.2 : 0.02;
    }
    audio.heartGain.gain.setTargetAtTime(Math.max(0.0001, heart), t, 0.03);
  }

  function inputFromKeys(dt) {
    if (keys.has("KeyQ") || keys.has("ArrowLeft")) yaw -= dt * 1.4;
    if (keys.has("KeyE") || keys.has("ArrowRight")) yaw += dt * 1.4;
    let moveZ = 0;
    let moveX = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) moveZ += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) moveZ -= 1;
    if (keys.has("KeyA")) moveX -= 1;
    if (keys.has("KeyD")) moveX += 1;
    const jump = keys.has("Space");
    const shift = shiftEdge;
    shiftEdge = false;
    return { moveX: moveX, moveZ: moveZ, jump: jump, shift: shift, yaw: yaw };
  }

  function onKey(ev, down) {
    if (down) keys.add(ev.code);
    else keys.delete(ev.code);
    if (down && (ev.code === "ShiftLeft" || ev.code === "ShiftRight")) shiftEdge = true;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(ev.code) !== -1) ev.preventDefault();
  }

  window.addEventListener("keydown", function (ev) { onKey(ev, true); });
  window.addEventListener("keyup", function (ev) { onKey(ev, false); });

  canvas.addEventListener("click", function () {
    if (canvas.requestPointerLock) canvas.requestPointerLock();
    ensureAudio();
    if (audio && audio.ctx.state === "suspended") audio.ctx.resume();
  });
  window.addEventListener("mousemove", function (ev) {
    if (document.pointerLockElement !== canvas) return;
    yaw += ev.movementX * 0.0025;
  });

  function publish() {
    const ascended = state && state.ascended;
    window.__vistas = {
      ready: true,
      pose: window.__vistas && window.__vistas.pose,
      domain: domain && domain.id,
      ascended: !!ascended,
      report: report,
      state: state,
      errors: report.errors,
    };
  }

  let last = performance.now();
  let seenFirst = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frameTimes.push(now);
    while (frameTimes.length && now - frameTimes[0] > 1000) frameTimes.shift();
    report.fps = frameTimes.length;
    report.frames += 1;
    if (!seenFirst) {
      seenFirst = true;
      report.loadMs = Math.round(now - bootAt);
    }
    if (!touring && state && domain && !state.ascended) {
      const input = inputFromKeys(dt);
      V.step(state, input, dt);
      if (state.ascended) say(domain.name + " opens. The next vista is waiting.");
    }
    syncWorld();
    placeCamera();
    syncAudio();
    renderer.render(scene, camera);
    publish();
    requestAnimationFrame(frame);
  }

  function nextFrame() {
    return new Promise(function (resolve) {
      requestAnimationFrame(resolve);
    });
  }

  async function playVisible(id) {
    mount(id);
    window.__vistas.pose = id + ":approach";
    publish();
    for (let i = 0; i < 36; i += 1) await nextFrame();
    const started = performance.now();
    while (state && !state.ascended && !state.fallen && state.time < 900 && performance.now() - started < 22000) {
      V.drive(state, 1.35);
      await nextFrame();
    }
    report.domains[id] = {
      ascended: !!state.ascended,
      fallen: !!state.fallen,
      found: state.found.length,
      time: Math.round(state.time),
      x: Math.round(state.x),
      y: Math.round(state.y),
    };
    window.__vistas.pose = id + ":vista";
    publish();
    for (let i = 0; i < 48; i += 1) await nextFrame();
  }

  async function runTour() {
    const order = only ? [only] : V.order();
    for (let i = 0; i < order.length; i += 1) {
      await playVisible(order[i]);
    }
    report.tourDone = true;
    window.__vistas.tourDone = true;
    window.__vistas.pose = "done";
    publish();
  }

  async function boot() {
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace || renderer.outputColorSpace;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 4000);
    scene.add(new THREE.HemisphereLight(0xf2efe6, 0x2a241c, 0.55));
    const sun = new THREE.DirectionalLight(0xfff5e4, 1.15);
    sun.position.set(-40, 80, 30);
    scene.add(sun);
    player = new THREE.Group();
    wisp = add(player, new THREE.SphereGeometry(0.55, 16, 12), 0xf0c48a, { emissive: 0xf0c48a, emissiveIntensity: 0.8 });
    shell = add(player, new THREE.SphereGeometry(0.95, 16, 12), 0xfff6e4, { transparent: true, opacity: 0.2, emissive: 0xfff1cc, emissiveIntensity: 0.5 });
    wispLight = new THREE.PointLight(0xf0b56a, 1.2, 48);
    player.add(wispLight);
    scene.add(player);
    weenieLight = new THREE.PointLight(0xffe1a8, 2, 160);
    scene.add(weenieLight);
    window.addEventListener("resize", function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    mount(only || "cross");
    ensureAudio();
    publish();
    requestAnimationFrame(frame);
    if (touring) runTour();
  }

  boot().catch(function (err) {
    report.errors.push(String(err && err.stack || err));
    window.__vistas = { ready: false, report: report, errors: report.errors };
  });
})();
