/** Run independently of frame timing. Check each handover, including outgoing digits. */
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
  await page.waitForFunction(() => window.__ssBoot?.ready);
  const scene = page.locator("#timeline .fs-frame");
  await scene.evaluate(el => {
    // Sample at the visible handovers. Both animation clocks must agree.
    const dot = el.querySelector("[data-dot]");
    const first = el.querySelector("[data-card]");
    const slot = el.querySelector("[data-slot] img");
    const fly = el.querySelector("[data-fly]");
    new MutationObserver(() => {
      if (dot.classList.contains("is-open") && el.dataset.beat === "follow") {
        const rise = first.getAnimations().find(a => a.effect.getTiming().duration === 220);
        if (rise) window.cardLead = rise.effect.getTiming().delay - rise.currentTime;
      }
    }).observe(dot, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(() => {
      if (el.dataset.beat !== "married" || slot.style.opacity !== "1") return;
      const flight = fly.getAnimations().find(a => a.effect.getTiming().duration === 560);
      if (flight) window.landing = flight.effect.getComputedTiming().progress;
    }).observe(slot, { attributes: true, attributeFilter: ["style"] });
    window.rolls = [];
    window.stages = [];
    const a = el.querySelector('[data-roll="a"]');
    const b = el.querySelector('[data-roll="b"]');
    // The first roll creates a node. Later rolls edit its text in place.
    new MutationObserver(() => {
      if (b.textContent) window.rolls.push([a.textContent, b.textContent]);
    }).observe(b, { childList: true, characterData: true, subtree: true });
    new MutationObserver(() => {
      if (el.dataset.beat && el.dataset.film === "playing") window.stages.push(el.dataset.beat);
    }).observe(el, { attributes: true, attributeFilter: ["data-beat"] });
    scrollBy({ top: el.getBoundingClientRect().top - 84, behavior: "smooth" });
  });
  await page.waitForFunction(() => window.stages.includes("shared"), null, { timeout: 35000 });
  const [rolls, stages] = await page.evaluate(() => [window.rolls, [...new Set(window.stages)]]);
  const timing = await page.evaluate(() => ({ cardLead: window.cardLead, landing: window.landing }));
  console.log({ rolls, stages, timing, errors });
  assert.ok(Math.abs(timing.cardLead) < 100, "first photo and dot did not open together");
  assert.equal(timing.landing, 1, "the viewer handed over the photo before it landed");
  assert.deepEqual(rolls, [["429", "140"], ["140", "98"], ["98", "1"], ["1", "Today"]]);
  assert.deepEqual(stages, ["follow", "walk", "today", "photo", "married", "share", "shared"]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
