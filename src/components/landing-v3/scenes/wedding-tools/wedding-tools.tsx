"use client";
/**
 * What your couples get: the wedding tools, drawn for the page. One number, 80, carried through three
 * tools. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/02-wedding-tools.md. The three tools are drawn natively at the size they are
 * shown (guests-view.tsx, money-view.tsx, seating-view.tsx, caterer-sheet.tsx), from one list of households
 * (tools-data.ts). The film is the shared kit's (../../film): ten beats in three chapters, about 30 seconds,
 * played twice and then resting on the full room.
 *
 * The 80 chip. One element (.wt-chip) on its own layer (.wt-fly) above the stage and the film bar, so it
 * can cross between them. It is born out of the Guests headline, docks in the bar beside the caption (on
 * a phone, in the card's top strip), and flies into each tool: it grows into the tool's own "80" until
 * its figures sit exactly on the tool's figures, and becomes them; then it lifts out of them again and
 * flies home. Every flight is one Web Animation on the film clock: a slight arc, a lift (a little larger,
 * a deeper shadow), a 2 degree lean into the move, upright by 85%, set down through 1.02 and 0.995. The
 * same 2px pill ring draws round the 80 it lands on, at beats 3, 4, 6 and 9.
 *
 * Each beat has a run (its motion, every animation handed to ctx.track, so pause holds it and ?slow
 * stretches it) and a settle (its finished picture, at once). A picture is one Pic; apply() draws it.
 *
 * For the visitor: a click on the stage pauses (kit); the three tabs in the stage's strip, like the
 * chapter rail, seek to their chapter while the film plays and switch between the three tools once it
 * has ended; rows and tables lift 1px under the pointer.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CURVE, FilmPointer, FilmStage, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion, useScene } from "../../motion/scene";
import { CatererSheet } from "./caterer-sheet";
import { GuestsView, guestsWords, replyWord } from "./guests-view";
import { MoneyView, RING, moneyWords } from "./money-view";
import { SeatingView, seatingWords } from "./seating-view";
import { COUPLE, DATE_SHORT, LYNCH, VENUE, dinnerFor, euro, guestCounts, money, type Moment } from "./tools-data";
import "./wedding-tools.css";

/* ── The film's words: exact copy from the plan ─────────────────────── */

type ViewKey = "guests" | "money" | "seating";

export const CHAPTERS: Array<{ key: ViewKey; label: string }> = [
  { key: "guests", label: "Guests" },
  { key: "money", label: "Money" },
  { key: "seating", label: "Seating" },
];

export const SCRIPT = [
  { id: "people", chapter: "guests", caption: "Start with the people.", hold: 2400, lead: "none" },
  { id: "reply", chapter: "guests", caption: "Each household replies together, on their own link.", hold: 3200, lead: "type" },
  { id: "number", chapter: "guests", caption: "One number for the venue.", hold: 3300, lead: 200 },
  { id: "price", chapter: "money", caption: "The same 80, now with a price.", hold: 3000, lead: 120 },
  { id: "paid", chapter: "money", caption: "Paid, and the budget is already up to date.", hold: 3000, lead: "none" },
  { id: "seat", chapter: "seating", caption: "Now give everyone a seat.", hold: 2800, lead: 120 },
  { id: "drag", chapter: "seating", caption: "Drag a household. They sit together.", hold: 3200, lead: "none" },
  { id: "placed", chapter: "seating", caption: "Everyone has a place.", hold: 2600, lead: "none" },
  { id: "caterer", chapter: "seating", caption: "And the caterer has the same 80.", hold: 4300, lead: "none" },
  {
    id: "close",
    chapter: "seating",
    caption: "Every couple you book gets this.",
    link: { text: "See what it does for the venue.", href: "#venues" },
    hold: 2400,
    lead: "none",
  },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead" | "link">>;

const FIRST_OF: Record<ViewKey, string> = { guests: "people", money: "price", seating: "seat" };

export const DESCRIPTION =
  `A film of the couple's three tools, for ${COUPLE} at ${VENUE}, in three parts. Guests: 76 are coming to dinner. ` +
  "The Lynch household replies on their own link, all four of them coming, and the count goes to 80. A chip reading 80 for dinner lifts out of the count. " +
  "Money: the chip lands on the dinner and drinks row, which is priced for the same 80, 73 adults and 7 children, €7,215, about €605 under a €24,500 budget. " +
  "A €900 payment to the photographer is marked as paid and the share paid goes from 23% to 27%. " +
  "Seating: 76 of 80 are seated. The Lynches are dragged to the Rowan table and sit together, 80 of 80. " +
  "Then the caterer's sheet slides up, and the chip lands on its line: 80 for dinner, 73 adults and 7 children.";

/* ── The picture ─────────────────────────────────────────────────────── */

type Ptr = null | "lynch" | "send" | "pay" | "tray" | "rowan";
type Pic = {
  view: ViewKey;
  /** The Lynches have replied (their row says Coming). */
  replied: boolean;
  /** The Guests headline, and the tally with it. */
  guestsN: number;
  /** Money reads the 80 (before: priced for 76). */
  priced: boolean;
  /** The 900 to Lark Studio is paid. */
  paid: boolean;
  /** The Lynches are at Rowan. */
  seated: boolean;
  seatN: number;
  /** The "Still to seat" tray is on show. */
  tray: boolean;
  sheet: boolean;
  chip: "none" | "dock";
  ptr: Ptr;
};

const P0: Pic = { view: "guests", replied: false, guestsN: 76, priced: false, paid: false, seated: false, seatN: 76, tray: true, sheet: false, chip: "none", ptr: null };

/** The finished picture of each beat, in order. */
export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { ptr: "lynch" },
    { replied: true, ptr: null },
    { guestsN: 80, chip: "dock" },
    { view: "money", priced: true },
    { paid: true },
    { view: "seating" },
    { seated: true },
    { seatN: 80, tray: false },
    {},
    {},
  ];
  const out: Pic[] = [];
  let cur = P0;
  for (const s of steps) {
    cur = { ...cur, ...s };
    out.push(cur);
  }
  return out;
})();
const FINISHED = PICS[PICS.length - 1];

/* ── Curves ──────────────────────────────────────────────────────────── */

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const c = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = x;
    for (let i = 0; i < 24; i++) {
      const v = c(x1, x2, u);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return c(y1, y2, u);
  };
}
const GROW = bezier(0.2, 0, 0, 1);
const EASE_AT = bezier(0.23, 1, 0.32, 1);
const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/* ── The scene: draws pictures and plays beats on the DOM ───────────── */

type Box = { x: number; y: number; w: number; h: number };
type Place = { x: number; y: number; s: number };
/** A chip landing: on a bare "80" (num) or on the words "80 for dinner" (line). */
type Kind = "num" | "line";

const PHONE = "(max-width: 1080px)";

function createScene(root: HTMLElement, film: HTMLElement, pointer: Pointer) {
  const q = <T extends Element = HTMLElement>(sel: string, from: ParentNode = root) => from.querySelector<T>(sel)!;
  const fly = q(".wt-fly", film);
  const el = {
    views: {
      guests: q('[data-view="guests"]'),
      money: q('[data-view="money"]'),
      seating: q('[data-view="seating"]'),
    } as Record<ViewKey, HTMLElement>,
    tabs: Array.from(root.querySelectorAll<HTMLElement>("[data-tab]")),
    tabI: q(".wt-tab-i"),
    dockM: q(".wt-dock-m"),
    // Guests
    gN: q('[data-n="guests"]'),
    lynch: q(`[data-hh="${LYNCH}"]`),
    lynchSt: q(`[data-hh="${LYNCH}"] .wt-st`),
    reply: q("[data-reply]"),
    send: q('[data-btn="send"]'),
    segs: { coming: q('[data-seg="coming"]'), cannot: q('[data-seg="cannot"]'), none: q('[data-seg="none"]') },
    tally: { coming: q('[data-n="coming"]'), cannot: q('[data-n="cannot"]'), none: q('[data-n="none"]') },
    // Money
    under: q('[data-n="under"]'),
    planned: q('[data-n="planned"]'),
    planned2: q('[data-n="planned2"]'),
    dinnerN: q('[data-n="dinner-n"]'),
    dinnerD: q('[data-n="dinner-d"]'),
    dinnerAmt: q('[data-n="dinner-amt"]'),
    dinnerRow: q('[data-cost="dinner"]'),
    dinnerP: q('[data-cost="dinner"] .wt-row-p'),
    pay: q('[data-btn="pay"]'),
    paidMark: q("[data-paid]"),
    ringF: q<SVGCircleElement>(".wt-ring-f"),
    pct: q('[data-n="pct"]'),
    paid: q('[data-n="paid"]'),
    // Seating
    seated: q('[data-n="seated"]'),
    tray: q("[data-tray]"),
    done: q("[data-done]"),
    hh: q("[data-carry]"),
    hhIn: q(".wt-hh-in"),
    rowan: q('[data-t="rowan"] .wt-t-o'),
    rowanSeats: [5, 6, 7, 8].map((i) => q(`[data-seat="rowan-${i}"]`)),
    // The sheet
    dim: q("[data-dim]"),
    sheet: q("[data-sheet]"),
    // What lands
    eighty: {
      guests: q('[data-eighty="guests"]'),
      dinner: q('[data-eighty="dinner"]'),
      seats: q('[data-eighty="seats"]'),
      sheet: q('[data-eighty="sheet"]'),
    },
    sheetLine: q('[data-eighty="sheet"]'),
    // The flying layer
    chip: q(".wt-chip", fly),
    chipN: q(".wt-chip-n", fly),
    chipFace: q(".wt-chip-face", fly),
    chipDot: q(".wt-chip-dot", fly),
    chipL: q(".wt-chip-l", fly),
    chipSh: q(".wt-chip-sh", fly),
    ring: q(".wt-ringo", fly),
    ringSvg: q<SVGSVGElement>(".wt-ringo svg", fly),
    ringRect: q<SVGRectElement>(".wt-ringo rect", fly),
  };
  let cur: Pic = P0;
  let drawn = false;
  const phone = () => {
    try {
      return window.matchMedia(PHONE).matches;
    } catch {
      return false;
    }
  };

  /* Where things are. The pointer works in the scene's pixels; the chip and ring in the fly layer's. */
  const relTo = (o: Element, r: DOMRect): Box => {
    const b = o.getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  const box = (e: Element) => relTo(root, e.getBoundingClientRect());
  const fbox = (e: Element) => relTo(fly, e.getBoundingClientRect());
  const fpH = () => parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 20;
  /** The pointer's tip on a control: towards its lower right, so the pointer hangs off it and never covers its words. */
  const tipOn = (e: Element): Pt => {
    const b = box(e);
    const h = fpH();
    return { x: b.x + b.w - Math.min(10, b.w * 0.14) - (h * 4) / 24, y: b.y + b.h - Math.min(8, b.h * 0.25) - (h * 3) / 24 };
  };
  const mid = (e: Element): Pt => {
    const b = box(e);
    const h = fpH();
    return { x: b.x + b.w * 0.5 - (h * 4) / 24, y: b.y + b.h * 0.55 - (h * 3) / 24 };
  };
  const ptrAt = (k: Exclude<Ptr, null>): Pt => {
    switch (k) {
      case "lynch":
        return tipOn(el.lynchSt);
      case "send":
        return tipOn(el.send);
      case "pay":
        return tipOn(el.pay);
      case "tray":
        return mid(el.hh);
      case "rowan":
        return mid(el.rowan);
    }
  };

  /* The chip's places. */
  const chipSize = () => ({ w: el.chip.offsetWidth, h: el.chip.offsetHeight });
  // The figures' box inside the chip (the words sit in .wt-chip-t, which is the figures' offset parent).
  const numIn = () => {
    const t = el.chipN.parentElement as HTMLElement;
    return { x: t.offsetLeft + el.chipN.offsetLeft, y: t.offsetTop + el.chipN.offsetTop, w: el.chipN.offsetWidth, h: el.chipN.offsetHeight };
  };
  function dockPlace(): Place {
    const c = chipSize();
    if (phone()) {
      const d = fbox(el.dockM);
      return { x: d.x + d.w - c.w, y: d.y + (d.h - c.h) / 2, s: 1 };
    }
    const cap = film.querySelector(".fb-cap");
    const btn = film.querySelector(".fb-btn");
    if (!cap || !btn) return { x: 0, y: 0, s: 1 };
    const a = fbox(cap);
    const b = fbox(btn);
    return { x: a.x, y: b.y + b.h / 2 - c.h / 2, s: 1 };
  }
  /** The chip's place when its figures sit exactly on a tool's own "80". */
  function onto(target: Element): Place {
    const num = target.querySelector("[data-n]") ?? target;
    const r = fbox(num);
    const n = numIn();
    const s = r.w / Math.max(1, n.w);
    return { x: r.x - s * n.x, y: r.y + r.h / 2 - s * (n.y + n.h / 2), s };
  }
  const tf = (p: Place, r = 0, k = 1) => {
    const c = chipSize();
    // One form for every place, so a flight's keyframes interpolate function by function. Lean and lift about the chip's middle, so it tilts and grows in place.
    const hw = (c.w * p.s) / 2;
    const hh = (c.h * p.s) / 2;
    return `translate(${(p.x + hw).toFixed(2)}px, ${(p.y + hh).toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${k.toFixed(4)}) translate(${(-hw).toFixed(2)}px, ${(-hh).toFixed(2)}px) scale(${p.s.toFixed(4)})`;
  };

  /* Words and marks. */
  const setTally = (n: number) => {
    const g = guestCounts(n >= 80 ? "after" : "before");
    const none = g.invited - n - g.cannot;
    const pct = (v: number) => `${((v / g.invited) * 100).toFixed(3)}%`;
    el.segs.coming.style.width = pct(n);
    el.segs.cannot.style.width = pct(g.cannot);
    el.segs.none.style.width = pct(none);
    el.tally.coming.textContent = String(n);
    el.tally.cannot.textContent = String(g.cannot);
    el.tally.none.textContent = String(none);
  };
  const setStatus = (st: Element, r: "coming" | "none") => {
    (st as HTMLElement).dataset.st = r;
    st.querySelector("[data-st-w]")!.textContent = replyWord(r);
  };
  const moneyAt = (priced: boolean, paidPhoto: boolean) => {
    const m: Moment = priced ? "after" : "before";
    return { m: money(m, paidPhoto), d: dinnerFor(m) };
  };
  const ringOff = (pct: number) => String(RING.c * (1 - pct / 100));
  const setMoney = (priced: boolean, paidPhoto: boolean) => {
    const { m, d } = moneyAt(priced, paidPhoto);
    el.under.textContent = euro(m.under);
    el.planned.textContent = euro(m.planned);
    el.planned2.textContent = euro(m.planned);
    el.dinnerN.textContent = String(d.people);
    el.dinnerD.textContent = `${d.adults} adults and ${d.children} children`;
    el.dinnerAmt.textContent = euro(d.amount);
    el.pct.textContent = String(m.paidPct);
    el.paid.textContent = euro(m.paid);
    el.ringF.style.strokeDashoffset = ringOff(m.paidPct);
    el.pay.style.opacity = paidPhoto ? "0" : "1";
    el.paidMark.classList.toggle("is-on", paidPhoto);
  };
  const setSeats = (seated: boolean) => {
    el.rowanSeats.forEach((s) => s.classList.toggle("is-on", seated));
    el.hh.style.opacity = seated ? "0" : "1";
    el.hh.style.transform = "";
  };
  const placeTabs = (v: ViewKey) => {
    for (const t of el.tabs) {
      const on = t.dataset.tab === v;
      t.classList.toggle("is-on", on);
      t.setAttribute("aria-pressed", on ? "true" : "false");
    }
    const t = el.tabs.find((x) => x.dataset.tab === v);
    if (t) {
      el.tabI.style.width = `${t.offsetWidth}px`;
      el.tabI.style.transform = `translateX(${t.offsetLeft}px)`;
    }
  };

  const slowNow = () => readMotion().slow || 1;
  /**
   * A view changing outside a beat (a seek, a replay, a tab): through the paper ground, never a hard cut.
   * What leaves is a still copy of the picture that was on screen, so the numbers it fades out with are the
   * ones the visitor was reading; a seek draws several pictures in one go, and only the first is copied.
   */
  let shown: ViewKey = "guests";
  let leaving: HTMLElement | null = null;
  let fadeTo: ViewKey | null = null;
  const fades: Animation[] = [];
  const stopFades = () => {
    fades.splice(0).forEach((a) => a.cancel());
    leaving?.remove();
    leaving = null;
    fadeTo = null;
  };
  const crossfade = () => {
    const to = shown;
    const copy = leaving;
    if (!copy || fadeTo === null) return;
    fadeTo = null;
    const k = slowNow();
    const out = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 * k, easing: CURVE.in, fill: "forwards" });
    out.finished.then(() => {
      if (leaving === copy) leaving = null;
      copy.remove();
    }, () => {});
    fades.push(out);
    fades.push(el.views[to].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 * k, delay: 180 * k, easing: CURVE.ease, fill: "backwards" }));
  };
  const setView = (v: ViewKey, quiet: boolean) => {
    const was = shown;
    if (quiet) stopFades();
    else if (drawn && was !== v && fadeTo === null) {
      stopFades();
      const copy = el.views[was].cloneNode(true) as HTMLElement;
      copy.removeAttribute("data-view");
      copy.dataset.on = "0";
      copy.classList.add("wt-leaving");
      el.views[was].parentElement!.appendChild(copy);
      leaving = copy;
      fadeTo = v;
      queueMicrotask(crossfade);
    }
    shown = v;
    for (const k of Object.keys(el.views) as ViewKey[]) {
      el.views[k].style.opacity = k === v ? "1" : "0";
      el.views[k].dataset.on = k === v ? "1" : "0";
    }
    placeTabs(v);
  };

  const placeChip = (p: Pic) => {
    film.dataset.chip = p.chip;
    film.style.setProperty("--wt-chip-w", `${el.chip.offsetWidth}px`);
    if (p.chip === "none") {
      el.chip.style.opacity = "0";
      return;
    }
    el.chip.style.opacity = "1";
    el.chip.style.transform = tf(dockPlace());
  };

  /** Draw a picture. quiet: at the end of a beat's own motion (no cross-fade). */
  function apply(p: Pic, quiet = false) {
    setView(p.view, quiet);
    cur = p;
    // Guests
    el.gN.textContent = String(p.guestsN);
    setTally(p.guestsN);
    setStatus(el.lynchSt, p.replied ? "coming" : "none");
    el.lynch.classList.toggle("is-hover", p.ptr === "lynch");
    el.reply.style.opacity = "0";
    el.reply.style.visibility = "hidden";
    // Money
    setMoney(p.priced, p.paid);
    // Seating
    setSeats(p.seated);
    el.seated.textContent = String(p.seatN);
    el.tray.style.opacity = p.tray ? "1" : "0";
    el.done.style.opacity = p.tray ? "0" : "1";
    el.dim.style.opacity = p.sheet ? "1" : "0";
    el.sheet.style.transform = p.sheet ? "none" : "translateY(112%)";
    el.sheet.style.visibility = p.sheet ? "visible" : "hidden";
    // What flies
    el.ring.style.opacity = "0";
    placeChip(p);
    if (p.ptr) pointer.show(ptrAt(p.ptr));
    else pointer.hide();
    drawn = true;
  }

  /** Lay the picture out again after a resize: the chip, the tabs and the pointer follow their places. */
  function relayout() {
    if (!drawn) return;
    placeTabs(cur.view);
    placeChip(cur);
    if (cur.ptr) pointer.place(ptrAt(cur.ptr));
  }

  /** A colour token, resolved, for an animation's keyframes. */
  const tok = (name: string) => getComputedStyle(root).getPropertyValue(name).trim() || "transparent";

  return {
    el,
    fly,
    film,
    apply,
    relayout,
    setView,
    setTally,
    setStatus,
    setMoney,
    moneyAt,
    ringOff,
    box,
    fbox,
    ptrAt,
    dockPlace,
    onto,
    tf,
    tok,
    chipSize,
    get cur() {
      return cur;
    },
    set cur(p: Pic) {
      cur = p;
    },
  };
}
type Scene = ReturnType<typeof createScene>;

/* ── One beat's motion ──────────────────────────────────────────────── */

type AnimOpts = { d: number; delay?: number; e?: string; fill?: FillMode };
type AnimFn = (e: Element | null | undefined, kf: Keyframe[], o: AnimOpts) => Animation | null;
/** at(ms) waits until ms after the beat's motion began; now() is the last time waited for. Animation delays count from now(). */
type Kit = { ctx: BeatCtx; A: AnimFn; at: (ms: number) => Promise<void>; now: () => number; s: Scene; ptr: Pointer };

/** The chip's flight: one tracked animation of its transform, sampled, plus its face and its shadow. */
const FLY_MS = 560;
function flight(k: Kit, from: Place, to: Place, o: { at: number; ms?: number; mode: "lift" | "drop" | "hop"; kind?: Kind; settle?: boolean }) {
  const { A, s } = k;
  const ms = o.ms ?? FLY_MS;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  // A slight arc: it bows away from the straight line, up where it can, the way a hand lifts a thing.
  const bow = Math.min(90, len * 0.16);
  let nx = -dy / len;
  let ny = dx / len;
  // Across, it bows up; up or down the stage, it bows inwards (to the right), never off the stage's edge.
  if (Math.abs(dx) >= Math.abs(dy) ? ny > 0 : nx < 0) {
    nx = -nx;
    ny = -ny;
  }
  const lean = 2 * Math.sign(dx || 1);
  const N = 36;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const g = GROW(t);
    const arc = 4 * g * (1 - g);
    const p: Place = { x: from.x + dx * g + nx * bow * arc, y: from.y + dy * g + ny * bow * arc, s: from.s + (to.s - from.s) * g };
    const r = t < 0.3 ? lean * (t / 0.3) : t < 0.85 ? lean * (1 - (t - 0.3) / 0.55) : 0;
    const lift = 1 + 0.07 * Math.sin(Math.PI * t);
    frames.push({ offset: t, transform: s.tf(p, r, lift) });
  }
  A(s.el.chip, frames, { d: ms, delay: o.at, e: "linear" });
  // The lift's shadow: deepest mid-flight.
  A(s.el.chipSh, [{ opacity: 0.25 }, { opacity: 1, offset: 0.45 }, { opacity: 0.25 }], { d: ms, delay: o.at, e: "linear" });
  // Its face: the pill and the dot belong to the chip; on a tool's "80" only the figures (and on a line, the words) remain.
  const lbl = o.kind === "num";
  if (o.mode === "lift") {
    A(s.el.chip, [{ opacity: 0 }, { opacity: 1 }], { d: 90, delay: o.at, e: "linear" });
    A(s.el.chipFace, [{ opacity: 0 }, { opacity: 0, offset: 0.12 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }], { d: ms, delay: o.at, e: "linear" });
    if (lbl) A(s.el.chipL, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { d: ms, delay: o.at, e: "linear" });
  } else if (o.mode === "drop") {
    A(s.el.chipFace, [{ opacity: 1 }, { opacity: 1, offset: 0.18 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }], { d: ms, delay: o.at, e: "linear" });
    if (lbl) A(s.el.chipL, [{ opacity: 1 }, { opacity: 1, offset: 0.08 }, { opacity: 0, offset: 0.42 }, { opacity: 0 }], { d: ms, delay: o.at, e: "linear" });
    // It becomes the tool's own figures: the copy goes once it lies exactly on them.
    A(s.el.chip, [{ opacity: 1 }, { opacity: 0 }], { d: 140, delay: o.at + ms, e: "linear" });
  }
  // Set down: a 260ms settle through 1.02 and 0.995.
  if (o.settle !== false && o.mode !== "drop") {
    A(
      s.el.chip,
      [1, 1.02, 0.995, 1].map((sc, i) => ({ offset: i / 3, transform: s.tf(to, 0, sc) })),
      { d: 260, delay: o.at + ms, e: CURVE.ease, fill: "forwards" },
    );
  }
  return o.at + ms + (o.mode === "drop" ? 140 : o.settle === false ? 0 : 260);
}

/** The ring: 2px, a pill round the 80, drawn over 220ms, held 1200ms, gone over 200ms. Always the same. */
const RING_HOLD = 1200;
function ringRound(k: Kit, target: Element, at: number) {
  const { s, A } = k;
  // Round the figures themselves, not the line box: a pill a little taller than the digits' cap height.
  const r = s.fbox(target);
  const fs = parseFloat(getComputedStyle(target).fontSize) || r.h;
  const padX = Math.max(7, fs * 0.2);
  const h = Math.max(fs * 0.7 + 12, fs * 1.02);
  const w = r.w + padX * 2;
  const cy = r.y + r.h / 2 + fs * 0.03;
  const ring = s.el.ring;
  ring.style.left = `${r.x - padX}px`;
  ring.style.top = `${cy - h / 2}px`;
  ring.style.width = `${w}px`;
  ring.style.height = `${h}px`;
  s.el.ringSvg.setAttribute("viewBox", `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
  const rr = s.el.ringRect;
  rr.setAttribute("x", "1");
  rr.setAttribute("y", "1");
  rr.setAttribute("width", String(Math.max(1, w - 2)));
  rr.setAttribute("height", String(Math.max(1, h - 2)));
  rr.setAttribute("rx", String(Math.max(1, h / 2 - 1)));
  A(ring, [{ opacity: 1 }, { opacity: 1, offset: (220 + RING_HOLD) / (220 + RING_HOLD + 200) }, { opacity: 0 }], { d: 220 + RING_HOLD + 200, delay: at, e: "linear" });
  A(rr, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 220, delay: at, e: CURVE.ease });
  return at + 220 + RING_HOLD + 200;
}

/* ── The section ────────────────────────────────────────────────────── */

export function WeddingTools() {
  const { ref: secRef } = useScene<HTMLElement>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const trackRef = useRef<(a: Animation) => Animation>((a) => a);
  const { ref: ptrRef, pointer: ptrCtl } = usePointer({ track: (a) => trackRef.current(a) });
  const ptr = useMemo(() => ({ pointer: ptrCtl }), [ptrCtl]);
  const [head, setHead] = useState("180px");

  // The scene is made before the film mounts (layout effects run before the film's effect).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const filmEl = filmRef.current;
    if (!root || !filmEl) return;
    sceneRef.current = createScene(root, filmEl, ptr.pointer);
    const ro = new ResizeObserver(() => sceneRef.current?.relayout());
    ro.observe(filmEl);
    document.fonts?.ready.then(() => sceneRef.current?.relayout()).catch(() => {});
    return () => {
      ro.disconnect();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- made once; the pointer controller is stable
  }, []);

  // The head block's height goes into the stage's height budget: from the head's top to the stage's top.
  useEffect(() => {
    const h = headRef.current;
    const f = filmRef.current;
    if (!h || !f) return;
    const ro = new ResizeObserver(() => {
      const gap = f.getBoundingClientRect().top - h.getBoundingClientRect().top;
      setHead(`${Math.ceil(gap)}px`);
    });
    ro.observe(h);
    return () => ro.disconnect();
  }, []);

  const beats = useMemo<Beat[]>(() => {
    const S = () => sceneRef.current!;
    const run =
      (i: number, body: (k: Kit) => Promise<void>) =>
      async (ctx: BeatCtx): Promise<void> => {
        // A beat plays from the previous beat's finished picture, and lands exactly on its own.
        S().cur = i === 0 ? P0 : PICS[i - 1];
        const list: Animation[] = [];
        const track = (a: Animation) => {
          list.push(a);
          return ctx.track(a);
        };
        trackRef.current = track;
        const A: AnimFn = (e, kf, o) => {
          if (!e) return null;
          return track(e.animate(kf, { duration: o.d, delay: o.delay ?? 0, easing: o.e ?? CURVE.ease, fill: o.fill ?? "both" }));
        };
        let t = 0;
        const at = (ms: number) =>
          new Promise<void>((r) =>
            ctx.at(ms, () => {
              t = Math.max(t, ms);
              r();
            }),
          );
        await body({ ctx, A, at, now: () => t, s: S(), ptr: ptr.pointer });
        await Promise.allSettled(list.map((a) => a.finished));
        if (ctx.cancelled) return;
        for (const a of list) a.cancel();
        ptr.pointer.place(ptr.pointer.pos);
        S().apply(PICS[i], true);
      };
    const settle = (i: number) => () => S().apply(PICS[i]);
    const press = async (k: Kit, from: number) => {
      await k.at(from);
      k.ptr.press();
      await k.at(from + 80);
      k.ptr.release();
    };
    /** A control gives under a press. */
    const give = (k: Kit, e: Element, at: number) => {
      const d = Math.max(0, at - k.now());
      k.A(e, [{ transform: "scale(1)" }, { transform: "scale(0.96)" }], { d: 80, delay: d, fill: "none" });
      k.A(e, [{ transform: "scale(0.96)" }, { transform: "scale(1)" }], { d: 140, delay: d + 80, fill: "none" });
    };
    /** Count a figure in steps (76 to 80, one every 90ms). */
    const steps = (k: Kit, e: Element, from: number, to: number, at: number, every = 90, fmt = (n: number) => String(n)) => {
      for (let n = from + 1, t = at + every; n <= to; n++, t += every) {
        const v = n;
        k.ctx.at(t, () => (e.textContent = fmt(v)));
      }
    };
    /** A view changing inside a beat: out over 220ms, in over 280ms, through the paper ground. */
    const xfade = (k: Kit, from: ViewKey, to: ViewKey, at: number) => {
      const { s, A } = k;
      A(s.el.views[from], [{ opacity: 1 }, { opacity: 0 }], { d: 220, delay: at, e: CURVE.in });
      A(s.el.views[to], [{ opacity: 0 }, { opacity: 1 }], { d: 280, delay: at + 220 });
      k.ctx.at(at + 220, () => {
        s.el.views[to].dataset.on = "1";
        s.el.views[from].dataset.on = "0";
        s.setView(to, true);
        // setView writes the end opacities; the animations above hold the motion until they finish.
      });
    };
    const lift = (k: Kit, target: Element, kind: Kind, at: number) => flight(k, k.s.onto(target), k.s.dockPlace(), { at, mode: "lift", kind });
    const drop = (k: Kit, target: Element, kind: Kind, at: number, shown = 1) => {
      // On a line, the tool's own words give way as the chip comes in, and are there again the moment it lands:
      // the chip brings them, never a double image.
      if (kind === "line")
        k.A(target, [{ opacity: shown }, { opacity: shown, offset: 0.45 }, { opacity: 0, offset: 0.68 }, { opacity: 0, offset: 0.999 }, { opacity: 1 }], { d: FLY_MS, delay: at, e: "linear" });
      return flight(k, k.s.dockPlace(), k.s.onto(target), { at, mode: "drop", kind });
    };

    const scripts: Array<(k: Kit) => Promise<void>> = [
      // 1. Start with the people: the pointer comes to rest on the Lynches' row, No reply yet.
      async (k) => {
        const { s } = k;
        await k.at(520);
        const t = s.ptrAt("lynch");
        k.ptr.show({ x: t.x + 70, y: t.y + 150 });
        await k.at(560);
        k.ptr.moveTo(t, { ms: 620 });
        await k.at(1120);
        s.el.lynch.classList.add("is-hover");
      },
      // 2. Each household replies together, on their own link: their card rises, all four Coming, Send.
      async (k) => {
        const { s, A } = k;
        const card = s.el.reply;
        const row = s.box(s.el.lynch);
        const c = s.box(card);
        const fromInset = `inset(${Math.max(0, c.h - row.h).toFixed(1)}px 0px 0px 0px round 10px)`;
        card.style.visibility = "visible";
        A(card, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], { d: 360, e: "linear" });
        A(card, [{ clipPath: fromInset, transform: "translateY(6px)" }, { clipPath: "inset(0px 0px 0px 0px round 10px)", transform: "none" }], { d: 380 });
        const inner = card.querySelectorAll(".wt-rp-k, .wt-rp-t, .wt-rp-s, .wt-rp-l li, .wt-rp-b");
        inner.forEach((e, n) => A(e, [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { d: 240, delay: 120 + n * 30 }));
        // Each of the four ticks Coming.
        card.querySelectorAll("[data-tick]").forEach((e, n) => {
          const box = e.querySelector(".wt-rp-box")!;
          const path = e.querySelector("path")!;
          A(box, [{ backgroundColor: "transparent", borderColor: s.tok("--line-2") }, { backgroundColor: s.tok("--accent"), borderColor: s.tok("--accent") }], { d: 160, delay: 420 + n * 90 });
          A(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 200, delay: 460 + n * 90 });
        });
        await k.at(760);
        k.ptr.moveTo(s.ptrAt("send"), { ms: 520 });
        void press(k, 1300);
        give(k, s.el.send, 1300);
        // It folds back into their row.
        await k.at(1480);
        inner.forEach((e) => A(e, [{ opacity: 1 }, { opacity: 0 }], { d: 120, e: CURVE.in }));
        A(card, [{ clipPath: "inset(0px 0px 0px 0px round 10px)" }, { clipPath: fromInset }], { d: 360, delay: 0, e: CURVE.grow });
        A(card, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { d: 360, e: "linear" });
        await k.at(1480 + 340);
        s.setStatus(s.el.lynchSt, "coming");
        A(s.el.lynchSt.querySelector(".wt-st-r"), [{ opacity: 0.8, transform: "scale(0.6)" }, { opacity: 0, transform: "scale(2.6)" }], { d: 640, e: CURVE.ease });
        A(s.el.lynchSt.querySelector("[data-st-w]"), [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 220 });
        await k.at(1480 + 520);
        k.ptr.hide();
        s.el.lynch.classList.remove("is-hover");
      },
      // 3. One number for the venue: 76 to 80, a ring, and the chip lifts out of the headline into the bar.
      async (k) => {
        const { s, A } = k;
        steps(k, s.el.gN, 76, 80, 0);
        const g0 = guestCounts("before");
        const pct = (v: number) => `${((v / g0.invited) * 100).toFixed(3)}%`;
        A(s.el.segs.coming, [{ width: pct(76) }, { width: pct(80) }], { d: 360, e: "linear" });
        A(s.el.segs.none, [{ width: pct(8) }, { width: pct(4) }], { d: 360, e: "linear" });
        steps(k, s.el.tally.coming, 76, 80, 0);
        for (let n = 1; n <= 4; n++) k.ctx.at(n * 90, () => (s.el.tally.none.textContent = String(8 - n)));
        const target = s.el.eighty.guests;
        await k.at(460);
        ringRound(k, target, 0);
        await k.at(1500);
        s.film.dataset.chip = "dock";
        lift(k, target, "num", 0);
      },
      // 4. The same 80, now with a price: into Money; the chip lands on the dinner row, which is priced for it.
      async (k) => {
        const { s, A } = k;
        xfade(k, "guests", "money", 0);
        // Every time in a beat is from the start of its motion.
        const land = 400 + FLY_MS;
        await k.at(400);
        drop(k, s.el.eighty.dinner, "line", 0);
        await k.at(land);
        s.el.dinnerN.textContent = "80";
        await k.at(land + 20);
        ringRound(k, s.el.dinnerP, 0);
        // The row and the totals follow the 80.
        await k.at(land + 60);
        const a = s.moneyAt(false, false);
        const b = s.moneyAt(true, false);
        s.el.dinnerD.textContent = `${b.d.adults} adults and ${b.d.children} children`;
        A(s.el.dinnerD, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 220 });
        await k.at(land + 140);
        k.ctx.clock(600, (p) => {
          const e = EASE_AT(p);
          const amt = a.d.amount + (b.d.amount - a.d.amount) * e;
          const planned = a.m.planned + (b.m.planned - a.m.planned) * e;
          s.el.dinnerAmt.textContent = euro(amt);
          s.el.under.textContent = euro(24_500 - planned);
          s.el.planned.textContent = euro(planned);
          s.el.planned2.textContent = euro(planned);
        });
        await k.at(land + 900);
        lift(k, s.el.eighty.dinner, "line", 0);
      },
      // 5. Paid, and the budget is up to date: Mark as paid; the ring grows from 23% to 27%.
      async (k) => {
        const { s, A } = k;
        await k.at(160);
        const t = s.ptrAt("pay");
        k.ptr.show({ x: t.x + 90, y: t.y + 110 });
        await k.at(200);
        k.ptr.moveTo(t, { ms: 540 });
        void press(k, 780);
        give(k, s.el.pay, 780);
        await k.at(880);
        A(s.el.pay, [{ opacity: 1 }, { opacity: 0 }], { d: 140, e: CURVE.in });
        s.el.paidMark.classList.add("is-on");
        A(s.el.paidMark, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 220, delay: 100 });
        A(s.el.paidMark.querySelector("path"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 220, delay: 160 });
        await k.at(980);
        const a = s.moneyAt(true, false).m;
        const b = s.moneyAt(true, true).m;
        A(s.el.ringF, [{ strokeDashoffset: s.ringOff(a.paidPct) }, { strokeDashoffset: s.ringOff(b.paidPct) }], { d: 760, e: CURVE.ease });
        k.ctx.clock(760, (p) => {
          const e = EASE_AT(p);
          s.el.pct.textContent = String(Math.round(a.paidPct + (b.paidPct - a.paidPct) * e));
          s.el.paid.textContent = euro(a.paid + (b.paid - a.paid) * e);
        });
        await k.at(1700);
        k.ptr.hide();
      },
      // 6. Now give everyone a seat: into Seating at 76 of 80; the chip drops onto the 80, which rings.
      async (k) => {
        const { s } = k;
        xfade(k, "money", "seating", 0);
        await k.at(300);
        const target = s.el.eighty.seats;
        drop(k, target, "num", 0);
        await k.at(300 + FLY_MS + 20);
        ringRound(k, target, 0);
        await k.at(1560);
        lift(k, target, "num", 0);
      },
      // 7. Drag a household. They sit together: the Lynches from the tray to Rowan, four seats in turn.
      async (k) => {
        const { s, A } = k;
        await k.at(100);
        const t = s.ptrAt("tray");
        k.ptr.show({ x: t.x + 80, y: t.y + 120 });
        await k.at(140);
        k.ptr.moveTo(t, { ms: 520 });
        void press(k, 700);
        // Picked up: a lift shadow and a little larger.
        A(s.el.hhIn, [{ transform: "scale(1)", boxShadow: s.tok("--wt-lift-0") }, { transform: "scale(1.05)", boxShadow: s.tok("--wt-lift-1") }], { d: 180, delay: 700 });
        await k.at(780);
        const from = s.ptrAt("tray");
        const to = s.ptrAt("rowan");
        k.ptr.moveTo(to, { ms: 900, easing: CURVE.carry });
        k.ptr.carry(s.el.hh, from, to, { ms: 900 });
        const by = { x: to.x - from.x, y: to.y - from.y };
        // Set down.
        await k.at(780 + 950);
        k.ptr.press({ ring: false });
        k.ptr.setDown(s.el.hh, by);
        A(s.el.hhIn, [{ transform: "scale(1.05)", boxShadow: s.tok("--wt-lift-1") }, { transform: "scale(1)", boxShadow: s.tok("--wt-lift-0") }], { d: 200 });
        await k.at(780 + 1030);
        k.ptr.release();
        // They go into their seats: the chip gives way, four seats fill 60ms apart, each with a small spring.
        await k.at(780 + 1100);
        A(s.el.hh, [{ opacity: 1, transform: `translate(${by.x}px, ${by.y}px) scale(1)` }, { opacity: 0, transform: `translate(${by.x}px, ${by.y}px) scale(0.7)` }], { d: 220, e: CURVE.in });
        s.el.rowanSeats.forEach((seat, n) => {
          k.ctx.at(780 + 1100 + 80 + n * 60, () => seat.classList.add("is-on"));
          A(seat, [{ transform: "scale(0)" }, { transform: "scale(1)" }], { d: 340, delay: 80 + n * 60, e: CURVE.spring });
        });
        await k.at(2200);
        k.ptr.hide();
      },
      // 8. Everyone has a place: 76 to 80 of 80; the tray empties and fades.
      async (k) => {
        const { s, A } = k;
        steps(k, s.el.seated, 76, 80, 120);
        A(s.el.tray, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-8px)" }], { d: 360, delay: 300, e: CURVE.in });
        A(s.el.done, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 360, delay: 700 });
      },
      // 9. And the caterer has the same 80: the sheet slides up; the chip lands on its line, which rings.
      async (k) => {
        const { s, A } = k;
        s.el.sheet.style.visibility = "visible";
        A(s.el.dim, [{ opacity: 0 }, { opacity: 1 }], { d: 420 });
        A(s.el.sheet, [{ transform: "translateY(112%)" }, { transform: "none" }], { d: 420, e: CURVE.ease });
        // Its line waits for the chip.
        A(s.el.sheetLine, [{ opacity: 0 }, { opacity: 0 }], { d: 560, e: "linear" });
        // The sheet is in place before the chip measures where to land on it.
        await k.at(560);
        drop(k, s.el.sheetLine, "line", 0, 0);
        await k.at(560 + FLY_MS + 20);
        ringRound(k, s.el.sheetLine, 0);
        // Hold, then home: the chip lifts out of the sheet, the sheet goes down, the room comes back to full brightness.
        await k.at(3120);
        lift(k, s.el.sheetLine, "line", 0);
        A(s.el.sheet, [{ transform: "none" }, { transform: "translateY(112%)" }], { d: 420, delay: 80, e: CURVE.in });
        A(s.el.dim, [{ opacity: 1 }, { opacity: 0 }], { d: 420, delay: 80, e: CURVE.ease });
      },
      // 10. The closing line, over the full room: no motion.
      async () => {},
    ];

    return SCRIPT.map((b, i) => ({
      ...b,
      run: run(i, scripts[i]),
      settle: settle(i),
    }));
  }, [ptr.pointer]);

  const film = useFilm({
    name: "tools",
    label: "the wedding tools film",
    beats,
    chapters: CHAPTERS,
    prime: () => sceneRef.current?.apply(P0),
    onYield: () => ptr.pointer.yield(),
  });

  // The tabs: while the film plays, a chapter; once it has ended (or rests with Play), the tool itself.
  const st = film.snapshot.state;
  const live = st === "ended" || (st === "waiting" && !film.snapshot.autoplay);
  const onTab = useCallback(
    (v: ViewKey) => {
      const s = sceneRef.current;
      if (!s) return;
      if (live) {
        if (s.cur.view === v) return;
        s.apply({ ...FINISHED, view: v });
        const words = v === "guests" ? guestsWords() : v === "money" ? moneyWords() : seatingWords();
        if (liveRef.current) liveRef.current.textContent = words;
        return;
      }
      film.seek(FIRST_OF[v]);
    },
    [live, film],
  );

  // Tabs carry their pressed state from the picture (apply), set here once before the first one is drawn.
  useLayoutEffect(() => {
    rootRef.current?.querySelectorAll<HTMLElement>("[data-tab]").forEach((t, i) => t.setAttribute("aria-pressed", i === 0 ? "true" : "false"));
  }, []);

  return (
    <section ref={secRef} className="sec wt" id="tools" aria-labelledby="wt-title" style={{ "--wt-head": head } as CSSProperties}>
      <div className="wrap">
        <header className="wt-intro" ref={headRef}>
          <div className="wt-intro-h">
            <p className="eyebrow" data-m="">
              What your couples get
            </p>
            <h2 className="h2" id="wt-title" data-m="" style={{ "--d": "40ms" } as CSSProperties}>
              One guest list. Every number agrees.
            </h2>
          </div>
          <p className="sub" data-m="" style={{ "--d": "80ms" } as CSSProperties}>
            Your couples keep one list of people. Replies, the budget and the seating plan all read from it, so the number you are given is the right one.
          </p>
        </header>
        <p className="wt-sr">{DESCRIPTION}</p>
        <div className="wt-film" ref={filmRef} data-chip="none" data-m="window" style={{ "--d": "160ms" } as CSSProperties}>
          <FilmStage film={film} head={head} aspect={1.6} interactive className="wt-fs" frameClassName="wt-frame">
            <div className="wt-sc" ref={rootRef}>
              <div className="wt-strip">
                <span className="wt-pill" aria-hidden="true">
                  <i className="wt-pill-d" />
                  <span className="wt-pill-n">{COUPLE}</span>
                  <span className="wt-pill-dt"> · {DATE_SHORT}</span>
                </span>
                <span className="wt-dock-m" aria-hidden="true" />
                <div className="wt-tabs" role="group" aria-label="Show one tool">
                  <span className="wt-tab-i" aria-hidden="true" />
                  {CHAPTERS.map((c) => (
                    <button key={c.key} type="button" className="wt-tab" data-tab={c.key} onClick={() => onTab(c.key)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="wt-body" aria-hidden="true">
                <GuestsView />
                <MoneyView />
                <SeatingView />
                <CatererSheet />
              </div>
              <FilmPointer ref={ptrRef} />
            </div>
          </FilmStage>
          <div className="wt-fly" aria-hidden="true">
            <span className="wt-ringo">
              <svg viewBox="0 0 10 10" preserveAspectRatio="none">
                <rect pathLength={1} />
              </svg>
            </span>
            <span className="wt-chip">
              <span className="wt-chip-sh" />
              <span className="wt-chip-face">
                <span className="wt-chip-bg" />
                <i className="wt-chip-dot" />
              </span>
              <span className="wt-chip-t">
                <span className="wt-chip-n">80</span>
                <span className="wt-chip-l"> for dinner</span>
              </span>
            </span>
          </div>
        </div>
        <p className="wt-sr" aria-live="polite" ref={liveRef} />
      </div>
    </section>
  );
}
