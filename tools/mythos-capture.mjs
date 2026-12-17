const puppeteer = (
  await import(process.env.PUPPETEER_CORE || "puppeteer-core").catch(() =>
    import("/tmp/pptr/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
  )
).default;
import { writeFileSync } from "fs";

const URL = process.env.MYTHOS_URL || "http://127.0.0.1:8765/";
const OUT = process.env.MYTHOS_OUT || "/opt/cursor/artifacts";
const ORDER = [
  "umactilis",
  "solmaris",
  "thraen",
  "voynich",
  "astralis",
  "khaos",
  "vera",
  "ixcore",
  "myrthos",
  "dreama",
  "hortus",
  "skelos",
  "vyrn",
];

const errors = [];
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/usr/local/bin/google-chrome",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--window-size=1440,900",
  ],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("response", (res) => {
  if (res.status() >= 400) errors.push(res.status() + " " + res.url());
});

const t0 = Date.now();
await page.goto(URL, { waitUntil: "load", timeout: 60000 });
const nav = await page.evaluate(() => {
  const n = performance.getEntriesByType("navigation")[0];
  return n
    ? { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd), loadMs: Math.round(n.loadEventEnd) }
    : null;
});

await page.waitForFunction(() => window.PlanesboundMythosPlay && window.PlanesboundMythosCore && window.PlanesboundMythosScene, {
  timeout: 20000,
});
await page.evaluate(() => window.PlanesboundMythosPlay.start("Ani"));
await page.waitForFunction(() => window.PlanesboundMythosPlay.firstFrameAt() > 0, { timeout: 20000 });
const boot = await page.evaluate(() => window.PlanesboundMythosPlay.firstFrameAt());
const firstFrameMs = Math.round(boot);

await page.screenshot({ path: `${OUT}/mythos-01-umactilis-arrive.png` });

const shots = [{ domain: "umactilis", phase: "arrive", file: `${OUT}/mythos-01-umactilis-arrive.png` }];
const fps = [];

for (const id of ORDER) {
  await page.evaluate((domainId) => {
    const play = window.PlanesboundMythosPlay;
    const core = window.PlanesboundMythosCore;
    let guard = 0;
    while (play.getState().domainId !== domainId && guard < 40) {
      const action = core.nextGuided(play.getState());
      if (!action) break;
      play.step(action);
      guard += 1;
    }
    guard = 0;
    while (play.getState().phase !== "discovered" && guard < 20) {
      const action = core.nextGuided(play.getState());
      if (!action || action.type === "ascend" || action.type === "travel") break;
      play.step(action);
      guard += 1;
    }
  }, id);
  await new Promise((r) => setTimeout(r, 450));
  const sample = await page.evaluate(() => new Promise((resolve) => {
    const t0 = performance.now();
    let frames = 0;
    function loop(t) {
      frames += 1;
      if (t - t0 < 1000) requestAnimationFrame(loop);
      else {
        const s = window.PlanesboundMythosPlay.getState();
        resolve({
          fps: Math.round((frames * 1000) / (t - t0)),
          domain: s.domainId,
          phase: s.phase,
          phrase: s.calendar.phrase,
        });
      }
    }
    requestAnimationFrame(loop);
  }));
  fps.push(sample);
  const file = `${OUT}/mythos-${id}-reveal.png`;
  await page.screenshot({ path: file });
  shots.push({ domain: id, phase: sample.phase, fps: sample.fps, file });
  await page.evaluate(() => {
    const play = window.PlanesboundMythosPlay;
    const core = window.PlanesboundMythosCore;
    if (play.getState().phase === "discovered") play.step({ type: "ascend" });
  });
}

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: `${OUT}/mythos-vera-mobile.png` });

const endState = await page.evaluate(() => {
  const s = window.PlanesboundMythosPlay.getState();
  return { done: s.done, won: s.won, ascended: s.ascended.length, motes: s.resources.motes, phrase: s.calendar.phrase };
});

const report = {
  load: nav,
  firstFrameMs,
  wallMs: Date.now() - t0,
  fps,
  endState,
  errors,
  shots: shots.map((s) => s.file),
};
writeFileSync(`${OUT}/mythos-capture.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
