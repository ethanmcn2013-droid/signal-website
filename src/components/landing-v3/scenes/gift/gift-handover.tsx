"use client";
/**
 * For venues: the gift hand-over. One stage, two sides, one object. Hand-placed, not from the canvas port.
 * Keep this file when re-porting.
 *
 * Plan: landing-review/build/03-04-gift-handover.md (sections 3 and 4 of the page, merged). The venue's
 * desk is on the left, in a window (gift-desk.tsx); the couple's phone is on the right (gift-phone.tsx).
 * The sealed plan card (gift-card.tsx, ported from the gift prototype) is made on the left, crosses the
 * hand-over line, and is opened on the right. In the last beats the couple start their plan and the
 * venue's register changes on the left, both at full brightness in one frame.
 *
 * The film is the shared kit's (../../film): eleven beats in two chapters, about 28 seconds, played twice
 * and then resting on beat 11's picture. Every beat has a run (its motion, every animation on the film
 * clock through ctx.track, so pause holds it and ?slow stretches it) and a settle (its finished picture,
 * at once). A picture is one Pic; apply() draws it, and a change of picture outside a beat's own motion
 * (a seek, a replay, a return) cross-fades through the panel's ground over 360ms, never a hard cut.
 *
 * For the visitor: a click on the stage pauses (kit), the two chapter buttons seek, and once the film has
 * ended the card on the couple's plan screen turns over with a real button.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CURVE, FilmPointer, FilmStage, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion } from "../../motion/scene";
import { GiftCard, cardParts, openIt, sealIt, setCard, turnCard, turnCardReduced, writeCard, sampled, bezier, OPEN, CARD, EASE, TRAVEL, type AnimFn, type CardParts, type Env, type Face } from "./gift-card";
import { GiftDesk } from "./gift-desk";
import { GiftPhone } from "./gift-phone";
import { DATE, NAMES, VENUE, clockText, tally, type YearStage } from "./gift-data";
import "./gift-handover.css";

/* ── The film's words: exact copy from the plan ─────────────────────── */

export const CHAPTERS = [
  { key: "venue", label: "At the venue" },
  { key: "couple", label: "With the couple" },
];

export const SCRIPT = [
  { id: "desk", chapter: "venue", caption: "At the desk, a plan for a new couple.", hold: 2200, lead: "none" },
  { id: "names", chapter: "venue", caption: "Their names and their date.", hold: 2700, lead: "type" },
  { id: "seal", chapter: "venue", caption: "Sealed in their names.", hold: 2900, lead: "press" },
  { id: "hand", chapter: "venue", caption: "Text the link, read out the code, or let them scan it.", hold: 2200, lead: "press" },
  { id: "cross", chapter: "couple", caption: "Ten seconds at the desk. Then it is theirs.", hold: 2200, lead: 360 },
  { id: "arrive", chapter: "couple", caption: "It arrives sealed, and waits for them.", hold: 2200, lead: "press" },
  { id: "open", chapter: "couple", caption: "They open it.", hold: 3000, lead: "press" },
  { id: "turn", chapter: "couple", caption: "Their card, with a cover of their own.", hold: 3300, lead: "press" },
  { id: "plan", chapter: "couple", caption: "Inside, their plan is already theirs.", hold: 2300, lead: "press" },
  { id: "register", chapter: "couple", caption: "And at the venue, the register shows they have started.", hold: 3000, lead: 360 },
  { id: "private", chapter: "couple", caption: "The venue sees that they started, never what they plan.", hold: 2200, lead: 360 },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead">>;

/** The whole film in words, for the hidden description: both sides, the register beat included. */
export const DESCRIPTION =
  `A film of the gift, in two parts. At the venue: at ${VENUE}'s desk, the coordinator types the couple's names, ${NAMES}, and their date, ${DATE}. ` +
  "A blank card beside the form takes their names as they are typed. They press Make their plan: the card slides into its envelope and an indigo seal presses it shut. " +
  "Then the year's count goes from 57 left of 80 to 56, and one square on the shelf takes an outline. The form gives way to a message, the code and a code to scan, and the message is copied. A clock in the window shows it took under ten seconds. " +
  "With the couple: the sealed card crosses to the couple's phone and a notification arrives. They open their page, lift the seal and the card comes out of the envelope. They turn it over to its indigo cover with their names and code, and back. " +
  "They press Start your plan and the card's paper grows into their first plan screen: their names, their date, a countdown and their first three things to do. " +
  `At the same moment, back at ${VENUE}, the register row for ${NAMES} changes from Not started to Started today and their square on the shelf fills. ` +
  "The venue sees that they started, never what they plan.";

const DESK_CLOCK_STOP = SCRIPT.slice(0, 4).reduce((n, b) => n + b.hold, 0) - 150;
const leadOf = (l: Beat["lead"]) => (typeof l === "number" ? l : l === "type" ? 360 : l === "none" ? 0 : 520);
const startOf = (i: number) => SCRIPT.slice(0, i).reduce((n, b) => n + b.hold, 0);

/* ── The picture ─────────────────────────────────────────────────────── */

type Left = "form" | "hand" | "reg";
type Screen = "asleep" | "woke" | "page" | "plan";
type CardAt = "desk" | "phone" | "mini";
type Ptr = null | "names" | "date" | "make" | "copy" | "notif" | "seal" | "turn" | "start";
type Pic = {
  clock: number;
  names: string;
  date: string;
  left: Left;
  stage: YearStage;
  reg: "not" | "started";
  dim: number;
  cardAt: CardAt;
  env: Env;
  face: Face;
  screen: Screen;
  notif: boolean;
  acts: boolean;
  frame: boolean;
  dot: 0 | 1;
  /** On a phone, the register's row pinned above the couple's phone (beats 8 to 11). */
  pin: boolean;
  ptr: Ptr;
};

const P0: Pic = {
  clock: 0,
  names: "",
  date: "",
  left: "form",
  stage: "before",
  reg: "not",
  dim: 1,
  cardAt: "desk",
  env: "off",
  face: "front",
  screen: "asleep",
  notif: false,
  acts: false,
  frame: false,
  dot: 0,
  pin: false,
  ptr: null,
};

/** The finished picture of each beat, in order. */
export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { clock: startOf(1), ptr: "names" },
    { clock: startOf(2), names: NAMES, date: DATE, ptr: "make" },
    { clock: startOf(3), env: "sealed", stage: "given" },
    { clock: DESK_CLOCK_STOP, left: "hand", ptr: "copy" },
    { dim: 0.55, cardAt: "phone", screen: "woke", notif: true, dot: 1, ptr: null },
    { screen: "page", notif: false, ptr: "seal" },
    { env: "out", acts: true, ptr: "turn" },
    { face: "front", ptr: "start", pin: true },
    { screen: "plan", cardAt: "mini", ptr: null },
    { dim: 1, left: "reg", reg: "started", stage: "started", dot: 0 },
    { frame: true },
  ];
  const out: Pic[] = [];
  let cur = P0;
  for (const s of steps) {
    cur = { ...cur, ...s };
    out.push(cur);
  }
  return out;
})();

/* ── The scene: draws pictures and plays beats on the DOM ───────────── */

const GROW_AT = bezier(0.2, 0, 0, 1);

function createScene(root: HTMLElement, pointer: Pointer) {
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const el = {
    desk: q(".gh-desk"),
    clock: q("[data-clock]"),
    names: q('[data-field="names"]'),
    date: q('[data-field="date"]'),
    make: q('[data-btn="make"]'),
    copy: q('[data-btn="copy"]'),
    form: q('[data-layer="form"]'),
    hand: q('[data-layer="hand"]'),
    reg: q('[data-layer="reg"]'),
    row: q('[data-row="new"]'),
    fig: q("[data-fig]"),
    sq: q('[data-sq="plan"]'),
    ring: q('[data-sq="plan"] .gh-ring'),
    nStarted: q('[data-n="started"]'),
    nOutlined: q('[data-n="outlined"]'),
    deskSlot: q('[data-slot="desk"]'),
    deskPool: q('[data-pool="desk"]'),
    phoneSlot: q('[data-slot="phone"]'),
    phonePool: q('[data-pool="phone"]'),
    miniSlot: q('[data-slot="mini"]'),
    screen: q("[data-screen]"),
    lock: q('[data-layer="lock"]'),
    notif: q("[data-notif]"),
    page: q('[data-layer="page"]'),
    hint: q("[data-hint]"),
    acts: q("[data-acts]"),
    turnBtn: q('[data-btn="turn"]'),
    startBtn: q('[data-btn="start"]'),
    sheet: q("[data-sheet]"),
    plan: q('[data-layer="plan"]'),
    planIn: q("[data-plan-in]"),
    frame: q("[data-frame]"),
    frameRect: q<SVGRectElement>("[data-frame-rect]"),
    lockG: q(".gh-lock-g"),
    status: q(".gh-status"),
    dot: q(".gh-dot"),
    bridge: q(".gh-bridge"),
    cardBox: q(".gc"),
    miniTurn: q('[data-btn="mini-turn"]'),
    art: q(".gh-art"),
    lockClock: q(".gh-lock-clock"),
    lockGlow: q(".gh-lock-glow"),
    figN: q(".gh-fig-n"),
    pin: q(".gh-pin"),
    pinLabel: q(".gh-n-b"),
  };
  const card: CardParts = cardParts(el.cardBox);
  let cur: Pic = P0;
  let drawn = false;
  /** A new pass from a finished picture: beat 1 fades the old picture out and the desk in, instead of a cut. */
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
      // Out over 180ms, in over 240ms after it: through the panel's own ground.
      const out = to < from;
      e.animate([{ opacity: from }, { opacity: to }], { duration: (out ? 180 : 240) * slow, delay: out ? 0 : 180 * slow, easing: out ? CURVE.in : CURVE.ease, fill: "backwards" });
    });
  };

  /* Where things are, in the scene's own pixels. */
  const rel = (r: DOMRect) => {
    const o = root.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  };
  const box = (e: Element) => rel(e.getBoundingClientRect());
  type Place = { x: number; y: number; s: number };
  const placeFor = (at: CardAt): Place => {
    const slot = at === "desk" ? el.deskSlot : at === "phone" ? el.phoneSlot : el.miniSlot;
    const b = box(slot);
    const fill = at === "desk" ? 0.94 : 1;
    // On their page the envelope opens there: room above it for the flap's lined inside, as it lies back.
    const top = at === "phone" ? CARD.fd - Math.ceil(CARD.ch * 0.22) : 0;
    const s = Math.max(0.05, Math.min(b.w / CARD.ew, b.h / (CARD.eh + top)) * fill);
    return { x: b.x + (b.w - CARD.ew * s) / 2, y: b.y + top * s + (b.h - (CARD.eh + top) * s) / 2, s };
  };
  const tf = (p: Place, r = 0) => {
    if (!r) return `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) scale(${p.s.toFixed(4)})`;
    const hw = (CARD.ew * p.s) / 2;
    const hh = (CARD.eh * p.s) / 2;
    return `translate(${(p.x + hw).toFixed(2)}px, ${(p.y + hh).toFixed(2)}px) rotate(${r.toFixed(3)}deg) translate(${(-hw).toFixed(2)}px, ${(-hh).toFixed(2)}px) scale(${p.s.toFixed(4)})`;
  };
  /** A point for the pointer's tip on a control: towards its lower right, so the pointer hangs off it and never covers its words. */
  const tipOn = (e: Element): Pt => {
    const b = box(e);
    const h = parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 20;
    const tip = { x: (h * 4) / 24, y: (h * 3) / 24 };
    return { x: b.x + b.w - Math.min(9, b.w * 0.1) - tip.x, y: b.y + b.h - Math.min(9, b.h * 0.22) - tip.y };
  };
  const sealPt = (): Pt => {
    const p = placeFor(cur.cardAt);
    const h = parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 20;
    return { x: p.x + (CARD.ew / 2 + 8) * p.s - (h * 4) / 24, y: p.y + (CARD.fd + 10) * p.s - (h * 3) / 24 };
  };
  const ptrAt = (k: Exclude<Ptr, null>): Pt => {
    switch (k) {
      case "names":
        return tipOn(el.names);
      case "date":
        return tipOn(el.date);
      case "make":
        return tipOn(el.make);
      case "copy":
        return tipOn(el.copy);
      case "notif":
        return tipOn(el.notif);
      case "seal":
        return sealPt();
      case "turn":
        return tipOn(el.turnBtn);
      case "start":
        return tipOn(el.startBtn);
    }
  };
  const bridgeLen = () => {
    const b = el.bridge.getBoundingClientRect();
    const across = b.width >= b.height;
    return { across, len: (across ? b.width : b.height) - 7 };
  };
  const dotTf = (at: 0 | 1) => {
    const { across, len } = bridgeLen();
    const d = at ? len : 0;
    return across ? `translateX(${d}px)` : `translateY(${d}px)`;
  };

  /** The stacked layout (phones and tablets). */
  const narrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 1080px)").matches;
  /** How far the lock clock steps down for the notification: 58 points of the phone, about 40px. */
  const clockDrop = () => `translateY(${((el.screen.parentElement?.getBoundingClientRect().width ?? 290) * 58) / 418}px)`;

  /* Words and marks. */
  const setField = (f: HTMLElement, v: string, focus = false) => {
    f.querySelector<HTMLElement>("[data-val]")!.textContent = v;
    f.classList.toggle("is-filled", !!v);
    f.classList.toggle("is-focus", focus);
  };
  const setFig = (stage: YearStage) => {
    el.fig.dataset.left = String(tally(stage).left);
  };
  const setYear = (stage: YearStage) => {
    const t = tally(stage);
    setFig(stage);
    el.sq.className = `gh-sq is-${stage === "before" ? "empty" : stage === "given" ? "given" : "started"}`;
    el.nStarted.textContent = String(t.started);
    el.nOutlined.textContent = String(t.outlined);
  };
  const setClock = (ms: number) => {
    el.clock.textContent = clockText(Math.min(ms, DESK_CLOCK_STOP));
  };

  /** Draw a picture. quiet: inside a beat's motion (the beat animates the change itself). */
  function apply(p: Pic, quiet = false) {
    cur = p;
    pendingLoop = false;
    setClock(p.clock);
    setField(el.names, p.names);
    setField(el.date, p.date);
    el.copy.classList.remove("is-done");
    writeCard(card, p.names, p.date);
    setYear(p.stage);
    el.row.dataset.state = p.reg;
    el.pin.dataset.state = p.reg;
    el.figN.classList.toggle("is-quiet", p.left === "reg");
    const pinned = p.pin && narrow();
    setOp(el.pin, pinned ? 1 : 0, quiet);
    setOp(el.pinLabel, pinned ? 0 : 1, quiet);
    setOp(el.desk, p.dim, quiet);
    setOp(el.form, p.left === "form" ? 1 : 0, quiet);
    setOp(el.hand, p.left === "hand" ? 1 : 0, quiet);
    setOp(el.reg, p.left === "reg" ? 1 : 0, quiet);
    // The card: its envelope, its face, and where it rests.
    setCard(card, { env: p.env, face: p.face });
    el.cardBox.style.transform = tf(placeFor(p.cardAt));
    el.cardBox.dataset.at = p.cardAt;
    setOp(el.cardBox, 1, quiet);
    setOp(el.deskPool, p.cardAt === "desk" ? 1 : 0, quiet);
    setOp(el.phonePool, p.cardAt === "phone" ? 1 : 0, quiet);
    // The phone.
    el.screen.dataset.screen = p.screen;
    setOp(el.lock, p.screen === "asleep" || p.screen === "woke" ? 1 : 0, quiet);
    el.lock.dataset.awake = p.screen === "asleep" ? "0" : "1";
    setOp(el.notif, p.notif ? 1 : 0, quiet);
    el.notif.style.transform = p.notif ? "none" : "translateY(-24px)";
    el.screen.dataset.notified = p.notif ? "1" : "0";
    setOp(el.page, p.screen === "page" ? 1 : 0, quiet);
    setOp(el.hint, p.acts ? 0 : 1, quiet);
    setOp(el.acts, p.acts ? 1 : 0, quiet);
    setOp(el.sheet, p.screen === "plan" ? 1 : 0, quiet);
    el.sheet.style.clipPath = "";
    setOp(el.plan, p.screen === "plan" ? 1 : 0, quiet);
    setOp(el.frame, p.frame ? 1 : 0, quiet);
    el.frameRect.style.strokeDashoffset = p.frame ? "0" : "1";
    el.dot.style.transform = dotTf(p.dot);
    // The pointer.
    if (p.ptr) pointer.show(ptrAt(p.ptr));
    else pointer.hide();
    drawn = true;
  }

  /** Lay the picture out again after a resize: the card and the pointer follow their places. */
  function relayout() {
    if (!drawn) return;
    el.cardBox.style.transform = tf(placeFor(cur.cardAt));
    el.dot.style.transform = dotTf(cur.dot);
    writeCard(card, cur.names, cur.date);
    if (cur.ptr) pointer.place(ptrAt(cur.ptr));
  }

  /** A colour token, resolved, for an animation's keyframes. */
  const tok = (name: string) => getComputedStyle(root).getPropertyValue(name).trim() || "transparent";

  /** The picture before a pass: drawn at once the first time; after a finished pass, beat 1 plays the hand-back. */
  function prime() {
    if (drawn && cur !== P0) {
      pendingLoop = true;
      return;
    }
    apply(P0);
  }

  return { el, card, tok, narrow, clockDrop, apply, prime, takeLoop: () => { const v = pendingLoop; pendingLoop = false; return v; }, relayout, placeFor, tf, ptrAt, dotTf, setField, setClock, setYear, setFig, box, bridgeLen, get cur() { return cur; }, set cur(p: Pic) { cur = p; } };
}
type Scene = ReturnType<typeof createScene>;

/* ── One beat's motion: animations on the film clock, cleared when they land ── */

type Kit = { ctx: BeatCtx; A: AnimFn; at: (ms: number) => Promise<void>; s: Scene; ptr: Pointer; loop?: boolean };

function curveOf(e?: string) {
  return e === "travel" ? TRAVEL : !e || e === "ease" ? EASE : e;
}

/* ── The section ────────────────────────────────────────────────────── */

export function GiftHandover() {
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const trackRef = useRef<(a: Animation) => Animation>((a) => a);
  const { ref: ptrRef, pointer: ptrCtl } = usePointer({ track: (a) => trackRef.current(a) });
  const ptr = useMemo(() => ({ pointer: ptrCtl }), [ptrCtl]);
  const [head, setHead] = useState("200px");
  const [face, setFace] = useState<Face>("front");
  const liveRef = useRef<HTMLButtonElement>(null);
  const placeLiveRef = useRef<() => void>(() => {});

  // The scene is made before the film mounts (layout effects run before the film's effect).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    sceneRef.current = createScene(root, ptr.pointer);
    if (readMotion().reduced) root.querySelector(".gc")?.classList.add("is-still");
    const ro = new ResizeObserver(() => {
      sceneRef.current?.relayout();
      placeLiveRef.current();
    });
    ro.observe(root);
    document.fonts?.ready.then(() => sceneRef.current?.relayout()).catch(() => {});
    return () => {
      ro.disconnect();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- made once; the pointer controller is stable
  }, []);

  // The phone's sticky waitlist bar keeps off the stage while any of it is on screen (the stricter rule
  // pricing uses too): an IntersectionObserver, so it holds through layout shifts with no scroll.
  useEffect(() => {
    const frame = rootRef.current?.closest(".fs-frame");
    const page = frame?.closest<HTMLElement>(".ss");
    if (!frame || !page || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) page.toggleAttribute("data-gh-quiet", e.isIntersecting);
    });
    io.observe(frame);
    return () => {
      io.disconnect();
      page.removeAttribute("data-gh-quiet");
    };
  }, []);

  // The head block's height goes into the stage's height budget.
  useEffect(() => {
    const h = headRef.current;
    if (!h) return;
    // From the head's top to the stage's top: the head block and the gap under it.
    const ro = new ResizeObserver(() => {
      const fs = h.parentElement?.querySelector(".gh-fs");
      const top = h.getBoundingClientRect().top;
      const gap = fs ? fs.getBoundingClientRect().top - top : h.getBoundingClientRect().height;
      setHead(`${Math.ceil(gap)}px`);
    });
    ro.observe(h);
    return () => ro.disconnect();
  }, []);

  const beats = useMemo<Beat[]>(() => {
    const S = () => sceneRef.current!;
    /** Wrap a beat's motion: its animations are tracked, then cleared once they have landed. */
    const run =
      (i: number, body: (k: Kit) => Promise<void>) =>
      async (ctx: BeatCtx): Promise<void> => {
        // A beat plays from the previous beat's finished picture, and lands exactly on its own.
        const loop = i === 0 && S().takeLoop();
        S().cur = i === 0 ? P0 : PICS[i - 1];
        const list: Animation[] = [];
        const track = (a: Animation) => {
          list.push(a);
          return ctx.track(a);
        };
        trackRef.current = track;
        const A: AnimFn = (e, kf, o) => {
          if (!e) return null;
          return track(e.animate(kf, { duration: o.d, delay: o.delay ?? 0, easing: curveOf(o.e), fill: o.fill ?? "both" }));
        };
        const at = (ms: number) => new Promise<void>((r) => ctx.at(ms, r));
        await body({ ctx, A, at, s: S(), ptr: ptr.pointer, loop });
        await Promise.allSettled(list.map((a) => a.finished));
        if (ctx.cancelled) return;
        for (const a of list) a.cancel();
        ptr.pointer.place(ptr.pointer.pos);
        S().apply(PICS[i], true);
      };
    const settle = (i: number) => () => S().apply(PICS[i]);
    const press = async (k: Kit, from = 0) => {
      await k.at(from);
      k.ptr.press();
      await k.at(from + 80);
      k.ptr.release();
    };
    /** A control gives under a press. */
    const give = (k: Kit, e: Element, at: number) => {
      k.A(e, [{ transform: "scale(1)" }, { transform: "scale(0.97)" }], { d: 80, delay: at, fill: "none" });
      k.A(e, [{ transform: "scale(0.97)" }, { transform: "scale(1)" }], { d: 140, delay: at + 80, fill: "none" });
    };
    const clockRun = (k: Kit, i: number, ms: number) => {
      const base = startOf(i) + leadOf(SCRIPT[i].lead);
      k.ctx.clock(ms, (_p, t) => k.s.setClock(base + t));
    };
    const show = (k: Kit, e: Element, at: number, d = 240, y = 0) =>
      k.A(e, [{ opacity: 0, transform: y ? `translateY(${y}px)` : "none" }, { opacity: 1, transform: "none" }], { d, delay: at, fill: "backwards" });
    const hide = (k: Kit, e: Element, at: number, d = 180) => k.A(e, [{ opacity: 1 }, { opacity: 0 }], { d, delay: at, e: CURVE.in, fill: "backwards" });
    const dim = (k: Kit, from: number, to: number, at: number, d: number) => k.A(k.s.el.desk, [{ opacity: from }, { opacity: to }], { d, delay: at, fill: "backwards" });

    const scripts: Array<(k: Kit) => Promise<void>> = [
      // 1. At the desk: the clock starts; the pointer comes to the first field. After a finished pass the old
      //    picture holds 300ms, the whole stage fades out (480), 200ms of ground, and the desk comes in (420)
      //    with the card rising 12px.
      async (k) => {
        const { s, A } = k;
        let t = 0;
        if (k.loop) {
          k.ptr.hide();
          A(s.el.art, [{ opacity: 1 }, { opacity: 0 }], { d: 480, delay: 300, e: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
          A(s.el.cardBox, [{ opacity: 1 }, { opacity: 0 }], { d: 480, delay: 300, e: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
          await k.at(780);
          s.apply(P0, true);
          A(s.el.art, [{ opacity: 0 }, { opacity: 0, offset: 200 / 620 }, { opacity: 1 }], { d: 620, e: "linear", fill: "backwards" });
          A(s.el.cardBox, [{ opacity: 0 }, { opacity: 0, offset: 200 / 620 }, { opacity: 1 }], { d: 620, e: "linear", fill: "backwards" });
          A(s.card.inner, [{ transform: "translateY(12px)" }, { transform: "translateY(12px)", offset: 200 / 620 }, { transform: "none" }], { d: 620, e: "cubic-bezier(0, 0, 0.2, 1)", fill: "backwards" });
          t = 780 + 620;
        }
        clockRun(k, 0, 2200);
        await k.at(Math.max(700, t));
        const f = k.s.box(k.s.el.form);
        k.ptr.show({ x: f.x + f.w * 0.62, y: f.y + f.h + 40 });
        await k.at(Math.max(940, t + 120));
        k.ptr.moveTo(k.s.ptrAt("names"), { ms: t ? 520 : undefined });
        k.s.cur = { ...k.s.cur, ptr: "names" };
      },
      // 2. Their names and their date: typed at 55ms a character; the card takes them.
      async (k) => {
        const { s } = k;
        clockRun(k, 1, 2340);
        const p = { ...s.cur };
        void press(k, 0);
        await k.at(80);
        s.setField(s.el.names, "", true);
        const type = async (field: HTMLElement, text: string, t0: number, key: "names" | "date") => {
          for (let c = 1; c <= text.length; c++) {
            await k.at(t0 + (c - 1) * 55);
            const v = text.slice(0, c);
            s.setField(field, v, true);
            p[key] = v;
            writeCard(s.card, p.names, p.date);
          }
        };
        await type(s.el.names, NAMES, 220, "names");
        const tDate = 220 + NAMES.length * 55 + 40;
        await k.at(tDate);
        k.ptr.moveTo(s.ptrAt("date"), { ms: 450 });
        await press(k, tDate + 460);
        s.setField(s.el.names, NAMES, false);
        s.setField(s.el.date, "", true);
        const t0 = tDate + 600;
        // The pointer starts for the button while the date is still being typed.
        void (async () => {
          await k.at(t0 + 330);
          k.ptr.moveTo(s.ptrAt("make"), { ms: 520 });
        })();
        await type(s.el.date, DATE, t0, "date");
        await k.at(t0 + DATE.length * 55 + 60);
        s.setField(s.el.date, DATE, false);
        await k.at(t0 + 330 + 520);
      },
      // 3. Sealed in their names: the seal first, the count and the square after.
      async (k) => {
        const { s, A } = k;
        clockRun(k, 2, 2200);
        void press(k, 0);
        give(k, s.el.make, 0);
        await k.at(80);
        const hit = 80 + sealIt(s.card, (e, kf, o) => A(e, kf, { ...o, delay: (o.delay ?? 0) }));
        // During the seal the card grows a little and everything else on the left dims to 40%.
        A(s.card.inner, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { d: 360, delay: 0 });
        A(s.card.inner, [{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { d: 360, delay: hit - 80 + 140, fill: "forwards" });
        A(s.el.desk, [{ opacity: 1 }, { opacity: 0.4 }], { d: 220, fill: "forwards" });
        A(s.el.desk, [{ opacity: 0.4 }, { opacity: 1 }], { d: 360, delay: hit - 80 + 140, fill: "forwards" });
        const roll = hit + 140 + 300;
        // Then the count rolls, 57 to 56: only the changed digit, a full line under its mask.
        await k.at(roll);
        s.setFig("given");
        A(s.el.fig.querySelector('[data-roll="old"]'), [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { d: 220, e: "travel", fill: "backwards" });
        A(s.el.fig.querySelector('[data-roll="new"]'), [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { d: 220, e: "travel", fill: "backwards" });
        // Then one square takes its outline, with a 600ms indigo ring.
        await k.at(roll + 220);
        s.setYear("given");
        A(s.el.sq, [{ opacity: 0, transform: "scale(0.7)" }, { opacity: 1, transform: "scale(1)" }], { d: 220, fill: "backwards" });
        const ind = s.tok("--gh-ind");
        const r = { borderColor: ind, borderWidth: "1.5px" };
        A(s.el.ring, [{ ...r, opacity: 0, transform: "scale(1.5)" }, { ...r, opacity: 1, transform: "scale(1)", offset: 0.35 }, { ...r, opacity: 1, transform: "scale(1)", offset: 0.7 }, { ...r, opacity: 0, transform: "scale(1)" }], { d: 600, fill: "none" });
      },
      // 4. Text the link, read out the code, or let them scan it: the form gives way to three tiles; Copied.
      async (k) => {
        const { s, A } = k;
        const lead = leadOf(SCRIPT[3].lead);
        const stopAt = DESK_CLOCK_STOP - startOf(3) - lead;
        clockRun(k, 3, stopAt);
        hide(k, s.el.form, 0);
        s.apply({ ...s.cur, left: "hand", ptr: s.cur.ptr }, true);
        A(s.el.hand, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: 180, fill: "backwards" });
        s.el.hand.querySelectorAll("[data-tile], .gh-k").forEach((t, i) => show(k, t, 180 + i * 40, 240, 6));
        await k.at(140);
        k.ptr.moveTo(s.ptrAt("copy"), { ms: 500 });
        await press(k, 660);
        give(k, s.el.copy, 660);
        await k.at(740);
        s.el.copy.classList.add("is-done");
        await k.at(740 + 900);
        s.el.copy.classList.remove("is-done");
        await k.at(stopAt);
      },
      // 5. Ten seconds at the desk. Then it is theirs: the card crosses the hand-over line to the phone. On a
      //    phone the crossing is a straight drop down the line, with the desk dimmed to 30% first.
      async (k) => {
        const { s, A } = k;
        const from = s.placeFor("desk");
        const to = s.placeFor("phone");
        const narrow = s.box(s.el.art).w < 640;
        const pre = narrow ? 200 : 0;
        const D = narrow ? 720 : 640;
        k.ptr.hide();
        if (narrow) {
          A(s.el.desk, [{ opacity: 1 }, { opacity: 0.3 }], { d: 200, fill: "forwards" });
          A(s.el.desk, [{ opacity: 0.3 }, { opacity: 0.55 }], { d: 360, delay: pre + D, fill: "forwards" });
        } else dim(k, 1, 0.55, 0, 360);
        s.apply({ ...s.cur, dim: 0.55, cardAt: "phone", dot: 1, ptr: null }, true);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.hypot(dx, dy) || 1;
        const bow = narrow ? 0 : Math.min(56, len * 0.12);
        const lean = narrow ? 0 : 2 * Math.sign(dx || 1);
        const ease = narrow ? bezier(0.3, 0, 0.1, 1) : GROW_AT;
        // Across the stage: a slight arc up and a 2 degree lean into the move, upright by 85%, on --m-grow.
        sampled(
          A,
          s.el.cardBox,
          D,
          pre,
          (t) => {
            const g = ease(t);
            const arc = 4 * g * (1 - g);
            const p = { x: from.x + dx * g, y: from.y + dy * g - bow * arc, s: from.s + (to.s - from.s) * g };
            const r = t < 0.3 ? lean * (t / 0.3) : t < 0.85 ? lean * (1 - (t - 0.3) / 0.55) : 0;
            return { transform: s.tf(p, r) };
          },
          "backwards",
        );
        A(s.el.deskPool, [{ opacity: 1 }, { opacity: 0 }], { d: 360, delay: pre, e: CURVE.in, fill: "backwards" });
        A(s.el.phonePool, [{ opacity: 0 }, { opacity: 1 }], { d: 360, delay: pre + D - 200, fill: "backwards" });
        A(s.el.dot, [{ transform: s.dotTf(0) }, { transform: s.dotTf(1) }], { d: D, delay: pre, e: narrow ? "cubic-bezier(0.3, 0, 0.1, 1)" : CURVE.grow, fill: "backwards" });
        // It sets down on the phone.
        A(s.card.inner, [{ transform: "scale(1)" }, { transform: "scale(1.02)", offset: 0.4 }, { transform: "scale(0.995)", offset: 0.75 }, { transform: "scale(1)" }], { d: 260, delay: pre + D, fill: "none" });
        // The phone wakes 300ms into the crossing (400ms), so the card lands on a lit screen.
        s.apply({ ...s.cur, screen: "woke", notif: true }, true);
        A(s.el.lockGlow, [{ opacity: 0.45 }, { opacity: 1 }], { d: 400, delay: pre + 300, e: "cubic-bezier(0, 0, 0.2, 1)", fill: "backwards" });
        // As it arrives the notification drops (280) and the clock steps down 40px and fades to half, so nothing overlaps.
        const land = pre + D - 80;
        A(s.el.notif, [{ opacity: 0, transform: "translateY(-24px)" }, { opacity: 1, transform: "none" }], { d: 280, delay: land, e: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
        A(s.el.lockClock, [{ opacity: 1, transform: "none" }, { opacity: 0.5, transform: s.clockDrop() }], { d: 280, delay: land, e: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
      },
      // 6. It arrives sealed, and waits for them: the notification is tapped; their page opens round the card.
      async (k) => {
        const { s, A } = k;
        const n = s.ptrAt("notif");
        const b = s.box(s.el.screen);
        k.ptr.place({ x: b.x + b.w + 24, y: n.y + 80 });
        k.ptr.show({ x: b.x + b.w + 24, y: n.y + 80 });
        k.ptr.moveTo(n, { ms: 500 });
        await press(k, 520);
        await k.at(600);
        s.apply({ ...s.cur, screen: "page", notif: false }, true);
        A(s.el.notif, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-16px)" }], { d: 180, e: CURVE.in, fill: "backwards" });
        hide(k, s.el.lock, 0);
        A(s.el.page, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: 180, fill: "backwards" });
        show(k, s.el.page.querySelector(".gh-page-head")!, 180, 240, 6);
        await k.at(1180);
        k.ptr.moveTo(s.ptrAt("seal"), { ms: 480 });
        s.cur = { ...s.cur, ptr: "seal" };
        await k.at(1700);
      },
      // 7. They open it: the seal lifts and the card comes out of the envelope (the ported motion).
      async (k) => {
        const { s, A } = k;
        await press(k, 0);
        hide(k, s.el.hint, 0, 140);
        s.apply({ ...s.cur, env: "out", acts: true }, true);
        openIt(s.card, (e, kf, o) => A(e, kf, { ...o, delay: (o.delay ?? 0) }));
        A(s.el.acts, [{ opacity: 0 }, { opacity: 1 }], { d: 220, delay: OPEN.TURNCTL, fill: "backwards" });
        await k.at(1700);
        k.ptr.moveTo(s.ptrAt("turn"), { ms: 450 });
        s.cur = { ...s.cur, ptr: "turn" };
        await k.at(OPEN.END + 80);
      },
      // 8. Their card, with a cover of their own: it turns in 3D, holds 1400ms, and turns back over 300ms.
      async (k) => {
        const { s, A } = k;
        s.apply({ ...s.cur, pin: true }, true);
        if (s.narrow()) {
          show(k, s.el.pin, 0, 240, 6);
          hide(k, s.el.pinLabel, 0);
        }
        await press(k, 0);
        give(k, s.el.turnBtn, 0);
        const small = (s.placeFor("phone").s || 1) < 0.7;
        const a = turnCard(s.card, A, "back", 900, small);
        await Promise.allSettled(a.map((x) => x.finished));
        if (k.ctx.cancelled) return;
        s.card.ob.classList.remove("is-turning");
        await k.at(80 + 900 + 400);
        k.ptr.moveTo(s.ptrAt("start"), { ms: 500 });
        s.cur = { ...s.cur, ptr: "start" };
        await k.at(80 + 900 + 1200);
        // Back to the front over 600ms on a plain ease, not a whip.
        const b = turnCard(s.card, A, "front", 600, small, bezier(0.4, 0, 0.2, 1));
        await Promise.allSettled(b.map((x) => x.finished));
        if (!k.ctx.cancelled) s.card.ob.classList.remove("is-turning");
      },
      // 9. Inside, their plan is already theirs: the plan screen opens out of the card's rect (560ms) while the
      //    card itself shrinks down into its place in the plan, "Your card" (60ms later). One object, no jump.
      async (k) => {
        const { s, A } = k;
        await press(k, 0);
        give(k, s.el.startBtn, 0);
        await k.at(80);
        const sc = s.box(s.el.screen);
        const p = s.placeFor("phone");
        const m = s.placeFor("mini");
        const cx = p.x + ((CARD.ew - CARD.cw) / 2) * p.s;
        const cy = p.y + ((CARD.eh - CARD.ch) / 2) * p.s;
        const cw = CARD.cw * p.s;
        const chh = CARD.ch * p.s;
        const ins = (g: number) => {
          const k1 = 1 - g;
          const top = (cy - sc.y) * k1;
          const left = (cx - sc.x) * k1;
          const right = (sc.x + sc.w - (cx + cw)) * k1;
          const bottom = (sc.y + sc.h - (cy + chh)) * k1;
          return `inset(${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px round ${(8 * p.s * k1).toFixed(2)}px)`;
        };
        const R = 560;
        s.apply({ ...s.cur, screen: "plan", cardAt: "mini", ptr: null }, true);
        k.ptr.hide();
        // The plan screen: from the card's rect to the whole screen, its words fading in over the first 200ms.
        for (const e of [s.el.sheet, s.el.plan]) sampled(A, e, R, 0, (t) => ({ clipPath: ins(GROW_AT(t)) }), "backwards");
        A(s.el.planIn, [{ opacity: 0 }, { opacity: 1 }], { d: 200, fill: "backwards" });
        A(s.el.page, [{ opacity: 1 }, { opacity: 0 }], { d: 200, e: CURVE.in, fill: "backwards" });
        A(s.el.phonePool, [{ opacity: 1 }, { opacity: 0 }], { d: 200, fill: "backwards" });
        const onDark = s.tok("--gh-on-dark");
        A(s.el.status, [{ color: onDark }, { color: onDark, offset: 0.4 }, { color: s.tok("--gh-ink") }], { d: R, fill: "backwards" });
        // The card: FLIP from where it sits to its slot in the plan, 60ms after the screen starts.
        A(s.el.cardBox, [{ transform: s.tf(p) }, { transform: s.tf(m) }], { d: R, delay: 60, e: "cubic-bezier(0.3, 0, 0, 1)", fill: "backwards" });
        await k.at(R + 60);
      },
      // 10. And at the venue, the register shows they have started: beat 5 mirrored. The dot runs back from the
      //     phone to the desk (520); the desk brightens as it leaves (360); the row flips as it arrives; the
      //     square fills 120ms later.
      async (k) => {
        const { s, A } = k;
        const RUN = 520;
        A(s.el.dot, [{ transform: s.dotTf(1) }, { transform: s.dotTf(0) }], { d: RUN, e: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "backwards" });
        dim(k, 0.55, 1, 0, 360);
        hide(k, s.el.hand, 0);
        s.apply({ ...s.cur, dim: 1, left: "reg", dot: 0 }, true);
        A(s.el.reg, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: 160, fill: "backwards" });
        s.el.reg.querySelectorAll(".gh-k, .gh-row").forEach((t, i) => show(k, t, 160 + i * 30, 240, 6));
        // The count steps back so the register leads.
        A(s.el.figN, [{ transform: "scale(1)" }, { transform: "scale(0.72)" }], { d: 360, fill: "backwards" });
        await k.at(RUN);
        // The row flips: an indigo rule, Started · today, and a 400ms indigo wash.
        for (const row of [s.el.row, s.el.pin]) row.dataset.state = "started";
        const flip = (row: Element) => {
          A(row.querySelector('[data-s="not"]'), [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { d: 160, e: CURVE.in, fill: "backwards" });
          A(row.querySelector('[data-s="started"]'), [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 220, delay: 80, fill: "backwards" });
          A(row, [{ backgroundColor: s.tok("--gh-wash") }, { backgroundColor: "transparent" }], { d: 400, fill: "none" });
        };
        flip(s.el.row);
        flip(s.el.pin);
        // 120ms later their square fills: indigo, a ring at a 4px offset for 1200ms, then white.
        await k.at(RUN + 120);
        s.setYear("started");
        A(s.el.sq, [{ transform: "scale(0.6)", easing: CURVE.ease }, { transform: "scale(1.08)", offset: 0.55, easing: CURVE.ease }, { transform: "scale(1)" }], { d: 520, e: "linear", fill: "backwards" });
        const ind = s.tok("--gh-ind");
        const on = s.tok("--gh-sq-on");
        A(s.el.sq, [{ backgroundColor: ind, borderColor: ind }, { backgroundColor: ind, borderColor: ind, offset: 1200 / 1560 }, { backgroundColor: on, borderColor: on }], { d: 1560, e: "linear", fill: "backwards" });
        A(s.el.ring, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.77 }, { opacity: 0 }], { d: 1560, e: "linear", fill: "none" });
      },
      // 11. The venue sees that they started, never what they plan: a hairline round their screen, and a lock.
      async (k) => {
        const { s, A } = k;
        s.apply({ ...s.cur, frame: true }, true);
        A(s.el.frameRect, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 560, fill: "backwards" });
        A(s.el.lockG, [{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "none" }], { d: 220, delay: 420, fill: "backwards" });
      },
    ];

    return SCRIPT.map((b, i) => ({
      ...b,
      run: run(i, scripts[i]),
      settle: settle(i),
    }));
  }, [ptr.pointer]);

  const film = useFilm({
    name: "gift",
    label: "the gift film",
    beats,
    chapters: CHAPTERS,
    prime: () => sceneRef.current?.prime(),
    onYield: () => ptr.pointer.yield(),
  });

  // Once the film has ended (or rests with Play), the card on the plan screen is the visitor's to turn.
  const st = film.snapshot.state;
  const live = st === "ended" || (st === "waiting" && !film.snapshot.autoplay);
  const placeLive = useCallback(() => {
    const s = sceneRef.current;
    const b = liveRef.current;
    if (!s || !b) return;
    const r = s.box(s.el.miniTurn);
    b.style.left = `${r.x}px`;
    b.style.top = `${r.y}px`;
    b.style.width = `${r.w}px`;
    b.style.height = `${r.h}px`;
  }, []);
  useEffect(() => {
    placeLiveRef.current = placeLive;
    if (live) placeLive();
  }, [live, placeLive]);
  // A new pass draws the card's front again: the visitor's turn starts from the front each time it is live.
  const [wasLive, setWasLive] = useState(live);
  if (wasLive !== live) {
    setWasLive(live);
    if (!live) setFace("front");
  }

  const turnLive = () => {
    const s = sceneRef.current;
    if (!s) return;
    const to: Face = face === "front" ? "back" : "front";
    const slow = readMotion().slow || 1;
    const A: AnimFn = (e, kf, o) => (e ? e.animate(kf, { duration: o.d * slow, delay: (o.delay ?? 0) * slow, easing: curveOf(o.e), fill: o.fill ?? "both" }) : null);
    s.card.ob.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const list = readMotion().reduced ? turnCardReduced(s.card, A, to) : turnCard(s.card, A, to, 900, true);
    Promise.allSettled(list.map((a) => a.finished)).then(() => list.forEach((a) => a.cancel()));
    s.cur = { ...s.cur, face: to };
    setFace(to);
  };

  return (
    <section className="gv gh-sec" id="venues" aria-labelledby="venue-title" style={{ "--gh-stage-head": head } as CSSProperties}>
      <div className="m-stage dk g-ink">
        <div className="dk-fit">
          <div className="dk-canvas">
            <div className="gh-head" ref={headRef}>
              <p className="d-kicker d-label">For venues</p>
              <h2 className="d-head d-headline gv-head" id="venue-title">
                Give every couple a private place to plan their wedding.
              </h2>
              <p className="gh-lede d-lead">It takes ten seconds at the desk. They open it at home. You see that they started, and nothing they plan.</p>
            </div>
            <p className="sr" id="gh-says">
              {DESCRIPTION}
            </p>
            <FilmStage film={film} interactive={live} className="gh-fs" frameClassName="gh-frame">
              <div className="gh" ref={rootRef} style={{ "--gh-x": 0 } as CSSProperties}>
                <div className="gh-art" aria-hidden="true">
                  <p className="gh-n gh-n-a">
                    <span>01</span> At the venue
                  </p>
                  <p className="gh-n gh-n-b">
                    <span>02</span> With the couple
                  </p>
                  <div className="gh-pin" data-state="not">
                    <b>{NAMES}</b>
                    <span className="gh-flip">
                      <span data-s="not">Not started</span>
                      <span data-s="started">Started · today</span>
                    </span>
                  </div>
                  <div className="gh-l">
                    <GiftDesk />
                  </div>
                  <div className="gh-line">
                    <i className="gh-rule" />
                    <i className="gh-bridge">
                      <i className="gh-dot" />
                    </i>
                  </div>
                  <div className="gh-r">
                    <GiftPhone />
                  </div>
                  <div className="gh-cards">
                    <GiftCard />
                  </div>
                </div>
                <button
                  ref={liveRef}
                  type="button"
                  className="gh-live"
                  data-film-live=""
                  aria-pressed={face === "back"}
                  aria-label={face === "back" ? "Turn Orla and Conor's card back to the front" : "Turn Orla and Conor's card over to its cover"}
                  tabIndex={live ? 0 : -1}
                  hidden={!live}
                  onClick={turnLive}
                >
                  <span>{face === "back" ? "Turn it back" : "Turn it over"}</span>
                </button>
                <FilmPointer ref={ptrRef} />
              </div>
            </FilmStage>
            <div className="gv-ask">
              <a href="mailto:hello@signalstudio.ie?subject=Venues" className="gv-ask-btn">
                Ask us a question
              </a>
              <p className="d-small gv-ask-s">A person at Signal Studio replies.</p>
            </div>
            <p className="d-foot d-small">Glenmara House and Orla &amp; Conor are the product’s own sample, not customers.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
