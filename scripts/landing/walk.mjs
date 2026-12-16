// How the three landing checks walk the page. Hand-placed, not from the canvas port.
// Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
//
//   import { walk } from "./walk.mjs";
//   await walk("overlap", (page, at) => page.evaluate(...), { onScene });
//
// For each size and scene: a fresh browser context (so no film is a return visit), the page loaded, the dev
// indicator hidden, the scene's stage put in the middle of the screen (or its top under the header when it is
// taller), then a sample every 500ms until the scene's film reports data-film="ended" or 45s pass. Scenes with no
// film are sampled three times over 5s. Phones (width <= 760) run with isMobile and hasTouch.
//
// Environment: BASE (default http://localhost:3242/), ONLY_SIZES ("1366x768,1280x720"), ONLY_SCENES ("tools,timeline"),
// PAR (contexts at once, default 3), MAX_MS (default 45000), OUT_TAG (a prefix for the report's file name).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SIZES, SCENES, STILL } from "./sizes.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(HERE, "..", "..", "package.json"));
const { chromium } = require("playwright");

export const BASE = process.env.BASE || "http://localhost:3242/";
export const OUT = path.join(HERE, "out");

/** In-page helpers, installed before the page's own scripts as window.__lc. */
export const LIB = `(() => {
  const lc = {};
  /** The scene's root: its section (the board's line, window and bar for "sample"). */
  lc.root = (id) => { const el = document.getElementById(id); if (!el) return null; return id === 'sample' ? (el.closest('.bf') || el) : el; };
  /** The scene's stage: the film frame, or the board's window; null for a scene without one. */
  lc.stage = (id) => { const r = lc.root(id); if (!r) return null; return id === 'sample' ? r.querySelector('.win.bv') : r.querySelector('.fs-frame'); };
  /** Every stage of the scene (the gift has more than one). */
  lc.stages = (id) => { const r = lc.root(id); if (!r) return []; return id === 'sample' ? [...r.querySelectorAll('.win.bv')] : [...r.querySelectorAll('.fs-frame')]; };
  /** The stage's column: its nearest .wrap or .dk-canvas, as a content box. */
  lc.column = (el) => {
    const c = el.parentElement && el.parentElement.closest('.wrap, .dk-canvas');
    if (!c) return null;
    const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
    const l = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
    const rt = r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
    return { left: l, right: rt, width: rt - l };
  };
  /** Effective opacity of el up to (and including) stop's ancestors. */
  lc.opacity = (el) => { let op = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; op *= +cs.opacity; if (op === 0) return 0; } return op; };
  /** Screen pixels per layout pixel for the canvas (or the board's window) that holds el; 1 where there is none. */
  lc.k = (el) => {
    const c = el.closest('.fc-in, .win.bv');
    if (!c || !c.offsetWidth) return 1;
    return c.getBoundingClientRect().width / c.offsetWidth;
  };
  /** Visible text boxes (effective opacity 0.5 and up) under el, one per line box. */
  lc.text = (el) => {
    const out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.textContent.replace(/\\s+/g, ' ').trim();
      if (t.length < 2) continue;
      const p = n.parentElement;
      if (!p || p.closest('.sr, .fb-sr, .tg-sr, [hidden]')) continue;
      const op = lc.opacity(p);
      if (op < 0.5) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) {
        if (b.width < 2 || b.height < 2) continue;
        out.push({ t: t.slice(0, 40), x: b.left, y: b.top, w: b.width, h: b.height, el: p });
      }
    }
    return out;
  };
  /** Is the box visible on screen at all (not clipped away by an overflow ancestor)? */
  lc.clippedAway = (b, el, stop) => {
    for (let e = el.parentElement; e && e !== stop.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const r = e.getBoundingClientRect();
      if (b.x + b.w <= r.left + 1 || b.x >= r.right - 1 || b.y + b.h <= r.top + 1 || b.y >= r.bottom - 1) return true;
    }
    return false;
  };
  /**
   * The part of a text box that can be seen: cut to every clipping ancestor up to the stage (a rolling figure's
   * mask, a scrolling list), and, for display type (24px and up on screen), narrowed to its glyphs (its line box
   * is far taller than its ink). Null when nothing is left.
   */
  const cv = document.createElement('canvas').getContext('2d');
  lc.ink = (b, el, stop) => {
    const cs = getComputedStyle(el);
    // The glyphs' own extent, from the font's metrics: the range's box is the font's whole ascent and descent.
    cv.font = cs.font || (cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily);
    const txt = cs.textTransform === 'uppercase' ? b.t.toUpperCase() : b.t;
    const m = cv.measureText(txt);
    const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
    let y0 = b.y, y1 = b.y + b.h;
    // Only display type (drawn 24px and up) is narrowed: at reading sizes the line's box is what must stay clear.
    if (parseFloat(cs.fontSize) * lc.k(el) >= 24 && fa > 0 && fd >= 0 && Number.isFinite(m.actualBoundingBoxAscent)) {
      const k = b.h / (fa + fd);
      y0 = b.y + (fa - m.actualBoundingBoxAscent) * k;
      y1 = b.y + (fa + m.actualBoundingBoxDescent) * k;
    }
    let x0 = b.x, x1 = b.x + b.w;
    for (let e = el; e && e !== stop.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible' && cs.clipPath === 'none') continue;
      const r = e.getBoundingClientRect();
      x0 = Math.max(x0, r.left); x1 = Math.min(x1, r.right); y0 = Math.max(y0, r.top); y1 = Math.min(y1, r.bottom);
    }
    if (x1 - x0 < 1 || y1 - y0 < 1) return null;
    return { ...b, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  /**
   * Under a cover: a layer marked data-film-cover (a dimming ground, a sheet's shade, a card that rises over a
   * list) that is drawn, and comes after the text in the page. What it covers is meant to sit under it.
   */
  lc.covered = (b, el, stage) => {
    for (const c of stage.querySelectorAll('[data-film-cover]')) {
      if (c.contains(el) || lc.opacity(c) < 0.5) continue;
      if (!(c.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
      const r = c.getBoundingClientRect();
      if (b.x < r.right && b.x + b.w > r.left && b.y < r.bottom && b.y + b.h > r.top) return true;
    }
    return false;
  };
  window.__lc = lc;
})();`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (env, all, key) => (process.env[env] ? all.filter((x) => process.env[env].split(",").includes(key(x))) : all);

/**
 * Walk every size and scene. `sample(page, ctx)` runs at each sample and returns a list of failure strings
 * (ctx: { w, h, scene, at, phone }). Returns { failures: [{ size, scene, at, msg }], runs }.
 */
export async function walk(name, sample) {
  const sizes = pick("ONLY_SIZES", SIZES, ([w, h]) => `${w}x${h}`);
  const scenes = pick("ONLY_SCENES", SCENES, (s) => s);
  const par = +(process.env.PAR || 3);
  const maxMs = +(process.env.MAX_MS || 45000);
  const jobs = [];
  for (const [w, h] of sizes) for (const scene of scenes) jobs.push({ w, h, scene });
  const browser = await chromium.launch();
  const failures = [];
  const runs = [];
  let next = 0;
  async function one({ w, h, scene }) {
    const phone = w <= 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    await page.addInitScript(LIB);
    const seen = new Set();
    const add = (at, msg) => { const k = msg.replace(/ \([^)]*\)$/, ""); if (seen.has(k)) return; seen.add(k); failures.push({ size: `${w}x${h}`, scene, at, msg }); };
    try {
      for (let i = 0; ; i++) {
        try { await page.goto(`${BASE}?lc=${name}-${w}${scene}-${Date.now() % 1e6}`, { waitUntil: "load", timeout: 90000 }); break; }
        catch (e) { if (i >= 2) throw e; await sleep(2000); }
      }
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const place = () => page.evaluate(([id]) => {
        const lc = window.__lc;
        const root = lc.root(id);
        if (!root) return false;
        // The board's window travels in from below while the hero's messages fly into it: place by its wrapper.
        const st = id === 'sample' ? document.getElementById('sample') : (lc.stage(id) || root);
        const hdr = parseFloat(getComputedStyle(document.querySelector('.ss') || document.body).getPropertyValue('--hdr-h')) || 72;
        const r = st.getBoundingClientRect();
        const y = r.top + window.scrollY;
        const room = innerHeight - hdr - 12;
        const top = r.height <= room ? hdr + 12 + (room - r.height) / 2 : hdr + 12;
        window.scrollTo({ top: Math.max(0, y - top), behavior: "instant" });
        return true;
      }, [scene]);
      // Placed, then placed again once the page above has settled (the board's window grows on a phone after load).
      if (!(await place())) { add(0, `scene #${scene} not found`); return; }
      await page.waitForTimeout(1500);
      await place();
      const t0 = Date.now();
      const still = STILL.has(scene);
      let k = 0;
      for (;;) {
        const due = t0 + (still ? k * 2500 : k * 500);
        const wait = due - Date.now();
        if (wait > 0) await sleep(wait);
        const at = Date.now() - t0;
        for (const msg of await sample(page, { w, h, scene, at, phone })) add(at, msg);
        k++;
        if (still) { if (k >= 3) break; continue; }
        const ended = await page.evaluate(([id]) => { const r = window.__lc.root(id); const fb = r ? [...r.querySelectorAll('.fb[data-film]')] : []; return fb.length > 0 && fb.every((f) => f.dataset.film === 'ended'); }, [scene]);
        if (ended || at >= maxMs) break;
      }
      runs.push({ size: `${w}x${h}`, scene, ms: Date.now() - t0, errors: errs });
    } catch (e) {
      add(0, `walk error: ${String(e).slice(0, 160)}`);
    } finally {
      await ctx.close();
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(par, jobs.length) }, async () => { while (next < jobs.length) await one(jobs[next++]); }));
  } finally {
    await browser.close();
  }
  failures.sort((a, b) => a.size.localeCompare(b.size) || a.scene.localeCompare(b.scene) || a.at - b.at);
  return { failures, runs };
}

/** Print one line per failure, write the JSON report, exit 1 on any failure. */
export function report(name, { failures, runs }, extra = {}) {
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${process.env.OUT_TAG ? `${process.env.OUT_TAG}-` : ""}${name}.json`);
  fs.writeFileSync(file, JSON.stringify({ base: BASE, at: new Date().toISOString(), failures, runs, ...extra }, null, 1));
  for (const f of failures) console.log(`${name} FAIL ${f.size} ${f.scene} @${Math.round(f.at / 100) / 10}s: ${f.msg}`);
  console.log(`${name}: ${failures.length} failure(s) over ${runs.length} scene runs, base ${BASE}; report ${file}`);
  process.exitCode = failures.length ? 1 : 0;
}
