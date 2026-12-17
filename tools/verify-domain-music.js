#!/usr/bin/env node
/**
 * Boot the domain-music page in headless Chrome and print measured playback.
 * Usage: node tools/verify-domain-music.js
 */
"use strict";

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const PORT = 8765;
const DEBUG = 9222;
const PAGE = `http://127.0.0.1:${PORT}/tools/domain-music-boot.html`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(url, tries) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 200) return;
    } catch (_) {
      /* not up */
    }
    await sleep(150);
  }
  throw new Error("timed out waiting for " + url);
}

function kill(child) {
  if (!child || child.killed || child.exitCode != null) return;
  try { child.kill("SIGTERM"); } catch (_) { /* gone */ }
}

async function main() {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: ROOT,
    stdio: "ignore",
  });
  const chrome = spawn("google-chrome", [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--autoplay-policy=no-user-gesture-required",
    `--remote-debugging-port=${DEBUG}`,
    "about:blank",
  ], { stdio: "ignore" });

  let ws;
  try {
    await waitFor(`http://127.0.0.1:${PORT}/domain-music.js`, 40);
    await waitFor(`http://127.0.0.1:${DEBUG}/json/version`, 40);
    const opened = await fetch(`http://127.0.0.1:${DEBUG}/json/new?${encodeURIComponent(PAGE)}`, { method: "PUT" });
    if (!opened.ok) throw new Error("json/new " + opened.status);
    const tab = await opened.json();
    ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve);
      ws.addEventListener("error", () => reject(new Error("devtools socket failed")));
    });
    let seq = 0;
    const pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const done = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) done.reject(new Error(JSON.stringify(msg.error)));
        else done.resolve(msg.result);
      }
    });
    function send(method, params) {
      const id = ++seq;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params: params || {} }));
      });
    }
    await send("Runtime.enable");
    const deadline = Date.now() + 30000;
    let raw = "";
    while (Date.now() < deadline) {
      const result = await send("Runtime.evaluate", {
        expression: "document.documentElement.dataset.done === '1' ? document.getElementById('out').textContent : ''",
        returnByValue: true,
      });
      raw = result.result && result.result.value ? result.result.value : "";
      if (raw) break;
      await sleep(200);
    }
    if (!raw) throw new Error("boot page did not finish");
    const report = JSON.parse(raw);
    const bytes = execFileSync("du", ["-b", "-c", "audio/loops", "audio/stingers"], { cwd: ROOT, encoding: "utf8" });
    const totalLine = bytes.trim().split("\n").pop();
    report.diskBytes = Number(totalLine.split(/\s+/)[0]);
    const sums = fs.readFileSync(path.join(ROOT, "audio/loops/SHA256SUMS"), "utf8");
    report.checksumLines = sums.trim().split("\n").length;
    const bad = report.plays.filter((row) => row.domain !== row.id || (row.errors && row.errors.length));
    if (bad.length || report.errorCount) {
      process.exitCode = 1;
    }
    if (!report.crossfade || report.crossfade.fading !== true || report.crossfade.settledDomain !== "dragon") {
      process.exitCode = 1;
    }
    if (!report.duck || report.duck.dialogue !== 0.28 || report.duck.stinger !== 0.12) {
      process.exitCode = 1;
    }
    if (!report.priority || report.priority.shiftKeptAscend !== true) {
      process.exitCode = 1;
    }
    if (!report.mute || report.mute.duck !== 0) {
      process.exitCode = 1;
    }

    const pageErrors = [];
    const onMessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method === "Runtime.exceptionThrown") {
        const details = msg.params && msg.params.exceptionDetails;
        pageErrors.push(details && details.text ? details.text : "exception");
      }
    };
    ws.addEventListener("message", onMessage);
    await send("Page.enable");
    await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/index.html` });
    await sleep(800);
    const game = await send("Runtime.evaluate", {
      expression: `(() => {
        const music = window.PlanesboundDomainMusic;
        const audio = window.PlanesboundAudio;
        const cal = music && music.reckon({ year: 2026, month: 12, day: 17 });
        return {
          music: !!music,
          audio: !!audio,
          game: !!window.PlanesboundGame,
          modes: !!window.PlanesboundMorrowrootPlay,
          year: cal && cal.year,
          month: cal && cal.monthName,
          day: cal && cal.day,
          bpm: cal && cal.bpm,
          readout: document.getElementById("gameDomainReadout") ? document.getElementById("gameDomainReadout").textContent : null,
          script: !!document.querySelector("script[src^='domain-music.js']")
        };
      })()`,
      returnByValue: true,
    });
    report.gameBoot = game.result && game.result.value ? game.result.value : game;
    report.gameBoot.exceptions = pageErrors;
    if (!report.gameBoot.music || !report.gameBoot.audio || !report.gameBoot.game || report.gameBoot.year !== 1994) {
      process.exitCode = 1;
    }
    if (pageErrors.length) process.exitCode = 1;
    const outPath = "/opt/cursor/artifacts/domain-music-boot.json";
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (ws) try { ws.close(); } catch (_) { /* closed */ }
    kill(chrome);
    kill(server);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
