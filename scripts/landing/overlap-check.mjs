// Overlap check: no two visible text boxes in a scene's stage run into each other, at any size, at any moment of its
// film. Hand-placed, not from the canvas port. Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
//
//   BASE=http://localhost:3242/ node scripts/landing/overlap-check.mjs
//
// Two boxes overlap when they share more than 3px of width and more than 30% of the shorter one's height. Text under
// 0.5 effective opacity is skipped. A box is what can be seen of the text (walk.mjs lc.ink: cut to its clipping
// ancestors, and for display type of 24px and up narrowed to its glyphs by the font's metrics); text under a drawn data-film-cover layer is skipped (it is meant to be under
// it); and an overlap counts only when it holds still across two samples (a thing carried over a table is not a
// collision). Pairs that touch by design are listed, with a reason, in overlap-allow.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { walk, report } from "./walk.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ALLOW = JSON.parse(fs.readFileSync(path.join(HERE, "overlap-allow.json"), "utf8"));
if (ALLOW.length >= 10) throw new Error("overlap-allow.json has ten or more entries: the layout is wrong, not the check");

const FIND = ([id]) => {
  const lc = window.__lc;
  const root = lc.root(id);
  const stages = lc.stages(id);
  const regions = stages.length ? stages : [root];
  const hits = [];
  for (const st of regions) {
    const sr = st.getBoundingClientRect();
    if (sr.width < 2 || sr.height < 2) continue;
    const boxes = lc.text(st)
      .filter((b) => !(b.x + b.w < sr.left || b.x > sr.right || b.y + b.h < sr.top || b.y > sr.bottom) && !lc.clippedAway(b, b.el, st))
      .map((b) => lc.ink(b, b.el, st))
      .filter((b) => b && !lc.covered(b, b.el, st));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.el === b.el && a.t === b.t) continue;
      if (a.el.contains(b.el) && a.t === b.t) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 3 && oy > Math.min(a.h, b.h) * 0.3) hits.push([a.t, b.t, Math.round(ox), Math.round(oy), `${Math.round(a.x)},${Math.round(a.y)},${Math.round(b.x)},${Math.round(b.y)}`]);
    }
  }
  return hits;
};

const allowed = (scene, a, b) => ALLOW.some((x) => x.scene === scene && ((a.startsWith(x.a) && b.startsWith(x.b)) || (a.startsWith(x.b) && b.startsWith(x.a))));

const last = new Map();
const res = await walk("overlap", async (page, { scene, w, h }) => {
  const hits = (await page.evaluate(FIND, [scene])).filter(([a, b]) => !allowed(scene, a, b));
  // Counted when the same pair is in the same place in two samples running.
  const key = `${w}x${h}/${scene}`;
  const prev = last.get(key) || new Set();
  const now = new Set(hits.map((x) => `${x[0]}|${x[1]}|${x[4]}`));
  last.set(key, now);
  return hits.filter((x) => prev.has(`${x[0]}|${x[1]}|${x[4]}`)).map(([a, b, ox, oy]) => `"${a}" / "${b}" (${ox}x${oy}px)`);
});
report("overlap", res, { allow: ALLOW });
