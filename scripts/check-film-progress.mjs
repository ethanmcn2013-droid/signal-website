/** Run separately from the timed benchmark. Exercises the real chapter controls. */
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
  await page.waitForFunction(() => window.__ssBoot?.ready);
  for (const id of ["tools", "venues", "timeline"]) {
    const section = page.locator("#" + id);
    await section.locator(".fs-frame").evaluate(el => scrollBy({ top: el.getBoundingClientRect().top - 84, behavior: "instant" }));
    await section.locator(".fb[data-film=playing]").waitFor({ timeout: 8000 });
    const button = section.locator(".fb-btn");
    const bars = section.locator(id === "timeline" ? "[data-prog], .fb-fill" : ".fb-fill");
    const read = () => bars.evaluateAll(els => els.map(el => new DOMMatrix(getComputedStyle(el).transform).a));
    await page.waitForTimeout(360);
    const start = await read();
    await page.waitForTimeout(300);
    const moving = await read();
    assert.ok(moving.some((v, i) => v > start[i]), id + " stalled");
    await button.click();
    await page.waitForTimeout(150);
    const paused = await read();
    await page.waitForTimeout(320);
    assert.deepEqual(await read(), paused);
    await button.click();
    await page.waitForTimeout(350);
    assert.ok((await read()).some((v, i) => v > paused[i]), id + " failed to resume");
    const chapters = section.locator(".fb-ch");
    if (await chapters.count() > 1) {
      await chapters.last().click();
      await page.waitForTimeout(500);
      assert.equal(await chapters.last().getAttribute("aria-current"), "step");
      assert.equal(await chapters.first().locator(".fb-fill").evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a), 1);
    }
    console.log(id, "passed", moving);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
