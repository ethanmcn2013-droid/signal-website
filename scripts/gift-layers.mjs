// Prepare the stationary casing, envelope and controls for the desktop demo. Use a local
// production build with BASE_URL set. Without --write this checks the assets.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1500 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
  await page.waitForFunction(() => window.__ssBoot?.ready);
  await page.locator("#venues").scrollIntoViewIfNeeded();
  await page.waitForSelector("#venues .fs-frame[data-film]");
  await page.locator("#venues .gi-menv").first().waitFor({ state: "attached" });
  const samples = {};
  for (const name of ["torch", "camera", "notification"]) {
    const file = new URL("../src/components/landing-v3/scenes/gift/light/" + name + ".webp", import.meta.url);
    samples[name] = "data:image/webp;base64," + (await readFile(file)).toString("base64");
  }
  await page.evaluate(async samples => {
    const host = document.querySelector("#venues");
    // Retain the actual tokens and font faces, but remove every other scene.
    const wrap = document.createElement("div");
    wrap.className = "ss";
    const stage = host.cloneNode(false);
    const mail = host.querySelector(".gi-mail .gi-menv").cloneNode(true);
    const box = document.createElement("div");
    box.id = "mail";
    box.style.cssText = "position:relative;width:240px;height:160px;margin:48px";
    box.append(mail);
    const shell = host.querySelector(".gi-dev").cloneNode(true);
    shell.id = "shell";
    shell.style.cssText += ";position:relative;scale:1;margin:128px;flex:none";
    for (const child of [...shell.children]) {
      if (!child.matches(".gi-band,.gi-key,.gi-bezel")) child.remove();
    }
    // Render just the stationary surfaces. The words, symbols, and every
    // motion stay in the original DOM. Use the same light samples as CSS.
    const plates = [
      ["torch-cap", ".gi-lock-btn.is-l", "torch", 50, 50],
      ["camera-cap", ".gi-lock-btn.is-r", "camera", 50, 50],
      ["notice-cap", ".gi-notif", "notification", 377, 141],
      ["open-cap", ".gi-mail-btn", "", 260, 52],
    ].map(([id, selector, sample, w, h]) => {
      const plate = host.querySelector(selector).cloneNode(false);
      plate.id = id;
      plate.style.cssText = "position:relative;inset:auto;opacity:1;flex:none;backdrop-filter:none;margin:64px;width:" + w + "px;height:" + h + "px";
      if (sample) {
        plate.style.backgroundImage = "url(" + samples[sample] + ")";
        plate.style.backgroundSize = "100% 100%";
      }
      return plate;
    });
    stage.append(shell, box, ...plates);
    wrap.append(stage);
    document.body.replaceChildren(wrap);
    const style = document.createElement("style");
    style.textContent = "html,body,.ss,#venues{background:transparent!important;overflow:visible!important;margin:0!important;padding:0!important}#venues{display:flex!important;flex-direction:column;align-items:flex-start}";
    document.head.append(style);
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await Promise.all(Object.values(samples).map(src => {
      const img = new Image();
      img.src = src;
      return img.decode();
    }));
  }, samples);
  for (const [id, pad] of [["shell", 128], ["mail", 48], ["torch-cap", 2], ["camera-cap", 2], ["notice-cap", 64], ["open-cap", 36]]) {
    const box = await page.locator("#" + id).evaluate(el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x: x + scrollX, y: y + scrollY, width, height };
    });
    const clip = { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad };
    const source = await page.screenshot({ clip, fullPage: true, omitBackground: true, animations: "disabled" });
    const data = await sharp(source).webp({ lossless: true, effort: 6 }).toBuffer();
    const file = new URL("../src/components/landing-v3/scenes/gift/light/" + id + ".webp", import.meta.url);
    const pixels = bytes => sharp(bytes).ensureAlpha().raw().toBuffer();
    const a = await pixels(source);
    const alpha = (x, y) => a[(y * 2 * clip.width + x) * 4 + 3];
    if (a.length !== clip.width * clip.height * 16 || a[3] || alpha(clip.width, 0) || alpha(clip.width, 2 * clip.height - 1) || !alpha(clip.width, clip.height)) throw Error("Check transparency for " + id);
    if (process.argv.includes("--write")) await writeFile(file, data);
    const b = await pixels(await readFile(file));
    if (a.length !== b.length) throw Error("Size mismatch for " + id);
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    console.log(id, clip, data.length, sum / a.length);
    if (sum / a.length > 1) process.exitCode = 1;
  }
} finally {
  await browser.close();
}
