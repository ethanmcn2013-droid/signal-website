// Run against a local build. --write regenerates the blurred surfaces only.
// Text, icons, shadows and the wallpaper remain live at the device resolution.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await page.goto(new URL("/?rest", process.env.BASE_URL || "http://127.0.0.1:3000").href);
  await page.locator("#venues").scrollIntoViewIfNeeded();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const lock = document.querySelector("#venues .gi-lock").cloneNode(true);
    const stage = document.createElement("div");
    stage.className = "ss";
    stage.style.cssText = "position:fixed;inset:0;z-index:99999";
    stage.innerHTML = '<div id="venues" style="position:relative;width:393px;height:852px;padding:0;margin:0"></div>';
    stage.firstChild.append(lock);
    document.body.append(stage);
    stage.id = "glass-test";
    lock.style.cssText = "visibility:visible;opacity:1;transform:none";
    const img = lock.querySelector("img");
    img.loading = "eager";
    await img.decode();
  });
  await page.addStyleTag({ content: `
    #glass-test :is(.gi-lock-btn,.gi-notif) {
      border-radius:0!important; box-shadow:none!important; opacity:1!important; transform:none!important;
    }
    #glass-test :is(.gi-lock-btn,.gi-notif) > * { visibility:hidden!important }
  ` });
  // Bake just the photograph and its fixed light treatment at twice
  // the phone's point resolution. Never include the clock or text.
  const photoFile = new URL("../public/landing/gift/lock-desktop.webp", import.meta.url);
  await page.setViewportSize({ width: 1440, height: 1800 });
  await page.evaluate(async () => {
    const stage = document.querySelector("#glass-test #venues");
    stage.style.setProperty("width", "786px", "important");
    stage.style.setProperty("height", "1704px", "important");
    stage.querySelectorAll(".gi-lock > :not(.gi-lock-wall, .gi-lock-shade, picture)").forEach(el => el.style.setProperty("display", "none", "important"));
    const img = document.querySelector("#glass-test .gi-lock-wall");
    img.sizes = "786px";
    await img.decode();
  });
  await page.waitForFunction(() => document.querySelector("#glass-test .gi-lock").offsetWidth === 786, null, { timeout: 3000 });
  const source = await page.locator("#glass-test .gi-lock").screenshot({ animations: "disabled" });
  const size = await sharp(source).metadata();
  if (size.width !== 786 || size.height !== 1704) throw Error("Unexpected lock screen size " + size.width + "x" + size.height);
  if (process.argv.includes("--write")) {
    await writeFile(photoFile, await sharp(source).webp({ quality: 96, effort: 6 }).toBuffer());
  }
  const wall = await sharp(source).removeAlpha().raw().toBuffer();
  const baked = await sharp(await readFile(photoFile)).removeAlpha().raw().toBuffer();
  const delta = wall.reduce((sum, v, i) => sum + Math.abs(v - baked[i]), 0) / wall.length;
  console.log("wallpaper", baked.length, delta);
  if (wall.length !== 786 * 1704 * 3 || wall.length !== baked.length || delta > 2) process.exitCode = 1;
  await page.evaluate(async () => {
    const stage = document.querySelector("#glass-test #venues");
    stage.style.width = "393px";
    stage.style.height = "852px";
    stage.querySelectorAll(".gi-lock > *").forEach(el => el.style.removeProperty("display"));
    const img = document.querySelector("#glass-test .gi-lock-wall");
    img.sizes = "393px";
    await img.decode();
  });
  await page.waitForFunction(() => document.querySelector("#glass-test .gi-lock").offsetWidth === 393, null, { timeout: 3000 });
  for (const [name, selector] of [["notification", ".gi-notif"], ["torch", ".gi-lock-btn.is-l"], ["camera", ".gi-lock-btn.is-r"]]) {
    const node = page.locator("#glass-test " + selector);
    const file = new URL("../src/components/landing-v3/scenes/gift/light/" + name + ".webp", import.meta.url);
    const image = await node.screenshot();
    const sample = await sharp(image).resize({ width: name === "notification" ? 188 : 50 }).webp({ lossless: true }).toBuffer();
    if (process.argv.includes("--write")) await writeFile(file, sample);
    const { width, height } = await sharp(image).metadata();
    const original = await sharp(image).removeAlpha().raw().toBuffer();
    const actual = await sharp(await readFile(file)).resize(width, height).removeAlpha().raw().toBuffer();
    const diff = original.map((v, i) => Math.abs(v - actual[i]));
    const mean = diff.reduce((a, b) => a + b, 0) / diff.length;
    console.log(name, width, height, sample.length, mean);
    if (mean > 1) process.exitCode = 1;
  }
} finally {
  await browser.close();
}
