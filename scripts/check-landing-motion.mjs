// Run against a local production build on an idle 60 Hz desktop.
// BASE_URL=http://127.0.0.1:3000 node scripts/check-landing-motion.mjs
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const errors = [];
const rows = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    window.framesSeen = [];
    window.motionEvents = [];
    requestAnimationFrame(function tick(t) {
      window.framesSeen.push(t);
      requestAnimationFrame(tick);
    });
  });
  const segments = [];
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
  await page.waitForFunction(() => window.__ssBoot?.ready);
  await page.waitForTimeout(5100);
  const pen = await page.evaluate(() => document.querySelector(".hw-pts").getAnimations()[0].startTime + 190);
  async function measure(name, start, duration) {
    const gaps = await page.evaluate(([start, duration]) => {
      const times = window.framesSeen;
      return times.slice(1).map((t, i) => [t, t - times[i]])
        .filter(([t, d]) => t - d / 2 >= start && t - d / 2 < start + duration)
        .map(([, d]) => d).sort((a, b) => a - b);
    }, [start, duration]);
    assert.ok(gaps.length, name + " did not render");
    const cycles = gaps.reduce((sum, d) => sum + Math.max(1, Math.round(d / (1000 / 60))), 0);
    rows.push({ name, p95: Math.round(gaps[Math.ceil(gaps.length * .95) - 1]),
      max: Math.round(gaps.at(-1)), missedPercent: Math.round(100 * (1 - gaps.length / cycles)) });
  }
  segments.push(["pen", pen, pen + 890], ["finish", pen + 890, pen + 4440]);
  await measure("pen", pen, 890);
  await measure("board entrance", pen + 890, 3550);
  for (const [id, seconds] of Object.entries({ sample: 15.5, tools: 39.4, venues: 26.5, timeline: 26, reach: 3.6, pricing: 1.7, waitlist: 3.3 })) {
    const film = ["sample", "tools", "venues", "timeline"].includes(id);
    const target = page.locator("#" + id + (film && id !== "sample" ? " .fs-frame" : ""));
    const before = await page.evaluate(() => performance.now());
    const start = await target.evaluate((el, watch) => new Promise((resolve, reject) => {
      window.beatsSeen = new Set();
      const observer = new MutationObserver(() => {
        window.motionEvents.push([performance.now(), el.closest("section")?.id, el.dataset.film || el.dataset.scene, el.dataset.beat]);
        if (el.dataset.beat) window.beatsSeen.add(el.dataset.beat);
        if (el.dataset.film === "playing" || el.dataset.scene === "playing") {
          clearTimeout(timer);
          resolve(performance.now());
        }
      });
      window.stopWatching = () => observer.disconnect();
      const timer = setTimeout(() => reject(Error(el.id + " did not play")), 6000);
      if (watch) observer.observe(el, { attributes: true, attributeFilter: ["data-film", "data-beat", "data-scene"] });
      scrollBy({ top: el.getBoundingClientRect().top - 84, behavior: "smooth" });
      if (!watch) { clearTimeout(timer); resolve(performance.now()); }
    }), film || id === "reach");
    if (film) {
      await page.mouse.move(620, 389);
      await page.mouse.move(650, 389, { steps: 4 });
      await page.waitForTimeout(600);
      assert.equal(await target.getAttribute("data-film"), "playing", id + " paused on mouse movement");
      await page.mouse.move(8, 40);
    }
    await page.waitForFunction(end => performance.now() >= end, start + seconds * 1000, { timeout: 50000 });
    segments.push([id + "-scroll", before, start], [id, start, start + seconds * 1000]);
    await measure(id, start, seconds * 1000);
    const beats = await page.evaluate(() => { window.stopWatching(); return window.beatsSeen.size; });
    if (film) assert.equal(beats, { sample: 3, tools: 12, venues: 9, timeline: 7 }[id], id + " incomplete");
    if (id === "reach") {
      await page.waitForSelector("#reach[data-scene=rest]");
      assert.deepEqual(await page.locator("#reach .rc-n").allTextContents(), ["24", "1,302", "11,150"]);
    }
  }
  console.table(rows);
  if (process.env.MOTION_RESULTS) {
    const report = await page.evaluate(() => ({ f: window.framesSeen.map(t => [t]), events: window.motionEvents }));
    await writeFile(process.env.MOTION_RESULTS, JSON.stringify({ ...report, rows, segments }));
  }
  assert.deepEqual(errors, []);
  for (const row of rows) {
    assert.ok(row.p95 < 26 && row.missedPercent <= 5, row.name + " lost sustained cadence");
  }
} finally {
  await browser.close();
}
