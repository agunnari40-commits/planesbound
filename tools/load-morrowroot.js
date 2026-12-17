"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data/morrowroot");

const TABLES = [
  "game_modes",
  "minigames",
  "race_courses",
  "board_dale",
  "board_wheel",
  "ten_towns",
  "seasons",
  "endings",
  "clock_stages",
  "realms",
  "structures",
  "cards",
  "items",
  "creatures",
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function installData() {
  const cache = Object.create(null);
  for (const id of TABLES) {
    cache[id] = readJson(path.join(DATA, `${id}.json`));
  }
  const strings = readJson(path.join(DATA, "strings/en.json"));
  const api = {
    loadAll: async () => cache,
    isReady: () => true,
    table: (id) => cache[id] || null,
    items: (id) => (cache[id] && cache[id].items ? cache[id].items.slice() : []),
    byId(tableId, rowId) {
      const rows = (cache[tableId] && cache[tableId].items) || [];
      return rows.find((r) => r.id === rowId) || null;
    },
    str(key, fallback) {
      if (key === "ten_hearths") return strings.ten_towns || "Ten Towns";
      if (strings[key] != null) return strings[key];
      return fallback != null ? fallback : key;
    },
    modes: () => cache.game_modes,
    TABLES: TABLES.slice(),
  };
  global.PlanesboundMorrowrootData = api;
  global.window = global;
  return api;
}

function loadCore() {
  installData();
  require(path.join(ROOT, "calendar-board.js"));
  const resolved = require.resolve(path.join(ROOT, "morrowroot-core.js"));
  delete require.cache[resolved];
  const core = require(resolved);
  if (!core || typeof core.step !== "function") {
    throw new Error("Morrowroot core did not load");
  }
  return core;
}

module.exports = { installData, loadCore, ROOT, TABLES };
