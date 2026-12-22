"use client";
/**
 * What your couples get: the wedding tools, drawn for the page. One number, 80, carried through three
 * tools. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/02-wedding-tools.md. The three tools are drawn natively at the size they are
 * shown (guests-view.tsx, money-view.tsx, seating-view.tsx, caterer-sheet.tsx), from one list of households
 * (tools-data.ts). The film is the shared kit's (../../film): twelve beats in three chapters, about 39 seconds,
 * played twice and then resting on the full room. Round 3, PR 4 added two beats to Seating: a table opens to show
 * who sits where, one guest is carried round it to a new seat, and it closes (landing-review/build/round-3/pr4-table.md).
 *
 * The 80 chip. One element (.wt-chip) on its own layer (.wt-fly) above the stage and the film bar, so it
 * can cross between them. It is born out of the Guests headline, docks in the stage's top strip just left of the
 * tabs (round 3, PR 5b; on a phone, in the card's top strip), and flies into each tool: it travels as a pill to the
 * tool's "80", then grows into it in place until its figures sit exactly on the tool's figures, and becomes them;
 * then it lifts out of them again and flies home (flight(), rebuilt in eval run 1 so no frame shows bare figures
 * over other words, a pill cut by the window or an empty slot). Every flight is one Web Animation on the film clock:
 * a slight arc, a deeper shadow mid-travel, a 2 degree lean into the move, upright by 85%, set down through 1.02 and
 * 0.995. The same 2px pill ring draws round the 80 it lands on, at beats 3, 4, 6 and 9.
 *
 * Each beat has a run (its motion, every animation handed to ctx.track, so pause holds it and ?slow
 * stretches it) and a settle (its finished picture, at once). A picture is one Pic; apply() draws it.
 *
 * For the visitor: a click on the stage pauses (kit); the three tabs in the stage's strip, like the
 * chapter rail, seek to their chapter while the film plays and switch between the three tools once it
 * has ended; rows and tables lift 1px under the pointer. Once the film has ended, is paused or rests, every
 * table is a button that opens it (the same growth); outside it, its centre or Escape closes it.
 */
import { updateText } from "../../motion/update-text";
import { whenNear } from "../../motion/when-near";
import { useCallback, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { CURVE, FilmCanvas, FilmPointer, FilmStage, boxIn, canvasK, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion, useScene } from "../../motion/scene";
import { CatererSheet } from "./caterer-sheet";
import { GuestsView, guestsWords, replyWord } from "./guests-view";
import { MoneyView, RING, moneyWords } from "./money-view";
import { SeatingView, seatingWords } from "./seating-view";
import { COUPLE, DATE_SHORT, LYNCH, ROWAN_AFTER, ROWAN_BEFORE, TABLES, VENUE, dinnerFor, euro, guestCounts, household, money, seatLabels, seatOrder, seatedAs, tableOrder, takenBefore, type Moment, type TableKey } from "./tools-data";
import type { ListFilter } from "./seating-view";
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
  { id: "number", chapter: "guests", caption: "One number for the venue.", hold: 3500, lead: 200 },
  { id: "price", chapter: "money", caption: "The same 80, now with a price.", hold: 3000, lead: 120 },
  { id: "paid", chapter: "money", caption: "Deposit paid. The budget is already up to date.", hold: 3000, lead: "none" },
  { id: "seat", chapter: "seating", caption: "Now give everyone a seat.", hold: 2800, lead: 120 },
  { id: "drag", chapter: "seating", caption: "Drag a household. They sit together.", hold: 3200, lead: "none" },
  { id: "placed", chapter: "seating", caption: "Everyone has a place.", hold: 2600, lead: "none" },
  // Round 3, PR 4: open a table, move one guest, close it.
  { id: "open", chapter: "seating", caption: "Open any table to see who sits where.", hold: 3200, lead: "press" },
  { id: "move", chapter: "seating", caption: "Move anyone with a drag.", hold: 3800, lead: "press" },
  { id: "caterer", chapter: "seating", caption: "And the caterer has the same 80.", hold: 4300, lead: "none" },
  {
    id: "close",
    chapter: "seating",
    caption: "Every couple you book gets this.",
    link: { text: "See what it does for the venue.", href: "#venues" },
    hold: 4000,
    lead: "none",
  },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead" | "link">>;

const FIRST_OF: Record<ViewKey, string> = { guests: "people", money: "price", seating: "seat" };

export const DESCRIPTION =
  `A film of the couple's three tools, for ${COUPLE} at ${VENUE}, in three parts. Guests: 76 are coming to dinner. ` +
  "The Lynch household replies on their own link, all four of them coming, and the count goes to 80. A chip reading 80 for dinner lifts out of the count. " +
  "Money: the chip lands on the dinner and drinks row, which is priced for the same 80, 73 adults and 7 children, €7,215, about €605 under a €24,500 budget. " +
  "A €900 deposit to the photographer, half of the €1,800, is marked as paid and the share paid goes from 23% to 27%. " +
  "Seating: 76 of 80 are seated. Beside the room, a list names every guest, table by table, with their seat; the Lynches are at its top, not seated. " +
  "They are dragged to the Rowan table and sit together, 80 of 80, and their four names move into Rowan's part of the list. " +
  "The Rowan table opens to show the nine people round it by name. Saoirse Lynch, a child with a nut allergy, is moved to the seat beside her mother, Gráinne, her row in the list moving with her from seat 5 to seat 2, and the table closes. " +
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
  /** The table drawn open over the room (round 3, PR 4). */
  open: TableKey | null;
  /** Saoirse has been moved beside Gráinne: Rowan seats ROWAN_AFTER (before: ROWAN_BEFORE). */
  moved: boolean;
  /** Where the guest list is scrolled to: its top, or Rowan's part (from the drag to the caterer's sheet). */
  list: "top" | "rowan";
};

const P0: Pic = { view: "guests", replied: false, guestsN: 76, priced: false, paid: false, seated: false, seatN: 76, tray: true, sheet: false, chip: "none", ptr: null, open: null, moved: false, list: "top" };

/** The finished picture of each beat, in order. */
export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { ptr: "lynch" },
    { replied: true, ptr: null },
    { guestsN: 80, chip: "dock" },
    { view: "money", priced: true },
    { paid: true },
    { view: "seating" },
    { seated: true, list: "rowan" },
    { seatN: 80, tray: false },
    { open: "rowan" },
    { open: null, moved: true },
    {},
    // The closing line: back on Guests, the headline promise, at 80, with the chip in the bar.
    { view: "guests", list: "top" },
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
const EASE_AT = bezier(0.23, 1, 0.32, 1);
/** An element's letter-spacing, in em (so the chip can take it at its own size). */
const emSpacing = (e: Element) => {
  const cs = getComputedStyle(e);
  const fs = parseFloat(cs.fontSize) || 16;
  const ls = parseFloat(cs.letterSpacing);
  return `${(Number.isFinite(ls) ? ls / fs : 0).toFixed(4)}em`;
};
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
/** The room's opacity while a table is open over it (round 3, PR 5b; 0.25 before): the open table reads above it. */
const ROOM_DIM = 0.18;
/** On a phone the open table covers the whole card, so what is under it goes further back (eval run 1). */
const PHONE_DIM = 0.1;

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
    adults: q('[data-n="adults"]'),
    waitLynch: q('[data-wait="lynch"]'),
    waitN: q('[data-n="waiting"]'),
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
    ringG: q<SVGCircleElement>(".wt-ring-g"),
    pct: q('[data-n="pct"]'),
    paid: q('[data-n="paid"]'),
    // Seating
    seated: q('[data-n="seated"]'),
    tray: q("[data-tray]"),
    done: q("[data-done]"),
    hh: q("[data-carry]"),
    hhIn: q(".wt-hh-in"),
    rowan: q('[data-t="rowan"] .wt-t-o'),
    // Rowan's four empty seats, the Lynches' (seats 1, 2, 3 and 5: tools-data takenBefore).
    rowanSeats: takenBefore("rowan").flatMap((t, i) => (t ? [] : [q(`[data-seat="rowan-${i}"]`)])),
    // The guest list (round 3, the seating list)
    gl: q("[data-gl]"),
    glSc: q("[data-gl-sc]"),
    glKc: q("[data-gl] .wt-gl-kc"),
    glC: { seated: q('[data-gl-c="seated"]'), none: q('[data-gl-c="none"]') },
    glRowanC: q('[data-gl-tc="rowan"]'),
    glRowan: q('[data-gl-rows="rowan"]'),
    glRowanT: q('[data-gl-t="rowan"]'),
    glF: Array.from(root.querySelectorAll<HTMLElement>("[data-gl-f]")),
    // An open table (round 3, PR 4)
    open: q("[data-open]"),
    openTable: q("[data-open-table]"),
    openDisc: q("[data-open-disc]"),
    openName: q("[data-open-name]"),
    openCount: q("[data-open-count]"),
    openSeats: q("[data-open-seats]"),
    openLine: q("[data-open-line]"),
    openM: q("[data-open-m]"),
    seatHead: q('[data-view="seating"] > .wt-head'),
    seatWork: q('[data-view="seating"] > .wt-work'),
    room: q('[data-view="seating"] .wt-room'),
    tables: Array.from(root.querySelectorAll<HTMLElement>('[data-view="seating"] [data-t]')),
    ptrEl: () => root.querySelector<HTMLElement>(".fp"),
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
    chipT: q(".wt-chip-t", fly),
    cap: () => film.querySelector<HTMLElement>(".fb-cap"),
    chipSh: q(".wt-chip-sh", fly),
    chipBg: q(".wt-chip-bg", fly),
    ring: q(".wt-ringo", fly),
    ringSvg: q<SVGSVGElement>(".wt-ringo svg", fly),
    ringRect: q<SVGRectElement>(".wt-ringo rect", fly),
  };
  let cur: Pic = P0;
  let drawn = false;
  /** Set by prime() when a new pass starts from the finished picture: beat 1 then plays the way back. */
  let looping = false;
  const phone = () => {
    try {
      return window.matchMedia(PHONE).matches;
    } catch {
      return false;
    }
  };

  /*
   * Where things are, and in which space (round 3, PR 2). The scene (.wt-sc) is drawn on a 1440 x 900 FilmCanvas
   * and scaled whole, so there are two spaces:
   *   canvas pixels: box(), tipOn(), mid(), ptrAt(), fpH() (--fp-h is set in canvas pixels on the canvas), and
   *     every offsetWidth / offsetLeft read of an element inside the scene (the tab marker). The pointer, the
   *     carried household and the reply card's clip are inside the canvas, so they take these.
   *   screen pixels: fbox(), frel(), and the chip's own size (chipSize(), numIn(): the chip is on .wt-fly,
   *     outside the canvas, unscaled). The chip and the ring are on .wt-fly, so they take these; onto() sizes the
   *     chip to a target's screen box, so the scale is in s. A font size read inside the canvas is canvas pixels:
   *     times canvasK() before it is used on .wt-fly (ringRound).
   * On a phone there is no canvas and both spaces are screen pixels (canvasK is 1).
   */
  const relTo = (o: Element, r: DOMRect): Box => {
    const b = o.getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  const box = (e: Element): Box => boxIn(e, root);
  const fbox = (e: Element) => relTo(fly, e.getBoundingClientRect());
  const frel = (r: DOMRect) => relTo(fly, r);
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
  /**
   * A box inside the chip, in the chip's own unscaled pixels: measured on screen and taken back through the chip's
   * transform, so it keeps its fractions (offsetTop is whole pixels, and times a landing's scale of 3 to 5 that put
   * the figures 2px off the tool's at a hand-over; round 3, PR 5b).
   */
  const inChip = (e: Element) => {
    const m = new DOMMatrix(getComputedStyle(el.chip).transform);
    const inv = m.is2D && m.a ? m.inverse() : new DOMMatrix();
    const f = fly.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    const p0 = inv.transformPoint(new DOMPoint(r.left - f.left - el.chip.offsetLeft, r.top - f.top - el.chip.offsetTop));
    const p1 = inv.transformPoint(new DOMPoint(r.right - f.left - el.chip.offsetLeft, r.bottom - f.top - el.chip.offsetTop));
    return { x: p0.x, y: p0.y, w: p1.x - p0.x, h: p1.y - p0.y };
  };
  /** The figures' box inside the chip. */
  const numIn = () => inChip(el.chipN);
  /** The chip's words' box ("80 for dinner"), inside the chip. */
  const textIn = () => inChip(el.chipT);
  /** The dock: right-aligned in the strip's dock box, just left of the tabs (round 3, PR 5b; every size). */
  function dockPlace(): Place {
    const c = chipSize();
    const d = fbox(el.dockM);
    return { x: d.x + d.w - c.w, y: d.y + (d.h - c.h) / 2, s: 1 };
  }
  /**
   * The lane a flight takes to a target inside a tool's working area (its rows): the gutter between the head and
   * the rows, in .wt-fly pixels (its middle). Null for a target in the head or on the sheet: those fly direct.
   */
  function laneFor(target: Element): number | null {
    const v = target.closest(".wt-v");
    const work = v?.querySelector(":scope > .wt-work");
    const head = v?.querySelector(":scope > .wt-head");
    if (!work || !head || !work.contains(target)) return null;
    const w = fbox(work);
    const h = fbox(head);
    return (h.y + h.h + w.y) / 2;
  }
  /** The stage frame's top, in .wt-fly pixels: no flight bows above it. */
  const frameTop = () => {
    const fr = film.querySelector(".fs-frame");
    return fr ? fbox(fr).y : 0;
  };
  /**
   * A chip place moved, if it must be, so the whole chip at its scale is inside the product window with a 6px margin
   * (eval run 1: on a phone the pill was cut at the screen's edge). Every place a flight passes through is between two
   * such places, so the flight stays inside too; .wt-fly is also clipped to the window (clipFly) as a last guard.
   */
  function keepIn(p: Place): Place {
    const fr = film.querySelector(".fs-frame");
    if (!fr) return p;
    const f = fbox(fr);
    const c = chipSize();
    const m = 6;
    const w = c.w * p.s;
    const h = c.h * p.s;
    const x = Math.min(Math.max(p.x, f.x + m), f.x + f.w - m - w);
    const y = Math.min(Math.max(p.y, f.y + m), f.y + f.h - m - h);
    return { x: Number.isFinite(x) ? x : p.x, y: Number.isFinite(y) ? y : p.y, s: p.s };
  }
  /** The flying layer is clipped to the product window: nothing that flies is ever drawn outside it. */
  function clipFly() {
    const fr = film.querySelector(".fs-frame");
    if (!fr) return;
    const f = fbox(fr);
    const fw = fly.offsetWidth;
    const fh = fly.offsetHeight;
    fly.style.clipPath = `inset(${Math.max(0, f.y).toFixed(1)}px ${Math.max(0, fw - f.x - f.w).toFixed(1)}px ${Math.max(0, fh - f.y - f.h).toFixed(1)}px ${Math.max(0, f.x).toFixed(1)}px round 12px)`;
  }
  /** The chip's place when its figures sit exactly on a tool's own "80". */
  function onto(target: Element): Place {
    const num = target.querySelector("[data-n]") ?? target;
    const r = fbox(num);
    // Measured with the chip's words spaced as the tool spaces its own (the flight eases between the two), so the
    // scale that matches their widths also matches their heights and the figures coincide exactly at a hand-over.
    const was = el.chipT.style.letterSpacing;
    el.chipT.style.letterSpacing = emSpacing(num);
    const n = numIn();
    el.chipT.style.letterSpacing = was;
    // The scale is the ratio of the two type sizes on screen (the tool's is in canvas pixels): the same face, so
    // widths and heights then match together, as a ratio of widths alone did not quite (the chip's 15px is hinted).
    const fsTool = (parseFloat(getComputedStyle(num).fontSize) || 16) * canvasK(num);
    const fsChip = parseFloat(getComputedStyle(el.chipN).fontSize) || 15;
    const s = fsTool > 0 && fsChip > 0 ? fsTool / fsChip : r.w / Math.max(1, n.w);
    // On the baselines, not the boxes' middles: the browser rounds a face's ascent and descent to whole pixels, which
    // at the chip's 15px shifts its box's middle by about half a pixel, 1.5px once scaled to a headline.
    const bt = baseIn(num);
    const bc = baseIn(el.chipN);
    if (bt !== null && bc !== null) {
      const flyTop = fly.getBoundingClientRect().top;
      const cLocal = inChip(el.chipN);
      const bcLocal = cLocal.y + ((bc - el.chipN.getBoundingClientRect().top) / Math.max(1e-6, el.chipN.getBoundingClientRect().height)) * cLocal.h;
      return { x: r.x - s * n.x, y: bt - flyTop - s * bcLocal, s };
    }
    return { x: r.x - s * n.x, y: r.y + r.h / 2 - s * (n.y + n.h / 2), s };
  }
  /** An inline element's baseline on screen (a zero-size marker set on it for the measure), or null. */
  function baseIn(e: Element): number | null {
    const m = document.createElement("i");
    m.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;padding:0;border:0;margin:0";
    e.appendChild(m);
    const y = m.getBoundingClientRect().top;
    m.remove();
    return Number.isFinite(y) ? y : null;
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
    updateText(el.tally.coming, String(n));
    updateText(el.tally.cannot, String(g.cannot));
    updateText(el.tally.none, String(none));
    updateText(el.adults, `${g.adults} adults and ${g.children} children`);
    el.waitLynch.style.display = n >= 80 ? "none" : "";
    updateText(el.waitN, `${n >= 80 ? 3 : 4} households`);
  };
  const setStatus = (st: Element, r: "coming" | "none") => {
    (st as HTMLElement).dataset.st = r;
    updateText(st.querySelector("[data-st-w]")!, replyWord(r));
  };
  const moneyAt = (priced: boolean, paidPhoto: boolean) => {
    const m: Moment = priced ? "after" : "before";
    return { m: money(m, paidPhoto), d: dinnerFor(m) };
  };
  const ringOff = (pct: number) => String(RING.c * (1 - pct / 100));
  const setMoney = (priced: boolean, paidPhoto: boolean) => {
    const { m, d } = moneyAt(priced, paidPhoto);
    updateText(el.under, euro(m.under));
    updateText(el.planned, euro(m.planned));
    updateText(el.planned2, euro(m.planned));
    updateText(el.dinnerN, String(d.people));
    updateText(el.dinnerD, `${d.adults} adults and ${d.children} children`);
    updateText(el.dinnerAmt, euro(d.amount));
    updateText(el.pct, String(m.paidPct));
    updateText(el.paid, euro(m.paid));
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
      const { offsetWidth, offsetLeft } = t;
      el.tabI.style.width = `${offsetWidth}px`;
      el.tabI.style.transform = `translateX(${offsetLeft}px)`;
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
      // A still copy: nothing in it is a control.
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("[tabindex], [role], [data-film-live]").forEach((e) => ["tabindex", "role", "data-film-live", "aria-label"].forEach((a) => e.removeAttribute(a)));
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
    refreshLive();
  };

  const placeChip = (p: Pic) => {
    film.dataset.chip = p.chip;
    if (p.chip === "none") {
      el.chip.style.opacity = "0";
      return;
    }
    el.chip.style.opacity = "1";
    el.chip.style.transform = tf(dockPlace());
  };

  /* ── An open table (round 3, PR 4) ──────────────────────────────────
   * The overlay (.wt-open, seating-view.tsx) sits over the working area. drawOpen() draws its still picture; grow()
   * and shrink() play it opening out of the room's table and closing back into it, with any AnimFn: the film's
   * tracked one, or the visitor's (vKit). Positions are layout boxes (offsetLeft and offsetTop, summed): canvas
   * pixels inside the canvas, as boxIn gives, but untouched by the room's own 0.98 scale while it is dimmed, so a
   * table closes onto its true place. The chips sit on a ring round the table's centre; their places are worked
   * out here from the overlay's CSS (an unseen box carries the ring's radii, wedding-tools.css), so a phone's ellipse
   * and the long top table are the same code.
   */
  type Later = (ms: number, fn: () => void) => void;
  type OpenKit = { A: AnimFn; later: Later };
  let openKey: TableKey | null = null;
  /** Who opened the table drawn open: the film's picture, or the visitor (who may close it). */
  let openBy: "film" | "visitor" | null = null;
  let openOrder: string[] = [];
  let tablesLive = false;
  const reduced = () => readMotion().reduced;
  /** What dims under an open table: on a desktop the room alone (the list beside it stays at full strength), on a phone the whole card. */
  const dimEl = () => (phone() ? el.seatWork : el.room);
  const dimTo = () => (phone() ? PHONE_DIM : ROOM_DIM);
  const layout =(e: HTMLElement | null, host: HTMLElement) => {
    let x = 0;
    let y = 0;
    for (let n: HTMLElement | null = e; n; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    let hx = 0;
    let hy = 0;
    for (let n: HTMLElement | null = host; n; n = n.offsetParent as HTMLElement | null) {
      hx += n.offsetLeft;
      hy += n.offsetTop;
    }
    return { x: x - hx, y: y - hy, w: e?.offsetWidth ?? 0, h: e?.offsetHeight ?? 0 };
  };
  const tableOf = (key: TableKey) => el.tables.find((t) => t.dataset.t === key) ?? null;
  /** The room's own drawing of a table, hidden while it is open: never two of it. */
  const ownOf = (key: TableKey) => (key === "top" ? tableOf(key) : (tableOf(key)?.querySelector<HTMLElement>(".wt-t-o") ?? null));
  /** What the open table grows out of: the room table's surface. */
  const surfaceOf = (key: TableKey) => tableOf(key)?.querySelector<HTMLElement>(key === "top" ? ".wt-top-bar" : ".wt-t-c") ?? null;
  const nameOf = (key: TableKey) => TABLES.find((t) => t.key === key)!;
  const orderOf = (key: TableKey) => (key === "rowan" ? (cur.moved ? ROWAN_AFTER : ROWAN_BEFORE) : seatOrder(key));
  const chips = () => Array.from(el.openSeats.children) as HTMLElement[];
  const chipOf = (name: string) => chips().find((c) => c.dataset.seatChip === name) ?? null;
  const pillOf = (c: Element | null) => c?.querySelector<HTMLElement>(".wt-seat-chip-p") ?? null;
  /** The ring's measures, in the overlay's own pixels (the unseen .wt-open-m, wedding-tools.css). */
  const ring = () => {
    const m = el.openM;
    const cs = getComputedStyle(m);
    const t = el.openTable;
    return { rx: m.offsetWidth || 230, ry: m.offsetHeight || 230, gap: parseFloat(cs.marginLeft) || 22, ch: parseFloat(cs.marginTop) || 44, w: t.offsetWidth, h: t.offsetHeight };
  };
  type Spot = { x: number; y: number; side: "" | "l" | "r" };
  /** A point on the ring at angle a (radians, clockwise from the top), pushed out by `out` px. */
  const onRing = (a: number, out = 0): Spot => {
    const r = ring();
    return { x: (r.rx + out) * Math.sin(a), y: -(r.ry + out) * Math.cos(a), side: "" };
  };
  const seatAngle = (i: number, n: number) => (Math.PI * 2 * i) / n;
  /** Where seat i of n is, from the table's centre. */
  const seatSpot = (key: TableKey, i: number, n: number): Spot => {
    if (key !== "top") return onRing(seatAngle(i, n));
    const r = ring();
    const per = n / 2;
    const j = i < per ? i : i - per;
    if (phone()) {
      // Upright on a phone: four down its right side, then four back up its left.
      const step = (r.h - r.ch) / Math.max(1, per - 1);
      const y = i < per ? -r.h / 2 + r.ch / 2 + j * step : r.h / 2 - r.ch / 2 - j * step;
      return i < per ? { x: r.w / 2 + r.gap, y, side: "r" } : { x: -(r.w / 2 + r.gap), y, side: "l" };
    }
    // Four along the far side, left to right, and four back along the near side.
    const step = r.w / per;
    const x = i < per ? (j - (per - 1) / 2) * step : ((per - 1) / 2 - j) * step;
    const y = (i < per ? -1 : 1) * (r.h / 2 + r.gap + r.ch / 2);
    return { x, y, side: "" };
  };
  const at = (p: Spot) => `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`;
  const placeChips = () => {
    if (!openKey) return;
    const n = openOrder.length;
    chips().forEach((c) => {
      const i = openOrder.indexOf(c.dataset.seatChip ?? "");
      const p = seatSpot(openKey!, i, n);
      c.style.transform = at(p);
      c.dataset.side = p.side;
    });
  };
  /** The chips' keyframes from seat `from` to seat `to` round the ring (the short way), bowed out by `out` px at the middle. */
  const ringPath = (from: number, to: number, n: number, out = 0, steps = 16) => {
    const a0 = seatAngle(from, n);
    let d = seatAngle(to, n) - a0;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const u = i / steps;
      // Out quickly and held out (a lift clear of the ring), back in only as it lands.
      return onRing(a0 + d * u, out * Math.min(1, 2 * Math.sin(Math.PI * u)));
    });
  };
  /** The table's centre in the scene's pixels (where the pointer and the carried chip are placed). */
  const openCentre = () => {
    const b = layout(el.openTable, root);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  };
  /** The drawn pointer's place for a press on a chip at p (from the table's centre): its tip towards the chip's lower right. */
  const tipAtChip = (p: Spot, name: string): Pt => {
    const c = openCentre();
    const pill = pillOf(chipOf(name));
    const w = pill?.offsetWidth ?? 100;
    const h = fpH();
    return { x: c.x + p.x + w / 2 - 22 - (h * 4) / 24, y: c.y + p.y + 6 - (h * 3) / 24 };
  };

  const buildChips = (key: TableKey, order: string[]) => {
    const labels = seatLabels(key, order);
    const n = order.length;
    const ol = el.openSeats;
    ol.textContent = "";
    order.forEach((name, i) => {
      const li = document.createElement("li");
      li.className = "wt-seat-chip";
      li.dataset.seatChip = name;
      li.style.setProperty("--i", String(i));
      li.style.setProperty("--n", String(n));
      const pill = document.createElement("span");
      pill.className = "wt-seat-chip-p";
      const nm = document.createElement("span");
      nm.className = "wt-seat-chip-n";
      // On a phone's ring a long name would run into its neighbour: its first eight letters (the whole name is the
      // chip's label, read out with its allergy; no hidden text in the scene, which the landing checks would read).
      const short = phone() && root.offsetWidth < 520 && labels[i].length > 8 ? `${labels[i].slice(0, 8)}\u2026` : labels[i];
      nm.textContent = short;
      if (short !== labels[i]) nm.title = labels[i];
      pill.appendChild(nm);
      const nut = seatedAs(key, name)?.diet === "nut";
      if (nut) {
        const d = document.createElement("span");
        d.className = "wt-seat-chip-d";
        d.title = "Nut allergy";
        pill.appendChild(d);
      }
      pill.setAttribute("aria-hidden", "true");
      li.setAttribute("aria-label", nut ? `${labels[i]}, nut allergy` : labels[i]);
      li.appendChild(pill);
      ol.appendChild(li);
    });
  };
  /** The parts of a room table that are its surface and name (not its seats): hidden while it is landed on. */
  const faceOf = (key: TableKey) => Array.from(ownOf(key)?.querySelectorAll<HTMLElement>(key === "top" ? ".wt-t-n" : ".wt-t-c, .wt-t-n") ?? []);
  const restoreOwn = () => {
    for (const t of el.tables) {
      const key = t.dataset.t as TableKey;
      const own = ownOf(key);
      if (own) own.style.opacity = "";
      faceOf(key).forEach((e) => (e.style.opacity = ""));
      const bar = key === "top" ? surfaceOf(key) : null;
      if (bar) {
        bar.style.backgroundColor = "";
        bar.style.borderColor = "";
      }
    }
  };
  /** The still picture: `key` open (or none), with no motion. */
  function drawOpen(key: TableKey | null, by: "film" | "visitor" = "film") {
    restoreOwn();
    el.openLine.textContent = "";
    el.openLine.classList.remove("is-on");
    el.openTable.removeAttribute("data-film-focus");
    delete root.dataset.filmLive;
    const disc = el.openDisc;
    ["role", "tabindex", "aria-label"].forEach((a) => disc.removeAttribute(a));
    delete film.dataset.openV;
    if (!key) {
      document.removeEventListener("keydown", onDocKey);
      openKey = null;
      openBy = null;
      openOrder = [];
      el.open.hidden = true;
      el.openSeats.textContent = "";
      delete el.views.seating.dataset.open;
      return;
    }
    const t = nameOf(key);
    openKey = key;
    openBy = by;
    openOrder = orderOf(key);
    el.openName.textContent = t.name;
    el.openCount.textContent = `${t.seats} seats`;
    el.openTable.dataset.shape = key === "top" ? "long" : "round";
    buildChips(key, openOrder);
    el.views.seating.dataset.open = reduced() ? "fade" : "";
    el.open.hidden = false;
    const own = ownOf(key);
    if (own) own.style.opacity = "0";
    const label = key === "top" ? "the top table" : `the ${t.name} table`;
    if (by === "visitor") {
      // The visitor's: a group of names, its centre the button that closes it, and every click on the stage its own.
      el.open.removeAttribute("aria-hidden");
      el.open.setAttribute("role", "group");
      el.open.setAttribute("aria-label", `${label.charAt(0).toUpperCase()}${label.slice(1)}, ${t.seats} seats`);
      disc.setAttribute("role", "button");
      disc.setAttribute("tabindex", "0");
      disc.setAttribute("aria-label", `Close ${label}`);
      root.dataset.filmLive = "";
      if (phone()) film.dataset.openV = "";
    } else {
      el.open.setAttribute("aria-hidden", "true");
      el.open.removeAttribute("role");
      el.open.removeAttribute("aria-label");
    }
    placeChips();
  }
  /** The open table's growth out of the room's table, from the still picture drawOpen(key) has just drawn. */
  function grow({ A }: OpenKit, key: TableKey) {
    const kids = [el.openName, el.openCount];
    if (reduced()) {
      A(el.open, [{ opacity: 0 }, { opacity: 1 }], { d: 160, e: CURVE.ease });
      A(dimEl(), [{ opacity: 1 }, { opacity: dimTo() }], { d: 160, e: CURVE.ease });
      if (phone()) A(el.seatHead, [{ opacity: 1 }, { opacity: 0 }], { d: 160, e: CURVE.ease });
      return 160;
    }
    const to = layout(el.openDisc, root);
    const from = layout(surfaceOf(key), root);
    const sx = from.w / Math.max(1, to.w);
    const sy = from.h / Math.max(1, to.h);
    A(el.openDisc, [{ transform: `translate(${(from.x - to.x).toFixed(2)}px, ${(from.y - to.y).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` }, { transform: "none" }], { d: 520, e: CURVE.grow });
    kids.forEach((e) => A(e, [{ opacity: 0 }, { opacity: 1 }], { d: 200, delay: 220, e: CURVE.ease }));
    A(dimEl(), [{ opacity: 1, transform: "scale(1)" }, { opacity: dimTo(), transform: "scale(0.98)" }], { d: 360, e: CURVE.ease });
    if (phone()) A(el.seatHead, [{ opacity: 1 }, { opacity: 0 }], { d: 360, e: CURVE.ease });
    // The chips rise in from 300ms, 30ms apart, in their seats' order.
    const order = openOrder;
    chips().forEach((c) => {
      const i = order.indexOf(c.dataset.seatChip ?? "");
      A(pillOf(c), [{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "scale(1)" }], { d: 280, delay: 300 + i * 30, e: CURVE.spring });
    });
    return 300 + (order.length - 1) * 30 + 280;
  }
  /** The open table shrinking back into its place in the room; the still picture is drawn closed at the end. */
  function shrink({ A, later }: OpenKit) {
    const key = openKey;
    if (!key) return 0;
    const ms = reduced() ? 160 : 420;
    // The room's own table takes the open one's place in the same frame (drawOpen restores its surface and name).
    const done = () => drawOpen(null);
    if (reduced()) {
      A(el.open, [{ opacity: 1 }, { opacity: 0 }], { d: 160, e: CURVE.ease });
      A(dimEl(), [{ opacity: dimTo() }, { opacity: 1 }], { d: 160, e: CURVE.ease });
      if (phone()) A(el.seatHead, [{ opacity: 0 }, { opacity: 1 }], { d: 160, e: CURVE.ease });
      later(ms, done);
      return ms;
    }
    const from = layout(el.openDisc, root);
    const to = layout(surfaceOf(key), root);
    const sx = to.w / Math.max(1, from.w);
    const sy = to.h / Math.max(1, from.h);
    // Round 3, PR 5b: the table never lands as a bare disc. The room's own table comes back at once with only its
    // seats showing (its surface and name stay hidden under the open disc), and its seats fade in from 120ms as the
    // name chips go, so the disc lands among them.
    const own = ownOf(key);
    if (own) {
      own.style.opacity = "";
      faceOf(key).forEach((e) => (e.style.opacity = "0"));
      const bar = key === "top" ? surfaceOf(key) : null;
      if (bar) {
        bar.style.backgroundColor = "transparent";
        bar.style.borderColor = "transparent";
      }
      own.querySelectorAll(".wt-seat").forEach((st) => A(st, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: 120, e: CURVE.ease }));
    }
    const landing = A(el.openDisc, [{ transform: "none" }, { transform: `translate(${(to.x - from.x).toFixed(2)}px, ${(to.y - from.y).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` }], { d: 420, e: CURVE.grow });
    // The name rides down with the disc (scaled, it lands at about the room's own size); the count goes at once.
    A(el.openCount, [{ opacity: 1 }, { opacity: 0 }], { d: 120, e: CURVE.in });
    // The swap happens in the frame the disc lands, not on a timer that can trail it.
    landing?.finished.then(() => { if (openKey === key) done(); }, () => {});
    chips().forEach((c) => A(c, [{ opacity: 1 }, { opacity: 0 }], { d: 160, e: CURVE.in }));
    A(el.openLine, [{ opacity: getComputedStyle(el.openLine).opacity }, { opacity: 0 }], { d: 160, e: CURVE.in });
    A(dimEl(), [{ opacity: dimTo(), transform: "scale(0.98)" }, { opacity: 1, transform: "scale(1)" }], { d: 360, delay: 60, e: CURVE.ease });
    if (phone()) A(el.seatHead, [{ opacity: 0 }, { opacity: 1 }], { d: 360, delay: 60, e: CURVE.ease });
    later(ms, done);
    return ms + 180;
  }

  /* The visitor's tables: its own animations (at ?slow, untracked), cancelled once each change has played. */
  const vAnims: Animation[] = [];
  const vTimers: number[] = [];
  const vStop = () => {
    vAnims.splice(0).forEach((a) => a.cancel());
    vTimers.splice(0).forEach((t) => window.clearTimeout(t));
  };
  const vKit = (): OpenKit => {
    const k = slowNow();
    return {
      A: (e, kf, o) => {
        if (!e) return null;
        const a = e.animate(kf, { duration: o.d * k, delay: (o.delay ?? 0) * k, easing: o.e ?? CURVE.ease, fill: o.fill ?? "both" });
        vAnims.push(a);
        return a;
      },
      later: (ms, fn) => {
        vTimers.push(window.setTimeout(fn, ms * k));
      },
    };
  };
  /** The tables are buttons (film ended, paused or at rest) while Seating is on screen. */
  function refreshLive() {
    const can = tablesLive && shown === "seating";
    for (const t of el.tables) {
      const key = t.dataset.t as TableKey;
      if (can) {
        const tb = nameOf(key);
        t.setAttribute("role", "button");
        t.setAttribute("tabindex", "0");
        t.setAttribute("aria-label", key === "top" ? `Open the top table, ${tb.seats} seats` : `Open the ${tb.name} table, ${tb.seats} seats`);
        t.dataset.filmLive = "";
      } else ["role", "tabindex", "aria-label", "data-film-live"].forEach((a) => t.removeAttribute(a));
    }
    if (can) el.room.removeAttribute("aria-hidden");
    else el.room.setAttribute("aria-hidden", "true");
    if (!can && openBy === "visitor") {
      vStop();
      drawOpen(cur.open);
    }
    refreshList();
  }
  function setLive(on: boolean) {
    tablesLive = on;
    refreshLive();
  }
  /*
   * Opened from the keyboard, focus moves to the open table's centre (the button that closes it) and comes back to
   * the table on close. Opened with a pointer, focus stays where it was: moving it would count as keyboard focus
   * coming into the stage, which ends a paused film (the kit's rule 11). Escape closes either way (onKey, below).
   */
  let byKey = false;
  const onDocKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || openBy !== "visitor") return;
    e.preventDefault();
    visitorClose();
  };
  /** Where focus goes back to when the visitor's table closes: the table, or the list's row that opened it. */
  let backTo: HTMLElement | null = null;
  function visitorOpen(key: TableKey, viaKey: boolean, from: HTMLElement | null = null) {
    if (openKey || !tablesLive) return;
    vStop();
    const kit = vKit();
    drawOpen(key, "visitor");
    const ms = grow(kit, key);
    kit.later(ms + 40, () => vAnims.splice(0).forEach((a) => a.cancel()));
    byKey = viaKey;
    backTo = from;
    // Opened from the room, the list beside it follows to that table (eval run 1); from a row, the row is already in view.
    if (!from) listTo(key);
    if (viaKey) el.openDisc.focus({ preventScroll: true });
    document.addEventListener("keydown", onDocKey);
  }
  function visitorClose(refocus = true) {
    if (openBy !== "visitor" || !openKey) return;
    const key = openKey;
    vStop();
    const kit = vKit();
    const ms = shrink(kit);
    kit.later(ms + 40, () => vAnims.splice(0).forEach((a) => a.cancel()));
    if (refocus && (byKey || root.contains(document.activeElement))) (backTo?.isConnected ? backTo : tableOf(key))?.focus({ preventScroll: true });
    byKey = false;
    backTo = null;
  }
  root.addEventListener("click", (e) => {
    const t = e.target as Element | null;
    if (!t) return;
    // The guest list: a filter, or a row (its table opens).
    const ft = t.closest<HTMLElement>(".wt-gl-ft[data-film-live]");
    if (ft) {
      setFilter(ft.dataset.glF as ListFilter);
      return;
    }
    const row = t.closest<HTMLElement>(".wt-gl-r[data-film-live]");
    if (row) {
      pickRow(row, false);
      return;
    }
    if (openBy === "visitor") {
      // Outside the table, or its centre: it closes. A chip is not a control; the tabs and the list are their own.
      if (t.closest(".wt-seat-chip, .wt-tabs, .wt-gl")) return;
      visitorClose();
      return;
    }
    const tb = t.closest<HTMLElement>('[data-view="seating"] [data-t][data-film-live]');
    if (tb) visitorOpen(tb.dataset.t as TableKey, false);
  });
  root.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    // The list's rows: the arrows, Home and End move between them; Enter or Space opens the row's table.
    if (t.matches?.(".wt-gl-r[data-film-live]")) {
      const rows = liveRows();
      const i = rows.indexOf(t);
      const to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : null;
      if (to !== null) {
        e.preventDefault();
        const n = rows[Math.max(0, Math.min(rows.length - 1, to))];
        if (n) {
          rove(n);
          n.focus({ preventScroll: true });
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pickRow(t, true);
      }
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    if (t.matches?.(".wt-gl-ft[data-film-live]")) {
      e.preventDefault();
      setFilter(t.dataset.glF as ListFilter);
      return;
    }
    if (openBy === "visitor" && t === el.openDisc) {
      e.preventDefault();
      visitorClose();
      return;
    }
    if (t.matches?.('[data-view="seating"] [data-t][data-film-live]')) {
      e.preventDefault();
      visitorOpen(t.dataset.t as TableKey, true);
    }
  });

  /**
   * The visitor's pointer took over in the middle of the film's move (onYield): a carried chip lands in its seat
   * over 200ms, the others finish their slide, and the table stays open for the visitor to close.
   */
  let carrying: { anims: Animation[]; land: Array<{ c: HTMLElement; to: Spot }> } | null = null;
  function yieldLand() {
    // After the film has paused its animations (it does so just after onYield): a paused animation that was
    // cancelled first would come back to life at its start.
    queueMicrotask(landNow);
  }
  function landNow() {
    if (!carrying || !openKey) return;
    const { anims, land } = carrying;
    carrying = null;
    const now = land.map(({ c }) => ({ c, t: getComputedStyle(c).transform, p: getComputedStyle(pillOf(c)!).transform }));
    anims.forEach((a) => a.cancel());
    // Everything else holding a moving chip (its lift, a slide): it lands as itself.
    land.forEach(({ c }) => [c, pillOf(c)].forEach((e) => e?.getAnimations().forEach((a) => a.cancel())));
    const k = slowNow();
    land.forEach(({ c, to }, i) => {
      const pill = pillOf(c)!;
      c.style.transform = at(to);
      c.animate([{ transform: now[i].t }, { transform: at(to) }], { duration: 200 * k, easing: CURVE.ease });
      pill.animate([{ transform: now[i].p === "none" ? "none" : now[i].p }, { transform: "none" }], { duration: 200 * k, easing: CURVE.ease });
    });
    openBy = "visitor";
    const t = nameOf(openKey);
    el.openDisc.setAttribute("role", "button");
    el.openDisc.setAttribute("tabindex", "0");
    el.openDisc.setAttribute("aria-label", `Close the ${t.name} table`);
    root.dataset.filmLive = "";
    document.addEventListener("keydown", onDocKey);
  }

  /* ── The guest list beside the room (round 3, the seating list) ─────
   * seating-view.tsx draws it at the first picture. The film's pictures set who is not seated (data-lynch), the
   * counts, Rowan's order and where the list is scrolled to; the beats play the Lynches' rows moving into Rowan and
   * Saoirse's row moving with her. For the visitor (once the film has ended, is paused or rests): three filters, and
   * every seated guest's row is a button: pointing at or focusing it lights their seat in the room (or their chip on
   * the open table), pressing it opens their table. The rows are one stop for Tab; the arrows move between them.
   */
  const glRow = (table: TableKey | "none", name: string) => el.gl.querySelector<HTMLElement>(`[data-gl-li="${table}/${name}"]`);
  const LYNCHES = household(LYNCH).people.map((x) => x.name);
  /** Seated, not seated and Rowan's count, at a headline count of n (76 to 80). */
  const setListCounts = (n: number) => {
    updateText(el.glC.seated, String(n));
    updateText(el.glC.none, String(80 - n));
    updateText(el.glKc, String(80 - n));
    updateText(el.glRowanC, `${Math.min(9, 5 + Math.max(0, n - 76))} of 9`);
  };
  /** Rowan's rows in seat order, before or after the film's move, each with its seat. */
  const orderRows = (moved: boolean) => {
    tableOrder("rowan", moved).forEach((name, i) => {
      const li = glRow("rowan", name);
      if (!li) return;
      const current = el.glRowan.children.item(i);
      if (current !== li) el.glRowan.insertBefore(li, current);
      li.style.cssText = "";
      const r = li.querySelector<HTMLElement>(".wt-gl-r");
      if (r) r.style.cssText = "";
      const st = li.querySelector("[data-gl-seat]");
      if (st) updateText(st, `Seat ${i + 1}`);
    });
  };
  /** A box's top inside the list's scroller (its offsetParent). */
  const topIn = (e: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = e; n && n !== el.glSc; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };
  const listAt = (where: Pic["list"]) => (where === "rowan" ? topIn(el.glRowanT) : 0);
  const setFilter = (f: ListFilter) => {
    el.gl.dataset.f = f;
    for (const b of el.glF) {
      const on = b.dataset.glF === f;
      b.classList.toggle("is-on", on);
      if (b.hasAttribute("role")) b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    el.glSc.scrollTop = 0;
    rove(null);
  };
  /** The rows a visitor can use, as drawn (a filter or the picture may hide some). */
  const liveRows = () => Array.from(el.gl.querySelectorAll<HTMLElement>(".wt-gl-r[data-gl-table]")).filter((r) => r.offsetParent !== null);
  let roveAt: string | null = null;
  /** One row is the list's Tab stop (the last one used, or the first). */
  function rove(r: HTMLElement | null) {
    roveAt = r?.dataset.glTable ? `${r.dataset.glTable}/${r.dataset.glName}` : roveAt;
    if (!listLive) return;
    const rows = liveRows();
    const pick = rows.find((x) => `${x.dataset.glTable}/${x.dataset.glName}` === roveAt) ?? rows[0];
    for (const x of rows) x.setAttribute("tabindex", x === pick ? "0" : "-1");
  }
  /** Keep a row in view inside the list, under the table's name held at the top. */
  const reveal = (r: HTMLElement) => {
    const li = r.closest("li");
    if (!li || !el.glSc.contains(li)) return;
    const y = topIn(li);
    const head = 42;
    const fade = 28;
    if (y - head < el.glSc.scrollTop) el.glSc.scrollTop = y - head;
    else if (y + li.offsetHeight > el.glSc.scrollTop + el.glSc.clientHeight - fade) el.glSc.scrollTop = y + li.offsetHeight - el.glSc.clientHeight + fade;
  };
  /** The visitor's list scrolling to a table's part (its name held at the top), over 420ms on the page's ease. */
  let listRun = 0;
  function listTo(key: TableKey) {
    if (phone() || el.gl.dataset.f === "none") return;
    const part = el.gl.querySelector<HTMLElement>(`[data-gl-t="${key}"]`);
    if (!part) return;
    const sc = el.glSc;
    const y1 = Math.max(0, Math.min(topIn(part), sc.scrollHeight - sc.clientHeight));
    const y0 = sc.scrollTop;
    const run = ++listRun;
    if (reduced() || Math.abs(y1 - y0) < 2) {
      sc.scrollTop = y1;
      return;
    }
    const dur = 420 * slowNow();
    const t0 = performance.now();
    const tick = (now: number) => {
      if (run !== listRun) return;
      const p = Math.min(1, (now - t0) / dur);
      sc.scrollTop = y0 + (y1 - y0) * EASE_AT(p);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  /** A guest's seat in the room. */
  const seatOf = (table: TableKey, name: string) => {
    const i = orderOf(table).indexOf(name);
    return i < 0 ? null : root.querySelector<HTMLElement>(`[data-seat="${table}-${i}"]`);
  };
  let lit: HTMLElement[] = [];
  /** Light a row, its seat in the room and, if its table is open, its chip; or put them all out. */
  function light(r: HTMLElement | null) {
    lit.forEach((e) => e.classList.remove("is-hl"));
    lit = [];
    const table = r?.dataset.glTable as TableKey | undefined;
    const name = r?.dataset.glName;
    if (!r || !table || !name) return;
    lit.push(r);
    const seat = seatOf(table, name);
    if (seat) lit.push(seat);
    const tb = tableOf(table);
    if (tb) lit.push(tb);
    if (openKey === table) {
      const c = chipOf(name);
      if (c) lit.push(c);
    }
    lit.forEach((e) => e.classList.add("is-hl"));
  }
  /** The chip of the guest whose row opened the table: ringed while the table is open. */
  const pickChip = (name: string) => chips().forEach((c) => c.classList.toggle("is-pick", c.dataset.seatChip === name));
  let listLive = false;
  /** Pressing a row: its table opens (or, if another is open, that one closes first), the guest's chip ringed. */
  function pickRow(r: HTMLElement, viaKey: boolean) {
    const table = r.dataset.glTable as TableKey | undefined;
    const name = r.dataset.glName;
    if (!table || !name || !tablesLive) return;
    rove(r);
    if (openKey === table) {
      pickChip(name);
      return;
    }
    if (openKey && openBy !== "visitor") return;
    const go = () => {
      visitorOpen(table, viaKey, r);
      pickChip(name);
      light(r.matches(":hover") || r === document.activeElement ? r : null);
    };
    if (openKey) {
      visitorClose(false);
      window.setTimeout(go, (reduced() ? 200 : 460) * slowNow());
    } else go();
  }
  function refreshList() {
    // A hidden read-only list already has no keyboard targets. Only rebuild
    // seat labels when interactive, or remove targets when leaving the list.
    const wasLive = listLive;
    listLive = tablesLive && shown === "seating";
    if (!listLive && !wasLive && el.gl.getAttribute("aria-hidden") === "true" && el.gl.dataset.f === "all") return;
    const tables = Object.fromEntries(TABLES.map((t) => [t.key, t]));
    if (listLive) el.gl.removeAttribute("aria-hidden");
    else el.gl.setAttribute("aria-hidden", "true");
    for (const b of el.glF) {
      if (listLive) {
        b.setAttribute("role", "button");
        b.setAttribute("tabindex", "0");
        b.setAttribute("aria-pressed", b.classList.contains("is-on") ? "true" : "false");
        b.dataset.filmLive = "";
      } else ["role", "tabindex", "aria-pressed", "data-film-live"].forEach((a) => b.removeAttribute(a));
    }
    const tabs = el.gl.querySelector<HTMLElement>("[data-gl-tabs]");
    if (tabs && listLive) {
      tabs.setAttribute("role", "group");
      tabs.setAttribute("aria-label", "Show guests");
    } else if (tabs) ["role", "aria-label"].forEach((a) => tabs.removeAttribute(a));
    for (const r of Array.from(el.gl.querySelectorAll<HTMLElement>(".wt-gl-r[data-gl-table]"))) {
      if (listLive) {
        const t = tables[r.dataset.glTable!];
        const seat = orderOf(t.key).indexOf(r.dataset.glName!) + 1;
        const nut = r.querySelector(".wt-gl-d") ? ", nut allergy" : "";
        r.setAttribute("role", "button");
        r.setAttribute("aria-label", `${r.dataset.glName}${nut}, ${t.key === "top" ? "the top table" : t.name}, seat ${seat}. Open the table`);
        r.dataset.filmLive = "";
      } else ["role", "tabindex", "aria-label", "data-film-live"].forEach((a) => r.removeAttribute(a));
    }
    if (listLive) rove(null);
    else {
      light(null);
      if (el.gl.dataset.f !== "all") setFilter("all");
    }
  }
  el.gl.addEventListener("pointerover", (e) => {
    if (!listLive) return;
    light((e.target as Element).closest<HTMLElement>(".wt-gl-r[data-gl-table]"));
  });
  el.gl.addEventListener("pointerleave", () => {
    if (!el.gl.contains(document.activeElement)) light(null);
    else light((document.activeElement as HTMLElement).closest<HTMLElement>(".wt-gl-r[data-gl-table]"));
  });
  el.gl.addEventListener("focusin", (e) => {
    if (!listLive) return;
    const r = (e.target as Element).closest<HTMLElement>(".wt-gl-r[data-gl-table]");
    if (r) {
      light(r);
      rove(r);
      reveal(r);
    }
  });
  el.gl.addEventListener("focusout", (e) => {
    if (!el.gl.contains(e.relatedTarget as Node | null)) light(null);
  });

  /** Draw a picture. quiet: at the end of a beat's own motion (no cross-fade). */
  function apply(p: Pic, quiet = false) {
    looping = false;
    setView(p.view, quiet);
    cur = p;
    // Guests
    updateText(el.gN, String(p.guestsN));
    setTally(p.guestsN);
    setStatus(el.lynchSt, p.replied ? "coming" : "none");
    el.lynch.classList.toggle("is-hover", p.ptr === "lynch");
    el.reply.style.opacity = "0";
    el.reply.style.visibility = "hidden";
    // Money
    ringStop();
    setMoney(p.priced, p.paid);
    // Seating
    setSeats(p.seated);
    updateText(el.seated, String(p.seatN));
    el.tray.style.cssText = "";
    el.done.style.opacity = p.tray ? "0" : "1";
    // The guest list: who is not seated, the counts, Rowan's order, where it is scrolled to.
    el.gl.dataset.lynch = p.tray ? "out" : "in";
    for (const name of LYNCHES) glRow("none", name)?.style.removeProperty("height");
    setListCounts(p.seatN);
    orderRows(p.moved);
    if (!phone()) el.glSc.scrollTop = listAt(p.list);
    el.dim.style.opacity = p.sheet ? "1" : "0";
    el.sheet.style.transform = p.sheet ? "none" : "translateY(112%)";
    el.sheet.style.visibility = p.sheet ? "visible" : "hidden";
    // An open table (round 3, PR 4): the picture's, never a visitor's left over.
    vStop();
    carrying = null;
    drawOpen(p.open);
    for (const v of Object.values(el.views)) (v.querySelector(".wt-h") as HTMLElement).style.opacity = "";
    // What flies
    el.ring.style.opacity = "0";
    placeChip(p);
    if (p.ptr) pointer.show(ptrAt(p.ptr));
    else pointer.hide();
    drawn = true;
    // The list's labels carry seats, which the picture may just have changed.
    refreshList();
  }

  /** Lay the picture out again after a resize: the chip, the tabs and the pointer follow their places. */
  function relayout() {
    // A phone has no narrow desktop stage: no measuring at load there.
    const fr = phone() ? null : film.querySelector<HTMLElement>(".fs-frame");
    const fw = fr ? fr.getBoundingClientRect().width : 0;
    // The head above lines up with the stage (wedding-tools.css .wt-intro).
    if (fr) film.closest("section")?.querySelector<HTMLElement>(".wt-intro")?.style.setProperty("--wt-stage-w", `${Math.round(fw)}px`);
    clipFly();
    if (!drawn) return;
    placeTabs(cur.view);
    placeChip(cur);
    placeChips();
    if (cur.ptr) pointer.place(ptrAt(cur.ptr));
  }

  /** A colour token, resolved, for an animation's keyframes. */
  const tok = (name: string) => getComputedStyle(root).getPropertyValue(name).trim() || "transparent";

  /** What each beat acts on, marked data-film-focus for the fit check (it must be on screen on a phone). */
  let focused: Element | null = null;
  const focus = (i: number) => {
    const e = [el.lynch, el.lynch, el.gN, el.dinnerRow, el.pay, el.seated, el.rowan, el.seated, el.openTable, el.openTable, el.sheetLine, el.gN][i] ?? null;
    focused?.removeAttribute("data-film-focus");
    e?.setAttribute("data-film-focus", "");
    focused = e;
  };

  /** The start of a pass. From the finished picture it is not drawn at once: beat 1 flies the chip home first. */
  function prime() {
    if (drawn && cur === PICS[PICS.length - 1]) {
      looping = true;
      return;
    }
    apply(P0);
  }
  const takeLoop = () => {
    const l = looping;
    looping = false;
    return l;
  };
  /** The hidden tools go back to their first picture, while Guests is on screen. */
  const resetHidden = () => {
    setMoney(false, false);
    setSeats(false);
    updateText(el.seated, "76");
    el.tray.style.cssText = "";
    el.done.style.opacity = "0";
    el.gl.dataset.lynch = "out";
    setListCounts(76);
    orderRows(false);
    el.glSc.scrollTop = 0;
    drawOpen(null);
  };

  /**
   * The paid ring drawing in when the visitor opens Money from its tab once the film has ended (round 3, PR 5b): the
   * arc from 0 to its value over 900ms on CURVE.ease, after the view's 180ms cross-fade, the figure counting with it.
   * Untracked (the film is not playing); any new picture stops it.
   */
  let ringRun = 0;
  const ringStop = () => {
    ringRun++;
    el.ringF.getAnimations().forEach((a) => a.cancel());
  };
  function drawRing() {
    ringStop();
    if (reduced()) return;
    const { m } = moneyAt(cur.priced, cur.paid);
    const k = slowNow();
    const delay = 180 * k;
    const dur = 900 * k;
    el.ringF.animate([{ strokeDashoffset: String(RING.c) }, { strokeDashoffset: ringOff(m.paidPct) }], { duration: dur, delay, easing: CURVE.ease, fill: "backwards" });
    const run = ++ringRun;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (run !== ringRun) return;
      const p = Math.max(0, Math.min(1, (now - t0 - delay) / dur));
      const e = EASE_AT(p);
      updateText(el.pct, String(Math.round(m.paidPct * e)));
      updateText(el.paid, euro(m.paid * e));
      if (p < 1) requestAnimationFrame(tick);
    };
    updateText(el.pct, "0");
    updateText(el.paid, euro(0));
    requestAnimationFrame(tick);
  }

  return {
    el,
    fly,
    film,
    apply,
    prime,
    takeLoop,
    resetHidden,
    phone,
    focus,
    drawRing,
    ringStop,
    laneFor,
    frameTop,
    keepIn,
    textIn,
    numIn,
    relayout,
    setView,
    setTally,
    setStatus,
    setMoney,
    moneyAt,
    ringOff,
    box,
    fbox,
    frel,
    ptrAt,
    dockPlace,
    onto,
    tf,
    tok,
    chipSize,
    // An open table (round 3, PR 4)
    drawOpen,
    grow,
    shrink,
    setLive,
    yieldLand,
    seatSpot,
    ringPath,
    tipAtChip,
    chipOf,
    pillOf,
    layout,
    at,
    // The guest list (round 3, the seating list)
    glRow,
    listAt,
    LYNCHES,
    setCarrying: (c: typeof carrying) => {
      carrying = c;
    },
    get openBy() {
      return openBy;
    },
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

/** The chip's travel between the dock and the tool it lands on (eval run 1). */
const TRAVEL_MS = 420;
/** At the tool: the pill dissolves and the figures grow into the tool's own (a drop), or the reverse (a lift). */
const BECOME_MS = 240;
const FLY_MS = TRAVEL_MS + BECOME_MS;
const FLY_EASE = bezier(0.3, 0.7, 0.2, 1);
/** The share of the travel in which a small change of size settles (a landing on a row's words). */
const SETTLE = 0.35;
/** Lifting out: the chip sits on the tool's figures this long before anything moves. */
const HANDOFF = 60;
/** Over this scale the tool's figures are larger than the chip's: the chip travels at its own size and grows in place. */
const BIG = 1.08;
type FlightOpts = {
  from: Place;
  to: Place;
  at: number;
  mode: "lift" | "drop";
  kind: Kind;
  /** The tool's own figures (the landing slot). */
  glyphs: Element;
  /** The gutter's middle (fly pixels) when the target is in a tool's rows; null to fly direct. */
  lane: number | null;
};
/** The chip's own letter-spacing (wedding-tools.css .wt-chip). */
const CHIP_LS = "-0.02em";
/**
 * The pill closing round its words (open: false) or opening out to its own shape (open: true) between two offsets of
 * a flight's clock: its dot goes or comes, and its ground and shadow draw in to 7px either side of the words.
 */
function tighten(k: Kit, at: number, [a, b]: readonly [number, number], open: boolean, to?: { l: number; r: number; t: number; b: number }) {
  const { A, s } = k;
  const cs = getComputedStyle(s.el.chip);
  const px = (v: number) => `${Math.max(0, v).toFixed(1)}px`;
  const l = px(to ? to.l : (parseFloat(cs.paddingLeft) || 31) - 7);
  const r = px(to ? to.r : (parseFloat(cs.paddingRight) || 15) - 7);
  // A big landing hugs the figures' box top and bottom too (eval run 2), so the pill grows to their size.
  const shut = { left: l, right: r, top: px(to ? to.t : 0), bottom: px(to ? to.b : 0) };
  const wide = { left: "0px", right: "0px", top: "0px", bottom: "0px" };
  const [x, y] = open ? [shut, wide] : [wide, shut];
  const kf = (p: Keyframe, q: Keyframe) => [{ ...p, offset: 0 }, { ...p, offset: a }, { ...q, offset: Math.max(a, b) }, { ...q }];
  const d = TRAVEL_MS + BECOME_MS + (open ? HANDOFF : 0);
  A(s.el.chipBg, kf(x, y), { d, delay: at, e: "linear" });
  A(s.el.chipSh, kf(x, y), { d, delay: at, e: "linear" });
  A(s.el.chipDot, kf({ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }), { d, delay: at, e: "linear" });
}
/**
 * One flight of the 80 chip (eval run 1, rebuilt so no frame shows the chip's bare figures over other words, the chip
 * cut by the window's edge, or an empty slot where the tool's figure should be).
 *
 * - It travels as a pill (face, dot, shadow; "for dinner" on a bare 80), an object over the page, never bare figures.
 *   The travel ends at the slot: on a row's words (a small change of size, settled early in the travel) the chip's
 *   words lie exactly on the row's; on a headline or the sheet's big line the pill comes to rest at its own size with
 *   its figures centred on the tool's. Every place is kept inside the product window (keepIn).
 * - Then it becomes the tool's figures, in place: on a row the pill dissolves off words that already coincide; on a
 *   big figure "for dinner" and the pill go first and the figures grow, centred, into the tool's own, which dim under
 *   them and then give way. The chip goes and the tool's figures are whole in the same frame.
 * - The slot is never empty. Before a drop it shows its figures (a row's "76 for dinner" turns to 80 under the pill);
 *   on a lift the figures stay (dimmed while the chip shrinks out of them) and are whole before the pill leaves.
 * A lift is the same in reverse, then the 260ms settle in the dock.
 */
function flight(k: Kit, o: FlightOpts) {
  const { A, s } = k;
  const lift = o.mode === "lift";
  const hold = lift ? HANDOFF : 0;
  const T = TRAVEL_MS;
  const B = BECOME_MS;
  const total = hold + T + B;
  const c = s.chipSize();
  const num = o.kind === "num";
  const slot = lift ? o.from : o.to;
  const home = lift ? o.to : o.from;
  const big = slot.s > BIG;
  // A big drop comes to rest centred on the tool's figures, whatever its kind (eval run 2: it closes round its own
  // figures as it arrives, so it lands inside the tool's 80, never over the words beside it).
  const inner = num || (big && !lift) ? s.numIn() : s.textIn();
  // Where the pill rests by the slot: at its own size, figures centred on the tool's (big); or the slot itself.
  const cx = slot.x + slot.s * (inner.x + inner.w / 2);
  const cy = slot.y + slot.s * (inner.y + inner.h / 2);
  const by: Place = s.keepIn(big ? { x: cx - (inner.x + inner.w / 2), y: cy - (inner.y + inner.h / 2), s: 1 } : slot);
  // The travel's two ends, in the direction of flight.
  const t0 = lift ? by : home;
  const t1 = lift ? home : by;
  const dx = t1.x - t0.x;
  // The path, as a function of progress along it (g, 0 to 1): a cubic with both control points on one level, one of
  // them over the tool's end, so the pill comes down onto its slot from straight above (or rises off it the same way).
  // Into a tool's rows the level is the gutter between the head and the rows; onto a headline or the sheet it is just
  // above the slot, never above the stage's top.
  const top = s.frameTop() + 8;
  const ly = o.lane !== null ? o.lane - (c.h * by.s) / 2 : Math.max(top, by.y - 0.9 * c.h * by.s);
  const p1 = lift ? { x: t0.x, y: ly } : { x: t0.x + dx * 0.5, y: ly };
  const p2 = lift ? { x: t0.x + dx * 0.5, y: ly } : { x: t1.x, y: ly };
  const path = (g: number) => {
    const u = 1 - g;
    const a = u * u * u;
    const b = 3 * u * u * g;
    const d = 3 * u * g * g;
    const e = g * g * g;
    return { x: a * t0.x + b * p1.x + d * p2.x + e * t1.x, y: a * t0.y + b * p1.y + d * p2.y + e * t1.y };
  };
  const lean = 2 * Math.sign(dx || 1);
  /** Offsets on the flight's clock: travel starts at tA, the in-place part at bA. */
  const tA = lift ? hold + B : 0;
  const bA = lift ? hold : T;
  const off = (ms: number) => Math.max(0, Math.min(1, ms / total));
  const frames: Keyframe[] = [];
  const N = 32;
  const M = 12;
  // In place: from the slot to the pill's rest (lift) or back (drop), the figures' centre held still.
  const grow = (v: number): Place => {
    const e = EASE_AT(v);
    const a = lift ? slot : by;
    const b = lift ? by : slot;
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, s: a.s + (b.s - a.s) * e };
  };
  // The size changes over this part of the in-place window (after "for dinner" and the pill have gone, on a drop).
  // A big drop grows from the start of the in-place part, its pill dissolving as it does (eval run 2).
  const g0 = lift || big ? 0 : 0.36;
  const g1 = lift ? 0.62 : big ? 0.8 : 1;
  const travel = (u: number): Place => {
    const pt = path(FLY_EASE(u));
    // A small change of size (onto a row's words) settles in the first part of the travel.
    const sc = t0.s + (t1.s - t0.s) * EASE_AT(Math.min(1, u / SETTLE));
    return { x: pt.x, y: pt.y, s: sc };
  };
  if (lift) frames.push({ offset: 0, transform: s.tf(slot, 0, 1) });
  const inPlace = () => {
    for (let i = 0; i <= M; i++) {
      const w = i / M;
      const v = Math.max(0, Math.min(1, (w - g0) / (g1 - g0)));
      frames.push({ offset: off(bA + B * w), transform: s.tf(grow(v), 0, 1) });
    }
  };
  const flyPart = () => {
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const r = u < 0.3 ? lean * (u / 0.3) : u < 0.85 ? lean * (1 - (u - 0.3) / 0.55) : 0;
      frames.push({ offset: off(tA + T * u), transform: s.tf(travel(u), i === 0 || i === N ? 0 : r, 1) });
    }
  };
  if (lift) {
    inPlace();
    flyPart();
  } else {
    flyPart();
    inPlace();
  }
  // Keyframe offsets must not go backwards (the joins share a time).
  let last = 0;
  for (const f of frames) {
    f.offset = Math.max(last, f.offset as number);
    last = f.offset as number;
  }
  A(s.el.chip, frames, { d: total, delay: o.at, e: "linear" });
  // The lift's shadow: deepest mid-travel (it sits in the face, so it goes and comes with the pill).
  A(s.el.chipSh, [{ opacity: 0.25, offset: 0 }, { opacity: 0.25, offset: off(tA) }, { opacity: 1, offset: off(tA + T * 0.5) }, { opacity: 0.25, offset: off(tA + T) }, { opacity: 0.25 }], { d: total, delay: o.at, e: "linear" });
  // The words are spaced as the tool spaces its own while the chip is on them, as the chip does at its own size.
  const lsTool = emSpacing(o.glyphs);
  const lsChip = CHIP_LS;
  const ms = (a: number, b: number) => [off(bA + B * a), off(bA + B * b)] as const;
  const step = 0.0005;
  if (lift) {
    A(s.el.chip, [{ opacity: 1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
    if (big) {
      // A big drop leaves the pill closed round its figures (eval run 2): it forms here at its own shape, dot and all.
      const wide = { left: "0px", right: "0px", top: "0px", bottom: "0px" };
      A(s.el.chipBg, [wide, wide], { d: total, delay: o.at, e: "linear" });
      A(s.el.chipSh, [wide, wide], { d: total, delay: o.at, e: "linear" });
      A(s.el.chipDot, [{ opacity: 1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      if (!num) A(s.el.chipL, [{ opacity: 1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      // The pill forms once the figures are back at the chip's size; "for dinner" once it has.
      const [f0, f1] = ms(0.62, 0.88);
      A(s.el.chipFace, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: f0 }, { opacity: 1, offset: f1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      if (num) {
        const [l0] = ms(0.88, 1);
        A(s.el.chipL, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: l0 }, { opacity: 1, offset: off(tA + T * 0.25) }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      }
      const [s0, s1] = ms(0, 0.62);
      A(s.el.chipT, [{ letterSpacing: lsTool, offset: 0 }, { letterSpacing: lsTool, offset: s0 }, { letterSpacing: lsChip, offset: s1 }, { letterSpacing: lsChip }], { d: total, delay: o.at, e: "linear" });
      // The tool's figures stay: dimmed while the chip shrinks out of them (so the two never read as one smudge), whole
      // again under the formed pill, before it leaves.
      const [d0, d1] = ms(0, 0.3);
      const [u0, u1] = ms(0.7, 1);
      A(o.glyphs, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: d0 }, { opacity: 0.28, offset: d1 }, { opacity: 0.28, offset: u0 }, { opacity: 1, offset: u1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
    } else {
      // On a row: the chip's words lie on the row's; the pill forms round them, close (no dot), and the row's own come
      // back under it; as it leaves, the pill opens out to its own shape, dot and all.
      const [f0, f1] = ms(0, 0.6);
      tighten(k, o.at, [off(tA), off(tA + T * 0.45)], true);
      A(s.el.chipFace, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: f0 }, { opacity: 1, offset: f1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      if (num) A(s.el.chipL, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: f1 }, { opacity: 1, offset: off(tA + T * 0.2) }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      A(s.el.chipT, [{ letterSpacing: lsTool, offset: 0 }, { letterSpacing: lsTool, offset: off(tA) }, { letterSpacing: lsChip, offset: off(tA + T * SETTLE) }, { letterSpacing: lsChip }], { d: total, delay: o.at, e: "linear" });
      A(o.glyphs, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: step }, { opacity: 0, offset: f1 }, { opacity: 1, offset: Math.min(1, f1 + step) }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
    }
    // Set down in the dock: a 260ms settle through 1.02 and 0.995.
    A(s.el.chip, [1, 1.02, 0.995, 1].map((sc, i) => ({ offset: i / 3, transform: s.tf(home, 0, sc) })), { d: 260, delay: o.at + total, e: CURVE.ease, fill: "forwards" });
  } else {
    // Fully there until the hand-over, gone in the frame the tool's figures are whole again.
    A(s.el.chip, [{ opacity: 1 }, { opacity: 1, offset: 0.9999 }, { opacity: 0 }], { d: total, delay: o.at, e: "linear" });
    const arrive = off(T);
    if (big) {
      // Eval run 2: the pill never rests over live words. As it comes down it closes round its own figures ("for
      // dinner" and the dot go), so it arrives as a small pill inside the tool's 80, which dims under it; then it grows
      // to the figures' box while the pill dissolves, and the figures are the tool's own.
      const n = s.numIn();
      const pad = 4;
      // Early in the travel (its ease puts the pill almost over the slot by half way): "for dinner" goes, the pill
      // closes round the figures, and the tool's own dim, before the pill is near any words.
      tighten(k, o.at, [off(T * 0.12), off(T * 0.45)], false, { l: n.x - pad, r: c.w - (n.x + n.w) - pad, t: n.y + 1, b: c.h - (n.y + n.h) + 1 });
      A(s.el.chipL, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: off(T * 0.08) }, { opacity: 0, offset: off(T * 0.36) }, { opacity: 0 }], { d: total, delay: o.at, e: "linear" });
      const [f0, f1] = ms(0.12, 0.5);
      A(s.el.chipFace, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: f0 }, { opacity: 0, offset: f1 }, { opacity: 0 }], { d: total, delay: o.at, e: "linear" });
      const [s0, s1] = ms(0, 0.8);
      A(s.el.chipT, [{ letterSpacing: lsChip, offset: 0 }, { letterSpacing: lsChip, offset: s0 }, { letterSpacing: lsTool, offset: s1 }, { letterSpacing: lsTool }], { d: total, delay: o.at, e: "linear" });
      const dim = [{ opacity: 1, offset: 0 }, { opacity: 1, offset: off(T * 0.25) }, { opacity: 0.28, offset: off(T * 0.6) }];
      if (num) {
        const [x0, x1] = ms(0.5, 0.85);
        // Held whole at the end by this same animation, in the frame the chip's own ends: never a frame between the two.
        A(o.glyphs, [...dim, { opacity: 0.28, offset: x0 }, { opacity: 0, offset: x1 }, { opacity: 0, offset: 0.9999 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      } else {
        // On the sheet's line the tool's own words come back up round the chip's figures, which lie exactly on its
        // "80" by then, so "for dinner" is never a second copy beside the first.
        const [u0, u1] = ms(0.5, 0.95);
        A(o.glyphs, [...dim, { opacity: 0.28, offset: u0 }, { opacity: 1, offset: u1 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
      }
    } else {
      // On a row: the pill comes to rest with its words on the row's (the row's own go under it as it arrives, and turn
      // to the new figures there); the pill dissolves off them; the hand-over.
      const [f0, f1] = ms(0.1, 0.7);
      // As it comes down onto the row, the pill closes round its words (the dot goes), so it never covers the row's name.
      tighten(k, o.at, [off(T * 0.55), arrive], false);
      if (num) A(s.el.chipL, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: f0 }, { opacity: 0, offset: f1 }, { opacity: 0 }], { d: total, delay: o.at, e: "linear" });
      A(s.el.chipFace, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: f0 }, { opacity: 0, offset: f1 }, { opacity: 0 }], { d: total, delay: o.at, e: "linear" });
      A(s.el.chipT, [{ letterSpacing: lsChip, offset: 0 }, { letterSpacing: lsTool, offset: off(T * SETTLE) }, { letterSpacing: lsTool }], { d: total, delay: o.at, e: "linear" });
      A(o.glyphs, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: arrive }, { opacity: 0, offset: Math.min(1, arrive + step) }, { opacity: 0, offset: 0.9999 }, { opacity: 1 }], { d: total, delay: o.at, e: "linear" });
    }
  }
  return o.at + total + (lift ? 260 : 0);
}

/** The ring: 2px, a pill round the 80, drawn over 220ms, held 1200ms, gone over 200ms. Always the same. */
const RING_HOLD = 1200;
function ringRound(k: Kit, target: Element, at: number) {
  const { s, A } = k;
  // Round the figures themselves, not the line box: a pill a little taller than the digits' cap height.
  // The words' own extent (a block line is wider than its words).
  const range = document.createRange();
  range.selectNodeContents(target);
  const r = s.frel(range.getBoundingClientRect());
  // The target's font size is in canvas pixels; the ring is drawn on .wt-fly, in screen pixels.
  const fs = (parseFloat(getComputedStyle(target).fontSize) || r.h / canvasK(target)) * canvasK(target);
  // Close round the figures, so on a phone's headline the ring never touches the words beside them (eval run 1).
  const padX = Math.max(5, fs * 0.1);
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
  const liveRef = useRef<HTMLParagraphElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const trackRef = useRef<(a: Animation) => Animation>((a) => a);
  const { ref: ptrRef, pointer: ptrCtl } = usePointer({ track: (a) => trackRef.current(a) });
  const ptr = useMemo(() => ({ pointer: ptrCtl }), [ptrCtl]);

  // The scene is made before the film mounts (layout effects run before the film's effect).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const filmEl = filmRef.current;
    if (!root || !filmEl) return;
    sceneRef.current = createScene(root, filmEl, ptr.pointer);
    const stop = whenNear(filmEl, () => {
      const ro = new ResizeObserver(() => sceneRef.current?.relayout());
      ro.observe(filmEl);
      if (document.fonts?.status === "loading") void document.fonts.ready.then(() => sceneRef.current?.relayout());
      return () => ro.disconnect();
    });
    return () => {
      stop?.();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- made once; the pointer controller is stable
  }, []);

  const beats = useMemo<Beat[]>(() => {
    const S = () => sceneRef.current!;
    const run =
      (i: number, body: (k: Kit) => Promise<void>) =>
      async (ctx: BeatCtx): Promise<void> => {
        // A beat plays from the previous beat's finished picture, and lands exactly on its own.
        S().cur = i === 0 ? P0 : PICS[i - 1];
        S().focus(i);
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
        k.ctx.at(t, () => updateText(e, fmt(v)));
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
    /** The tool's own figures for a landing place: the "80" of a headline, or the words "80 for dinner". */
    // Only the figures (or the words "80 for dinner") are hidden while the chip is on them, never the words round
    // them: on a phone too (round 3, PR 5b).
    const lift = (k: Kit, target: Element, kind: Kind, at: number) =>
      flight(k, { from: k.s.onto(target), to: k.s.dockPlace(), at, mode: "lift", kind, glyphs: target, lane: k.s.laneFor(target) });
    const drop = (k: Kit, target: Element, kind: Kind, at: number) =>
      flight(k, { from: k.s.dockPlace(), to: k.s.onto(target), at, mode: "drop", kind, glyphs: target, lane: k.s.laneFor(target) });

    const scripts: Array<(k: Kit) => Promise<void>> = [
      // 1. Start with the people: the pointer comes to rest on the Lynches' row, No reply yet.
      async (k) => {
        const { s, A } = k;
        let o = 0;
        if (s.takeLoop()) {
          // A new pass from the finished picture (Guests at 80, the chip in the dock). Eval run 1: the product never
          // counts itself back. The window turns over like a fresh page instead: the view and the parked chip fade to
          // the paper ground together (240ms), the first picture is drawn there, out of sight, and it rises back in
          // (360ms, 6px up), so the return reads as a deliberate start again, not data being undone.
          const g = s.el.views.guests;
          const out = 240;
          A(g, [{ opacity: 1 }, { opacity: 0 }], { d: out, e: CURVE.in });
          A(s.el.chip, [{ opacity: 1 }, { opacity: 0 }], { d: out, e: CURVE.in });
          await k.at(out);
          s.film.dataset.chip = "none";
          s.resetHidden();
          updateText(s.el.gN, "76");
          s.setTally(76);
          s.setStatus(s.el.lynchSt, "none");
          await k.at(out + 60);
          A(g, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 360, e: CURVE.ease });
          o = out + 60 + 360;
        }
        await k.at(o + 520);
        const t = s.ptrAt("lynch");
        k.ptr.show({ x: t.x + 70, y: t.y + 150 });
        await k.at(o + 560);
        k.ptr.moveTo(t, { ms: 620 });
        await k.at(o + 1120);
        s.el.lynch.classList.add("is-hover");
      },
      // 2. Each household replies together, on their own link: their card rises, all four Coming, Send.
      async (k) => {
        const { s, A } = k;
        const card = s.el.reply;
        const row = s.box(s.el.lynch);
        const c = s.box(card);
        // Keep the 10px curve throughout without rebuilding an animated
        // rounded clip path over the translucent card on each frame.
        const closed = Math.min(row.h, c.h) + "px";
        const open = c.h + "px";
        card.style.visibility = "visible";
        A(card, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], { d: 360, e: "linear" });
        A(card, [{ height: closed, transform: "translateY(6px)" }, { height: open, transform: "none" }], { d: 380 });
        const inner = card.querySelectorAll(".wt-rp-k, .wt-rp-t, .wt-rp-s, .wt-rp-l li, .wt-rp-b");
        inner.forEach((e, n) => A(e, [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { d: 240, delay: 120 + n * 30 }));
        // Resolve both colours before scheduling the four staggered ticks.
        const line = s.tok("--line-2");
        const accent = s.tok("--accent");
        card.querySelectorAll("[data-tick]").forEach((e, n) => {
          const box = e.querySelector(".wt-rp-box")!;
          const path = e.querySelector("path")!;
          A(box, [{ backgroundColor: "transparent", borderColor: line }, { backgroundColor: accent, borderColor: accent }], { d: 160, delay: 420 + n * 90 });
          A(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 200, delay: 460 + n * 90 });
        });
        await k.at(760);
        k.ptr.moveTo(s.ptrAt("send"), { ms: 520 });
        void press(k, 1300);
        give(k, s.el.send, 1300);
        // It folds back into their row.
        await k.at(1480);
        inner.forEach((e) => A(e, [{ opacity: 1 }, { opacity: 0 }], { d: 120, e: CURVE.in }));
        A(card, [{ height: open }, { height: closed }], { d: 360, delay: 0, e: CURVE.grow });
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
        for (let n = 1; n <= 4; n++) k.ctx.at(n * 90, () => updateText(s.el.tally.none, String(8 - n)));
        // Eval run 3: the replies panel moves with the headline, not a beat later. As the count reaches 80 the
        // Lynches leave "Still to reply" and dinner reads 73 adults and 7 children.
        A(s.el.waitLynch, [{ opacity: 1 }, { opacity: 0 }], { d: 200, delay: 160, e: CURVE.in, fill: "none" });
        k.ctx.at(360, () => {
          const g1 = guestCounts("after");
          updateText(s.el.adults, `${g1.adults} adults and ${g1.children} children`);
          s.el.waitLynch.style.display = "none";
          updateText(s.el.waitN, "3 households");
        });
        A(s.el.adults, [{ opacity: 0.4 }, { opacity: 1 }], { d: 240, delay: 360, fill: "none" });
        const target = s.el.eighty.guests;
        await k.at(460);
        ringRound(k, target, 0);
        // The chip lifts out as the ring goes.
        await k.at(1880);
        lift(k, target, "num", 0);
      },
      // 4. The same 80, now with a price: into Money; the chip lands on the dinner row, which is priced for it.
      async (k) => {
        const { s, A } = k;
        xfade(k, "guests", "money", 0);
        // The paid ring draws in as the view arrives (round 3, PR 5b): 0 to its share over 900ms on CURVE.ease, the
        // figure and the amount under it counting with it.
        const r0 = s.moneyAt(true, false).m;
        updateText(s.el.pct, "0");
        updateText(s.el.paid, euro(0));
        A(s.el.ringF, [{ strokeDashoffset: s.ringOff(0) }, { strokeDashoffset: s.ringOff(r0.paidPct) }], { d: 900, delay: 220, e: CURVE.ease });
        k.ctx.at(220, () =>
          k.ctx.clock(900, (p) => {
            const e = EASE_AT(p);
            updateText(s.el.pct, String(Math.round(r0.paidPct * e)));
            updateText(s.el.paid, euro(r0.paid * e));
          }),
        );
        // Every time in a beat is from the start of its motion.
        const land = 400 + FLY_MS;
        await k.at(400);
        drop(k, s.el.eighty.dinner, "line", 0);
        // The row reads "76 for dinner" until the pill comes to rest on it; under the pill it turns to 80.
        await k.at(400 + TRAVEL_MS + 30);
        updateText(s.el.dinnerN, "80");
        await k.at(land + 20);
        ringRound(k, s.el.dinnerP, 0);
        // The row and the totals follow the 80.
        await k.at(land + 60);
        const a = s.moneyAt(false, false);
        const b = s.moneyAt(true, false);
        updateText(s.el.dinnerD, `${b.d.adults} adults and ${b.d.children} children`);
        A(s.el.dinnerD, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 220 });
        await k.at(land + 140);
        k.ctx.clock(600, (p) => {
          const e = EASE_AT(p);
          const amt = a.d.amount + (b.d.amount - a.d.amount) * e;
          const planned = a.m.planned + (b.m.planned - a.m.planned) * e;
          updateText(s.el.dinnerAmt, euro(amt));
          updateText(s.el.under, euro(24_500 - planned));
          updateText(s.el.planned, euro(planned));
          updateText(s.el.planned2, euro(planned));
        });
        await k.at(land + 900);
        lift(k, s.el.eighty.dinner, "line", 0);
      },
      // 5. Deposit paid, the budget up to date: "Mark €900 paid" (half the photographer's €1,800); the ring grows from 23% to 27%.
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
        // A soft indigo glow behind the part the payment adds (round 3, PR 5b): it grows with the arc and fades in
        // and out over 600ms. Blurred 40px (wedding-tools.css, money-view.tsx); 8% of the arc's strength by the time
        // the blur has spread it.
        const g = s.el.ringG;
        const seg = (RING.c * (b.paidPct - a.paidPct)) / 100;
        g.style.strokeDashoffset = String((-RING.c * a.paidPct) / 100);
        A(g, [{ strokeDasharray: `0 ${RING.c}` }, { strokeDasharray: `${seg} ${RING.c}` }], { d: 760, e: CURVE.ease });
        A(g, [{ opacity: 0 }, { opacity: 0.5, offset: 0.45 }, { opacity: 0 }], { d: 600, delay: 80, e: CURVE.ease });
        k.ctx.clock(760, (p) => {
          const e = EASE_AT(p);
          updateText(s.el.pct, String(Math.round(a.paidPct + (b.paidPct - a.paidPct) * e)));
          updateText(s.el.paid, euro(a.paid + (b.paid - a.paid) * e));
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
        // The list follows them to their table: it scrolls to Rowan's part (still five of nine) as the seats fill.
        if (!s.phone()) {
          const sc = s.el.glSc;
          const y0 = sc.scrollTop;
          const y1 = s.listAt("rowan");
          k.ctx.at(780 + 1100 + 60, () => k.ctx.clock(620, (p) => (sc.scrollTop = y0 + (y1 - y0) * EASE_AT(p))));
        }
        await k.at(2200);
        k.ptr.hide();
      },
      // 8. Everyone has a place: 76 to 80 of 80. On a desktop the Lynches' four rows leave the top of the list one by
      // one, in step with the count, and arrive in Rowan's part (seats 1, 2, 3 and 5) with an indigo wash; their card
      // folds away. On a phone the one-line strip gives way to the summary.
      async (k) => {
        const { s, A } = k;
        steps(k, s.el.seated, 76, 80, 120);
        if (s.phone()) {
          A(s.el.tray, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-8px)" }], { d: 360, delay: 300, e: CURVE.in });
          A(s.el.done, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 360, delay: 700 });
          return;
        }
        steps(k, s.el.glC.seated, 76, 80, 120);
        steps(k, s.el.glRowanC, 5, 9, 120, 90, (n) => `${n} of 9`);
        for (let n = 1; n <= 4; n++) {
          const v = 4 - n;
          k.ctx.at(120 + n * 90, () => {
            updateText(s.el.glC.none, String(v));
            updateText(s.el.glKc, String(v));
          });
        }
        s.el.gl.dataset.lynch = "moving";
        const wash = `color-mix(in srgb, ${s.tok("--accent")} 12%, ${s.tok("--surface")})`;
        const clear = s.tok("--surface");
        s.LYNCHES.forEach((name, n) => {
          const out = s.glRow("none", name);
          const into = s.glRow("rowan", name);
          if (!out || !into) return;
          const h = into.offsetHeight || 38;
          const t = 120 + (n + 1) * 90 - 40;
          A(out, [{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { d: 240, delay: t, e: CURVE.in });
          A(into, [{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], { d: 300, delay: t, e: CURVE.ease });
          A(into.querySelector(".wt-gl-n"), [{ transform: "translateX(-8px)" }, { transform: "none" }], { d: 300, delay: t, e: CURVE.ease });
          A(into.querySelector(".wt-gl-r"), [{ backgroundColor: wash }, { backgroundColor: wash, offset: 0.45 }, { backgroundColor: clear }], { d: 1500, delay: t, e: CURVE.ease });
        });
        // The card folds away once its last name has gone.
        const ns = s.el.tray;
        const nh = ns.offsetHeight;
        ns.style.overflow = "hidden";
        A(ns, [{ height: `${nh}px`, marginTop: "18px", opacity: 1 }, { height: "0px", marginTop: "0px", opacity: 0 }], { d: 380, delay: 560, e: CURVE.ease });
      },
      // Round 3, PR 4. Open any table to see who sits where: the pointer presses Rowan, which grows from its place
      // in the room into the open table while the room dims behind it; the nine rise in round it.
      async (k) => {
        const { s } = k;
        const t = s.ptrAt("rowan");
        k.ptr.show({ x: t.x + 90, y: t.y + 120 });
        await k.at(40);
        k.ptr.moveTo(t, { ms: 560 });
        void press(k, 640);
        await k.at(700);
        // The room's Rowan goes in the frame the open one starts to grow: never two Rowans.
        s.drawOpen("rowan");
        s.grow({ A: k.A, later: (ms, fn) => k.ctx.at(700 + ms, fn) }, "rowan");
        await k.at(1500);
        k.ptr.hide();
      },
      // Move anyone with a drag: Saoirse is lifted and carried round the ring to the seat beside Gráinne while
      // Tadhg, Rían and Ailish slide one seat on; then the pointer presses the dimmed room and the table closes.
      async (k) => {
        const { s, A } = k;
        const n = ROWAN_BEFORE.length;
        const from = ROWAN_BEFORE.indexOf("Saoirse");
        const to = ROWAN_AFTER.indexOf("Saoirse");
        const sa = s.chipOf("Saoirse")!;
        const pill = s.pillOf(sa)!;
        const start = s.tipAtChip(s.seatSpot("rowan", from, n), "Saoirse");
        k.ptr.show({ x: start.x + 80, y: start.y + 110 });
        await k.at(40);
        k.ptr.moveTo(start, { ms: 520 });
        // Pressed and lifted: the kit's carry (1.06, the lift shadow). Ailish, Rían and Tadhg each slide one seat on
        // into the place Saoirse has just passed (from 980ms, 120ms apart), so seat 2 is open as she arrives.
        await k.at(600);
        k.ptr.press();
        const lift0 = s.tok("--wt-chip-lift");
        const lift1 = s.tok("--wt-lift-1");
        A(pill, [{ transform: "scale(1) rotate(0deg)", boxShadow: lift0 }, { transform: "scale(1.06) rotate(0deg)", boxShadow: lift1 }], { d: 180 });
        const slides: Animation[] = [];
        const land: Array<{ c: HTMLElement; to: ReturnType<typeof s.seatSpot> }> = [];
        ["Ailish", "Rían", "Tadhg"].forEach((nm, j) => {
          const c = s.chipOf(nm)!;
          const a = ROWAN_BEFORE.indexOf(nm);
          const b = ROWAN_AFTER.indexOf(nm);
          const a1 = A(c, s.ringPath(a, b, n, 0, 8).map((p) => ({ transform: s.at(p) })), { d: 260, delay: 380 + j * 120, e: CURVE.ease });
          if (a1) slides.push(a1);
          land.push({ c, to: s.seatSpot("rowan", b, n) });
        });
        land.push({ c: sa, to: s.seatSpot("rowan", to, n) });
        // The list beside the table moves with it (round 3, the seating list): Rowan's rows take the new order, each
        // gliding from its old place on the ring's own clock (Ailish, Rían and Tadhg one row down as they slide one seat
        // on; Saoirse up three rows, lifted, as she is carried), and each seat number turns as its chip lands.
        if (!s.phone()) {
          const rows = s.el.glRowan;
          const was = new Map(ROWAN_BEFORE.map((nm) => [nm, s.glRow("rowan", nm)?.offsetTop ?? 0]));
          ROWAN_AFTER.forEach((nm) => {
            const li = s.glRow("rowan", nm);
            if (li) rows.appendChild(li);
          });
          const glide = (nm: string, d: number, delay: number, e: string) => {
            const li = s.glRow("rowan", nm);
            if (!li) return;
            const dy = (was.get(nm) ?? 0) - li.offsetTop;
            if (dy) A(li, [{ transform: `translateY(${dy}px)` }, { transform: "none" }], { d, delay, e });
          };
          const seatAt = (nm: string, ms: number) => {
            const st = s.glRow("rowan", nm)?.querySelector("[data-gl-seat]");
            k.ctx.at(ms, () => {
              if (st) st.textContent = `Seat ${ROWAN_AFTER.indexOf(nm) + 1}`;
            });
          };
          ["Ailish", "Rían", "Tadhg"].forEach((nm, j) => {
            glide(nm, 260, 380 + j * 120, CURVE.ease);
            seatAt(nm, 600 + 380 + j * 120 + 260);
          });
          glide("Saoirse", 700, 230, CURVE.carry);
          seatAt("Saoirse", 780 + 750);
          const li = s.glRow("rowan", "Saoirse");
          const row = li?.querySelector<HTMLElement>(".wt-gl-r");
          if (li && row) {
            li.style.position = "relative";
            li.style.zIndex = "1";
            const wash = `color-mix(in srgb, ${s.tok("--accent")} 12%, ${s.tok("--surface")})`;
            const lift = s.tok("--wt-chip-lift");
            const flat = "0 0 0 0 transparent, 0 0 0 0 transparent";
            A(
              row,
              [
                { offset: 0, backgroundColor: s.tok("--surface"), boxShadow: flat },
                { offset: 0.06, backgroundColor: wash, boxShadow: lift },
                { offset: 0.42, backgroundColor: wash, boxShadow: lift },
                { offset: 0.55, backgroundColor: wash, boxShadow: flat },
                { offset: 0.85, backgroundColor: wash, boxShadow: flat },
                { offset: 1, backgroundColor: s.tok("--surface"), boxShadow: flat },
              ],
              { d: 2300, delay: 0, e: "linear" },
            );
          }
        }
        // Carried round the ring, bowed out past the others (50px, a chip and a little more), the chip trailing the pointer by 50ms.
        await k.at(780);
        // On a phone the card is narrow: lifted 12px, so the chip stays inside it.
        const path = s.ringPath(from, to, n, s.phone() ? 12 : 50);
        const p0 = s.seatSpot("rowan", from, n);
        const p1 = s.seatSpot("rowan", to, n);
        const lean = 2 * Math.sign(p1.x - p0.x || 1);
        const carry = A(sa, path.map((p) => ({ transform: s.at(p) })), { d: 700, delay: 50, e: CURVE.carry });
        const leanA = A(
          pill,
          [
            { offset: 0, transform: "scale(1.06) rotate(0deg)", boxShadow: lift1 },
            { offset: 0.3, transform: `scale(1.06) rotate(${lean}deg)`, boxShadow: lift1 },
            { offset: 0.85, transform: "scale(1.06) rotate(0deg)", boxShadow: lift1 },
            { offset: 1, transform: "scale(1.06) rotate(0deg)", boxShadow: lift1 },
          ],
          { d: 700, delay: 50, e: "linear" },
        );
        const ptrEl = s.el.ptrEl();
        const tips = path.map((p) => s.tipAtChip(p, "Saoirse"));
        A(ptrEl, tips.map((p) => ({ transform: `translate(${p.x}px,${p.y}px)` })), { d: 700, e: CURVE.carry });
        k.ptr.place(tips[tips.length - 1]);
        s.setCarrying({ anims: [...slides, carry, leanA].filter((a): a is Animation => !!a), land });
        // Set down: the kit's settle through 1.02 and 0.995.
        await k.at(780 + 750);
        s.setCarrying(null);
        k.ptr.release();
        A(
          pill,
          [1.06, 1.02, 0.995, 1].map((sc, i) => ({ offset: i / 3, transform: `scale(${sc}) rotate(0deg)`, boxShadow: i === 3 ? lift0 : lift1 })),
          { d: 260, e: CURVE.ease },
        );
        // The line under the table.
        await k.at(1640);
        updateText(s.el.openLine, "Saoirse sits beside Gráinne.");
        A(s.el.openLine, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 240 });
        // Hold 900ms; then the pointer presses the dimmed room, and the table closes back into Rowan's place.
        await k.at(2540);
        const work = s.layout(s.el.seatWork, s.el.seatWork.closest(".wt-sc") as HTMLElement);
        const off = { x: work.x + work.w - 110, y: work.y + work.h - 70 };
        k.ptr.moveTo(off, { ms: 420 });
        void press(k, 2980);
        await k.at(3020);
        s.shrink({ A: k.A, later: (ms, fn) => k.ctx.at(3020 + ms, fn) });
        await k.at(3480);
        k.ptr.hide();
      },
      // 9. And the caterer has the same 80: the sheet slides up; the chip lands on its line, which rings.
      async (k) => {
        const { s, A } = k;
        s.el.sheet.style.visibility = "visible";
        A(s.el.dim, [{ opacity: 0 }, { opacity: 1 }], { d: 420 });
        A(s.el.sheet, [{ transform: "translateY(112%)" }, { transform: "none" }], { d: 420, e: CURVE.ease });
        // Its words arrive 120ms after it, its big line with them (eval run 1: never an empty line); the chip lands on it.
        s.el.sheet.querySelectorAll(":scope > *").forEach((e) => A(e, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: 120 }));
        // The sheet is in place before the chip measures where to land on it.
        await k.at(560);
        drop(k, s.el.sheetLine, "line", 0);
        await k.at(560 + FLY_MS + 20);
        ringRound(k, s.el.sheetLine, 0);
        // Hold, then home: the chip lifts out of the sheet, the sheet goes down, the room comes back to full brightness.
        await k.at(3120);
        lift(k, s.el.sheetLine, "line", 0);
        // The sheet goes once the pill has formed and left its line. On a phone the sheet covers the whole tool, and the
        // chip rises over Seating's own 80 on its way to the strip: there the sheet stays until the chip is nearly home
        // (round 3, PR 5b), so the 80 under it never shows beside the chip.
        const go = HANDOFF + BECOME_MS + (s.phone() ? TRAVEL_MS * 0.8 : 40);
        A(s.el.sheet, [{ transform: "none" }, { transform: "translateY(112%)" }], { d: 420, delay: go, e: CURVE.in });
        // The room comes back once the sheet is on its way: 200ms into its slide.
        A(s.el.dim, [{ opacity: 1 }, { opacity: 0 }], { d: 320, delay: go + 200, e: CURVE.grow });
      },
      // 10. The closing line: back on Guests at 80, the chip in the bar. It holds 4 seconds.
      async (k) => {
        xfade(k, "seating", "guests", 0);
      },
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
    prime: () => sceneRef.current?.prime(),
    onYield: () => {
      ptr.pointer.yield();
      sceneRef.current?.yieldLand();
    },
  });

  // The tabs: while the film plays, a chapter; once it has ended (or rests with Play), the tool itself.
  const st = film.snapshot.state;
  const live = st === "ended" || (st === "waiting" && !film.snapshot.autoplay);
  // The room's tables are buttons once the film has ended, is paused, or rests (round 3, PR 4).
  const tablesLive = live || st === "paused";
  useLayoutEffect(() => {
    sceneRef.current?.setLive(tablesLive);
  }, [tablesLive]);
  const onTab = useCallback(
    (v: ViewKey) => {
      const s = sceneRef.current;
      if (!s) return;
      if (live) {
        if (s.cur.view === v) return;
        s.apply({ ...FINISHED, view: v });
        if (v === "money") s.drawRing();
        const words = v === "guests" ? guestsWords() : v === "money" ? moneyWords() : seatingWords();
        if (liveRef.current) updateText(liveRef.current, words);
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
    <section ref={secRef} className="sec wt" id="tools" aria-labelledby="wt-title">
      <div className="wrap">
        <header className="wt-intro">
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
        <div className="wt-film" ref={filmRef} data-chip="none">
          <FilmStage film={film} aspect={1440 / 900} interactive className="wt-fs" frameClassName="wt-frame">
            {/* Hand-placed: the scene drawn once at 1440 x 900 and scaled whole (film/canvas.tsx, round 3 PR 2). */}
            <FilmCanvas width={1440} height={900}>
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
              {/* Each view is aria-hidden but Seating's tables, which are buttons once the film has ended (round 3, PR 4). */}
              <div className="wt-body">
                <GuestsView />
                <MoneyView />
                <SeatingView />
                <CatererSheet />
              </div>
              <FilmPointer ref={ptrRef} />
            </div>
            </FilmCanvas>
          </FilmStage>
          <div className="wt-fly" aria-hidden="true">
            <span className="wt-ringo">
              <svg viewBox="0 0 10 10" preserveAspectRatio="none">
                <rect pathLength={1} />
              </svg>
            </span>
            <span className="wt-chip">
              <span className="wt-chip-face">
                <span className="wt-chip-sh" />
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