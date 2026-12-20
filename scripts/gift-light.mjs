// Rebuild the desktop invitation lighting from the real CSS after changing its colours.
// Start the local production build, then run node scripts/gift-light.mjs --write.
// Without --write this only verifies the checked-in samples.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));
const samples = [
  ["of-shape", ".of-shape", 112, 65],
  ["fold-right", ".of-band.is-r", 1, 32],
  ["fold-left", ".of-band.is-l", 1, 16],
  ["ol-shape", ".ol-shape", 1, 128],
  ["ol-paper", ".ol-paper", 1, 80],
  ["ol-back", ".ol-back", 1, 40],
  ["seal-face", ".seal-face", 64, 64],
  ["seal-inset", ".seal-face::before", 64, 64],
  ["gi-band", ".gi-band", 110, 230],
  ["key-right", ".gi-key.is-d", 16, 1],
  ["key-left", ".gi-key:not(.is-d)", 16, 1],
  ["gi-lock-shade", ".gi-lock-shade", 1, 512],
  ["o-body", ".o-body", 320, 452],
  ["face-front", ".face-front", 110, 155],
  ["face-back", ".face-back", 148, 209],
  ["edge", ".edge", 1, 128],
  ["pool", ".gi-pool", 128, 128],
  ["ground", ".gi-ground", 128, 128],
  ["glow", ".obj-glow", 128, 96],
  ["floor", ".obj-floor", 128, 60],
  ["contact", ".obj-contact", 256, 24],
  ["seal-up", ".seal-sh.is-up", 184, 184],
  ["seal-rest", ".seal-sh.is-rest", 184, 184],
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  // Reduced motion always uses the source gradients. Only render the light,
  // leaving the actual graphics, lettering, folds and shadows in the DOM.
  const source = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await source.goto(new URL("/?rest", process.env.BASE_URL || "http://127.0.0.1:3000").href);
  await source.locator("#venues").scrollIntoViewIfNeeded();
  await source.waitForSelector("#venues .fs-frame[data-film]");
  const sheet = await browser.newPage({ viewport: { width: 600, height: 900 } });
  await sheet.setContent("<style>body{margin:0}</style><div></div>");
  for (const [name, selector, width, height] of samples) {
    const paint = await source.evaluate(selector => {
      const [sel, pseudo] = selector.split("::");
      const style = getComputedStyle(document.querySelector("#venues " + sel), pseudo ? "::" + pseudo : null);
      return selector.startsWith(".seal-sh") ? style.boxShadow : style.backgroundImage;
    }, selector);
    const shadow = selector.startsWith(".seal-sh");
    if (shadow ? paint === "none" : !paint.includes("gradient(")) throw Error("Missing paint for " + selector);
    await sheet.evaluate(({ paint, width, height, shadow }) => {
      const box = document.querySelector("div");
      box.style.cssText = shadow
        ? "position:absolute;left:64px;top:64px;width:56px;height:56px;border-radius:12px;box-shadow:" + paint
        : "width:" + width + "px;height:" + height + "px;background-image:" + paint;
    }, { paint, width, height, shadow });
    const pixels = await sheet.screenshot({ clip: { x: 0, y: 0, width, height }, omitBackground: true });
    const data = await sharp(pixels).webp({ lossless: true, effort: 6 }).toBuffer();
    const file = new URL("../src/components/landing-v3/scenes/gift/light/" + name + ".webp", import.meta.url);
    if (process.argv.includes("--write")) await writeFile(file, data);
    else {
      // Chrome dithers gradients. Compare premultiplied pixels so nearly
      // transparent colours and one-level rounding do not fail a valid sample.
      const raw = bytes => sharp(bytes).ensureAlpha().raw().toBuffer();
      const a = await raw(await readFile(file));
      const b = await raw(data);
      if (a.length !== b.length) throw Error("Wrong sample size for " + name);
      let max = 0;
      for (let i = 0; i < a.length; i += 4) {
        max = Math.max(max, Math.abs(a[i + 3] - b[i + 3]));
        for (let k = 0; k < 3; k++) {
          max = Math.max(max, Math.abs(a[i + k] * a[i + 3] - b[i + k] * b[i + 3]) / 255);
        }
      }
      console.log(name, max);
      if (max > 2) process.exitCode = 1;
    }
  }
  console.log("Checked " + samples.length + " invitation surfaces.");
} finally {
  await browser.close();
}
