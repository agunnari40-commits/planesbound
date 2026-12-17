/**
 * Conquerors of Wraeclast castle feed.
 * The public JSON is { data, meta } per league. A saved chart may wrap several leagues.
 */

export const LEAGUES = [
  { id: "trade", name: "Conquerors of Wraeclast", label: "Trade" },
  { id: "hc", name: "HC Conquerors of Wraeclast", label: "Hardcore" },
  { id: "ssf", name: "SSF Conquerors of Wraeclast", label: "SSF" },
  { id: "hc-ssf", name: "HC SSF Conquerors of Wraeclast", label: "HC SSF" },
];

export const FACTION_ART = {
  Ezomyte: { slot: "faction-1", color: "#8fb4c9" },
  Maraketh: { slot: "faction-2", color: "#d4b36a" },
  Karui: { slot: "faction-3", color: "#d4653a" },
};

export const FALLBACK_ART = { slot: "", color: "#9a8fb8" };

const CDN = "https://web.poecdn.com/api/endgame-castles/";

export function leagueUrl(name) {
  return CDN + encodeURIComponent(name);
}

export function factionArt(name) {
  return FACTION_ART[name] || FALLBACK_ART;
}

export function flagNames(flags) {
  if (!flags) return [];
  if (typeof flags === "string") return [flags];
  if (Array.isArray(flags)) return flags.map((item) => String(item));
  if (typeof flags === "object") {
    return Object.entries(flags)
      .filter(([, value]) => Boolean(value))
      .map(([key]) => key);
  }
  return [];
}

export function readFlags(flags) {
  const blob = flagNames(flags).join(" ");
  return {
    bloodMoon: /blood[\s_-]?moon/i.test(blob),
    underAttack: /under[\s_-]?attack|\battacked\b|\bsiege/i.test(blob),
  };
}

export function readCommanders(value) {
  if (Array.isArray(value)) {
    const names = value
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") return String(item.name || item.account || "");
        return "";
      })
      .filter(Boolean);
    return { count: value.length, names };
  }
  const count = Number(value);
  return { count: Number.isFinite(count) ? count : 0, names: [] };
}

export function parseCastle(raw) {
  const faction = raw && raw.faction ? String(raw.faction) : "Unknown";
  const commanders = readCommanders(raw && raw.commanders);
  const flags = readFlags(raw && raw.flags);
  const adjacent = Array.isArray(raw && raw.adjacent_castle_indices)
    ? raw.adjacent_castle_indices.map(Number).filter((index) => Number.isFinite(index))
    : [];
  const castleType = raw && (raw.castle_type || raw.type) ? String(raw.castle_type || raw.type) : faction;
  return {
    index: Number(raw && raw.index),
    blockX: Number(raw && raw.block_x),
    blockY: Number(raw && raw.block_y),
    captured: raw && raw.captured ? String(raw.captured) : "",
    faction,
    castleType,
    account: raw && raw.account ? String(raw.account) : "",
    strength: Number(raw && raw.relative_strength) || 0,
    commanders: commanders.count,
    commanderNames: commanders.names,
    adjacent,
    bloodMoon: flags.bloodMoon,
    underAttack: flags.underAttack,
  };
}

export function parseLeague(payload, name, label) {
  const body = payload && payload.payload ? payload.payload : payload;
  const rows = Array.isArray(body && body.data) ? body.data : Array.isArray(body) ? body : [];
  const leagueName = (payload && payload.name) || name || (body && body.name) || LEAGUES[0].name;
  const leagueLabel = (payload && payload.label) || label || (body && body.label) || leagueName;
  const updated = (body && body.meta && body.meta.last_update) || (payload && payload.updated) || "";
  return {
    name: String(leagueName),
    label: String(leagueLabel),
    updated: updated ? String(updated) : "",
    castles: rows.map(parseCastle).filter((castle) => Number.isFinite(castle.index)),
  };
}

export function feedFetchedAt(json) {
  if (json && typeof json.fetchedAt === "string" && json.fetchedAt) return json.fetchedAt;
  return "";
}

export function castleChartKey(snapshot) {
  const leagues = Array.isArray(snapshot && snapshot.leagues) ? snapshot.leagues : [];
  return JSON.stringify(
    leagues.map((league) => ({
      name: league && league.name,
      label: league && league.label,
      payload: league && league.payload,
    })),
  );
}

export function parseFeed(json) {
  if (!json || typeof json !== "object") return [];
  if (Array.isArray(json.leagues)) {
    return json.leagues.map((entry) => parseLeague(entry, entry && entry.name, entry && entry.label));
  }
  if (json.leagues && typeof json.leagues === "object") {
    return Object.entries(json.leagues).map(([name, payload]) =>
      parseLeague(payload, name, payload && payload.label),
    );
  }
  if (Array.isArray(json.data) || Array.isArray(json)) return [parseLeague(json)];
  return [];
}

export function scoreboard(castles) {
  const rows = new Map();
  for (const castle of castles || []) {
    const row = rows.get(castle.faction) || { faction: castle.faction, castles: 0, strength: 0 };
    row.castles += 1;
    row.strength += Number(castle.strength) || 0;
    rows.set(castle.faction, row);
  }
  return [...rows.values()].sort(
    (a, b) => b.castles - a.castles || b.strength - a.strength || a.faction.localeCompare(b.faction),
  );
}

export function recentCaptures(castles, limit = 8) {
  return [...(castles || [])]
    .filter((castle) => castle.captured)
    .sort((a, b) => String(b.captured).localeCompare(String(a.captured)))
    .slice(0, limit);
}

export function adjacencyEdges(castles) {
  const present = new Set((castles || []).map((castle) => castle.index));
  const seen = new Set();
  const edges = [];
  for (const castle of castles || []) {
    for (const other of castle.adjacent) {
      if (!present.has(other) || other === castle.index) continue;
      const low = Math.min(castle.index, other);
      const high = Math.max(castle.index, other);
      const key = `${low}:${high}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([low, high]);
    }
  }
  return edges;
}

export function relativeTime(iso, now = Date.now()) {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return iso ? String(iso) : "";
  const seconds = Math.round((now - then) / 1000);
  if (Math.abs(seconds) < 45) return "just now";
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const span = Math.abs(seconds);
  const future = seconds < 0;
  for (const [name, size] of units) {
    const count = Math.round(span / size);
    if (count >= 1) {
      const word = `${count} ${name}${count === 1 ? "" : "s"}`;
      return future ? `in ${word}` : `${word} ago`;
    }
  }
  return "just now";
}
