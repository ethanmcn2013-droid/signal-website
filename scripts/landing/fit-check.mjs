// Fit check: every stage is wide enough, centred in its column, and cuts nothing off; on phones the thing the film is
// acting on is on screen. Hand-placed, not from the canvas port. Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
//
//   BASE=http://localhost:3242/ node scripts/landing/fit-check.mjs
//
// - Wide enough (1081px and up): the stage is at least min(column, 900) - 1 px wide (720 at 1093x614, a laptop at 125% zoom) (960 until round 3, PR 5, where the floor follows the height); the column is the stage's
//   nearest .wrap or .dk-canvas content box.
// - Centred: its left and right gaps to that column differ by 2px at most.
// - Nothing cut off: no visible text box inside the stage crosses the stage's edges, and none is cut by an
//   element with overflow hidden inside it (unless that element has data-clip="ok"). The film bar's caption is
//   never cut by its ellipsis.
// - Bar on screen (1081px and up; round 3, PR 5): with the frame just under the header (header + 12px), the film
//   bar's bottom is inside the viewport.
// - On screen (phones): the element marked data-film-focus has its centre inside the viewport.
import { walk, report } from "./walk.mjs";
import { ZOOMED } from "./sizes.mjs";

const PROBE = ([id, phone, floorW]) => {
  const lc = window.__lc;
  const out = [];
  const vw = innerWidth, vh = innerHeight;
  for (const st of lc.stages(id)) {
    const sr = st.getBoundingClientRect();
    if (sr.width < 2 || sr.height < 2) continue;
    const name = id === "sample" ? "board window" : "stage";
    if (vw >= 1081) {
      const col = lc.column(st);
      if (col) {
        const need = Math.min(col.width, floorW) - 1;
        if (sr.width < need) out.push(`${name} too narrow: ${Math.round(sr.width)}px in a ${Math.round(col.width)}px column (needs ${Math.round(need)}) (w)`);
        const gl = sr.left - col.left, gr = col.right - sr.right;
        if (Math.abs(gl - gr) > 2) out.push(`${name} off centre: gaps ${Math.round(gl)}px left, ${Math.round(gr)}px right (c)`);
      }
    }
    for (const b of lc.text(st)) {
      if (b.x + b.w < sr.left || b.x > sr.right || b.y + b.h < sr.top || b.y > sr.bottom) continue; // wholly outside: not drawn
      if (lc.clippedAway(b, b.el, st)) continue;
      if (b.el.closest("[data-clip='ok']")) continue; // a deliberate clip: a rolling figure's mask, a closing button
      // Where the box is, so a failure counts only when it holds still (stable() below): motion through an edge is not a fault.
      const at = `@${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.w)}`;
      if (b.x < sr.left - 1 || b.x + b.w > sr.right + 1 || b.y < sr.top - 1 || b.y + b.h > sr.bottom + 1) {
        out.push(`text crosses the ${name}'s edge: "${b.t}" (${at})`);
        continue;
      }
      for (let e = b.el; e && e !== st; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
        if (e.closest("[data-clip='ok']")) break;
        const r = e.getBoundingClientRect();
        const cutY = (cs.overflowY !== "visible") && (b.y < r.top - 1 || b.y + b.h > r.bottom + 1) && e.scrollHeight > e.clientHeight + 1;
        const cutX = (cs.overflowX !== "visible") && (b.x < r.left - 1 || b.x + b.w > r.right + 1);
        if (cutY || cutX) { out.push(`text cut off by .${(e.className && e.className.toString().split(" ")[0]) || e.tagName}: "${b.t}" (${at})`); break; }
      }
    }
  }
  const root = lc.root(id);
  // Bar on screen (desktop): with the stage scrolled so its frame sits just under the header (12px below it), the
  // bottom of its film bar is inside the viewport. Measured from the layout as it is, so no scroll is needed.
  if (root && vw >= 1081) {
    const hdr = parseFloat(getComputedStyle(document.querySelector(".ss") || document.body).getPropertyValue("--hdr-h")) || 72;
    for (const st of lc.stages(id)) {
      // The board's window travels in from below while the messages fly into it: measure from its wrapper's top.
      const sr = (id === "sample" ? document.getElementById("sample") : st).getBoundingClientRect();
      if (sr.width < 2 || sr.height < 2) continue;
      const bar = id === "sample" ? root.querySelector(".bf-bar") : st.closest(".fs")?.querySelector(":scope > .fb");
      if (!bar) continue;
      const br = bar.getBoundingClientRect();
      const bottom = hdr + 12 + (br.bottom - sr.top);
      if (bottom > vh + 1) out.push(`film bar below the screen with the ${id === "sample" ? "board window" : "stage"} under the header: its bottom at ${Math.round(bottom)}px in ${vh} (${Math.round(st.offsetHeight * lc.k(st) || sr.height)}px frame, ${Math.round(br.height)}px bar)`);
    }
  }
  if (root && vw >= 1081) {
    for (const cap of root.querySelectorAll(".fb-cap")) {
      if (lc.opacity(cap) < 0.5) continue;
      const t = cap.querySelector(".fb-cap-t") || cap;
      // The caption's own words (a closing link pill may sit on its own row under them): count their line boxes.
      const tops = new Set();
      const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
      let n, words = "";
      while ((n = w.nextNode())) {
        if (n.parentElement.closest(".fb-cap-a") || !n.textContent.trim()) continue;
        words += n.textContent;
        const r = document.createRange(); r.selectNodeContents(n);
        for (const b of r.getClientRects()) if (b.width > 1) tops.add(Math.round(b.top / 4));
      }
      const cut = t.scrollWidth > t.clientWidth + 1 || cap.scrollWidth > cap.clientWidth + 1;
      if (cut) out.push(`caption cut by the ellipsis: "${words.trim().slice(0, 50)}"`);
      else if (tops.size > 1) out.push(`caption on ${tops.size} lines: "${words.trim().slice(0, 50)}"`);
    }
  }
  if (root && phone) {
    for (const f of root.querySelectorAll("[data-film-focus]")) {
      if (lc.opacity(f) < 0.5) continue;
      const r = f.getBoundingClientRect();
      // Gone from the stage (a sheet sliding away under its edge): no longer what the film shows.
      const st = f.closest(".fs-frame, .win.bv");
      if (st && lc.clippedAway({ x: r.left, y: r.top, w: r.width, h: r.height }, f, st)) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < 0 || cx > vw || cy < 0 || cy > vh) out.push(`the film's focus is off screen: ${f.tagName.toLowerCase()}.${(f.className || "").toString().split(" ")[0]} at ${Math.round(cx)},${Math.round(cy)}`);
    }
  }
  return out;
};

const widths = [];
// A failure tagged with a position counts when the same text is in the same place in two samples running.
const last = new Map();
const stable = (key, list) => {
  const prev = last.get(key) || new Set();
  last.set(key, new Set(list));
  return list.filter((m) => !/ \(@[^)]*\)$/.test(m) || prev.has(m));
};
const res = await walk("fit", async (page, { scene, phone, w, h, at }) => {
  if (at < 300) {
    const m = await page.evaluate(([id]) => { const lc = window.__lc; const st = lc.stage(id); if (!st) return null; const r = st.getBoundingClientRect(); const c = lc.column(st); return { w: Math.round(r.width), h: Math.round(r.height), col: c ? Math.round(c.width) : null }; }, [scene]);
    if (m) widths.push({ size: `${w}x${h}`, scene, ...m });
  }
  // The stage's floor: 900px, and 720px on a laptop at 125% zoom (film/stage.css), where frame and bar share the screen.
  return stable(`${w}x${h}/${scene}`, await page.evaluate(PROBE, [scene, phone, ZOOMED(w, h) ? 720 : 900]));
});
report("fit", res, { stageWidths: widths });
for (const x of widths) console.log(`width ${x.size} ${x.scene}: stage ${x.w}x${x.h}, column ${x.col}`);
