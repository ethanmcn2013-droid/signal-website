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
 *                   4  The photos, as big as the screen.                 the wedding photo fills the window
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
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { TIMELINE_DEMO_URL } from "@/lib/product-urls";
import { CURVE, FilmPointer, FilmStage, holdOf, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion } from "../../motion/scene";
import { CAPTION, DAYS_TODAY, MOMENTS, NAMES, VENUE, countAt, counterText } from "./timeline-data";
import { TimelinePage } from "./timeline-page";
import "./guest-timeline.css";

/* ── The film's words: exact copy from the plan ─────────────────────── */

export const CHAPTERS = [
  { key: "before", label: "Before the day" },
  { key: "day", label: "On the day" },
];

export const SCRIPT = [
  { id: "follow", chapter: "before", caption: "Their guests follow along, from the first photo.", hold: 2200, lead: "none" },
  { id: "walk", chapter: "before", caption: "Seven moments on the way to the day.", hold: 5400, lead: "none" },
  { id: "today", chapter: "day", caption: "And then it is the day.", hold: 3000, lead: "none" },
  { id: "photo", chapter: "day", caption: "The photos, as big as the screen.", hold: 2600, lead: "none" },
  { id: "married", chapter: "day", caption: `Married at ${VENUE}.`, hold: 4200, lead: "none" },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead">>;

/** The whole film in words, for the hidden description. */
export const DESCRIPTION =
  `A film of the shared wedding page a venue's couples give their guests. The page is ${NAMES}'s, and its header says Given by ${VENUE}. ` +
  `It counts down: ${DAYS_TODAY} days until the wedding day, Saturday 18 September 2027, at ${VENUE}. Seven moments sit on a line, each with a photo: ` +
  `${MOMENTS.map((m) => m.title).join(", ")}. They open one by one, faster and faster, and the counter falls to 140, 98 and 1 day as the moments pass. ` +
  `At the seventh, the counter reads Today, and in the price above, Couples pay nothing lifts. ` +
  `Then the wedding photo grows to fill the window, and shrinks into the married page: ${NAMES}, married at ${VENUE}. The venue's name in the header rings once.`;

/** The walk in beat 2: when each moment opens (film ms after the beat starts), moments 2 to 6. */
export const WALK = [400, 1700, 2700, 3500, 4200] as const;

/* ── The picture ─────────────────────────────────────────────────────── */

type PtrAt = null | number | "play" | "park";
type Pic = {
  layer: "count" | "married";
  /** What the counter reads (0 is Today). */
  count: number;
  /** The moment whose card is open, -1 for none. */
  card: number;
  /** The photo viewer: the dark ground and the photo as big as the window. */
  dark: boolean;
  /** The venue's name has rung: the label outside the window is bright. */
  named: boolean;
  ptr: PtrAt;
};

const P0: Pic = { layer: "count", count: DAYS_TODAY, card: -1, dark: false, named: false, ptr: null };

export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { card: 0, ptr: 0 },
    { card: 5, count: countAt(5), ptr: 5 },
    { card: 6, count: countAt(6), ptr: 6 },
    { card: -1, dark: true, ptr: null },
    { layer: "married", dark: false, named: true, ptr: "park" },
  ];
  const out: Pic[] = [];
  let cur = P0;
  for (const s of steps) {
    cur = { ...cur, ...s };
    out.push(cur);
  }
  return out;
})();

const LOOP_FADE = 600;
/** On a phone, or any screen without a hovering pointer, the hand is a touch: a disc where the finger lands. */
const TOUCH_QUERY = "(max-width: 760px), (hover: none) and (pointer: coarse)";
const isTouch = () => typeof window !== "undefined" && window.matchMedia(TOUCH_QUERY).matches;
const LOOP_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
/** The photo viewer's slow push-in across the hold: 1.00 to this, linear. */
const DRIFT = 1.04;
const STANDARD = "cubic-bezier(0.4, 0, 0.2, 1)";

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
    next: q(".tg-m.is-next .tg-next"),
    ruleInk: q(".tg-rule i"),
    pay: q('[data-col="pay"]', section),
    year: q('[data-col="year"]', section),
    free: q('[data-col="free"]', section),
    freeFig: q('[data-col="free"] .tg-pf', section),
    note: q(".tg-note", section),
    noteLine: q(".tg-note-line", section),
    touch: q(".tg-touch"),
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

  /* Where things are: in the scene's own pixels (the pointer), and in the page's (the photo in flight). */
  const relTo = (base: Element, e: Element) => {
    const o = base.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  };
  const box = (e: Element) => relTo(root, e);
  const inPage = (e: Element) => relTo(el.page, e);
  const fpH = () => parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 20;
  /** A point for the pointer's tip on a control: towards its lower right, so it never covers the words. */
  const tipOn = (e: Element, inset = 0.22): Pt => {
    const b = box(e);
    const h = fpH();
    return { x: b.x + b.w * (1 - inset) - (h * 4) / 24, y: b.y + b.h * (1 - inset) - (h * 3) / 24 };
  };
  const ptrAt = (k: Exclude<PtrAt, null>): Pt => {
    if (typeof k === "number") return tipOn(el.dots[k], 0.3);
    if (k === "play") return tipOn(el.play);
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

  /* The card of moment i: open is up and seen; closed is 12px down and gone. */
  const setCard = (i: number, open: boolean, quiet: boolean) => {
    const c = el.cards[i];
    setOp(c, open ? 1 : 0, quiet);
    c.style.transform = open ? "none" : "translateY(12px)";
    const img = c.querySelector<HTMLElement>("[data-photo]");
    if (img) img.style.opacity = "";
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
    if (drawn && cur !== P0) {
      pendingLoop = true;
      return;
    }
    apply(P0);
  }

  return {
    el,
    tok,
    apply,
    prime,
    relayout,
    ptrAt,
    box,
    inPage,
    setCounter,
    mark: (name: string, on: boolean) => root.toggleAttribute(name, on),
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
  const [head, setHead] = useState("400px");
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
  useEffect(() => {
    const frame = rootRef.current?.closest(".fs-frame");
    const page = frame?.closest<HTMLElement>(".ss");
    if (!frame || !page || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) page.toggleAttribute("data-tg-quiet", e.isIntersecting);
    });
    io.observe(frame);
    return () => {
      io.disconnect();
      page.removeAttribute("data-tg-quiet");
    };
  }, []);

  // The head block's height goes into the stage's height budget; the label outside the window finds the
  // "Given by" line inside it.
  useEffect(() => {
    const h = headRef.current;
    const section = sectionRef.current;
    const root = rootRef.current;
    if (!h || !section || !root) return;
    const canvas = h.parentElement!;
    const note = section.querySelector<HTMLElement>(".tg-note");
    const given = root.querySelector<HTMLElement>("[data-given] b");
    const fs = canvas.querySelector<HTMLElement>(".tg-fs");
    const measure = () => {
      const top = h.getBoundingClientRect().top;
      const gap = fs ? fs.getBoundingClientRect().top - top : h.getBoundingClientRect().height;
      setHead(`${Math.ceil(gap)}px`);
      if (note && given) {
        const a = note.parentElement!.getBoundingClientRect();
        const g = given.getBoundingClientRect();
        const n = note.getBoundingClientRect();
        // The label's right edge on the venue's name's; its hairline down to just above the name's middle.
        note.style.setProperty("--note-r", `${Math.max(0, Math.round(a.right - g.right))}px`);
        note.style.setProperty("--note-x", `${Math.round(g.width / 2)}px`);
        // On a phone the hairline stops on the device's edge, clear of the status bar.
        const phone = window.matchMedia("(max-width: 1080px)").matches;
        const end = phone ? root.querySelector(".tg-win")!.getBoundingClientRect().top + 2 : g.top - 4;
        note.style.setProperty("--note-h", `${Math.max(0, Math.round(end - n.bottom))}px`);
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(h);
    ro.observe(root);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const beats = useMemo<Beat[]>(() => {
    const S = () => sceneRef.current!;
    const run =
      (i: number, body: (k: Kit) => Promise<void>) =>
      async (ctx: BeatCtx): Promise<void> => {
        const loop = i === 0 && S().takeLoop();
        const from = i === 0 ? (loop ? S().cur : P0) : PICS[i - 1];
        S().cur = from;
        const list: Animation[] = [];
        const track = (a: Animation) => {
          list.push(a);
          return ctx.track(a);
        };
        trackRef.current = track;
        const A: Kit["A"] = (e, kf, o) => {
          if (!e) return null;
          return track(e.animate(kf, { duration: o.d, delay: o.delay ?? 0, easing: o.e ?? CURVE.ease, fill: o.fill ?? "both" }));
        };
        const at = (ms: number) => new Promise<void>((r) => ctx.at(ms, r));
        await body({ ctx, A, at, s: S(), ptr: isTouch() ? touchHand(S(), A) : pointer, loop });
        await Promise.allSettled(list.map((a) => a.finished));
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
      k.ctx.at(t, () => s.el.dots.forEach((d, n) => d.classList.toggle("is-open", n === i)));
      if (prev >= 0) {
        A(s.el.cards[prev], [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px)" }], { d: 160, delay: t, e: CURVE.in, fill: "forwards" });
        A(s.el.dots[prev], [{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { d: 160, delay: t, fill: "forwards" });
      }
      A(s.el.cards[i], [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { d: 220, delay: t, fill: "both" });
      A(s.el.dots[i], [{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { d: 220, delay: t, fill: "both" });
    };
    /** The counter rolls to n: the line beside it out first, the figure up a line, the line back. */
    const roll = (k: Kit, n: number, t: number) => {
      const { s, A } = k;
      const before = s.el.rollA.textContent ?? "";
      const next = counterText(n);
      A(s.el.figL, [{ opacity: 1 }, { opacity: 0 }], { d: 120, delay: t, e: CURVE.in, fill: "forwards" });
      void (async () => {
        await k.at(t + 120);
        if (k.ctx.cancelled) return;
        s.el.rollA.textContent = before;
        s.el.rollB.textContent = next.figure;
        s.el.fig.dataset.n = next.figure;
        const [a, b] = s.el.figL.children;
        a.textContent = next.line[0];
        b.textContent = next.line[1];
        s.mark("data-today", n <= 0);
        A(s.el.rollA, [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { d: 220, e: CURVE.reach, fill: "forwards" });
        A(s.el.rollB, [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { d: 220, e: CURVE.reach, fill: "both" });
        A(s.el.figL, [{ opacity: 0 }, { opacity: 1 }], { d: 220, delay: 120, fill: "both" });
      })();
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
        const { s, A } = k;
        let t = 0;
        if (k.loop) {
          const was = s.cur;
          k.ptr.hide();
          s.apply({ ...P0 }, true);
          // One 600ms hand-back: the married page leads out, the page at 429 follows it in, so the two
          // pages' names never stand at full strength together.
          A(s.el.married, [{ opacity: 1 }, { opacity: 0 }], { d: 380, e: LOOP_EASE, fill: "backwards" });
          A(s.el.count, [{ opacity: 0 }, { opacity: 1 }], { d: LOOP_FADE - 220, delay: 220, e: LOOP_EASE, fill: "backwards" });
          // The Next marker and the rule's ink (all of it while married) follow the page in, never snap.
          A(s.el.next, [{ opacity: 0 }, { opacity: 1 }], { d: LOOP_FADE - 220, delay: 220, e: LOOP_EASE, fill: "backwards" });
          const down = s.el.ruleInk.offsetHeight > s.el.ruleInk.offsetWidth;
          const full = 6 / 2.12;
          A(s.el.ruleInk, [{ transformOrigin: "0 0", transform: down ? `scaleY(${full})` : `scaleX(${full})` }, { transformOrigin: "0 0", transform: "none" }], { d: LOOP_FADE, e: LOOP_EASE, fill: "backwards" });
          if (was.named) {
            A(s.el.note, [{ color: s.tok("--tg-note-on", s.el.note) }, { color: s.tok("--tg-note", s.el.note) }], { d: LOOP_FADE, e: LOOP_EASE, fill: "backwards" });
            A(s.el.noteLine, [{ transform: "none" }, { transform: "scaleY(0)" }], { d: 360, e: LOOP_EASE, fill: "backwards" });
          }
          t = LOOP_FADE;
        }
        const d0 = s.box(s.el.dots[0]);
        const start = { x: d0.x + d0.w * 2.2, y: d0.y + d0.h * 1.6 };
        await k.at(t + 500);
        k.ptr.place(start);
        k.ptr.show(start);
        k.ptr.moveTo(s.ptrAt(0), { ms: 520 });
        await press(k, t + 500 + 540);
        openCard(k, 0, t + 500 + 620, -1);
        s.cur = { ...s.cur, card: 0, ptr: 0 };
        await k.at(t + 500 + 620 + 220);
      },
      // 2. Seven moments on the way to the day: the walk speeds up (1300, 1000, 800, 700 and 700ms), and the
      //    counter falls with the moments ahead of the page's today: 140, 98, then 1 day.
      async (k) => {
        let prev = 0;
        let shown = DAYS_TODAY;
        for (let j = 0; j < WALK.length; j++) {
          const i = j + 1;
          const t = WALK[j];
          const gap = j === 0 ? t : t - WALK[j - 1];
          walkTo(k, i, t, Math.max(300, Math.min(440, gap - 260)));
          openCard(k, i, t, prev);
          const n = countAt(i);
          if (n !== shown) roll(k, n, t);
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
      // 4. The photos, as big as the screen: "Play all 7 moments" is pressed, and the wedding photo grows from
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
        const rect = (r: { x: number; y: number; w: number; h: number }, rad: number) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, borderRadius: `${rad}px`, opacity: 1 });
        A(fly, [rect(from, rFrom), rect(to, rTo)], { d: 640, e: CURVE.grow, fill: "forwards" });
        // The ground goes dark fast, and the header turns light with it (a 200ms transition from 60ms in),
        // so the venue's name never sits light on light or dark on dark.
        A(s.el.dark, [{ opacity: 0 }, { opacity: 1 }], { d: 300, e: CURVE.ease, fill: "both" });
        k.ctx.at(T + 60, () => s.mark("data-dark", true));
        await k.at(T + 640);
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
        s.el.slotImg.style.opacity = "0";
        for (const r of s.el.rise) r.style.opacity = "0";
        const to = s.inPage(s.el.slot);
        const rFrom = parseFloat(getComputedStyle(s.el.fullBox).borderTopLeftRadius) || 0;
        const rTo = parseFloat(getComputedStyle(s.el.slot).borderTopLeftRadius) || 12;
        const fly = s.el.fly;
        const rect = (r: { x: number; y: number; w: number; h: number }, rad: number) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, borderRadius: `${rad}px`, opacity: 1 });
        A(fly, [rect(from, rFrom), rect(to, rTo)], { d: 560, e: CURVE.grow, fill: "forwards" });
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
        s.el.slotImg.style.opacity = "1";
        A(fly, [{ opacity: 1 }, { opacity: 0 }], { d: 1, fill: "forwards" });
        // The ring: once round the venue's name, in indigo, and its name in indigo for the moment it rings.
        const R = 1000;
        A(s.el.ring, [{ opacity: 0, transform: "scale(1.18)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 1, transform: "scale(1)", offset: 0.7 }, { opacity: 0, transform: "scale(1)" }], { d: 900, delay: R - 560, e: "linear", fill: "both" });
        const ink = s.tok("--tg-ink");
        const ind = s.tok("--tg-ind");
        A(s.el.venue, [{ color: ink }, { color: ind, offset: 0.3 }, { color: ind, offset: 0.7 }, { color: ink }], { d: 900, delay: R - 560, e: "linear", fill: "both" });
        // Just before it rings, the label above the window brightens and draws its hairline down to the name.
        A(s.el.note, [{ color: s.tok("--tg-note", s.el.note) }, { color: s.tok("--tg-note-on", s.el.note) }], { d: 360, delay: R - 560 - 420, fill: "both" });
        A(s.el.noteLine, [{ transform: "scaleY(0)" }, { transform: "none" }], { d: 420, delay: R - 560 - 420, e: STANDARD, fill: "both" });
        // The pointer comes back and parks, out of the way.
        await k.at(1500);
        const park = s.ptrAt("park");
        const from2 = { x: park.x + 90, y: park.y + 70 };
        k.ptr.place(from2);
        k.ptr.show(from2);
        k.ptr.moveTo(park, { ms: 560 });
        s.cur = { ...s.cur, layer: "married", dark: false, named: true, ptr: "park" };
        await k.at(2200);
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
    rest: () => sceneRef.current?.apply(P0),
    restCaption: SCRIPT[0].caption,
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
    let raf = 0;
    const draw = () => {
      const snap = f.snapshot();
      let p = 0;
      if (snap.state === "ended") p = 1;
      else if (snap.index >= 0) p = (holds.slice(0, snap.index).reduce((a, b) => a + b, 0) + Math.min(f.elapsed(), holds[snap.index])) / total;
      for (const bar of bars) bar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (snap.state === "playing") raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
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
                <p className="tg-cap">{CAPTION}</p>
                <p className="tg-note">
                  <span>Your name, on every guest’s phone.</span>
                  <i className="tg-note-line" aria-hidden="true" />
                </p>
              </div>
            </div>
            <p className="tg-sr" id="tg-says">
              {DESCRIPTION}
            </p>
            <FilmStage film={film} head={head} interactive className="tg-fs" frameClassName="tg-frame">
              <div className="tg" ref={rootRef} style={{ "--tg-x": 0 } as CSSProperties}>
                <TimelinePage pick={pick} pickInstant={pickInstant} onPick={onPick} />
                <FilmPointer ref={ptrRef} />
                <span className="tg-touch" aria-hidden="true" />
                <span className="tg-mprog" aria-hidden="true">
                  <i data-prog="" />
                </span>
              </div>
            </FilmStage>
            <p className="tg-open-row">
              <a className="tg-open" href={TIMELINE_DEMO_URL} target="_blank" rel="noopener noreferrer">
                Open the sample page
              </a>
            </p>
            <p className="d-foot d-small tg-foot">The Orchard and Mara &amp; Finn are the product’s own sample, not customers.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
