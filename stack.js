import * as THREE from "three";

const Model = globalThis.PlanesboundWaferStack;
const UI = Model.UI;
const WAFERS = Model.WAFERS;

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const VIOLET_ACCENT = 0x3c3158;

const dom = {
  canvas: document.getElementById("stackCanvas"),
  cssStack: document.getElementById("cssStack"),
  eyebrow: document.getElementById("eyebrow"),
  title: document.getElementById("title"),
  help: document.getElementById("help"),
  peelText: document.getElementById("peelText"),
  peel: document.getElementById("peel"),
  atlasLink: document.getElementById("atlasLink"),
  chaosSlot: document.getElementById("chaosSlot"),
  legend: document.getElementById("legend"),
  blitsName: document.getElementById("blitsName"),
  blitsLine: document.getElementById("blitsLine"),
  sheet: document.getElementById("sheet"),
  tabLayer: document.getElementById("tabLayer"),
  tabGuild: document.getElementById("tabGuild"),
  panel: document.getElementById("panel"),
  guild: document.getElementById("guild"),
};

const state = { yaw: 0.66, separation: 0.36, selected: 0 };
let progress = loadProgress();
let viewedPage = progress.page;
let viewedForm = progress.wisp;
let viewedTruth = progress.truth;
let statusMessage = "";

let renderer = null;
let scene = null;
let camera = null;
let stackGroup = null;
let lantern = null;
let starPoints = null;
const pivots = [];
const pickables = [];
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const lanternTarget = new THREE.Vector3();
const towardCamera = new THREE.Vector3();
const stackInverse = new THREE.Matrix4();
const displayed = { yaw: state.yaw, separation: state.separation, lift: WAFERS.map(() => 0), push: WAFERS.map(() => 0) };

function loadProgress() {
  try {
    return Model.hydrate(JSON.parse(localStorage.getItem(Model.STORAGE_KEY) || "null"));
  } catch (err) {
    return Model.createProgress();
  }
}

function persist() {
  try {
    localStorage.setItem(Model.STORAGE_KEY, Model.serialize(progress));
  } catch (err) {
    /* private mode keeps the session in memory */
  }
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function waferAt(index) {
  return WAFERS[index];
}

function selectedWafer() {
  return waferAt(state.selected);
}

function actionOpen(waferId) {
  const open = Model.openIndex(progress);
  return open !== null && WAFERS[open].id === waferId;
}

function setSeparation(value, fromSlider) {
  state.separation = Math.min(1, Math.max(0, value));
  if (!fromSlider) dom.peel.value = String(Math.round(state.separation * 100));
}

function paintChrome() {
  document.title = UI.eyebrow + " · " + UI.title;
  dom.eyebrow.textContent = UI.eyebrow;
  dom.title.textContent = UI.title;
  dom.help.textContent = UI.help;
  dom.peelText.textContent = UI.peel;
  dom.atlasLink.textContent = UI.back;
  dom.tabLayer.textContent = UI.layerTab;
  dom.tabGuild.textContent = UI.guildTab;
  dom.blitsName.textContent = UI.blitsName;
  dom.chaosSlot.innerHTML = Model.chaosStarSvg();
  dom.peel.value = String(Math.round(state.separation * 100));
  buildCssStack();
}

function buildCssStack() {
  dom.cssStack.replaceChildren();
  WAFERS.forEach((wafer) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "css-wafer";
    button.dataset.wafer = wafer.id;
    button.style.setProperty("--wafer", wafer.glass);
    button.setAttribute("aria-label", wafer.title);
    dom.cssStack.append(button);
  });
}

function paragraphsHtml(paragraphs) {
  return paragraphs.map((paragraph) => "<p>" + esc(paragraph.text) + "</p>").join("");
}

function choiceButton(waferId, type, id, label, chosen) {
  const open = actionOpen(waferId);
  return (
    '<button type="button" class="choice" data-action="' +
    esc(type) +
    '" data-wafer="' +
    esc(waferId) +
    '" data-value="' +
    esc(id) +
    '" data-chosen="' +
    (chosen ? "true" : "false") +
    '"' +
    (open ? "" : " disabled") +
    ">" +
    esc(label) +
    "</button>"
  );
}

function renderGazetteer(wafer) {
  const choices = wafer.bearings
    .map((bearing) => choiceButton(wafer.id, "bearing", bearing.id, bearing.label, false))
    .join("");
  return (
    '<img class="face" src="art/maps/campaign-map.jpeg" alt="The Wheel, face of the gazetteer wafer" />' +
    "<h3 class=\"kicker\">" +
    esc(UI.beyondHeading) +
    "</h3>" +
    '<div class="choices">' +
    choices +
    "</div>" +
    '<p><a class="atlas-link" href="index.html">' +
    esc(UI.atlasCta) +
    "</a> " +
    esc(UI.atlasNote) +
    "</p>"
  );
}

function renderWhite(wafer) {
  return (
    '<div class="choices"><button type="button" class="choice" data-action="arrive" data-wafer="' +
    esc(wafer.id) +
    '"' +
    (actionOpen(wafer.id) ? "" : " disabled") +
    ">" +
    esc(UI.arrive) +
    "</button></div>"
  );
}

function renderWisp(wafer) {
  const choices = wafer.forms
    .map((form) => choiceButton(wafer.id, "shape", form.id, form.label, viewedForm === form.id))
    .join("");
  const chosen = wafer.forms.find((form) => form.id === viewedForm);
  return '<div class="choices">' + choices + "</div>" + (chosen ? "<p>" + esc(chosen.line) + "</p>" : "");
}

function renderCodex(wafer) {
  const choices = wafer.pages
    .map((page) => choiceButton(wafer.id, "page", page.id, page.title, viewedPage === page.id))
    .join("");
  const openPage = wafer.pages.find((page) => page.id === viewedPage);
  const card = openPage
    ? '<article class="page-card"><h3>' + esc(openPage.title) + "</h3><p>" + esc(openPage.text) + "</p></article>"
    : "";
  return '<div class="choices">' + choices + "</div>" + card;
}

function renderNarrative(wafer) {
  const beat = wafer.beats[progress.beat];
  const body = beat.paragraphs.map((text) => "<p>" + esc(text) + "</p>").join("");
  const atStart = progress.beat <= 0;
  const atEnd = progress.beat >= wafer.beats.length - 1;
  const keep = Model.narrativeKeepReady(progress)
    ? '<button type="button" class="choice" data-action="read" data-wafer="narrative" data-value="lighthouse">' +
      esc(UI.keepBearing) +
      "</button>"
    : "";
  return (
    "<h3>" +
    esc(beat.title) +
    "</h3>" +
    body +
    '<div class="choices">' +
    '<button type="button" class="step" data-beat="' +
    (progress.beat - 1) +
    '"' +
    (atStart ? " disabled" : "") +
    ">" +
    esc(UI.prev) +
    "</button>" +
    '<button type="button" class="step" data-beat="' +
    (progress.beat + 1) +
    '"' +
    (atEnd ? " disabled" : "") +
    ">" +
    esc(UI.next) +
    "</button>" +
    keep +
    "</div>"
  );
}

function renderCore(wafer) {
  const choices = wafer.truths
    .map((truth) => choiceButton(wafer.id, "truth", truth.id, truth.label, viewedTruth === truth.id || progress.truth === truth.id))
    .join("");
  return '<div class="choices">' + choices + "</div>";
}

const panelExtras = {
  gazetteer: renderGazetteer,
  white: renderWhite,
  wisp: renderWisp,
  codex: renderCodex,
  narrative: renderNarrative,
  core: renderCore,
};

function renderPanel() {
  const wafer = selectedWafer();
  const extra = panelExtras[wafer.id];
  if (!extra) throw new Error("No panel for " + wafer.id);
  const note = actionOpen(wafer.id) || progress.done.includes(wafer.id) ? "" : "<p class=\"note\">" + esc(UI.sealed) + "</p>";
  dom.panel.innerHTML =
    '<p class="kicker">Layer ' +
    wafer.order +
    " of " +
    WAFERS.length +
    "</p><h2>" +
    esc(wafer.title) +
    "</h2><p class=\"epithet\">" +
    esc(wafer.epithet) +
    "</p>" +
    (statusMessage ? '<p class="status">' + esc(statusMessage) + "</p>" : "") +
    paragraphsHtml(wafer.paragraphs) +
    note +
    extra(wafer);
}

function markFor(wafer, index) {
  if (progress.done.includes(wafer.id)) return UI.kept;
  if (Model.openIndex(progress) === index) return UI.open;
  return UI.sealedMark;
}

function renderGuild() {
  const items = WAFERS.map((wafer, index) => {
    const stateName = progress.done.includes(wafer.id)
      ? "kept"
      : Model.openIndex(progress) === index
        ? "open"
        : "sealed";
    return (
      '<li data-state="' +
      stateName +
      '"><span class="mark">' +
      esc(markFor(wafer, index)) +
      '</span><button type="button" data-wafer="' +
      esc(wafer.id) +
      '">' +
      wafer.order +
      ". " +
      esc(wafer.title) +
      "</button><p><strong>" +
      esc(wafer.quest.title) +
      ".</strong> " +
      esc(wafer.quest.detail) +
      "</p></li>"
    );
  }).join("");
  dom.guild.innerHTML =
    '<h2 id="guildTitle">' +
    esc(UI.guild) +
    "</h2><p>" +
    esc(UI.guildIntro) +
    '</p><p class="status">' +
    esc(statusMessage) +
    '</p><ol class="guild-list">' +
    items +
    "</ol>";
}

function renderLegend() {
  dom.legend.innerHTML = WAFERS.map((wafer) => {
    const current = wafer.id === selectedWafer().id ? "true" : "false";
    return (
      "<li><button type=\"button\" data-wafer=\"" +
      esc(wafer.id) +
      "\" aria-current=\"" +
      current +
      "\"><span>" +
      wafer.order +
      ". " +
      esc(wafer.title) +
      "</span><small>" +
      esc(wafer.quest.title) +
      "</small></button></li>"
    );
  }).join("");
  dom.cssStack.querySelectorAll(".css-wafer").forEach((button) => {
    button.dataset.selected = button.dataset.wafer === selectedWafer().id ? "true" : "false";
  });
}

function renderUi() {
  dom.blitsLine.textContent = selectedWafer().blits;
  const tab = dom.sheet.dataset.tab || "layer";
  dom.tabLayer.setAttribute("aria-selected", tab === "layer" ? "true" : "false");
  dom.tabGuild.setAttribute("aria-selected", tab === "guild" ? "true" : "false");
  renderPanel();
  renderGuild();
  renderLegend();
}

function select(id) {
  const index = Model.indexOf(id);
  if (index < 0) return;
  state.selected = index;
  renderUi();
}

function act(action) {
  if (action.type === "page") viewedPage = action.value;
  if (action.type === "shape") viewedForm = action.value;
  if (action.type === "truth") viewedTruth = action.value;
  const result = Model.applyAction(progress, action);
  progress = result.progress;
  if (result.completed && result.nextIndex !== null) {
    state.selected = result.nextIndex;
    setSeparation(state.separation + 0.16);
  }
  if (result.message) statusMessage = result.message;
  persist();
  renderUi();
}

function setBeatIndex(index) {
  progress = Model.setBeat(progress, index);
  persist();
  renderUi();
}

function bind() {
  dom.peel.addEventListener("input", () => {
    setSeparation(Number(dom.peel.value) / 100, true);
  });
  document.body.addEventListener("click", (event) => {
    const tab = event.target.closest("button[data-tab]");
    if (tab) {
      dom.sheet.dataset.tab = tab.dataset.tab;
      renderUi();
      return;
    }
    const beat = event.target.closest("[data-beat]");
    if (beat && !beat.disabled) {
      setBeatIndex(Number(beat.dataset.beat));
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action && !action.disabled) {
      act({
        type: action.dataset.action,
        wafer: action.dataset.wafer,
        value: action.dataset.value || "",
      });
      return;
    }
    const wafer = event.target.closest("[data-wafer]");
    if (wafer) select(wafer.dataset.wafer);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key >= "1" && event.key <= "6") select(WAFERS[Number(event.key) - 1].id);
  });
  window.addEventListener("resize", layout);
}

function showFallback() {
  document.body.classList.add("no-webgl");
  dom.cssStack.hidden = false;
  statusMessage = UI.webgl;
  renderUi();
}

function createDiscGeometry() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 1.9, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.46, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 64,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -0.18, 0);
  geometry.computeVertexNormals();
  return geometry;
}

function numberMaterial(order) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#0D1014";
  context.beginPath();
  context.arc(64, 64, 56, 0, Math.PI * 2);
  context.fill();
  context.lineWidth = 8;
  context.strokeStyle = "#B58A45";
  context.stroke();
  context.fillStyle = "#D9D0BE";
  context.font = "600 64px Georgia, serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(order), 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72, metalness: 0 });
}

function addPick(mesh, waferId, action, value) {
  mesh.userData.waferId = waferId;
  if (action) mesh.userData.action = action;
  if (value) mesh.userData.value = value;
  pickables.push(mesh);
}

function buildDiorama(wafer, group) {
  if (wafer.id === "white") {
    const quartz = new THREE.MeshStandardMaterial({ color: 0xf5f7f6, roughness: 0.95, metalness: 0 });
    const room = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.46, 0.78), quartz);
    room.position.y = 0.48;
    addPick(room, wafer.id, "arrive");
    group.add(room);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x14263b, roughness: 0.9, metalness: 0 })
    );
    door.position.set(0, 0.4, 0.38);
    addPick(door, wafer.id, "arrive");
    group.add(door);
  }
  if (wafer.id === "wisp") {
    wafer.forms.forEach((form, index) => {
      const mote = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.32, 8),
        new THREE.MeshStandardMaterial({ color: 0xe7872b, roughness: 0.78, metalness: 0 })
      );
      mote.position.set((index - 1) * 0.48, 0.42, 0.15);
      addPick(mote, wafer.id, "shape", form.id);
      group.add(mote);
    });
  }
  if (wafer.id === "codex") {
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xd6eaf4,
      roughness: 0.86,
      metalness: 0,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    wafer.pages.forEach((page, index) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.58), pageMat);
      mesh.position.set((index - 1) * 0.5, 0.58, 0.05);
      mesh.rotation.x = -0.55;
      mesh.rotation.y = (index - 1) * 0.28;
      addPick(mesh, wafer.id, "page", page.id);
      group.add(mesh);
    });
  }
  if (wafer.id === "narrative") {
    const bone = new THREE.MeshStandardMaterial({ color: 0xd9d0be, roughness: 0.84, metalness: 0 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xb58a45, roughness: 0.62, metalness: 0.08 });
    const tower = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.62, 8), bone);
    shaft.position.y = 0.52;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), brass);
    lamp.position.y = 0.88;
    tower.add(shaft, lamp);
    addPick(shaft, wafer.id);
    addPick(lamp, wafer.id);
    group.add(tower);
  }
  if (wafer.id === "core") {
    const bone = new THREE.MeshStandardMaterial({ color: 0xd9d0be, roughness: 0.88, metalness: 0 });
    wafer.truths.forEach((truth, index) => {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.2), bone);
      chip.position.set((index - 1) * 0.42, 0.28, 0.15);
      addPick(chip, wafer.id, "truth", truth.id);
      group.add(chip);
    });
  }
}

function buildWafer(index, gearGeometry, keyGeometry) {
  const wafer = WAFERS[index];
  const pivot = new THREE.Group();
  const group = new THREE.Group();
  group.rotation.y = index % 2 === 0 ? 0 : Math.PI / 12;
  const glass = new THREE.MeshStandardMaterial({
    color: wafer.glass,
    roughness: 0.72,
    metalness: 0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xb58a45,
    roughness: 0.64,
    metalness: 0.06,
  });
  const body = new THREE.Mesh(gearGeometry, glass);
  addPick(body, wafer.id);
  group.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.055, 10, 48), rimMat);
  rim.rotation.x = Math.PI / 2;
  addPick(rim, wafer.id);
  group.add(rim);
  for (let key = 0; key < 12; key += 1) {
    const angle = (key / 12) * Math.PI * 2;
    const up = key % 2 === 0;
    const accent = wafer.id === "core" && key === 11;
    const material = accent
      ? new THREE.MeshStandardMaterial({ color: VIOLET_ACCENT, roughness: 0.86, metalness: 0 })
      : glass;
    const tooth = new THREE.Mesh(keyGeometry, material);
    tooth.position.set(Math.cos(angle) * 1.9, up ? 0.2 : -0.2, Math.sin(angle) * 1.9);
    tooth.rotation.y = -angle;
    addPick(tooth, wafer.id);
    group.add(tooth);
  }
  const plate = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), numberMaterial(wafer.order));
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(-1.55, 0.2, 0);
  group.add(plate);
  if (wafer.id === "gazetteer") {
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xb58a45, roughness: 0.6, metalness: 0.05 });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 8), lampMat);
    lamp.position.set(1.55, 0.36, 0.2);
    addPick(lamp, wafer.id, "bearing", "lighthouse");
    group.add(lamp);
    const loader = new THREE.TextureLoader();
    loader.load("art/maps/campaign-map.jpeg", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(1.58, 48),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.55, depthWrite: false })
      );
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.2;
      addPick(face, wafer.id);
      group.add(face);
    });
  }
  buildDiorama(wafer, group);
  pivot.add(group);
  pivot.userData.glass = glass;
  stackGroup.add(pivot);
  pivots.push(pivot);
}

function layout() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const narrow = width < 800;
  camera.aspect = width / Math.max(height, 1);
  camera.fov = 34;
  if (narrow) {
    camera.position.set(4.1, 2.2, 18.4);
    camera.lookAt(0.1, -2.05, 0);
  } else {
    camera.position.set(1.15, 4.25, 12.5);
    camera.lookAt(1.45, 0.05, 0);
  }
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
}

function baseY(index, separation) {
  const spacing = 0.34 + separation * 0.92;
  const mid = (WAFERS.length - 1) / 2;
  return (mid - index) * spacing;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: true, alpha: false });
  } catch (err) {
    return false;
  }
  if (!renderer.getContext()) return false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.setClearColor(0x0d1014, 1);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1014);
  scene.fog = new THREE.Fog(0x0d1014, 16, 32);
  camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0x5a8fb5, 0x0d1014, 0.72));
  lantern = new THREE.PointLight(0xf6b84a, 8, 18, 2);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0xf6b84a,
      emissive: 0xf6b84a,
      emissiveIntensity: 0.85,
      roughness: 0.45,
    })
  );
  lantern.add(flame);
  scene.add(lantern);
  const positions = new Float32Array(90 * 3);
  for (let i = 0; i < 90; i += 1) {
    const radius = 9 + Math.random() * 8;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.55;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starPoints = new THREE.Points(
    stars,
    new THREE.PointsMaterial({ color: 0xa5cde3, size: 0.035, transparent: true, opacity: 0.75 })
  );
  scene.add(starPoints);
  stackGroup = new THREE.Group();
  scene.add(stackGroup);
  const gearGeometry = createDiscGeometry();
  const keyGeometry = new THREE.BoxGeometry(0.26, 0.38, 0.36);
  WAFERS.forEach((_, index) => buildWafer(index, gearGeometry, keyGeometry));
  layout();
  bindStage();
  return true;
}

let drag = null;
let pinchLast = null;

function bindStage() {
  const canvas = dom.canvas;
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("pointerdown", (event) => {
    if (pinchLast !== null) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id || pinchLast !== null) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    state.yaw -= dx * 0.005;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) pick(event);
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    setSeparation(state.separation + Math.sign(event.deltaY) * 0.045);
  }, { passive: false });
  canvas.addEventListener("touchstart", (event) => {
    if (event.touches.length === 2) pinchLast = touchSpan(event.touches);
  }, { passive: true });
  canvas.addEventListener("touchmove", (event) => {
    if (event.touches.length === 2 && pinchLast !== null) {
      event.preventDefault();
      const span = touchSpan(event.touches);
      setSeparation(state.separation + (span - pinchLast) / 260);
      pinchLast = span;
      if (drag) drag.moved = true;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", () => {
    pinchLast = null;
  }, { passive: true });
}

function touchSpan(touches) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
}

function pick(event) {
  const rect = dom.canvas.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  if (!hits.length) return;
  const hit = hits[0].object;
  const waferId = hit.userData.waferId;
  if (!waferId) return;
  select(waferId);
  if (hit.userData.action) {
    act({ type: hit.userData.action, wafer: waferId, value: hit.userData.value || "" });
  }
}

function frame(time) {
  requestAnimationFrame(frame);
  const ease = reduced ? 1 : 0.12;
  displayed.yaw += (state.yaw - displayed.yaw) * ease;
  displayed.separation += (state.separation - displayed.separation) * ease;
  stackGroup.rotation.y = displayed.yaw;
  stackGroup.updateMatrixWorld(true);
  stackInverse.copy(stackGroup.matrixWorld).invert();
  towardCamera.set(camera.position.x, 0, camera.position.z).normalize().transformDirection(stackInverse);
  pivots.forEach((pivot, index) => {
    const liftTarget = state.selected === index ? 0.16 : 0;
    const pushTarget = state.selected === index ? 0.2 : 0;
    displayed.lift[index] += (liftTarget - displayed.lift[index]) * ease;
    displayed.push[index] += (pushTarget - displayed.push[index]) * ease;
    pivot.position.y = baseY(index, displayed.separation) + displayed.lift[index];
    pivot.position.x = towardCamera.x * displayed.push[index];
    pivot.position.z = towardCamera.z * displayed.push[index];
    pivot.userData.glass.opacity = state.selected === index ? 0.55 : 0.32;
  });
  if (pivots[state.selected]) {
    pivots[state.selected].getWorldPosition(lanternTarget);
    lanternTarget.x += 1.25;
    lanternTarget.y += 0.55 + (reduced ? 0 : Math.sin(time * 0.002) * 0.07);
    lantern.position.lerp(lanternTarget, ease);
  }
  if (starPoints && !reduced) starPoints.rotation.y = time * 0.00003;
  renderer.render(scene, camera);
}

if (window.innerWidth < 800) state.separation = 0.52;
paintChrome();
bind();
renderUi();
let started = false;
try {
  started = initThree();
} catch (err) {
  started = false;
}
if (started) requestAnimationFrame(frame);
else showFallback();
