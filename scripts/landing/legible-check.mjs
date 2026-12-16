// Legibility check: every visible text box in a stage is drawn at 10.5px or more (12px on phones), after the stage's
// scale. Hand-placed, not from the canvas port. Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
//
//   BASE=http://localhost:3242/ node scripts/landing/legible-check.mjs
//
// The drawn size is the computed font size times the scale of the canvas (.fc-in) or board window (.win.bv) that
// holds the text. Text inside [data-artwork] is exempt: the card's fine print, the QR label. Never a thing to read.
import { walk, report } from "./walk.mjs";

const PROBE = ([id, min]) => {
  const lc = window.__lc;
  const out = [];
  for (const st of lc.stages(id)) {
    const sr = st.getBoundingClientRect();
    if (sr.width < 2 || sr.height < 2) continue;
    const done = new Set();
    for (const b of lc.text(st)) {
      if (done.has(b.el)) continue;
      done.add(b.el);
      if (b.x + b.w < sr.left || b.x > sr.right || b.y + b.h < sr.top || b.y > sr.bottom) continue;
      if (lc.clippedAway(b, b.el, st)) continue;
      if (b.el.closest("[data-artwork]")) continue;
      const px = parseFloat(getComputedStyle(b.el).fontSize) * lc.k(b.el);
      if (px < min) out.push(`"${b.t}" under ${min}px (drawn at ${px.toFixed(1)}px)`);
    }
  }
  return out;
};

const res = await walk("legible", (page, { scene, phone }) => page.evaluate(PROBE, [scene, phone ? 12 : 10.5]));
report("legible", res);
