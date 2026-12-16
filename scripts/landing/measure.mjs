// Measures the landing page: load timing, Core Web Vitals, weight, total blocking time, and (SMOOTH=1) frame pacing
// while scrolling. Hand-placed, not from the canvas port; from landing-review/tools/measure.mjs.
// Plan: landing-review/build/round-3/pr2-canvas.md, section 8.
//
//   BASE=http://localhost:3242/ PROFILE=phone RUNS=3 node scripts/landing/measure.mjs
//
// PROFILE: phone, desktop or both (default both). Writes scripts/landing/out/measure[-OUT_TAG].json.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(HERE, "..", "..", "package.json"));
const { chromium } = require("playwright");

const URL = process.env.BASE || "http://localhost:3242/";
fs.mkdirSync(path.join(HERE, "out"), { recursive: true });
const OUT = path.join(HERE, "out", `measure${process.env.OUT_TAG ? `-${process.env.OUT_TAG}` : ""}.json`);
const RUNS = +(process.env.RUNS || 3);
const ONLY = process.env.PROFILE && process.env.PROFILE !== "both" ? process.env.PROFILE : null;

const PROFILES = {
  desktop: { viewport: { width: 1920, height: 1080 }, cpu: 1, net: null, mobile: false },
  // Lighthouse's "Slow 4G" mobile preset: 150ms RTT, 1.6Mbps down, 750kbps up, 4x CPU slowdown.
  phone: {
    viewport: { width: 390, height: 844 }, cpu: 4, mobile: true,
    net: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  },
};

const VITALS = `
  window.__v = { lcp: 0, lcpEl: '', cls: 0, fcp: 0, longTasks: [] };
  new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__v.lcp = e.startTime; window.__v.lcpEl = (e.element && (e.element.tagName + '.' + (e.element.className||'').toString().slice(0,40))) || e.url || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__v.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__v.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
`;

async function load(browser, name, p, run) {
  const ctx = await browser.newContext({ viewport: p.viewport, isMobile: p.mobile, hasTouch: p.mobile, deviceScaleFactor: p.mobile ? 3 : 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (p.net) await cdp.send("Network.emulateNetworkConditions", p.net);
  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  const bytes = {}; const reqs = []; const sizes = {};
  cdp.on("Network.responseReceived", (e) => { sizes[e.requestId] = { url: e.response.url, type: e.type, mime: e.response.mimeType }; });
  cdp.on("Network.loadingFinished", (e) => { const r = sizes[e.requestId]; if (!r) return; const kb = e.encodedDataLength / 1024; bytes[r.type] = (bytes[r.type] || 0) + kb; reqs.push([r.type, Math.round(kb), r.url.replace(URL, "/").slice(0, 110)]); });
  await page.addInitScript(VITALS);
  const t0 = Date.now();
  await page.goto(URL + "?perf=" + name + run, { waitUntil: "load", timeout: 120000 });
  const loadWall = Date.now() - t0;
  await page.waitForTimeout(p.mobile ? 6000 : 4000);
  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    return { ttfb: n.responseStart, domInteractive: n.domInteractive, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, transfer: n.transferSize };
  });
  const v = await page.evaluate(() => window.__v);
  // Total blocking time from first paint to interactive-ish (load + 4s window): sum of long-task time over 50ms.
  const tbt = v.longTasks.filter(([s]) => s >= v.fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  const res = { name, run, loadWall, ...nav, fcp: v.fcp, lcp: v.lcp, lcpEl: v.lcpEl, cls: v.cls, tbt, longTasks: v.longTasks.length, maxLongTask: Math.max(0, ...v.longTasks.map((x) => x[1])), kb: Object.fromEntries(Object.entries(bytes).map(([k, x]) => [k, Math.round(x)])), requests: reqs.length, top: reqs.sort((a, b) => b[1] - a[1]).slice(0, 12) };
  await ctx.close();
  return res;
}

async function smooth(browser, name, p) {
  // Scroll the whole page at a reading pace, pausing at each section so its film plays, and record frame times.
  const ctx = await browser.newContext({ viewport: p.viewport, isMobile: p.mobile, hasTouch: p.mobile, deviceScaleFactor: p.mobile ? 3 : 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  await page.goto(URL + "?perfscroll=" + name, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(2000);
  const out = await page.evaluate(async () => {
    const ids = ["sample", "tools", "venues", "timeline", "reach", "pricing", "waitlist"];
    const per = {};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const id of ids) {
      const el = document.getElementById(id); if (!el) continue;
      el.scrollIntoView({ block: "start", behavior: "smooth" });
      const frames = []; let last = performance.now(); let run = true;
      const tick = (t) => { frames.push(t - last); last = t; if (run) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      await sleep(id === "pricing" || id === "reach" || id === "waitlist" ? 5000 : 12000);
      run = false; await sleep(50);
      const f = frames.slice(2).sort((a, b) => a - b);
      const q = (x) => f[Math.min(f.length - 1, Math.floor(f.length * x))] || 0;
      per[id] = { frames: f.length, fps: Math.round(1000 / (f.reduce((a, b) => a + b, 0) / f.length)), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), janky: f.filter((x) => x > 50).length };
    }
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
    return { per, heapMB: mem, domNodes: document.getElementsByTagName("*").length };
  });
  await ctx.close();
  return { name, ...out };
}

const browser = await chromium.launch();
const results = { loads: [], smooth: [] };
try {
  for (const [name, p] of Object.entries(PROFILES)) {
    if (ONLY && name !== ONLY) continue;
    for (let run = 1; run <= RUNS; run++) {
      const r = await load(browser, name, p, run);
      results.loads.push(r);
      console.log(name, run, "ttfb", Math.round(r.ttfb), "fcp", Math.round(r.fcp), "lcp", Math.round(r.lcp), "cls", r.cls.toFixed(3), "tbt", r.tbt, "maxTask", r.maxLongTask, "tasks", r.longTasks, "load", Math.round(r.load), "kb", JSON.stringify(r.kb));
    }
  }
  for (const [name, p] of Object.entries(PROFILES)) {
    if (!process.env.SMOOTH || (ONLY && name !== ONLY)) continue;
    const s = await smooth(browser, name, { ...p, net: null });
    results.smooth.push(s);
    console.log("smooth", name, JSON.stringify(s));
  }
} finally {
  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
}
