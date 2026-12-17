#!/usr/bin/env node
"use strict";

/**
 * Boot shift.html in headless Chrome, play the guided loop across all 13 domains,
 * and write screenshots plus a metrics log.
 *
 *   node tools/capture-shift.js
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const OUT = process.env.SHIFT_OUT || "/opt/cursor/artifacts";
const PORT = 4173;

function contentType(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".css")) return "text/css; charset=utf-8";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/shift.html";
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end("missing");
      return;
    }
    res.writeHead(200, { "content-type": contentType(file), "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function cdpConnect() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9333/json/version");
      const info = await res.json();
      return info.webSocketDebuggerUrl;
    } catch (_) {
      await wait(150);
    }
  }
  throw new Error("chrome debugger did not open");
}

function socket(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    let seq = 0;
    const listeners = [];
    ws.addEventListener("open", () => resolve(api));
    ws.addEventListener("error", () => reject(new Error("cdp socket")));
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve: ok, reject: no } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) no(new Error(JSON.stringify(msg.error)));
        else ok(msg.result);
      } else if (msg.method) {
        listeners.forEach((fn) => fn(msg));
      }
    });
    function send(method, params) {
      const id = ++seq;
      return new Promise((ok, no) => {
        pending.set(id, { resolve: ok, reject: no });
        ws.send(JSON.stringify({ id, method, params: params || {} }));
      });
    }
    const api = {
      send,
      on: (fn) => listeners.push(fn),
      close: () => ws.close(),
    };
  });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer();
  const chrome = spawn(
    "google-chrome",
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--remote-debugging-port=9333",
      "--user-data-dir=/tmp/chrome-shift-b",
      "--window-size=1280,720",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const consoleErrors = [];
  let client;
  try {
    const wsUrl = await cdpConnect();
    client = await socket(wsUrl);
    const targets = await (await fetch("http://127.0.0.1:9333/json")).json();
    const page = targets.find((t) => t.type === "page");
    client.close();
    client = await socket(page.webSocketDebuggerUrl);
    client.on((msg) => {
      if (msg.method === "Runtime.exceptionThrown") {
        const ex = msg.params.exceptionDetails;
        consoleErrors.push(ex.exception ? ex.exception.description || ex.text : ex.text);
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(" "));
      }
    });
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    const navStart = Date.now();
    await client.send("Page.navigate", { url: "http://127.0.0.1:" + PORT + "/shift.html?auto=1" });
    await wait(400);

    const shots = [];
    const seen = new Set();
    let last = null;
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      const result = await client.send("Runtime.evaluate", {
        returnByValue: true,
        expression: `(() => {
          const api = window.__shift;
          const st = api && api.state && api.state();
          if (!st) return null;
          return {
            domain: st.domainId,
            phase: st.phase,
            form: st.form,
            won: !!st.won,
            tick: st.tick,
            visited: (api.stats.domains || []).map((d) => d.id),
            fps: api.stats.fps,
            loadMs: api.stats.loadMs,
            frames: api.stats.frames,
            errors: api.stats.errors || [],
            nav: (performance.getEntriesByType("navigation")[0] || {}).domContentLoadedEventEnd || 0,
            responseEnd: (performance.getEntriesByType("navigation")[0] || {}).responseEnd || 0
          };
        })()`,
      });
      const snap = result.result && result.result.value;
      if (snap && snap.domain && !seen.has(snap.domain)) {
        seen.add(snap.domain);
        const shot = await client.send("Page.captureScreenshot", { format: "png" });
        const name = String(seen.size).padStart(2, "0") + "-" + snap.domain + ".png";
        const file = path.join(OUT, "shift-" + name);
        fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
        shots.push({ file, domain: snap.domain, phase: snap.phase, form: snap.form, tick: snap.tick, fps: snap.fps });
        console.log("shot", name, "fps", snap.fps, "phase", snap.phase);
      }
      last = snap;
      if (snap && snap.won && seen.size >= 13) break;
      await wait(200);
    }

    if (last && last.won) {
      const shot = await client.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, "shift-14-ascended.png");
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      shots.push({ file, domain: "ascended", phase: last.phase, fps: last.fps });
    }

    const report = {
      loadMs: last && last.loadMs,
      domContentLoadedMs: last && last.nav,
      responseEndMs: last && last.responseEnd,
      fps: last && last.fps,
      frames: last && last.frames,
      won: !!(last && last.won),
      visited: last && last.visited,
      tick: last && last.tick,
      pageErrors: (last && last.errors) || [],
      consoleErrors,
      navMs: Date.now() - navStart,
      shots,
    };
    fs.writeFileSync(path.join(OUT, "shift-play-report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (!report.won || (report.visited || []).length < 13) process.exitCode = 2;
  } finally {
    if (client) client.close();
    chrome.kill("SIGKILL");
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
