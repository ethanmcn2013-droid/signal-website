// Run separately from check-landing-motion.mjs. This test interrupts the films.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
  await page.waitForFunction(() => window.__ssBoot?.ready);
  const position = id => page.locator(id === "sample" ? "#sample" : "#" + id + " .fs-frame")
    .evaluate(el => scrollBy({ top: el.getBoundingClientRect().top - 84, behavior: "instant" }));
  const flights = () => page.evaluate(() => document.getAnimations()
    .filter(a => a.effect?.target?.matches(".hm-b") && a.effect.getKeyframes().length > 50)
    .map(a => [a.playState, a.currentTime]));

  await position("sample");
  await page.waitForSelector(".hm.is-fold");
  await page.waitForTimeout(1190);
  assert.equal((await flights()).length, 7);
  assert.equal(await page.locator("#sample[data-pile] .hm-b").count(), 12);
  assert.equal(await page.locator("#hm-boot").count(), 0, "parser rules still control the board");
  const toggle = () => page.locator(".bf-bar .fb-btn").evaluate(button => button.click());
  await toggle();
  await page.waitForTimeout(150);
  const paused = await flights();
  assert.ok(paused.some(([state]) => state === "paused"));
  await page.waitForTimeout(350);
  assert.deepEqual(await flights(), paused);
  await toggle();
  await page.waitForTimeout(300);
  assert.notDeepEqual(await flights(), paused);
  await page.waitForTimeout(1500);
  assert.equal((await flights()).length, 0, "filled transforms survived the handover");
  assert.equal(await page.locator("#sample[data-pile], #sample [data-wait], #sample [data-here]").count(), 0);
  assert.equal(await page.locator("#sample .hm").isVisible(), false);
  assert.equal(await page.locator("#sample .bv").isVisible(), true);
  assert.ok(await page.locator("#sample .bv-track i").evaluate(fill => {
    const track = fill.parentElement.getBoundingClientRect();
    const bar = fill.getBoundingClientRect();
    return bar.width > 0 && bar.width <= track.width && Math.abs(bar.left - track.left) < 1;
  }), "progress fill escaped its track");

  for (const id of ["tools", "venues", "timeline", "tools", "venues", "sample"]) {
    await position(id);
    await page.waitForTimeout(350);
    // Each film has a stage, a wrapper and a control bar with the same state.
    const playing = page.locator("#sample[data-film=playing], .fs-frame[data-film=playing]");
    assert.ok(await playing.count() <= 1, "two stages are playing");
  }
  assert.deepEqual(errors, []);
  console.log("Seven flights, pause, resume, landing cleanup and one active stage passed.");
} finally {
  await browser.close();
}
