import {
  LEAGUES,
  adjacencyEdges,
  factionArt,
  feedFetchedAt,
  leagueUrl,
  parseFeed,
  recentCaptures,
  relativeTime,
  scoreboard,
} from "./gazetteer/src/castles.js";

const ART = "gazetteer/assets/war-map";
const REFRESH_MS = 5 * 60 * 1000;
const SVG = "http://www.w3.org/2000/svg";

const leaguesEl = document.querySelector("#leagues");
const stampEl = document.querySelector("#stamp");
const atlas = document.querySelector("#atlas");
const scoreEl = document.querySelector("#score");
const feedEl = document.querySelector("#feed");
const detailEl = document.querySelector("#detail");

let chart = [];
let leagueId = LEAGUES[0].id;
let source = "saved chart";
let fetchedAt = "";
let pinned = null;
let hover = null;

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svg(name, attrs) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function currentLeague() {
  return chart.find((league) => league.id === leagueId) || chart[0] || null;
}

function castleByIndex(index) {
  const league = currentLeague();
  if (!league) return null;
  return league.castles.find((castle) => castle.index === index) || null;
}

function shownCastle() {
  return castleByIndex(hover ?? pinned);
}

async function loadLive() {
  const settled = await Promise.all(
    LEAGUES.map(async (league) => {
      try {
        const response = await fetch(leagueUrl(league.name), { cache: "no-store" });
        if (!response.ok) return null;
        return { name: league.name, label: league.label, id: league.id, payload: await response.json() };
      } catch {
        return null;
      }
    }),
  );
  const leagues = settled.filter(Boolean);
  if (!leagues.length) throw new Error("live feed blocked");
  return { fetchedAt: new Date().toISOString(), leagues };
}

async function loadSnapshot() {
  const response = await fetch(`${ART}/snapshot.json`, { cache: "no-store" });
  if (!response.ok) throw new Error("saved chart missing");
  return response.json();
}

function stamp() {
  const when = fetchedAt ? relativeTime(fetchedAt) : "unknown";
  stampEl.textContent = `Last updated ${when} · ${source}`;
}

async function refresh() {
  try {
    const live = await loadLive();
    adopt(parseFeed(live), "live feed", feedFetchedAt(live));
  } catch {
    try {
      const saved = await loadSnapshot();
      adopt(parseFeed(saved), "saved chart", feedFetchedAt(saved));
    } catch {
      source = "unavailable";
      fetchedAt = "";
      stampEl.textContent = "Last updated unknown · the castle feed did not load";
    }
  }
}

function adopt(leagues, nextSource, nextFetchedAt) {
  source = nextSource;
  fetchedAt = nextFetchedAt || "";
  chart = leagues.map((league) => {
    const known = LEAGUES.find((item) => item.name === league.name);
    return { ...league, id: known ? known.id : league.name };
  });
  if (!chart.some((league) => league.id === leagueId) && chart[0]) leagueId = chart[0].id;
  render();
}

function render() {
  const league = currentLeague();
  leaguesEl.replaceChildren(
    ...chart.map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.setAttribute("aria-pressed", item.id === leagueId ? "true" : "false");
      button.addEventListener("click", () => {
        leagueId = item.id;
        pinned = null;
        hover = null;
        render();
      });
      return button;
    }),
  );
  if (!league) return;
  stamp();
  drawMap(league.castles);
  drawScore(league.castles);
  drawFeed(league.castles);
  drawDetail(shownCastle());
}

function bounds(castles) {
  const xs = castles.map((castle) => castle.blockX);
  const ys = castles.map((castle) => castle.blockY);
  const minX = Math.min(...xs) - 1.4;
  const maxX = Math.max(...xs) + 1.4;
  const minY = Math.min(...ys) - 1.4;
  const maxY = Math.max(...ys) + 1.4;
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const width = 1000;
  const height = Math.max(560, Math.round(1000 * (spanY / spanX)));
  return {
    width,
    height,
    x: (value) => ((value - minX) / spanX) * width,
    y: (value) => ((maxY - value) / spanY) * height,
  };
}

function drawMap(castles) {
  atlas.replaceChildren();
  if (!castles.length) return;
  const box = bounds(castles);
  atlas.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  const byIndex = new Map(castles.map((castle) => [castle.index, castle]));
  const links = svg("g", { stroke: "#c5a059", "stroke-opacity": "0.45", fill: "none" });
  for (const [low, high] of adjacencyEdges(castles)) {
    const a = byIndex.get(low);
    const b = byIndex.get(high);
    links.append(
      svg("line", {
        x1: box.x(a.blockX),
        y1: box.y(a.blockY),
        x2: box.x(b.blockX),
        y2: box.y(b.blockY),
        "stroke-width": "1.4",
      }),
    );
  }
  atlas.append(links);
  for (const castle of castles) {
    const art = factionArt(castle.faction);
    const x = box.x(castle.blockX);
    const y = box.y(castle.blockY);
    const radius = 8 + castle.strength * 12;
    const group = svg("g", {
      class: "node",
      role: "button",
      tabindex: "0",
      "data-index": castle.index,
      "data-active": pinned === castle.index ? "true" : "false",
    });
    const title = document.createElementNS(SVG, "title");
    title.textContent = `${castle.faction} castle ${castle.index}`;
    group.append(title);
    if (castle.strength >= 0.75) {
      group.append(
        svg("circle", {
          class: "glow",
          cx: x,
          cy: y,
          r: radius + 8,
          fill: art.color,
          opacity: "0.28",
        }),
      );
    }
    group.append(svg("circle", { cx: x, cy: y, r: radius, fill: art.color, "fill-opacity": "0.88" }));
    group.append(
      svg("image", {
        class: "keep",
        href: `${ART}/castle-icon.svg`,
        x: x - radius * 0.7,
        y: y - radius * 0.7,
        width: radius * 1.4,
        height: radius * 1.4,
      }),
    );
    group.append(svg("circle", { class: "ring", cx: x, cy: y, r: radius + 4 }));
    if (castle.underAttack) {
      group.append(svg("circle", { class: "attack", cx: x, cy: y, r: radius + 7 }));
    }
    if (castle.bloodMoon) {
      group.append(
        svg("circle", {
          class: "moon",
          cx: x + radius * 0.7,
          cy: y - radius * 0.75,
          r: 4.5,
        }),
      );
    }
    group.addEventListener("click", () => pin(castle.index));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        pin(castle.index);
      }
    });
    group.addEventListener("pointerenter", () => {
      hover = castle.index;
      drawDetail(castle);
    });
    group.addEventListener("pointerleave", () => {
      hover = null;
      drawDetail(shownCastle());
    });
    atlas.append(group);
  }
}

function pin(index) {
  pinned = index;
  hover = null;
  for (const node of atlas.querySelectorAll(".node")) {
    node.setAttribute("data-active", node.getAttribute("data-index") === String(index) ? "true" : "false");
  }
  drawDetail(castleByIndex(index));
}

function drawScore(castles) {
  const rows = scoreboard(castles);
  const peak = Math.max(...rows.map((row) => row.castles), 1);
  scoreEl.replaceChildren(
    ...rows.map((row) => {
      const art = factionArt(row.faction);
      const article = document.createElement("article");
      const emblem = art.slot
        ? `<img src="${ART}/${art.slot}.svg" alt="" width="256" height="256">`
        : `<span class="swatch" style="background:${art.color}"></span>`;
      article.innerHTML = `
        ${emblem}
        <div>
          <strong>${esc(row.faction)}</strong>
          <span>${row.castles} castles · strength ${row.strength.toFixed(1)}</span>
          <div class="bar"><i style="width:${(row.castles / peak) * 100}%;background:${art.color}"></i></div>
        </div>`;
      return article;
    }),
  );
}

function drawFeed(castles) {
  feedEl.replaceChildren(
    ...recentCaptures(castles, 6).map((castle) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `${esc(castle.faction)} ${esc(castle.index)}<small>${esc(relativeTime(castle.captured))} · ${esc(castle.account || "unknown account")}</small>`;
      button.addEventListener("click", () => pin(castle.index));
      item.append(button);
      return item;
    }),
  );
}

function drawDetail(castle) {
  if (!castle) {
    detailEl.innerHTML = `<p class="quiet">Choose a castle. Hover for a glance, click to keep it.</p>`;
    return;
  }
  const art = factionArt(castle.faction);
  const commanders = castle.commanderNames.length
    ? castle.commanderNames.map(esc).join(", ")
    : String(castle.commanders);
  const neighbors = castle.adjacent
    .map((index) => {
      const other = castleByIndex(index);
      return other
        ? `<button type="button" data-neighbor="${index}">${esc(index)}</button>`
        : `<span>${esc(index)}</span>`;
    })
    .join("");
  const marks = [
    castle.bloodMoon ? `<span class="moon">Blood moon</span>` : "",
    castle.underAttack ? `<span class="attack">Under attack</span>` : "",
  ].join("");
  detailEl.innerHTML = `
    <p><strong style="color:${art.color}">${esc(castle.faction)}</strong> castle ${esc(castle.index)}</p>
    <p class="quiet">${esc(castle.castleType)} · block ${esc(castle.blockX)}, ${esc(castle.blockY)}</p>
    <p>Held by ${esc(castle.account || "an unnamed account")}</p>
    <p>Taken <time datetime="${esc(castle.captured)}">${esc(relativeTime(castle.captured))}</time></p>
    <p>Strength ${Math.round(castle.strength * 100)}% · commanders ${commanders}</p>
    <div class="neighbors">${neighbors || `<span class="quiet">No neighbors in this chart</span>`}</div>
    <div class="marks">${marks}</div>`;
  for (const button of detailEl.querySelectorAll("[data-neighbor]")) {
    button.addEventListener("click", () => pin(Number(button.dataset.neighbor)));
  }
}

document.querySelector("#refresh").addEventListener("click", () => {
  stampEl.textContent = "Checking the castle feed…";
  refresh();
});

refresh();
setInterval(refresh, REFRESH_MS);
setInterval(() => {
  const league = currentLeague();
  if (league) {
    stamp();
    drawFeed(league.castles);
    drawDetail(shownCastle());
  }
}, 60 * 1000);
