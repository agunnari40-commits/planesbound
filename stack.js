import * as THREE from "three";

const Model = globalThis.PlanesboundWaferStack;
const UI = Model.UI;
const WAFERS = Model.WAFERS;

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const softwareGl = detectSoftwareGl();
const LATHE_SEGMENTS = softwareGl ? 40 : 80;
const LIP_RADIAL = softwareGl ? 10 : 20;
const LIP_TUBULAR = softwareGl ? 48 : 96;
const FROST_RADIAL = softwareGl ? 8 : 12;
const FROST_TUBULAR = softwareGl ? 40 : 80;
const KEY_SEGMENTS = softwareGl ? 12 : 24;
const KEY_RINGS = softwareGl ? 8 : 16;
const SOCKET_RADIAL = softwareGl ? 6 : 10;
const SOCKET_TUBULAR = softwareGl ? 16 : 28;
const DISC = 3.6;
const DISC_R = DISC / 2;
const BODY_T = 0.04 * DISC;
const LIP_H = 0.05 * DISC;
const LIP_W = 0.035 * DISC;
const FACE_TOP = BODY_T / 2;
const RELIEF = BODY_T * 0.25;
const TONGUE_R = DISC_R - LIP_W - 0.28;
const TONGUE_DROP = 0.042 * DISC;
const TONGUE_REACH = BODY_T / 2 + TONGUE_DROP;
const GROOVE_FLOOR = FACE_TOP - 0.055;
const CLOSED_PITCH = LIP_H + 0.025 * DISC;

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
  blitsDate: document.getElementById("blitsDate"),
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
  const Cal = globalThis.PlanesboundBlitzCalendar;
  if (Cal && dom.blitsDate) {
    dom.blitsDate.textContent = `${UI.blitsReckoning}: ${Cal.formatGameDate(Cal.toGameDate(new Date()))}`;
  }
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

function grooveDip(radius) {
  const delta = Math.abs(radius - TONGUE_R);
  if (delta > 0.16) return 0;
  const along = 1 - delta / 0.16;
  return 0.055 * along * along;
}

function faceHeight(kind, radius) {
  let y = FACE_TOP - grooveDip(radius);
  if (kind === "gazetteer" && radius > 0.32 && radius < TONGUE_R - 0.18) {
    y -= RELIEF * (0.45 + 0.55 * Math.sin(radius * 14));
  }
  if (kind === "core" && radius < 0.36) {
    y += RELIEF * Math.cos((radius / 0.36) * Math.PI * 0.5);
  }
  return y;
}

function discProfile(kind) {
  const points = [];
  const innerLip = DISC_R - LIP_W;
  const steps = 32;
  for (let i = 0; i <= steps; i += 1) {
    const radius = (innerLip * i) / steps;
    points.push(new THREE.Vector2(Math.max(radius, 0.001), faceHeight(kind, radius)));
  }
  const bot = -BODY_T / 2;
  points.push(new THREE.Vector2(innerLip + LIP_W * 0.28, LIP_H * 0.28));
  points.push(new THREE.Vector2(innerLip + LIP_W * 0.62, 0));
  points.push(new THREE.Vector2(innerLip + LIP_W * 0.28, -LIP_H * 0.28));
  points.push(new THREE.Vector2(innerLip, bot));
  const drop = TONGUE_DROP;
  points.push(new THREE.Vector2(TONGUE_R + 0.16, bot));
  points.push(new THREE.Vector2(TONGUE_R + 0.09, bot - drop * 0.55));
  points.push(new THREE.Vector2(TONGUE_R, bot - drop));
  points.push(new THREE.Vector2(TONGUE_R - 0.09, bot - drop * 0.55));
  points.push(new THREE.Vector2(TONGUE_R - 0.16, bot));
  points.push(new THREE.Vector2(0.001, bot));
  // This profile walks the outside clockwise, so LatheGeometry faces point inward.
  // Hardware glass uses DoubleSide. Software ice uses FrontSide, so reverse the
  // software profile and keep the outer faces, grooves, and ray hits.
  if (softwareGl) points.reverse();
  return points;
}

function detectSoftwareGl() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl") || probe.getContext("experimental-webgl");
    if (!gl) return false;
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const label = String(
      (dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || ""
    );
    return /swiftshader|llvmpipe|softpipe|software/i.test(label);
  } catch (err) {
    return false;
  }
}

let iceMaterial = null;
let frostMaterial = null;
let quartzMaterial = null;

function makeIceMaterial() {
  if (iceMaterial) return iceMaterial;
  if (softwareGl) {
    iceMaterial = new THREE.MeshStandardMaterial({
      color: 0xc5e4f4,
      roughness: 0.2,
      metalness: 0.02,
      transparent: true,
      opacity: 0.58,
      side: THREE.FrontSide,
      depthWrite: false,
    });
    return iceMaterial;
  }
  iceMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc5e4f4,
    roughness: 0.2,
    metalness: 0,
    ior: 1.31,
    transmission: 0.88,
    thickness: 0.08,
    attenuationColor: new THREE.Color(0xa5cde3),
    attenuationDistance: 1.8,
    transparent: true,
    opacity: 1,
    side: THREE.DoubleSide,
  });
  return iceMaterial;
}

function makeFrostMaterial() {
  if (frostMaterial) return frostMaterial;
  if (softwareGl) {
    frostMaterial = new THREE.MeshStandardMaterial({
      color: 0x5a8fb5,
      roughness: 0.28,
      metalness: 0,
      transparent: true,
      opacity: 0.72,
    });
    return frostMaterial;
  }
  frostMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x5a8fb5,
    roughness: 0.28,
    metalness: 0,
    ior: 1.31,
    transmission: 0.7,
    thickness: 0.06,
    transparent: true,
  });
  return frostMaterial;
}

function makeQuartzMaterial() {
  if (quartzMaterial) return quartzMaterial;
  if (softwareGl) {
    quartzMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f7f6,
      roughness: 0.42,
      metalness: 0,
    });
    return quartzMaterial;
  }
  quartzMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf5f7f6,
    roughness: 0.42,
    metalness: 0,
    ior: 1.31,
    transmission: 0.04,
    thickness: 0.02,
  });
  return quartzMaterial;
}

function makeBrassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xb58a45,
    roughness: 0.4,
    metalness: 1,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
}

class SpiralArc extends THREE.Curve {
  constructor(turns, phase) {
    super();
    this.turns = turns;
    this.phase = phase;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const angle = this.phase + t * this.turns * Math.PI * 2;
    const radius = 0.2 + t * 1.05;
    return target.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
}

class TrailCurl extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const angle = 0.4 + t * Math.PI * 1.05;
    const radius = 0.28 + t * 0.55;
    return target.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius * 0.72);
  }
}

class StoryPath extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const angle = -0.5 + t * 1.7;
    const radius = 0.28 + t * 0.95;
    return target.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
}

function addPick(mesh, waferId, action, value) {
  mesh.userData.waferId = waferId;
  if (action) mesh.userData.action = action;
  if (value) mesh.userData.value = value;
  pickables.push(mesh);
}

function addFaceRelief(wafer, group, ice) {
  const y = FACE_TOP + 0.004;
  if (wafer.id === "white") {
    const quartz = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.74, 0.016, 80),
      makeQuartzMaterial()
    );
    quartz.position.y = y;
    group.add(quartz);
  }
  if (wafer.id === "wisp") {
    const drop = new THREE.Shape();
    drop.moveTo(0, 0.34);
    drop.quadraticCurveTo(0.18, 0.08, 0, -0.2);
    drop.quadraticCurveTo(-0.18, 0.08, 0, 0.34);
    const tear = new THREE.Mesh(
      new THREE.ExtrudeGeometry(drop, {
        depth: RELIEF,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 16,
      }),
      ice
    );
    tear.rotation.x = -Math.PI / 2;
    tear.position.y = y;
    group.add(tear);
    const curl = new THREE.Mesh(new THREE.TubeGeometry(new TrailCurl(), 48, 0.02, 8, false), ice);
    curl.position.y = y;
    group.add(curl);
  }
  if (wafer.id === "codex") {
    [0.55, 0.72, 0.48].forEach((turns, index) => {
      const arc = new THREE.Mesh(
        new THREE.TubeGeometry(new SpiralArc(turns, index * 2.1), 56, 0.018, 8, false),
        ice
      );
      arc.position.y = y;
      group.add(arc);
    });
  }
  if (wafer.id === "narrative") {
    const path = new StoryPath();
    const groove = new THREE.Mesh(new THREE.TubeGeometry(path, 48, 0.02, 8, false), ice);
    groove.position.y = y;
    group.add(groove);
    const end = path.getPoint(1);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.04, 0.09, 20), ice);
    lamp.position.set(end.x, y + 0.04, end.z);
    group.add(lamp);
  }
}

function buildWafer(index, brass) {
  const wafer = WAFERS[index];
  const pivot = new THREE.Group();
  const group = new THREE.Group();
  group.rotation.y = index % 2 === 0 ? 0 : Math.PI / 4;
  const ice = makeIceMaterial();
  const body = new THREE.Mesh(new THREE.LatheGeometry(discProfile(wafer.id), LATHE_SEGMENTS), ice);
  addPick(body, wafer.id);
  group.add(body);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(DISC_R - LIP_W / 2, LIP_W / 2, LIP_RADIAL, LIP_TUBULAR), brass);
  lip.rotation.x = Math.PI / 2;
  lip.scale.z = LIP_H / LIP_W;
  addPick(lip, wafer.id);
  group.add(lip);
  const frost = new THREE.Mesh(
    new THREE.TorusGeometry(DISC_R - LIP_W - 0.015, 0.018, FROST_RADIAL, FROST_TUBULAR),
    makeFrostMaterial()
  );
  frost.rotation.x = Math.PI / 2;
  group.add(frost);
  const keyGeo = new THREE.SphereGeometry(0.075, KEY_SEGMENTS, KEY_RINGS);
  const socketGeo = new THREE.TorusGeometry(0.085, 0.016, SOCKET_RADIAL, SOCKET_TUBULAR);
  const socketShift = index === 0 ? Math.PI / 4 : ((index - 1) % 2 === 0 ? 0 : Math.PI / 4) - (index % 2 === 0 ? 0 : Math.PI / 4);
  const tongueY = -BODY_T / 2 - TONGUE_DROP * 0.72;
  for (let key = 0; key < 4; key += 1) {
    const angle = (key / 4) * Math.PI * 2;
    const lug = new THREE.Mesh(keyGeo, ice);
    lug.scale.set(1.5, 0.5, 0.95);
    lug.position.set(Math.cos(angle) * TONGUE_R, tongueY, Math.sin(angle) * TONGUE_R);
    lug.rotation.y = -angle;
    group.add(lug);
    const socket = new THREE.Mesh(socketGeo, ice);
    const socketAngle = angle + socketShift;
    socket.position.set(Math.cos(socketAngle) * TONGUE_R, FACE_TOP - 0.04, Math.sin(socketAngle) * TONGUE_R);
    socket.rotation.x = Math.PI / 2;
    group.add(socket);
  }
  addFaceRelief(wafer, group, ice);
  pivot.add(group);
  pivot.userData.glass = ice;
  stackGroup.add(pivot);
  pivots.push(pivot);
}

function layout() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const narrow = width < 800;
  camera.aspect = width / Math.max(height, 1);
  const elev = 22 * (Math.PI / 180);
  const dist = narrow ? 15.2 : 11.4;
  const az = narrow ? 0.82 : 0.7;
  const lookX = narrow ? 0 : 0.9;
  const lookY = narrow ? -1.25 : 0.02;
  camera.fov = narrow ? 32 : 30;
  camera.position.set(
    lookX + Math.sin(az) * dist * Math.cos(elev),
    lookY + dist * Math.sin(elev),
    Math.cos(az) * dist * Math.cos(elev)
  );
  camera.lookAt(lookX, lookY, 0);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
}

function pitchFor(separation) {
  return CLOSED_PITCH + separation * 0.58;
}

function baseY(index, separation) {
  const mid = (WAFERS.length - 1) / 2;
  return (mid - index) * pitchFor(separation);
}

function selectionLift(index, separation) {
  if (state.selected !== index) return 0;
  if (index === 0) return 0.1;
  const seated = TONGUE_REACH + GROOVE_FLOOR + 0.012;
  return Math.max(0, Math.min(0.1, pitchFor(separation) - seated));
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: !softwareGl, alpha: false });
  } catch (err) {
    return false;
  }
  if (!renderer.getContext()) return false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  renderer.setClearColor(0x0d1014, 1);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1014);
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const keyLight = new THREE.DirectionalLight(0xd6eaf4, 1.8);
  keyLight.position.set(-7, 9, 5);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x5a8fb5, 0.55);
  fillLight.position.set(6, 2.5, -5);
  scene.add(fillLight);
  lantern = new THREE.PointLight(0xf6b84a, 2.2, 14, 2);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf6b84a,
      emissive: 0xf6b84a,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    })
  );
  const trail = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe7872b, roughness: 0.4, metalness: 0 })
  );
  trail.scale.set(0.65, 0.65, 1.9);
  trail.position.z = -0.14;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xf6b84a,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lantern.add(flame, trail, halo);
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
  const brass = makeBrassMaterial();
  WAFERS.forEach((_, index) => buildWafer(index, brass));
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
    const liftTarget = selectionLift(index, displayed.separation);
    const pushTarget = state.selected === index ? 0.06 : 0;
    displayed.lift[index] += (liftTarget - displayed.lift[index]) * ease;
    displayed.push[index] += (pushTarget - displayed.push[index]) * ease;
    pivot.position.y = baseY(index, displayed.separation) + displayed.lift[index];
    pivot.position.x = towardCamera.x * displayed.push[index];
    pivot.position.z = towardCamera.z * displayed.push[index];
  });
  if (pivots[state.selected]) {
    pivots[state.selected].getWorldPosition(lanternTarget);
    lanternTarget.x -= 2.15;
    lanternTarget.y += 0.35 + (reduced ? 0 : Math.sin(time * 0.002) * 0.07);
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
