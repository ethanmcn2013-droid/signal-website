// Legibility check: every visible text box in a stage is drawn at 10.5px or more (12px on phones), after the stage's
// scale. Hand-placed, not from the canvas port. Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
// Round 3, PR 5b (pr5-laptop-polish.md, section 3): the wedding tools are held to 11px on a desktop (1081px and up).
// The board and the Timeline still draw some text at 10.7 to 10.9px at 1280 wide, so they keep 10.5px until their own
// type is raised; add a scene to DESKTOP_11 when it passes.
//
//   BASE=http://localhost:3242/ node scripts/landing/legible-check.mjs
//
// The drawn size is the computed font size times the scale of the canvas (.fc-in) or board window (.win.bv) that
// holds the text. Text inside [data-artwork] is exempt: the card's fine print, the QR label. Never a thing to read.
// A 1366 x 768 laptop at 125% zoom (1093 x 614, eval run 1) is the one exception: there frame and caption bar must
// share the screen, so the stages follow the height and their smallest type draws smaller in CSS pixels (8.2 on the
// board, 8.96 on the Timeline). That size alone is held to 8.1 CSS px (8.2 rounded): at 125% zoom, 10.25 of the screen's own
// pixels, against the 10.5 floor everywhere else.
import { walk, report } from "./walk.mjs";
import { ZOOMED } from "./sizes.mjs";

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

/** Scenes held to 11px on a desktop. */
const DESKTOP_11 = new Set(["tools"]);
const floor = ({ scene, phone, w, h }) => (phone ? 12 : ZOOMED(w, h) ? 8.1 : w >= 1081 && DESKTOP_11.has(scene) ? 11 : 10.5);
const res = await walk("legible", (page, ctx) => page.evaluate(PROBE, [ctx.scene, floor(ctx)]));
report("legible", res);
