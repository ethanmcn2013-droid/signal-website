"use client";
/**
 * How venues pay: the price, and the page the venue's couples give their guests. Hand-placed, not from the
 * canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/05-timeline.md. The object carried through is the venue's name: "Given by The
 * Orchard" sits in the guest page's header from the first frame, and the label outside the window says what
 * it is worth. The page (timeline-page.tsx) is drawn natively at the size it is shown, in a browser window
 * from 1081px and on a CSS-drawn iPhone to 1080px, and played by the shared film kit (../../film):
 *
 *   Before the day  1  Their guests follow along, from the first photo.   the first moment opens
 *                   2  Seven moments on the way to the day.              the walk speeds up; the counter falls
 *   On the day      3  And then it is the day.                           Today, and "nothing" lifts in the price
 *                   4  The photos, as big as the window.                 the wedding photo fills the window
 *                   5  Married at The Orchard.                           the married page; the venue's name rings
 *
 * Every beat has a run (its motion, on the film clock through ctx.track, so pause holds it and ?slow
 * stretches it) and a settle (its finished picture, at once). A picture is one Pic; apply() draws it, and a
 * change of picture outside a beat's own motion (a seek, a return) cross-fades, never a hard cut. The film
 * ends on the married page; a second pass cross-fades back to the page at 429 (never a 0, never a count
 * going up).
 *
 * For the visitor: the seven dots are buttons (pressing one pauses the film and opens that moment), a click
 * elsewhere on the window pauses (kit), the two chapter buttons seek, and the window lifts under a hover.
 */
import { updateText } from "../../motion/update-text";
import { whenNear } from "../../motion/when-near";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { runFill } from "../../film/run-fill";
import { CURVE, FilmCanvas, FilmPointer, FilmStage, boxIn, canvasK, holdOf, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion } from "../../motion/scene";
import { DAYS_TODAY, GUESTS, INK_OWN, INK_OWN_PHONE, MOMENTS, NAMES, VENUE, comingAt, countAt, counterText, inkAt, nextAt, rowCount } from "./timeline-data";
import { CaptionSwap, TimelinePage } from "./timeline-page";
import "./guest-timeline.css";

/* ── The film's words: exact copy from the plan ─────────────────────── */

export const CHAPTERS = [
  { key: "before", label: "Before the day" },
  { key: "day", label: "On the day" },
  { key: "share", label: "With every guest" },
];

export const SCRIPT = [
  { id: "follow", chapter: "before", caption: "Their guests follow along, from the first photo.", hold: 2200, lead: "none" },
  { id: "walk", chapter: "before", caption: "Seven moments on the way to the day.", hold: 5400, lead: "none" },
  { id: "today", chapter: "day", caption: "And then it is the day.", hold: 3000, lead: "none" },
  { id: "photo", chapter: "day", caption: "The photos, as big as the window.", hold: 2600, lead: "none" },
  { id: "married", chapter: "day", caption: `Married at ${VENUE}.`, hold: 3400, lead: "none" },
  { id: "share", chapter: "share", caption: "Mara and Finn share it with everyone coming.", hold: 3840, lead: "none" },
  { id: "shared", chapter: "share", caption: "Shared. Every guest has the page.", hold: 4950, lead: "none" },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead">>;

/** The whole film in words, for the hidden description. */
export const DESCRIPTION =
  `A film of the shared wedding page a venue's couples give their guests. The page is ${NAMES}'s, and its header says Given by ${VENUE}. ` +
  `It counts down: ${DAYS_TODAY} days until the wedding day, Saturday 18 September 2027, at ${VENUE}. Seven moments sit on a line, each with a photo: ` +
  `${MOMENTS.map((m) => m.title).join(", ")}. They open one by one, faster and faster, and the counter falls to 140, 98 and 1 day as the moments pass. ` +
  `At the seventh, the counter reads Today, and in the price above, Couples pay nothing lifts. ` +
  `Then the wedding photo grows to fill the window, and shrinks into the married page: ${NAMES}, married at ${VENUE}. The venue's name in the header rings once. ` +
  `Last, Share this timeline is pressed: the page's share sheet says Share view access with all your guests, with ${GUESTS} guests and the link. ` +
  `Share with guests is pressed, the button becomes a tick, the sheet says Shared with all ${GUESTS} guests, and it closes on the page, whose Share button now says Shared with ${GUESTS} guests.`;

/** The walk in beat 2: when each moment opens (film ms after the beat starts), moments 2 to 6. */
export const WALK = [400, 1700, 2700, 3500, 4200] as const;

/* ── The picture ─────────────────────────────────────────────────────── */

type PtrAt = null | number | "play" | "park" | "share" | "go";
type Pic = {
  layer: "count" | "married";
  /** What the counter reads (0 is Today). */
  count: number;
  /** The page's today: the moment whose date it is (Next, the rule's ink and Coming up follow it), -1 for its own. */
  at: number;
  /** The moment whose card is open, -1 for none. */
  card: number;
  /** The photo viewer: the dark ground and the photo as big as the window. */
  dark: boolean;
  /** The venue's name has rung: the label outside the window is bright. */
  named: boolean;
  /** The share sheet: 0 not there, 1 open, 2 pressed (its button a tick). */
  sheet: 0 | 1 | 2;
  /** The page is shared: its Share button says so, and the toast stays. */
  done: boolean;
  ptr: PtrAt;
};

const P0: Pic = { layer: "count", count: DAYS_TODAY, at: -1, card: -1, dark: false, named: false, sheet: 0, done: false, ptr: null };

export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { card: 0, ptr: 0 },
    { card: 5, count: countAt(5), at: 5, ptr: 5 },
    { card: 6, count: countAt(6), at: 6, ptr: 6 },
    { card: -1, dark: true, ptr: null },
    { layer: "married", dark: false, named: true, ptr: "park" },
    { sheet: 2, ptr: "go" },
    { sheet: 0, done: true, ptr: null },
  ];
  const out: Pic[] = [];
  let cur = P0;
  for (const s of steps) {
    cur = { ...cur, ...s };
    out.push(cur);
  }
  return out;
})();

/** The loop's hand-back: the married page out over LOOP_OUT, then the page at 429 in over LOOP_IN (never together). */
const LOOP_OUT = 380;
const LOOP_IN = 320;
const LOOP_FADE = LOOP_OUT + LOOP_IN;
/** How long the Share button still says Shared as the loop begins. */
const SHARED_HOLD = 300;
/** On a phone, or any screen without a hovering pointer, the hand is a touch: a disc where the finger lands. */
const TOUCH_QUERY = "(max-width: 760px), (hover: none) and (pointer: coarse)";
const isTouch = () => typeof window !== "undefined" && window.matchMedia(TOUCH_QUERY).matches;
const LOOP_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
/** The photo viewer's slow push-in across the hold: 1.00 to this, linear. */
const DRIFT = 1.04;
const STANDARD = "cubic-bezier(0.4, 0, 0.2, 1)";
/** The sheet's entrance, and the tick's pop. */
const OUT_BACK = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)";
/** The stacked layout: the page on a phone. */
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 1080px)").matches;
/** A fixed scatter, so every pass throws the same burst: [angle from straight up in degrees, speed, spin]. */
const THROW: ReadonlyArray<readonly [number, number, number]> = [
  [-62, 0.92, 260], [-48, 1.05, -310], [-35, 0.84, 200], [-22, 1.12, -240], [-12, 0.96, 330], [-4, 1.18, -180], [6, 1.02, 280], [15, 0.88, -350],
  [26, 1.1, 220], [38, 0.94, -260], [50, 1.06, 300], [64, 0.86, -200], [-56, 0.74, 180], [-28, 0.7, -220], [22, 0.72, 240], [58, 0.7, -280],
];

/* ── The scene: draws pictures and plays beats on the DOM ───────────── */

function createScene(root: HTMLElement, section: HTMLElement, pointer: Pointer) {
  const q = <T extends Element = HTMLElement>(sel: string, from: ParentNode = root) => from.querySelector<T>(sel)!;
  const qa = <T extends Element = HTMLElement>(sel: string, from: ParentNode = root) => Array.from(from.querySelectorAll<T>(sel));
  const el = {
    win: q(".tg-win"),
    page: q(".tg-page"),
    count: q('[data-layer="count"]'),
    married: q('[data-layer="married"]'),
    rise: qa("[data-rise]"),
    slot: q("[data-slot]"),
    slotImg: q("[data-slot] img"),
    fig: q("[data-fig]"),
    rollA: q('[data-roll="a"]'),
    rollB: q('[data-roll="b"]'),
    figL: q("[data-figl]"),
    cal: q("[data-cal]"),
    calA: q('[data-c="cal"]'),
    calB: q('[data-c="dir"]'),
    play: q('[data-btn="play"]'),
    dots: qa("[data-dot]"),
    cards: qa("[data-card]"),
    dark: q("[data-dark-ground]"),
    full: q("[data-full]"),
    fullBox: q("[data-full-box]"),
    fullImg: q("[data-full-box] img"),
    fly: q("[data-fly]"),
    flyImg: q("[data-fly] img"),
    given: q("[data-given]"),
    ring: q("[data-ring]"),
    venue: q("[data-venue]"),
    prog: q("[data-prog]"),
    ms: qa(".tg-m"),
    rows: qa("[data-row]"),
    rowList: q(".tg-rows"),
    caps: qa("[data-cap]", section),
    ruleInk: q(".tg-rule i"),
    pay: q('[data-col="pay"]', section),
    year: q('[data-col="year"]', section),
    free: q('[data-col="free"]', section),
    freeFig: q('[data-col="free"] .tg-pf', section),
    note: q(".tg-note", section),
    noteLine: q(".tg-note-line", section),
    touch: q(".tg-touch"),
    coming: q('[data-layer="coming"]'),
    all: q('[data-layer="all"]'),
    shade: q("[data-shade]"),
    sheet: q("[data-sheet]"),
    sheetIn: q(".tg-sheet-in"),
    go: q("[data-go]"),
    goT: q("[data-go-t]"),
    done: q("[data-done]"),
    doneRing: q("[data-done-ring]"),
    doneTick: q("[data-done-tick]"),
    ripples: qa("[data-ripple]"),
    more: q("[data-more]"),
    toasts: qa("[data-toast]"),
    confetti: q("[data-confetti]"),
    shareBtns: qa('[data-btn="share"]'),
    shA: qa(".tg-sh-a"),
    shB: qa(".tg-sh-b"),
    faces: qa("[data-face]"),
    facesBox: q("[data-faces]"),
    guestsT: q("[data-guests]"),
    guestN: q("[data-count]"),
    before: qa('[data-say="before"]'),
    after: qa('[data-say="after"]'),
    bits: qa("[data-bit]"),
    progs: qa("[data-prog]"),
  };
  let cur: Pic = P0;
  let drawn = false;
  let pendingLoop = false;

  /* Opacity, remembered: a picture drawn outside a beat's motion cross-fades from what was there. */
  let batch: Map<Element, number> | null = null;
  const ops = new Map<Element, number>();
  const setOp = (e: Element, v: number, quiet: boolean) => {
    const was = ops.get(e) ?? v;
    if (!quiet && drawn && was !== v) {
      if (!batch) {
        batch = new Map();
        queueMicrotask(reconcile);
      }
      if (!batch.has(e)) batch.set(e, was);
    }
    ops.set(e, v);
    (e as HTMLElement).style.opacity = String(v);
  };
  const reconcile = () => {
    const b = batch;
    batch = null;
    if (!b) return;
    const slow = readMotion().slow || 1;
    b.forEach((from, e) => {
      const to = ops.get(e) ?? 1;
      if (from === to) return;
      const out = to < from;
      e.animate([{ opacity: from }, { opacity: to }], { duration: (out ? 180 : 240) * slow, delay: out ? 0 : 120 * slow, easing: out ? CURVE.in : CURVE.ease, fill: "backwards" });
    });
  };

  /* Where things are: in the scene's own pixels (the pointer), and in the page's (the photo in flight). From 1081px
     the window is drawn on a 1440 x 846 FilmCanvas and scaled whole, so both are canvas pixels (boxIn divides the
     screen rect by the canvas's scale); on a phone there is no canvas and they are screen pixels. */
  const box = (e: Element) => boxIn(e, root);
  const inPage = (e: Element) => boxIn(e, el.page);
  const fpH = () => parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 20;
  /** A point for the pointer's tip on a control: towards its lower right, so it never covers the words. */
  const tipOn = (e: Element, inset = 0.22): Pt => {
    const b = box(e);
    const h = fpH();
    return { x: b.x + b.w * (1 - inset) - (h * 4) / 24, y: b.y + b.h * (1 - inset) - (h * 3) / 24 };
  };
  /** Of the page's two copies of a control (the header's from 1081px, under the names on a phone), the one shown. */
  const shown = (sel: string) =>
    qa(sel).find((e) => {
      if (e.offsetParent === null) return false;
      const layer = e.closest<HTMLElement>("[data-layer]");
      return !layer || getComputedStyle(layer).opacity !== "0";
    }) ?? q(sel);
  /** The Share button the visitor would press: the header's from 1081px; on a phone, the one under the names. */
  const shareBtn = () => shown('[data-btn="share"]');
  const ptrAt = (k: Exclude<PtrAt, null>): Pt => {
    if (typeof k === "number") return tipOn(el.dots[k], 0.3);
    if (k === "play") return tipOn(shown('[data-btn="play"]'));
    if (k === "share") return tipOn(shareBtn());
    if (k === "go") return tipOn(el.go, 0.3);
    // Parked: in the open ground left of the married photo, low, out of the way of the words.
    const s = box(el.slot);
    const page = box(el.page);
    if (s.x - page.x > 120) return { x: s.x - Math.min(72, s.w * 0.16), y: s.y + s.h * 0.78 };
    // On a phone the photo fills the width: park on its lower right corner instead.
    return { x: s.x + s.w - 34, y: s.y + s.h - 30 };
  };
  const tok = (name: string, from: Element = root) => getComputedStyle(from).getPropertyValue(name).trim() || "transparent";

  /* The counter. */
  const setCounter = (n: number) => {
    const t = counterText(n);
    el.rollA.textContent = t.figure;
    el.rollB.textContent = "";
    el.rollA.style.transform = "";
    el.rollB.style.transform = "";
    const [a, b] = el.figL.children;
    a.textContent = t.line[0];
    b.textContent = t.line[1];
    root.toggleAttribute("data-today", n <= 0);
    el.fig.dataset.n = t.figure;
  };

  /* The page's today (Pic.at): Next over the moment after it, the rule inked up to it, Coming up counted from it. */
  const nextEl = () => root.querySelector<HTMLElement>(".tg-m.is-next .tg-next");
  const inkDown = () => el.ruleInk.offsetHeight > el.ruleInk.offsetWidth;
  const inkOf = (at: number) => inkAt(at) ?? (inkDown() ? INK_OWN_PHONE : INK_OWN);
  const setNext = (at: number) => {
    const n = nextAt(at);
    el.ms.forEach((m, i) => m.classList.toggle("is-next", i === n));
  };
  const setInk = (at: number) => {
    const f = inkAt(at);
    if (f === null) el.ruleInk.style.removeProperty("--ink");
    else el.ruleInk.style.setProperty("--ink", String(f));
  };
  const setRows = (at: number) => {
    const rows = comingAt(at);
    for (const r of el.rows) {
      const row = rows.find((x) => x.id === r.dataset.row);
      r.hidden = !row;
      r.classList.toggle("is-next", !!row?.next);
      if (!row) continue;
      const c = rowCount(row.days);
      r.querySelector("[data-rn]")!.textContent = c.n;
      r.querySelector("[data-ru]")!.textContent = c.unit;
    }
  };
  const setPage = (at: number) => {
    setNext(at);
    setInk(at);
    setRows(at);
  };
  /** The caption over the window: the guests' page, or the couple's view while they share it. */
  const setCap = (share: boolean) => {
    for (const c of el.caps) c.style.opacity = (c.dataset.cap === "share") === share ? "1" : "0";
  };

  /* The card of moment i: open is up and seen; closed is 12px down and gone. */
  const setCard = (i: number, open: boolean, quiet: boolean) => {
    const c = el.cards[i];
    setOp(c, open ? 1 : 0, quiet);
    c.style.transform = open ? "none" : "translateY(12px)";
    const img = c.querySelector<HTMLElement>("[data-photo]");
    if (img) img.style.opacity = "";
  };

  /** The share sheet in one of its states, drawn at once (the beats animate between them). */
  const setSheet = (n: 0 | 1 | 2, quiet: boolean) => {
    setOp(el.shade, n ? 1 : 0, quiet);
    setOp(el.sheet, n ? 1 : 0, quiet);
    el.sheet.style.transform = "";
    el.sheet.style.visibility = n ? "visible" : "hidden";
    root.toggleAttribute("data-ticked", n === 2);
    root.toggleAttribute("data-shared", false);
    for (const e of el.before) e.style.opacity = "1";
    for (const e of el.after) e.style.opacity = "0";
    updateText(el.guestN, String(GUESTS));
    el.guestsT.style.opacity = "1";
    el.go.style.cssText = "";
    el.goT.style.opacity = n === 2 ? "0" : "1";
    el.doneRing.style.strokeDashoffset = n === 2 ? "0" : "1";
    el.doneTick.style.strokeDashoffset = n === 2 ? "0" : "1";
    el.done.style.opacity = n === 2 ? "1" : "0";
    el.done.style.transform = "";
    for (const r of el.ripples) r.style.opacity = "0";
    for (const f of el.faces) f.style.transform = "";
    el.more.style.opacity = "0";
    for (const b of el.bits) b.style.opacity = "0";
    for (const c of Array.from(el.sheetIn.children) as HTMLElement[]) c.style.opacity = "";
  };
  /** The page shared: its Share buttons say so, and the toast stays. */
  const setDone = (on: boolean) => {
    root.toggleAttribute("data-done", on);
    for (const e of el.shA) e.style.opacity = "";
    for (const e of el.shB) e.style.opacity = "";
    for (const t of el.toasts) {
      t.style.opacity = on ? "1" : "0";
      t.style.transform = "";
    }
  };

  /** Draw a picture. quiet: inside a beat's motion (the beat animates the change itself). */
  function apply(p: Pic, quiet = false) {
    cur = p;
    pendingLoop = false;
    setOp(el.count, p.layer === "count" ? 1 : 0, quiet);
    setOp(el.married, p.layer === "married" ? 1 : 0, quiet);
    for (const r of el.rise) {
      r.style.opacity = "";
      r.style.transform = "";
    }
    el.slotImg.style.opacity = "";
    setCounter(p.count);
    setPage(p.at);
    el.rowList.style.opacity = "";
    for (const m of el.ms) (m.querySelector(".tg-next") as HTMLElement).style.opacity = "";
    el.figL.style.opacity = "";
    el.calA.style.opacity = "";
    el.calB.style.opacity = "";
    el.cards.forEach((_, i) => setCard(i, i === p.card, quiet));
    el.dots.forEach((d, i) => d.classList.toggle("is-open", i === p.card));
    setOp(el.dark, p.dark ? 1 : 0, quiet);
    setOp(el.full, p.dark ? 1 : 0, quiet);
    root.toggleAttribute("data-dark", p.dark);
    root.toggleAttribute("data-wed", p.layer === "married");
    el.fly.style.opacity = "0";
    el.ring.style.opacity = "0";
    el.venue.style.color = "";
    for (const c of [el.pay, el.year, el.free]) {
      c.style.opacity = "";
      c.style.transform = "";
    }
    el.freeFig.style.color = "";
    root.closest("section")?.toggleAttribute("data-named", p.named);
    el.note.style.color = "";
    el.noteLine.style.transform = "";
    el.flyImg.style.transform = "";
    el.touch.style.opacity = "0";
    setOp(el.coming, p.layer === "count" ? 1 : 0, quiet);
    setOp(el.all, p.layer === "married" ? 1 : 0, quiet);
    setSheet(p.sheet, quiet);
    setDone(p.done);
    setCap(p.sheet > 0 || p.done);
    el.fullImg.style.transform = p.dark ? `scale(${DRIFT})` : "";
    if (p.ptr !== null && !isTouch()) pointer.show(ptrAt(p.ptr));
    else pointer.hide();
    drawn = true;
  }

  function relayout() {
    if (drawn && cur.ptr !== null && !isTouch()) pointer.place(ptrAt(cur.ptr));
  }

  /** The picture before a pass: drawn at once the first time; after a finished pass, beat 1 cross-fades back. */
  function prime() {
    const photo = root.querySelector<HTMLImageElement>("[data-full-photo]");
    void photo?.decode?.().catch(() => {});
    if (drawn && cur !== P0) {
      pendingLoop = true;
      return;
    }
    apply(P0);
  }

  /** What each beat acts on, marked data-film-focus for the fit check (it must be on screen on a phone). */
  let focused: Element | null = null;
  const focus = (i: number) => {
    const e = [el.dots[0], el.dots[5], el.fig, el.fullBox, el.given, el.go, el.page][i] ?? null;
    focused?.removeAttribute("data-film-focus");
    e?.setAttribute("data-film-focus", "");
    focused = e;
  };

  return {
    el,
    focus,
    tok,
    apply,
    prime,
    relayout,
    ptrAt,
    box,
    inPage,
    setCounter,
    setPage,
    setCap,
    nextEl,
    inkOf,
    inkDown,
    mark: (name: string, on: boolean) => root.toggleAttribute(name, on),
    setSheet,
    setDone,
    shareBtn,
    takeLoop: () => {
      const v = pendingLoop;
      pendingLoop = false;
      return v;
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

type AnimOpts = { d: number; delay?: number; e?: string; fill?: FillMode };
type Kit = { ctx: BeatCtx; A: (e: Element | null | undefined, kf: Keyframe[], o: AnimOpts) => Animation | null; at: (ms: number) => Promise<void>; s: Scene; ptr: Pointer; loop: boolean };

/* ── The section ────────────────────────────────────────────────────── */

export function GuestTimeline() {
  const sectionRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const trackRef = useRef<(a: Animation) => Animation>((a) => a);
  const { ref: ptrRef, pointer } = usePointer({ track: (a) => trackRef.current(a) });
  const [pick, setPick] = useState<number | null>(null);
  const [pickInstant, setPickInstant] = useState(false);

  // The scene is made before the film mounts (layout effects run before the film's effect).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const section = sectionRef.current;
    if (!root || !section) return;
    sceneRef.current = createScene(root, section, pointer);
    const ro = new ResizeObserver(() => sceneRef.current?.relayout());
    ro.observe(root);
    document.fonts?.ready.then(() => sceneRef.current?.relayout()).catch(() => {});
    return () => {
      ro.disconnect();
      sceneRef.current = null;
    };
  }, [pointer]);

  // The phone's sticky waitlist bar keeps off the stage while any of it is on screen (as pricing and the
  // gift do): an IntersectionObserver, so it holds through layout shifts with no scroll.
  // It watches the whole stage, film bar included, and a little below the screen, so the bar has gone before the
  // caption under the phone comes up (eval run 1: the caption came up under the waitlist bar). Arriving with the
  // stage already on screen (a jump or a link), the bar goes at once, with no fade (data-tg-quiet-now): eval run 2
  // saw it still fading over the caption as the film began.
  useEffect(() => {
    const frame = rootRef.current?.closest(".fs");
    const page = frame?.closest<HTMLElement>(".ss");
    if (!frame || !page || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const now = e.isIntersecting && !page.hasAttribute("data-tg-quiet") && e.boundingClientRect.top < window.innerHeight;
          page.toggleAttribute("data-tg-quiet-now", now);
          page.toggleAttribute("data-tg-quiet", e.isIntersecting);
        }
      },
      { rootMargin: "0px 0px 160px 0px" },
    );
    io.observe(frame);
    return () => {
      io.disconnect();
      page.removeAttribute("data-tg-quiet");
      page.removeAttribute("data-tg-quiet-now");
    };
  }, []);

  // The label above the window and the line under it take the stage's width (--tg-stage-w); the label finds the
  // "Given by" line inside the window, in screen pixels (the window is scaled, the label is not).
  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;
    return whenNear(target, function setup() {
      const h = headRef.current;
      const section = sectionRef.current;
      const root = rootRef.current;
      if (!h || !section || !root) return;
      const canvas = h.parentElement!;
      const note = section.querySelector<HTMLElement>(".tg-note");
      const given = root.querySelector<HTMLElement>("[data-given] b");
      const fs = canvas.querySelector<HTMLElement>(".tg-fs");
      // Only the two labels need this width. Inheriting it through the entire
      // phone forces a new style pass before the measurements below.
      const labels = section.querySelectorAll<HTMLElement>(".tg-above, .tg-foot");
      const measure = () => {
        if (fs) {
          const width = fs.getBoundingClientRect().width + "px";
          for (const label of labels) label.style.setProperty("--tg-stage-w", width);
        }
        if (note && given) {
          const a = note.parentElement!.getBoundingClientRect();
          const g = given.getBoundingClientRect();
          const n = note.getBoundingClientRect();
          // On a phone the hairline stops on the device's edge, clear of the status bar.
          const phone = window.matchMedia("(max-width: 1080px)").matches;
          const end = phone ? root.querySelector(".tg-win")!.getBoundingClientRect().top + 2 : g.top - 4;
          // The label's right edge on the venue's name's; its hairline down to just above the name's middle.
          note.style.setProperty("--note-r", `${Math.max(0, Math.round(a.right - g.right))}px`);
          note.style.setProperty("--note-x", `${Math.round(g.width / 2)}px`);
          note.style.setProperty("--note-h", `${Math.max(0, Math.round(end - n.bottom))}px`);
        }
      };
      let frame = 0;
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      };
      const ro = new ResizeObserver(schedule);
      ro.observe(h);
      ro.observe(root);
      if (fs) ro.observe(fs);
      window.addEventListener("resize", schedule);
      if (document.fonts?.status === "loading") void document.fonts.ready.then(() => { if (section.isConnected) schedule(); });
      return () => {
        ro.disconnect();
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", schedule);
      };
    });
  }, []);

  const beats = useMemo<Beat[]>(() => {
    const S = () => sceneRef.current!;
    const run =
      (i: number, body: (k: Kit) => Promise<void>) =>
      async (ctx: BeatCtx): Promise<void> => {
        const loop = i === 0 && S().takeLoop();
        S().focus(i);
        const from = i === 0 ? (loop ? S().cur : P0) : PICS[i - 1];
        S().cur = from;
        const list: Animation[] = [];
        // Each animation's end, taken as it is made: one cancelled early (the counter's roll, once landed) gets a new,
        // never-settling finished promise.
        const ends: Promise<unknown>[] = [];
        const track = (a: Animation) => {
          list.push(a);
          ends.push(a.finished.catch(() => undefined));
          return ctx.track(a);
        };
        trackRef.current = track;
        const A: Kit["A"] = (e, kf, o) => {
          if (!e) return null;
          return track(e.animate(kf, { duration: o.d, delay: o.delay ?? 0, easing: o.e ?? CURVE.ease, fill: o.fill ?? "both" }));
        };
        const at = (ms: number) => new Promise<void>((r) => ctx.at(ms, r));
        await body({ ctx, A, at, s: S(), ptr: isTouch() ? touchHand(S(), A) : pointer, loop });
        await Promise.allSettled(ends);
        if (ctx.cancelled) return;
        for (const a of list) a.cancel();
        pointer.place(pointer.pos);
        S().apply(PICS[i], true);
      };
    const settle = (i: number) => () => S().apply(PICS[i]);
    /**
     * The hand on a phone: no arrow and no travel. A 28px disc appears where the finger lands, presses to 0.85
     * over 120ms and fades over 240ms. It answers the pointer's calls so the beats read the same.
     */
    const touchHand = (s: Scene, A: Kit["A"]): Pointer => {
      let pos: Pt = { x: 0, y: 0 };
      const go = (p: Pt) => {
        pos = { ...p };
        return null;
      };
      const hand = {
        attach: () => {},
        configure: () => {},
        get pos() {
          return pos;
        },
        place: (p: Pt) => void go(p),
        show: (p: Pt) => void go(p),
        hide: () => {},
        yield: () => {},
        moveTo: (p: Pt) => go(p),
        press: () => {
          const h = parseFloat(getComputedStyle(s.el.touch.parentElement!).getPropertyValue("--fp-h")) || 20;
          // The arrow's tip sits a little up and left of where a finger's middle would.
          s.el.touch.style.transform = `translate(${pos.x + (h * 4) / 24}px, ${pos.y + (h * 3) / 24}px)`;
          return A(
            s.el.touch,
            [
              { opacity: 0, scale: "1" },
              { opacity: 1, scale: "1", offset: 60 / 420 },
              { opacity: 1, scale: "0.85", offset: 180 / 420 },
              { opacity: 0, scale: "0.95" },
            ],
            { d: 420, e: "linear", fill: "none" },
          );
        },
        release: () => null,
        carry: () => null,
        setDown: () => null,
      };
      return hand as unknown as Pointer;
    };

    const press = async (k: Kit, t: number) => {
      await k.at(t);
      k.ptr.press();
      await k.at(t + 80);
      k.ptr.release();
    };
    /** Moment i's card lifts off the line: 12px over 220ms; the one before it goes down as it does. */
    const openCard = (k: Kit, i: number, t: number, prev: number) => {
      const { s, A } = k;
      // The first dot and card start together. For the walk, give the
      // browser the subsequent flights ahead of time, while the hand moves.
      const show = () => s.el.dots.forEach((d, n) => d.classList.toggle("is-open", n === i));
      const schedule = (delay: number) => {
        if (prev >= 0) {
          A(s.el.cards[prev], [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px)" }], { d: 160, delay, e: CURVE.in, fill: "forwards" });
          A(s.el.dots[prev], [{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { d: 160, delay, fill: "forwards" });
        }
        A(s.el.cards[i], [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { d: 220, delay, fill: "both" });
        A(s.el.dots[i], [{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { d: 220, delay, fill: "both" });
      };
      if (prev < 0) k.ctx.at(t, () => { show(); schedule(0); });
      else {
        k.ctx.at(t, show);
        schedule(t);
      }
    };
    /**
     * The counter rolls to n: the line beside it out first, the figure up a line, the line back. The figure's box
     * goes from the old number's width to the new one's with the roll, so the line beside it follows the figure (eval
     * run 1: from 98 to 1 it stood where the 98 had ended). Once the roll lands, the new number is the only one in it.
     */
    const roll = (k: Kit, n: number, t: number) => {
      const { s, A } = k;
      // All rolls are scheduled at once. The previous roll lands before this one begins.
      const next = counterText(n);
      A(s.el.figL, [{ opacity: 1 }, { opacity: 0 }], { d: 120, delay: t, e: CURVE.in, fill: "forwards" });
      void (async () => {
        await k.at(t + 120);
        if (k.ctx.cancelled) return;
        const fig = s.el.fig;
        const w0 = s.el.rollA.offsetWidth;
        s.el.rollB.textContent = next.figure;
        // The new value's own width (the spans keep to their words: guest-timeline.css), in layout pixels.
        const w1 = s.el.rollB.offsetWidth;
        fig.dataset.n = next.figure;
        const [a, b] = s.el.figL.children;
        a.textContent = next.line[0];
        b.textContent = next.line[1];
        s.mark("data-today", n <= 0);
        // The grid already fits the wider number. Move only the neighbouring
        // text and clip the visible digits to the same eased width as before.
        // On the stacked phone layout the original box sizes the whole row.
        const desktop = window.matchMedia("(min-width: 1081px)").matches;
        const wide = Math.max(w0, w1);
        const trim = (w: number) => ({ clipPath: "inset(" + (n <= 0 ? "0.1em " : "0.13em ") + (wide - w) + "px 0 0)" });
        const shift = (w: number) => ({ transform: "translateX(" + (w - wide) + "px)" });
        const motion = { d: 220, e: CURVE.reach, fill: "forwards" } as const;
        const runs = [
          ...(desktop ? [
            A(fig, [trim(w0), trim(w1)], motion),
            A(s.el.figL, [shift(w0), shift(w1)], motion),
          ] : [A(fig, [{ width: w0 + "px" }, { width: w1 + "px" }], motion)]),
          // The old number goes as it rises, so its feet never show as bars under the names (eval build 1).
          A(s.el.rollA, [{ transform: "translateY(0)", opacity: 1 }, { opacity: 0, offset: 0.55 }, { transform: "translateY(-100%)", opacity: 0 }], { d: 220, e: CURVE.reach, fill: "forwards" }),
          A(s.el.rollB, [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { d: 220, e: CURVE.reach, fill: "both" }),
        ];
        A(s.el.figL, [{ opacity: 0 }, { opacity: 1 }], { d: 220, delay: 120, fill: "both" });
        await k.at(t + 120 + 220);
        if (k.ctx.cancelled) return;
        // Landed: the new number alone, at its own width.
        s.el.rollA.textContent = next.figure;
        s.el.rollB.textContent = "";
        for (const r of runs) r?.cancel();
      })();
    };
    /**
     * The page turns to the day of moment `at` with the counter (from t): Next steps on to the moment after it, the
     * rule's ink runs on to it, and Coming up is counted from it, each with the counter's roll.
     */
    const turn = (k: Kit, at: number, from: number, t: number) => {
      const { s, A } = k;
      // Made up front for the whole walk, so the marker to fade is the one Next is on by then, not the one now.
      const was = nextAt(from);
      const old = was >= 0 ? s.el.ms[was].querySelector<HTMLElement>(".tg-next") : null;
      A(old, [{ opacity: 1 }, { opacity: 0 }], { d: 120, delay: t, e: CURVE.in, fill: "forwards" });
      A(s.el.rowList, [{ opacity: 1 }, { opacity: 0 }], { d: 120, delay: t, e: CURVE.in, fill: "forwards" });
      const down = s.inkDown();
      const ink = (fraction: number) => down
        ? { height: fraction * 100 + "%" }
        : { width: "100%", transformOrigin: "left center", transform: "scaleX(" + fraction + ")" };
      A(s.el.ruleInk, [ink(s.inkOf(from)), ink(s.inkOf(at))], { d: 420, delay: t, e: CURVE.reach, fill: "forwards" });
      void (async () => {
        await k.at(t + 120);
        if (k.ctx.cancelled) return;
        if (old) old.style.opacity = "";
        s.setPage(at);
        A(s.nextEl(), [{ opacity: 0 }, { opacity: 1 }], { d: 220, fill: "both" });
        A(s.el.rowList, [{ opacity: 0 }, { opacity: 1 }], { d: 220, fill: "both" });
      })();
    };
    // Desktop photos keep the same crop. Give the browser a full-size
    // surface once, then move it without resizing and repainting every frame.
    // Different aspect ratios retain the original object-fit crop.
    type PhotoBox = { x: number; y: number; w: number; h: number };
    const flyPhoto = (k: Kit, from: PhotoBox, to: PhotoBox, r0: number, r1: number, d: number) => {
      const fly = k.s.el.fly;
      const motion = { d, e: CURVE.grow, fill: "forwards" } as const;
      const sameCrop = [from, to].every(r => r.h > 0 && Math.abs(r.w - 1.5 * r.h) < 1);
      if (!sameCrop || !window.matchMedia("(min-width: 1081px)").matches) {
        const rect = (r: PhotoBox, rad: number) => ({
          left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px", borderRadius: rad + "px", opacity: 1,
        });
        return k.A(fly, [rect(from, r0), rect(to, r1)], motion);
      }
      const large = from.w > to.w ? from : to;
      fly.style.width = large.w + "px";
      fly.style.height = large.h + "px";
      fly.style.transformOrigin = "0 0";
      // Compensate for scale so the visible corner radius still changes
      // linearly in the eased coordinates. Position and size follow one curve.
      const frames = Array.from({ length: 33 }, (_, i) => {
        const mix = (a: number, b: number) => a + (b - a) * i / 32;
        const x = mix(from.x, to.x), y = mix(from.y, to.y);
        const sx = mix(from.w, to.w) / large.w, sy = mix(from.h, to.h) / large.h;
        return {
          opacity: 1,
          transform: "translate(" + x + "px," + y + "px) scale(" + sx + "," + sy + ")",
          clipPath: "inset(0 round " + mix(r0, r1) / sx + "px)",
        };
      });
      return k.A(fly, frames, motion);
    };
    /** The pointer walks to moment i's dot and presses it at t. */
    const walkTo = (k: Kit, i: number, t: number, travel: number) => {
      void (async () => {
        await k.at(Math.max(0, t - travel - 60));
        if (k.ctx.cancelled) return;
        k.ptr.moveTo(k.s.ptrAt(i), { ms: travel });
      })();
      void press(k, t - 60);
    };

    const scripts: Array<(k: Kit) => Promise<void>> = [
      // 1. Their guests follow along, from the first photo: the pointer comes in at 500ms and opens the first
      //    moment. After a finished pass, the married page cross-fades back to the page at 429 first (600ms).
      async (k) => {
        const { s, A, ctx } = k;
        let t = 0;
        if (k.loop) {
          const was = s.cur;
          k.ptr.hide();
          s.apply({ ...P0 }, true);
          // One hand-back: the married page leads out over 380ms, and the page at 429 follows it in from 380ms, so
          // the two pictures never overlap (eval run 2: a 220ms start left a ghost of the names under the 429).
          A(s.el.married, [{ opacity: 1 }, { opacity: 0 }], { d: LOOP_OUT, e: LOOP_EASE, fill: "backwards" });
          A(s.el.count, [{ opacity: 0 }, { opacity: 1 }], { d: LOOP_IN, delay: LOOP_OUT, e: LOOP_EASE, fill: "backwards" });
          // The Next marker and the rule's ink (all of it while married) follow the page in, never snap.
          A(s.nextEl(), [{ opacity: 0 }, { opacity: 1 }], { d: LOOP_IN, delay: LOOP_OUT, e: LOOP_EASE, fill: "backwards" });
          const down = s.inkDown();
          const full = 1 / s.inkOf(-1);
          A(s.el.ruleInk, [{ transformOrigin: "0 0", transform: down ? `scaleY(${full})` : `scaleX(${full})` }, { transformOrigin: "0 0", transform: "none" }], { d: LOOP_FADE, e: LOOP_EASE, fill: "backwards" });
          // The caption over the window goes back to the guests' page with it.
          if (was.sheet > 0 || was.done) {
            for (const c of s.el.caps) {
              const share = c.dataset.cap === "share";
              A(c, share ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], share ? { d: 180, e: CURVE.in, fill: "backwards" } : { d: 240, delay: 160, e: LOOP_EASE, fill: "backwards" });
            }
          }
          if (was.done) {
            // The toast leaves with the married page; the Share button keeps saying Shared for 300ms of it, then
            // changes back (eval run 2: held to the end of the fade, it read as stale).
            s.setDone(true);
            for (const t of s.el.toasts) A(t, [{ opacity: 1 }, { opacity: 0 }], { d: LOOP_OUT, e: LOOP_EASE, fill: "forwards" });
            ctx.at(SHARED_HOLD, () => {
              s.setDone(false);
              for (const e of s.el.shB) A(e, [{ opacity: 1 }, { opacity: 0 }], { d: 140, e: CURVE.in, fill: "backwards" });
              for (const e of s.el.shA) A(e, [{ opacity: 0 }, { opacity: 1 }], { d: 220, delay: 100, fill: "backwards" });
            });
          }
          A(s.el.all, [{ opacity: 1 }, { opacity: 0 }], { d: LOOP_OUT, e: LOOP_EASE, fill: "backwards" });
          A(s.el.coming, [{ opacity: 0 }, { opacity: 1 }], { d: LOOP_IN, delay: LOOP_OUT, e: LOOP_EASE, fill: "backwards" });
          if (was.named) {
            A(s.el.note, [{ color: s.tok("--tg-note-on", s.el.note) }, { color: s.tok("--tg-note", s.el.note) }], { d: LOOP_FADE, e: LOOP_EASE, fill: "backwards" });
            A(s.el.noteLine, [{ transform: "none" }, { transform: "scaleY(0)" }], { d: 360, e: LOOP_EASE, fill: "backwards" });
          }
          t = LOOP_FADE;
        }
        // openCard schedules from the start of the beat. Scheduling after
        // the press adds the entire pointer travel to its animation delay.
        openCard(k, 0, t + 500 + 620, -1);
        const d0 = s.box(s.el.dots[0]);
        const start = { x: d0.x + d0.w * 2.2, y: d0.y + d0.h * 1.6 };
        await k.at(t + 500);
        k.ptr.place(start);
        k.ptr.show(start);
        k.ptr.moveTo(s.ptrAt(0), { ms: 520 });
        await press(k, t + 500 + 540);
        s.cur = { ...s.cur, card: 0, ptr: 0 };
        await k.at(t + 500 + 620 + 220);
      },
      // 2. Seven moments on the way to the day: the walk speeds up (1300, 1000, 800, 700 and 700ms), and the
      //    counter falls with the moments ahead of the page's today: 140, 98, then 1 day.
      async (k) => {
        let prev = 0;
        let shown = DAYS_TODAY;
        let at = -1;
        for (let j = 0; j < WALK.length; j++) {
          const i = j + 1;
          const t = WALK[j];
          const gap = j === 0 ? t : t - WALK[j - 1];
          walkTo(k, i, t, Math.max(300, Math.min(440, gap - 260)));
          openCard(k, i, t, prev);
          const n = countAt(i);
          if (n !== shown) {
            roll(k, n, t);
            turn(k, i, at, t);
            at = i;
          }
          shown = n;
          prev = i;
        }
        await k.at(WALK[WALK.length - 1] + 400);
      },
      // 3. And then it is the day: the wedding day's card holds; the counter rolls to Today, and a beat later,
      //    up in the price row, "nothing" lifts while the 80 steps back.
      async (k) => {
        const { s, A } = k;
        const T = 560;
        walkTo(k, 6, T, 480);
        openCard(k, 6, T, 5);
        roll(k, 0, T);
        turn(k, 6, 5, T);
        A(s.el.calA, [{ opacity: 1 }, { opacity: 0 }], { d: 160, delay: T, e: CURVE.in, fill: "forwards" });
        A(s.el.calB, [{ opacity: 0 }, { opacity: 1 }], { d: 220, delay: T + 120, fill: "both" });
        // The price answers 420ms after Today lands (the roll ends 340ms after T): the 80 steps back to 70%,
        // €125 stays at full strength, and "nothing" rises 8px with a small overshoot and brightens.
        const P = T + 340 + 420;
        A(s.el.year, [{ opacity: 1 }, { opacity: 0.7 }], { d: 360, delay: P, e: STANDARD, fill: "forwards" });
        A(s.el.year, [{ opacity: 0.7 }, { opacity: 1 }], { d: 360, delay: 2600, e: STANDARD, fill: "forwards" });
        const accent = s.tok("--dk-acc", s.el.free);
        const lifted = s.tok("--tg-acc-lift", s.el.free);
        A(s.el.free, [{ transform: "none" }, { transform: "translateY(-8px)" }], { d: 360, delay: P, e: CURVE.spring, fill: "forwards" });
        A(s.el.free, [{ transform: "translateY(-8px)" }, { transform: "none" }], { d: 360, delay: 2600, e: STANDARD, fill: "forwards" });
        A(s.el.freeFig, [{ color: accent }, { color: lifted }], { d: 360, delay: P, e: STANDARD, fill: "forwards" });
        A(s.el.freeFig, [{ color: lifted }, { color: accent }], { d: 360, delay: 2600, e: STANDARD, fill: "forwards" });
        await k.at(2970);
      },
      // 4. The photos, as big as the window: "Play all 7 moments" is pressed, and the wedding photo grows from
      //    its card to the window's inner height less 32px, on a dark ground (640ms, --m-grow), then drifts in
      //    from 1.00 to 1.04 across the hold. The card's photo goes as it leaves.
      async (k) => {
        const { s, A } = k;
        k.ptr.moveTo(s.ptrAt("play"), { ms: 420 });
        await press(k, 440);
        const T = 540;
        await k.at(T);
        k.ptr.hide();
        const card = s.el.cards[6];
        const photo = card.querySelector<HTMLElement>("[data-photo]")!;
        const from = s.inPage(photo);
        const to = s.inPage(s.el.fullBox);
        const rFrom = parseFloat(getComputedStyle(photo).borderTopLeftRadius) || 8;
        const rTo = parseFloat(getComputedStyle(s.el.fullBox).borderTopLeftRadius) || 0;
        photo.style.opacity = "0";
        s.el.dots[6].classList.remove("is-open");
        A(card, [{ opacity: 1 }, { opacity: 0 }], { d: 160, e: CURVE.in, fill: "forwards" });
        A(s.el.dots[6], [{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { d: 160, fill: "forwards" });
        const fly = s.el.fly;
        const expand = flyPhoto(k, from, to, rFrom, rTo, 640);
        // The ground goes dark fast, and the header turns light with it (a 200ms transition from 60ms in),
        // so the venue's name never sits light on light or dark on dark.
        A(s.el.dark, [{ opacity: 0 }, { opacity: 1 }], { d: 300, e: CURVE.ease, fill: "both" });
        k.ctx.at(T + 60, () => s.mark("data-dark", true));
        await expand?.finished.catch(() => undefined);
        if (k.ctx.cancelled) return;
        s.el.full.style.opacity = "1";
        A(fly, [{ opacity: 1 }, { opacity: 0 }], { d: 1, fill: "forwards" });
        // Then a slow push-in across the hold, which beat 5 picks up from.
        const hold = 2600 - (T + 640);
        A(s.el.fullImg, [{ transform: "scale(1)" }, { transform: `scale(${DRIFT})` }], { d: hold, e: "linear", fill: "forwards" });
        s.cur = { ...s.cur, card: -1, dark: true, ptr: null };
        await k.at(2600);
      },
      // 5. Married at The Orchard: the photo shrinks to its place at the right of the married page (560ms); the
      //    names rise in; the venue's name in the header rings once in indigo, and the label outside brightens.
      async (k) => {
        const { s, A } = k;
        const T = 300;
        await k.at(T);
        const from = s.inPage(s.el.fullBox);
        // The married page under the viewer, its words and photo not there yet.
        s.el.count.style.opacity = "0";
        s.el.married.style.opacity = "1";
        s.mark("data-wed", true);
        s.el.coming.style.opacity = "0";
        s.el.all.style.opacity = "1";
        s.el.slotImg.style.opacity = "0";
        for (const r of s.el.rise) r.style.opacity = "0";
        const to = s.inPage(s.el.slot);
        const rFrom = parseFloat(getComputedStyle(s.el.fullBox).borderTopLeftRadius) || 0;
        const rTo = parseFloat(getComputedStyle(s.el.slot).borderTopLeftRadius) || 12;
        const fly = s.el.fly;
        const shrink = flyPhoto(k, from, to, rFrom, rTo, 560);
        // The photo leaves the viewer pushed in, and settles to its own framing as it lands.
        A(s.el.flyImg, [{ transform: `scale(${DRIFT})` }, { transform: "scale(1)" }], { d: 560, e: CURVE.grow, fill: "forwards" });
        s.el.full.style.opacity = "0";
        A(s.el.dark, [{ opacity: 1 }, { opacity: 0 }], { d: 320, e: CURVE.ease, fill: "both" });
        k.ctx.at(T + 80, () => s.mark("data-dark", false));
        s.el.rise.forEach((r, n) => {
          A(r, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { d: 360, delay: 320 + n * 60, fill: "both" });
        });
        await k.at(560);
        if (k.ctx.cancelled) return;
        // The ring: once round the venue's name, in indigo, and its name in indigo for the moment it rings.
        const R = 1000;
        A(s.el.ring, [{ opacity: 0, transform: "scale(1.18)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 1, transform: "scale(1)", offset: 0.7 }, { opacity: 0, transform: "scale(1)" }], { d: 900, delay: R - 560, e: "linear", fill: "both" });
        const ink = s.tok("--tg-ink");
        const ind = s.tok("--tg-ind");
        A(s.el.venue, [{ color: ink }, { color: ind, offset: 0.3 }, { color: ind, offset: 0.7 }, { color: ink }], { d: 900, delay: R - 560, e: "linear", fill: "both" });
        // Just before it rings, the label above the window brightens and draws its hairline down to the name.
        A(s.el.note, [{ color: s.tok("--tg-note", s.el.note) }, { color: s.tok("--tg-note-on", s.el.note) }], { d: 360, delay: R - 560 - 420, fill: "both" });
        A(s.el.noteLine, [{ transform: "scaleY(0)" }, { transform: "none" }], { d: 420, delay: R - 560 - 420, e: STANDARD, fill: "both" });
        // k.at is absolute. At 560ms only 260ms of the 560ms flight
        // has elapsed. Switch photos only when the moving one has landed.
        await shrink?.finished.catch(() => undefined);
        if (k.ctx.cancelled) return;
        s.el.slotImg.style.opacity = "1";
        A(fly, [{ opacity: 1 }, { opacity: 0 }], { d: 1, fill: "forwards" });
        // The pointer comes back and parks, out of the way.
        await k.at(1400);
        const park = s.ptrAt("park");
        const from2 = { x: park.x + 90, y: park.y + 70 };
        k.ptr.place(from2);
        k.ptr.show(from2);
        k.ptr.moveTo(park, { ms: 560 });
        s.cur = { ...s.cur, layer: "married", dark: false, named: true, ptr: "park" };
        await k.at(2000);
      },
      // 6. Mara and Finn share it with everyone coming: the pointer presses Share (it gives, 0.96 over 90ms) and 120ms later the
      //    page's share sheet rises over a warm, softened page: opaque from its first frame, 24px up and 0.98 to 1
      //    over 380ms (on a phone, from the bottom, already its full height). Hold to read; then the pointer presses
      //    Share with guests: the button closes to a circle, its indigo ring strokes in and the tick draws. The beat
      //    ends as the tick finishes, so the caption that names the payoff follows the press, never leads it.
      async (k) => {
        const { s, A } = k;
        k.ptr.moveTo(s.ptrAt("share"), { ms: 480 });
        await press(k, 500);
        const btn = s.shareBtn();
        A(btn, [{ transform: "scale(1)" }, { transform: "scale(0.96)" }], { d: 90, delay: 0, e: CURVE.ease, fill: "none" });
        A(btn, [{ transform: "scale(0.96)" }, { transform: "scale(1)" }], { d: 140, delay: 90, e: CURVE.ease, fill: "none" });
        const T = 500 + 90 + 120;
        await k.at(T);
        s.el.sheet.style.visibility = "visible";
        s.el.sheet.style.opacity = "1";
        s.el.shade.style.opacity = "1";
        // The window is the couple's now: the caption over it says so, as the sheet comes up.
        s.setCap(true);
        for (const c of s.el.caps) {
          const share = c.dataset.cap === "share";
          A(c, share ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], share ? { d: 240, delay: 120, e: CURVE.ease, fill: "backwards" } : { d: 160, e: CURVE.in, fill: "backwards" });
        }
        A(s.el.shade, [{ opacity: 0 }, { opacity: 1 }], { d: 300, e: CURVE.ease, fill: "backwards" });
        if (isPhone()) A(s.el.sheet, [{ transform: "translateY(100%)" }, { transform: "none" }], { d: 420, e: CURVE.grow, fill: "backwards" });
        else {
          A(s.el.sheet, [{ transform: "translateY(24px) scale(0.98)" }, { transform: "none" }], { d: 380, e: OUT_BACK, fill: "backwards" });
          // Its contents settle in with it, 40ms apart from its first frame, on every pass (round 3, PR 5: from
          // 120ms, the sheet showed as an empty card first).
          Array.from(s.el.sheetIn.children).forEach((c, n) => {
            A(c, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 240, delay: n * 40, e: CURVE.ease, fill: "backwards" });
          });
        }
        s.cur = { ...s.cur, sheet: 1, ptr: null };
        await k.at(2850);
        k.ptr.moveTo(s.ptrAt("go"), { ms: 460 });
        s.cur = { ...s.cur, ptr: "go" };
        // The press, and the tick.
        const P = 3360;
        await press(k, P);
        const go = s.el.go;
        // Canvas pixels: the button is inside the canvas.
        const gk = canvasK(go);
        const w = go.getBoundingClientRect().width / gk;
        const h = go.getBoundingClientRect().height / gk;
        A(s.el.goT, [{ opacity: 1 }, { opacity: 0 }], { d: 100, delay: 20, e: CURVE.in, fill: "forwards" });
        A(go, [{ width: `${w}px` }, { width: `${h}px` }], { d: 260, delay: 20, e: CURVE.grow, fill: "forwards" });
        A(go, [{ backgroundColor: s.tok("--tg-ink") }, { backgroundColor: s.tok("--tg-done-bg") }], { d: 90, delay: 20, e: "linear", fill: "forwards" });
        A(s.el.done, [{ opacity: 0 }, { opacity: 1 }], { d: 60, delay: 80, fill: "both" });
        A(s.el.doneRing, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 220, delay: 80, e: STANDARD, fill: "both" });
        A(s.el.doneTick, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 180, delay: 300, e: CURVE.reach, fill: "both" });
        s.cur = { ...s.cur, sheet: 2, ptr: "go" };
        await k.at(P + 480);
      },
      // 7. Shared. Every guest has the page. The tick pops (1.12, then back); two indigo rings go out; 36 pieces of
      //    confetti go up from the button and fall across the whole window; the guests fan out into a row with
      //    "+85", and the count rolls up to "Shared with all 91 guests". Then the sheet goes and the shade lifts: the
      //    page comes back in full colour, its Share button now says "Shared with 91 guests", the seven moments
      //    pulse in turn and a toast stays at the top of the window. Hold, and the film ends on the page.
      async (k) => {
        const { s, A, ctx } = k;
        k.ptr.hide();
        const go = s.el.go;
        // The tick pops.
        A(s.el.done, [{ transform: "scale(1)" }, { transform: "scale(1.12)" }], { d: 180, e: POP, fill: "forwards" });
        A(s.el.done, [{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { d: 220, delay: 180, e: POP, fill: "forwards" });
        // Two rings, 120ms apart.
        s.el.ripples.forEach((r, n) => {
          A(r, [{ opacity: 0.55, transform: "scale(1)" }, { opacity: 0, transform: "scale(2.2)" }], { d: 700, delay: n * 120, e: CURVE.ease, fill: "none" });
        });
        // The confetti, over the whole window.
        ctx.at(20, () => {
          // In the confetti layer's own (canvas) pixels.
          const g = boxIn(go, s.el.confetti);
          const ox = g.x + g.w / 2;
          const oy = g.y + g.h / 2;
          const up = Math.max(80, (oy - 30) * 0.62);
          s.el.bits.forEach((b, n) => {
            const [ang, spd, spin] = THROW[n % THROW.length];
            const j = 1 + ((n * 37) % 11) / 30 - 0.18;
            const a = ((ang * 1.25 + (n >= THROW.length ? (n % 2 ? 9 : -9) : 0)) * Math.PI) / 180;
            const v = up * spd * j;
            const vx = Math.sin(a) * v * 2.6;
            const vy = -Math.cos(a) * v * 2.3;
            const grav = v * 4.1;
            const frames: Keyframe[] = [];
            for (let f = 0; f <= 16; f++) {
              const t = (f / 16) * 1.1;
              const x = ox + vx * t;
              const y = oy + vy * t + 0.5 * grav * t * t;
              frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(spin * t * 1.4).toFixed(0)}deg)`, opacity: f < 11 ? 1 : 1 - (f - 11) / 5 });
            }
            A(b, frames, { d: 1100, delay: (n % 12) * 10, e: "linear", fill: "none" });
          });
        });
        // The words change over in turn; the guests fan out; the count rolls up to 91.
        const R = 100;
        for (const e of s.el.before) A(e, [{ opacity: 1 }, { opacity: 0 }], { d: 140, delay: R, e: CURVE.in, fill: "forwards" });
        for (const e of s.el.after) A(e, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 260, delay: R + 140, e: CURVE.ease, fill: "both" });
        A(s.el.guestsT, [{ opacity: 1 }, { opacity: 0 }], { d: 160, delay: R, e: CURVE.in, fill: "forwards" });
        ctx.at(R + 140, () => {
          updateText(s.el.guestN, "0");
          ctx.clock(700, (p) => {
            const e = 1 - Math.pow(1 - p, 3);
            updateText(s.el.guestN, String(Math.round(GUESTS * e)));
          });
        });
        ctx.at(R, () => {
          const fk = canvasK(s.el.facesBox);
          const before = s.el.faces.map((f) => f.getBoundingClientRect().left);
          s.mark("data-shared", true);
          const after = s.el.faces.map((f) => f.getBoundingClientRect().left);
          s.el.faces.forEach((f, n) => {
            const dx = (before[n] - after[n]) / fk;
            A(f, [{ transform: `translateX(${dx.toFixed(1)}px)` }, { transform: "none" }], { d: 520, delay: n * 30, e: CURVE.spring, fill: "backwards" });
          });
          A(s.el.more, [{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "none" }], { d: 260, delay: 6 * 30 + 200, e: CURVE.spring, fill: "both" });
        });
        // 900ms after the count lands, the sheet goes (320, ease-out) and the shade lifts (400).
        const LAND = R + 140 + 700;
        const X = LAND + 900;
        // On a phone the sheet slides all the way down, whole, the way it came (eval run 1: fading as it went, it
        // showed through the page for a frame); on a computer it settles away as it fades.
        if (isPhone()) A(s.el.sheet, [{ transform: "none" }, { transform: "translateY(100%)" }], { d: 320, delay: X, e: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
        else A(s.el.sheet, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(16px) scale(0.98)" }], { d: 320, delay: X, e: "cubic-bezier(0, 0, 0.2, 1)", fill: "forwards" });
        A(s.el.shade, [{ opacity: 1 }, { opacity: 0 }], { d: 400, delay: X, e: "cubic-bezier(0, 0, 0.2, 1)", fill: "forwards" });
        // Then the page answers: Share says Shared with 91 guests, the moments pulse in turn, the toast stays.
        const E = X + 300;
        ctx.at(E, () => {
          s.mark("data-done", true);
          for (const e of s.el.shA) A(e, [{ opacity: 1 }, { opacity: 0 }], { d: 140, e: CURVE.in, fill: "backwards" });
          for (const e of s.el.shB) A(e, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { d: 240, delay: 100, e: CURVE.ease, fill: "backwards" });
          s.el.dots.forEach((d, n) => {
            A(d, [{ transform: "scale(1)" }, { transform: "scale(1.14)", offset: 0.45 }, { transform: "scale(1)" }], { d: 420, delay: 120 + n * 40, e: CURVE.ease, fill: "none" });
          });
          for (const t of s.el.toasts) {
            t.style.opacity = "1";
            A(t, [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { d: 300, delay: 160, e: CURVE.ease, fill: "backwards" });
          }
        });
        s.cur = { ...s.cur, sheet: 0, done: true, ptr: null };
        await k.at(E + 300 + 2500);
      },
    ];

    return SCRIPT.map((b, i) => ({ ...b, run: run(i, scripts[i]), settle: settle(i) }));
  }, [pointer]);

  const film = useFilm({
    name: "timeline",
    label: "the Timeline film",
    beats,
    chapters: CHAPTERS,
    prime: () => sceneRef.current?.prime(),
    onYield: () => pointer.yield(),
  });
  const st = film.snapshot.state;

  // A film that plays again closes the visitor's card.
  const [lastSt, setLastSt] = useState(st);
  if (lastSt !== st) {
    setLastSt(st);
    if (st === "playing" && pick !== null) setPick(null);
  }

  const onPick = (i: number) => {
      if (pick === i) {
        setPick(null);
        return;
      }
      const f = film.film;
      if (f.snapshot().state === "playing") f.pause();
      const s = sceneRef.current;
      setPickInstant(pick === null && !!s && s.cur.card === i && f.snapshot().state !== "ended");
      setPick(i);
  };

  // The thin progress line under the title strip: real time through the whole film.
  useEffect(() => {
    const bars = sceneRef.current?.el.progs;
    if (!bars?.length) return;
    const f = film.film;
    const holds = SCRIPT.map((b) => holdOf(b));
    const total = holds.reduce((a, b) => a + b, 0);
    const index = film.snapshot.index;
    const before = holds.slice(0, Math.max(0, index)).reduce((a, b) => a + b, 0);
    const hold = holds[index] ?? 0;
    const elapsed = Math.min(f.elapsed(), hold);
    const from = st === "ended" ? 1 : (before + elapsed) / total;
    const to = (before + hold) / total;
    const fills = Array.from(bars, bar => runFill(bar, from, to, st === "playing" ? (hold - elapsed) * f.slow : 0));
    return () => { for (const fill of fills) fill?.cancel(); };
  }, [st, film.snapshot.index, film.film]);

  return (
    <section ref={sectionRef} className="tls" id="timeline" aria-labelledby="tl-title">
      <div className="m-stage dk g-ink">
        <div className="dk-fit">
          <div className="dk-canvas">
            <div className="tg-headblock" ref={headRef}>
              <p className="d-kicker d-label">How venues pay</p>
              <h2 className="d-head d-headline tg-title" id="tl-title">
                A gift from the venue.
              </h2>
              <p className="tg-lede">Every couple you host gets a shared wedding page for their guests, with your name on it. You pay. They never do.</p>
              <ul className="tg-price">
                <li className="tg-pc" data-col="pay">
                  <span className="tg-pk">The venue pays</span>
                  <span className="tg-pf">
                    <b className="d-hang-euro">€125</b> <span className="tg-unit">a month</span>
                  </span>
                </li>
                <li className="tg-pc" data-col="year">
                  <span className="tg-pk">Couples a year</span>
                  <span className="tg-pf">up to 80</span>
                </li>
                <li className="tg-pc" data-col="free">
                  <span className="tg-pk">Couples pay</span>
                  <span className="tg-pf">nothing</span>
                </li>
              </ul>
              <p className="tg-extra">More than 80 in a year? Add couples at €5 each.</p>
              <div className="tg-above">
                <p className="tg-cap">
                  <CaptionSwap />
                </p>
                <p className="tg-note">
                  <span>Your name, on every guest’s phone.</span>
                  <i className="tg-note-line" aria-hidden="true" />
                </p>
              </div>
            </div>
            <p className="tg-sr" id="tg-says">
              {DESCRIPTION}
            </p>
            <FilmStage film={film} aspect={1440 / 846} interactive className="tg-fs" frameClassName="tg-frame">
              {/* Hand-placed: the window drawn once at 1440 x 846 (a 36px title strip over a 1440 x 810 page) and scaled
                  whole (film/canvas.tsx, round 3 PR 2). */}
              <FilmCanvas width={1440} height={846}>
                <div className="tg" ref={rootRef} style={{ "--tg-x": 0 } as CSSProperties}>
                  <TimelinePage pick={pick} pickInstant={pickInstant} onPick={onPick} />
                  <FilmPointer ref={ptrRef} />
                  <span className="tg-touch" aria-hidden="true" />
                  <span className="tg-mprog" aria-hidden="true">
                    <i data-prog="" />
                  </span>
                </div>
              </FilmCanvas>
            </FilmStage>
            <p className="d-foot d-small tg-foot">The Orchard and Mara &amp; Finn are the product’s own sample, not customers.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
