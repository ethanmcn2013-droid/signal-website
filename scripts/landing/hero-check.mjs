/** Run against a production build on a quiet 60 Hz desktop. BASE=http://127.0.0.1:3000 node scripts/landing/hero-check.mjs */
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const browser = await chromium.launch({channel: "chrome", args: ["--enable-gpu"]});
try {
  for (const width of [1440, 390]) {
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const page = await browser.newPage({ viewport: {width, height: width === 390 ? 844 : 900}, reducedMotion: "no-preference" });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.addInitScript(() => {
        window.ticks = [];
        requestAnimationFrame(function tick(t) {
          window.ticks.push(t);
          requestAnimationFrame(tick);
        });
      });
      await page.goto(process.env.BASE || "http://127.0.0.1:3000", {waitUntil:"domcontentloaded"});
      await page.waitForTimeout(3000);
      const sample = await page.evaluate(() => {
        const hw = document.querySelector("#hw");
        const start = hw.querySelector(".hw-dot").getAnimations()[0].startTime;
        if (start == null || hw.hasAttribute('data-prep')) throw Error('Pen never started');
        const from = start + Number(hw.style.getPropertyValue("--run"));
        const duration = Number(hw.style.getPropertyValue("--run-dur"));
        const ticks = window.ticks.filter(t => t >= from && t < from + duration);
        const times = [from, ...ticks, from + duration];
        const gap = Math.max(...times.slice(1).map((t,i) => t - times[i]));
        return {width:innerWidth, duration, count:ticks.length, gap:Math.round(gap), points:hw.querySelectorAll(".hw-pt").length,
          letters:hw.querySelectorAll(".hw-l").length, ready:!!window.__ssBoot?.ready};
      });
      await page.close();
      console.log(sample);
      assert.deepEqual(errors, []);
      assert.equal(sample.points,95);
      assert.equal(sample.letters,11);
      assert.ok(sample.ready);
      samples.push(sample);
    }
    const good = samples.filter(s => s.gap <= 50 && s.count >= 0.9 * s.duration * 60 / 1000 && s.duration === 890);
    if (good.length < 2) process.exitCode = 1;
  }
} finally { await browser.close(); }
