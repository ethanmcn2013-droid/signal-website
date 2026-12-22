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

  // Inspect the visible reply at both ends of the reveal and during the fold.
  // Read actual geometry so this also catches clipped labels and stretched ticks.
  await position("tools");
  await page.waitForFunction(() => document.querySelector(".wt-reply").getAnimations()
    .some(a => a.effect.getTiming().duration === 380));
  const reply = await page.locator(".wt-reply").evaluate(async card => {
    const paper = card.querySelector(".wt-reply-paper");
    const ticks = card.querySelectorAll("[data-tick]");
    const samples = [];
    while (card.closest(".fs-frame").dataset.beat === "reply" && samples.length < 720) {
      const r = card.getBoundingClientRect();
      const p = paper.getBoundingClientRect();
      const visible = getComputedStyle(card).opacity;
      if (+visible > 0) samples.push([r.height, p.height, r.bottom - p.bottom]);
      await new Promise(requestAnimationFrame);
    }
    return { samples, ticks: ticks.length };
  });
  assert.equal(reply.ticks, 4);
  const heights = reply.samples.map(([h]) => h);
  const full = Math.max(...heights);
  assert.ok(full > 200 && heights[0] < full && heights.at(-1) < full, "reply did not open and close");
  assert.ok(reply.samples.every(([, h, d]) => Math.abs(h - full) < 1 && Math.abs(d) < 1), "reply contents shifted");

  for (const id of ["tools", "venues", "timeline", "tools", "venues", "sample"]) {
    await position(id);
    await page.waitForTimeout(350);
    // Each film has a stage, a wrapper and a control bar with the same state.
    const playing = page.locator("#sample[data-film=playing], .fs-frame[data-film=playing]");
    assert.ok(await playing.count() <= 1, "two stages are playing");
  }
  // Jump back into each fixed-size frame. A distant scene can be skipped
  // by the renderer, but its dimensions must be stable on re-entry.
  const frames = page.locator(".fs.has-ar .fs-frame");
  const sizes = () => frames.evaluateAll(els => els.map(el => [el.offsetWidth, el.offsetHeight]));
  const before = await sizes();
  assert.ok(before.length >= 3);
  for (const id of ["timeline", "venues", "tools"]) {
    await position(id);
    await page.waitForTimeout(500);
    assert.deepEqual(await sizes(), before);
    assert.ok(await page.locator("#" + id + " .fs-scene").evaluate(el =>
      el.checkVisibility({ contentVisibilityAuto: true }) && el.offsetHeight > 0
    ), id + " remained hidden after a jump");
  }

  // The chosen square must dim home, and a keyboard trip home must
  // restore it. The waitlist shares the choice, even while offscreen.
  const map = page.locator("#reach .rc-map");
  await map.scrollIntoViewIfNeeded();
  await page.waitForSelector("#reach[data-scene=rest]");
  const home = map.locator(".is-home");
  const homeColour = () => home.evaluate(el => getComputedStyle(el.querySelector("b")).backgroundColor);
  const original = await homeColour();
  await map.locator('[role="option"]:not(.is-home)').first().click();
  await page.waitForSelector("#reach .rc-map[data-away]");
  await page.waitForTimeout(550);
  assert.notEqual(await homeColour(), original);
  assert.equal(await page.locator("#waitlist .wl-map .is-pick").getAttribute("data-name"), await map.locator(".is-pick").getAttribute("data-name"));
  await map.press("Home");
  await map.press("Enter");
  await page.waitForSelector("#reach .is-home.is-pick");
  await page.waitForTimeout(550);
  assert.equal(await homeColour(), original);
  assert.equal(await map.getAttribute("data-away"), null);
  assert.deepEqual(errors, []);
  console.log("Seven flights, pause, resume, landing cleanup, one active stage, return visits and map selection passed.");
} finally {
  await browser.close();
}
