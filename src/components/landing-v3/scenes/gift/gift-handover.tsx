"use client";
/**
 * For venues: the gift. One stage, two acts, one envelope at a time. Hand-placed, not from the canvas port.
 * Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md.
 *
 * Act one fills the stage: The Orchard's desk (gift-desk.tsx). The coordinator types Mara & Finn's names
 * and date, the card takes them, the plan is sealed and "Send invite" sends it: the envelope scales down
 * into the receipt, so the venue chapter ends on a whole picture. The hand-over opens
 * the couple's chapter: the desk slides away and the couple's phone comes in (gift-phone.tsx).
 * Act two, on the phone: a notification, an email made like wedding stationery (gift-email.tsx), the seal
 * lifted, and the card's paper grown into their welcome screen (gift-welcome.tsx). Last, the venue's
 * register card (gift-register.tsx) slides in beside the phone and shows that they started.
 *
 * The film is the shared kit's (../../film): nine beats in two chapters, about 27 seconds, played once and
 * then ending on the register's picture, which is also the rest picture. Every beat has a run (its motion, every animation on the film
 * clock through ctx.track, so pause holds it and ?slow stretches it) and a settle (its finished picture, at
 * once). A picture is one Pic; apply() draws it. A change of picture outside a beat's own motion (a seek, a
 * replay, a return) cross-fades over 420ms, never a hard cut; a new pass fades the stage out and the desk in.
 *
 * Everything is placed in the scene's own pixels: the stage canvas's (1440 x 810) on a desktop, the frame's
 * from 1080px down. Inside the phone, the card is placed in screen points (393 x 852).
 *
 * For the visitor: a click on the stage pauses (kit), the two chapter buttons seek, and once the film has
 * ended "See Mara & Finn's card", under the film bar, brings the couple's card up over their welcome screen
 * and turns it. It sits outside the phone: it is the visitor's control, not the couple's.
 */
import { updateText } from "../../motion/update-text";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CURVE, FilmCanvas, FilmPointer, FilmStage, boxIn, useFilm, usePointer, type Beat, type BeatCtx, type Pointer, type Pt } from "../../film";
import { readMotion } from "../../motion/scene";
import { CARD, EASE, TRAVEL, cardParts, openIt, sampled, sealIt, setCard, turnCard, turnCardReduced, writeCard, writeDate, bezier, OPEN, type AnimFn, type CardParts, type Face } from "./gift-card";
import { GiftDesk } from "./gift-desk";
import { GiftPhone } from "./gift-phone";
import { GiftRegister } from "./gift-register";
import { COUNTDOWN, COUPLE_EMAIL, DATE, NAMES, SUBJECT, VENUE, WEDDING_LONG, clockText, startedLine, tally, typeTimes, type YearStage } from "./gift-data";
import shellArt from "./light/shell.webp";
import cameraArt from "./light/camera-cap.webp";
import torchArt from "./light/torch-cap.webp";
import noticeArt from "./light/notice-cap.webp";
import openArt from "./light/open-cap.webp";
import mailArt from "./light/mail.webp";
import "./gift-handover.css";

/* ── The film's words: exact copy from the plan ─────────────────────── */

export const CHAPTERS = [
  { key: "venue", label: "At the venue" },
  { key: "couple", label: "With the couple" },
];

export const SCRIPT = [
  { id: "desk", chapter: "venue", caption: "At the desk, the day they book.", hold: 2200, lead: "none" },
  { id: "names", chapter: "venue", caption: "Their names and their date.", hold: 2200, lead: "type" },
  { id: "seal", chapter: "venue", caption: "Sealed in their names.", hold: 2200, lead: "press" },
  { id: "send", chapter: "venue", caption: "One tap sends it to them.", hold: 3200, lead: "press" },
  { id: "arrive", chapter: "couple", caption: "That evening, it arrives.", hold: 2400, lead: "none" },
  { id: "email", chapter: "couple", caption: "It opens like an invitation.", hold: 3000, lead: "press" },
  { id: "open", chapter: "couple", caption: "Sealed, until they open it.", hold: 3000, lead: "press" },
  { id: "welcome", chapter: "couple", caption: "A place of their own.", hold: 3400, lead: 360 },
  { id: "register", chapter: "couple", caption: "The Orchard sees that they started. Nothing more.", hold: 3750, lead: "press" },
] as const satisfies ReadonlyArray<Pick<Beat, "id" | "chapter" | "caption" | "hold" | "lead">>;

/** The whole film in words, for the hidden description: both acts and the register. */
export const DESCRIPTION =
  `A film of the gift, in two acts. At the venue: at ${VENUE}'s desk on the day they book, the coordinator types the couple's names, ${NAMES}, and their wedding date, ${DATE}, and the blank card beside the form takes them as they are typed. ` +
  `She presses Make their plan: the card slides into its envelope and an indigo seal presses it shut, and the year's count goes from 57 plans left of 80 to 56. Then she presses Send invite, to ${COUPLE_EMAIL}, and the sealed envelope shrinks into a receipt: sent to them. It took about ten seconds. ` +
  `With the couple: that evening, on their phone's lock screen, a notification from Signal Studio arrives: Congratulations, ${NAMES}. ${VENUE}, your venue, has gifted you this wedding planning space. The email, from ${VENUE} via Signal Studio, is headed ${SUBJECT}. It opens like wedding stationery, an envelope addressed to them. They press Open your plan, lift the seal, and the card comes out. ` +
  `Its paper becomes their welcome screen: their names, ${WEDDING_LONG}, ${COUNTDOWN} days to go, and two first steps, Set your budget and Start your timeline. ` +
  `When they start, ${VENUE}'s register changes from Not started to Started, just now: ${startedLine("started")}. The venue sees that they started, never what they plan.`;

const leadOf = (l: Beat["lead"]) => (typeof l === "number" ? l : l === "type" ? 360 : l === "none" ? 0 : 520);
const startOf = (i: number) => SCRIPT.slice(0, i).reduce((n, b) => n + b.hold, 0);
/** When the send beat's press lands: the desk clock stops there, at about 0:10. */
const SEND_PRESS = 400;
const CLOCK_STOP = startOf(3) + leadOf(SCRIPT[3].lead) + SEND_PRESS;

/* ── The picture ─────────────────────────────────────────────────────── */

type Act = "desk" | "phone";
type Screen = "lock" | "mail" | "open" | "welcome";
type PCard = "mail" | "centre" | "gone";
type Ptr = null | "names" | "date" | "btn";
type Pic = {
  act: Act;
  clock: number;
  names: string;
  date: string;
  form: "fields" | "to";
  btn: "make" | "send" | "sent";
  /** The desk's envelope: still in its slot, or flown (and the receipt in its place). */
  dcard: boolean;
  denv: "off" | "sealed";
  stage: YearStage;
  screen: Screen;
  notif: boolean;
  pcard: PCard;
  penv: "sealed" | "out";
  /** The register card: off in act one, waiting at 60% through act two, then started at full strength. */
  reg: "off" | "wait" | "started";
  ptr: Ptr;
};

const P0: Pic = {
  act: "desk",
  clock: 0,
  names: "",
  date: "",
  form: "fields",
  btn: "make",
  dcard: true,
  denv: "off",
  stage: "before",
  screen: "lock",
  notif: false,
  pcard: "mail",
  penv: "sealed",
  reg: "off",
  ptr: null,
};

/** The finished picture of each beat, in order. */
export const PICS: Pic[] = (() => {
  const steps: Array<Partial<Pic>> = [
    { clock: startOf(1), names: NAMES, ptr: "date" },
    { clock: startOf(2), date: DATE, ptr: "btn" },
    { clock: startOf(3), denv: "sealed", stage: "given", ptr: "btn" },
    // The venue chapter's last picture: the desk whole, Invite sent, the receipt where the envelope was.
    { clock: CLOCK_STOP, form: "to", btn: "sent", dcard: false, ptr: null },
    { act: "phone", notif: true, reg: "wait" },
    { screen: "mail", notif: false },
    { screen: "open", pcard: "centre", penv: "out" },
    { screen: "welcome", pcard: "gone" },
    { reg: "started" },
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
const EASE_AT = bezier(0.23, 1, 0.32, 1);
/** The phone's screen, in points. */
const SCR = { w: 393, h: 852, top: 54, foot: 34 } as const;

type Place = { x: number; y: number; s: number };

function createScene(root: HTMLElement, pointer: Pointer) {
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const el = {
    desk: q(".gi-desk"),
    clock: q("[data-clock]"),
    form: q("[data-form]"),
    fields: q("[data-fields]"),
    to: q("[data-to]"),
    names: q('[data-field="names"]'),
    date: q('[data-field="date"]'),
    btn: q("[data-btn]"),
    tick: q(".gi-tick path"),
    slot: q('[data-slot="desk"]'),
    pool: q(".gi-pool"),
    rcpt: q("[data-rcpt]"),
    rcptEnv: q("[data-rcpt-env]"),
    rcptT: q("[data-rcpt-t]"),
    rcptS: q("[data-rcpt-s]"),
    rcptTick: q(".gi-rcpt-tick path"),
    dbox: q(".gi-dcard"),
    fig: q("[data-fig]"),
    sq: q('[data-sq="plan"]'),
    ring: q('[data-sq="plan"] .gi-ring'),
    nStarted: q('[data-n="started"]'),
    nOutlined: q('[data-n="outlined"]'),
    phone: q("[data-phone]"),
    scr: q(".gi-scr"),
    lock: q('[data-layer="lock"]'),
    notif: q("[data-notif]"),
    ground: q('[data-layer="ground"]'),
    mail: q('[data-layer="mail"]'),
    mailSlot: q('[data-slot="mail"]'),
    openBtn: q('[data-btn="open"]'),
    pcard: q('[data-layer="pcard"]'),
    pbox: q('[data-layer="pcard"] .gc'),
    sheet: q('[data-layer="sheet"]'),
    wel: q('[data-layer="welcome"]'),
    parts: Array.from(root.querySelectorAll<HTMLElement>('[data-layer="welcome"] [data-part]')),
    arc: q("[data-ring]"),
    dot: q("[data-ring-dot]"),
    day: q("[data-ring-day]"),
    count: q("[data-count]"),
    budget: q('[data-step="budget"]'),
    scrim: q('[data-layer="scrim"]'),
    status: q("[data-status]"),
    reg: q("[data-reg]"),
    regSq: q("[data-reg-sq]"),
    line: q("[data-reg-line]"),
    touch: q(".gi-touch"),
  };
  const dcard: CardParts = cardParts(el.dbox);
  const pcard: CardParts = cardParts(el.pbox);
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
      // Out over 180ms, in over 240ms after it.
      const out = to < from;
      e.animate([{ opacity: from }, { opacity: to }], { duration: (out ? 180 : 240) * slow, delay: out ? 0 : 180 * slow, easing: out ? CURVE.in : CURVE.ease, fill: "backwards" });
    });
  };

  /* Where things are, in the scene's own pixels (the canvas's on a desktop): the kit's boxIn. */
  const box = (e: Element) => boxIn(e, root);
  /** In the phone's screen points. */
  const kScr = () => el.scr.getBoundingClientRect().width / SCR.w || 1;
  const pt = (e: Element) => {
    const s = kScr();
    const o = el.scr.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    return { x: (r.left - o.left) / s, y: (r.top - o.top) / s, w: r.width / s, h: r.height / s };
  };
  const tf = (p: Place, r = 0, lift = 1) => {
    const s = p.s * lift;
    const dx = (CARD.ew * (p.s - s)) / 2;
    const dy = (CARD.eh * (p.s - s)) / 2;
    if (!r) return `translate(${(p.x + dx).toFixed(2)}px, ${(p.y + dy).toFixed(2)}px) scale(${s.toFixed(4)})`;
    const hw = (CARD.ew * p.s) / 2;
    const hh = (CARD.eh * p.s) / 2;
    return `translate(${(p.x + hw).toFixed(2)}px, ${(p.y + hh).toFixed(2)}px) rotate(${r.toFixed(3)}deg) translate(${(-hw).toFixed(2)}px, ${(-hh).toFixed(2)}px) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`;
  };
  /** The desk's envelope in its slot (in the slot's own pixels): 1.35 of its size on the stage. */
  const deskPlace = (): Place => {
    const w = el.slot.offsetWidth;
    const h = el.slot.offsetHeight;
    const s = Math.max(0.05, Math.min(w / CARD.ew, h / CARD.eh));
    return { x: (w - CARD.ew * s) / 2, y: (h - CARD.eh * s) / 2, s };
  };
  /**
   * The receipt's envelope: the desk's own, small, in the receipt's envelope box (eval run 2: one envelope, which
   * travels into the receipt instead of flying off while a second one fades in). In the slot's pixels, as deskPlace.
   */
  const rcptPlace = (): Place => {
    const e = el.rcptEnv;
    const w = e.offsetWidth;
    const h = e.offsetHeight;
    const s = Math.max(0.02, Math.min(w / CARD.ew, h / CARD.eh));
    const bx = e.offsetLeft + el.rcpt.offsetLeft;
    const by = e.offsetTop + el.rcpt.offsetTop;
    return { x: bx + (w - CARD.ew * s) / 2, y: by + (h - CARD.eh * s) / 2, s };
  };
  /** The couple's envelope: in the email's slot, or in the middle of the screen, 300pt wide, with room above for the flap. */
  const phonePlace = (at: PCard): Place => {
    if (at === "mail") {
      // The middle of the email's envelope, as tall as it: where the couple's own envelope comes up from.
      const b = pt(el.mailSlot);
      const s = b.h / CARD.eh;
      return { x: b.x + (b.w - CARD.ew * s) / 2, y: b.y, s };
    }
    const s = 300 / CARD.ew;
    const room = (CARD.fd - Math.ceil(CARD.ch * 0.22)) * s;
    const hgt = CARD.eh * s + room;
    return { x: (SCR.w - CARD.ew * s) / 2, y: SCR.top + (SCR.h - SCR.top - SCR.foot - hgt) / 2 + room, s };
  };
  /** The card's own rectangle inside its envelope, at a place, in screen points. */
  const cardRect = (p: Place) => ({ x: p.x + ((CARD.ew - CARD.cw) / 2) * p.s, y: p.y + ((CARD.eh - CARD.ch) / 2) * p.s, w: CARD.cw * p.s, h: CARD.ch * p.s });

  /** A point for the arrow's tip on a control: towards its lower right, so it never covers the words. */
  const tipOn = (e: Element): Pt => {
    const b = box(e);
    const h = parseFloat(getComputedStyle(root).getPropertyValue("--fp-h")) || 22;
    const tip = { x: (h * 4) / 24, y: (h * 3) / 24 };
    return { x: b.x + b.w - Math.min(14, b.w * 0.12) - tip.x, y: b.y + b.h - Math.min(12, b.h * 0.24) - tip.y };
  };
  const ptrAt = (key: Exclude<Ptr, null>): Pt => (key === "names" ? tipOn(el.names) : key === "date" ? tipOn(el.date) : tipOn(el.btn));
  /** Where a finger lands on a control: a little right of its middle. */
  const fingerOn = (e: Element, fx = 0.62, fy = 0.55): Pt => {
    const b = box(e);
    return { x: b.x + b.w * fx, y: b.y + b.h * fy };
  };

  /* Words and marks. */
  const setField = (f: HTMLElement, v: string, focus = false) => {
    updateText(f.querySelector<HTMLElement>("[data-val]")!, v);
    f.classList.toggle("is-filled", !!v);
    f.classList.toggle("is-focus", focus);
  };
  const setFig = (stage: YearStage) => {
    el.fig.dataset.left = String(tally(stage).left);
  };
  const setYear = (stage: YearStage) => {
    const t = tally(stage);
    setFig(stage);
    el.sq.className = `gi-sq is-${stage === "before" ? "empty" : stage === "given" ? "given" : "started"}`;
    updateText(el.nStarted, String(t.started));
    updateText(el.nOutlined, String(t.outlined));
  };
  const setClock = (ms: number) => {
    updateText(el.clock, clockText(Math.min(ms, CLOCK_STOP)));
  };
  /** What the current beat acts on, for the fit check: one element at a time. */
  const focusOn = (e: Element | null) => {
    root.querySelectorAll("[data-film-focus]").forEach((x) => x !== e && x.removeAttribute("data-film-focus"));
    e?.setAttribute("data-film-focus", "");
  };
  const FOCUS: Array<() => Element> = [() => el.form, () => el.form, () => el.slot, () => el.btn, () => el.notif, () => el.openBtn, () => el.pcard, () => el.wel, () => el.reg];

  /** Draw a picture. quiet: inside a beat's motion (the beat animates the change itself). */
  function apply(p: Pic, quiet = false, focusIndex = -1) {
    cur = p;
    pendingLoop = false;
    const desk = p.act === "desk";
    // Act one.
    setClock(p.clock);
    setField(el.names, p.names);
    setField(el.date, p.date);
    writeCard(dcard, p.names, p.date);
    // The phone always shows the finished card. Refit it on resize or font
    // load, without measuring its monogram again on every desk beat.
    if (!drawn) writeCard(pcard, NAMES, DATE);
    setYear(p.stage);
    setOp(el.desk, desk ? 1 : 0, quiet);
    el.desk.style.transform = "";
    el.form.style.opacity = "";
    setOp(el.fields, p.form === "fields" ? 1 : 0, quiet);
    setOp(el.to, p.form === "to" ? 1 : 0, quiet);
    el.btn.dataset.label = p.btn;
    el.tick.style.strokeDashoffset = "0";
    setCard(dcard, { env: p.denv });
    // The envelope is in its slot until it is sent, then it is the receipt's own, small (eval run 2).
    setOp(el.dbox, 1, quiet);
    setOp(el.pool, p.dcard ? 1 : 0, quiet);
    setOp(el.rcpt, p.dcard ? 0 : 1, quiet);
    el.rcptTick.style.strokeDashoffset = "0";
    // Act two.
    setOp(el.phone, desk ? 0 : 1, quiet);
    el.phone.style.transform = "";
    el.scr.dataset.screen = p.screen;
    el.scr.removeAttribute("data-show");
    setOp(el.lock, p.screen === "lock" ? 1 : 0, quiet);
    setOp(el.notif, p.notif ? 1 : 0, quiet);
    el.notif.style.transform = "";
    setOp(el.mail, p.screen === "mail" ? 1 : 0, quiet);
    el.mail.style.transform = "";
    setOp(el.ground, p.screen === "open" || p.screen === "mail" ? 1 : 0, quiet);
    setCard(pcard, { env: p.penv });
    setOp(el.pcard, p.screen === "open" && p.pcard !== "gone" ? 1 : 0, quiet);
    setOp(el.sheet, p.screen === "welcome" ? 1 : 0, quiet);
    el.sheet.style.clipPath = "";
    setOp(el.wel, p.screen === "welcome" ? 1 : 0, quiet);
    el.parts.forEach((x) => {
      x.style.opacity = "";
      x.style.transform = "";
    });
    el.arc.style.strokeDashoffset = "";
    el.dot.style.opacity = "";
    el.line.style.transform = "";
    updateText(el.count, String(COUNTDOWN));
    setOp(el.scrim, 0, true);
    // The register.
    setOp(el.reg, p.reg === "off" ? 0 : p.reg === "wait" ? 0.6 : 1, quiet);
    el.reg.style.transform = "";
    el.reg.dataset.state = p.reg === "started" ? "started" : "not";
    el.regSq.style.cssText = "";
    // The pointer and the finger.
    el.touch.style.opacity = "0";
    // Read the three positions together after the scene has settled.
    const deskPosition = p.dcard ? deskPlace() : rcptPlace();
    const phonePosition = phonePlace(p.pcard === "gone" ? "centre" : p.pcard);
    const tip = p.ptr && desk ? ptrAt(p.ptr) : null;
    el.dbox.style.transform = tf(deskPosition);
    el.pbox.style.transform = tf(phonePosition);
    if (tip) pointer.show(tip);
    else pointer.hide();
    if (focusIndex >= 0) focusOn(FOCUS[focusIndex]());
    drawn = true;
  }

  // During these two cross-fades the preceding beat already placed both
  // envelopes. Preserve those transforms until the normal end-of-beat apply.
  // Avoid reading layout through the moving desk and resetting the tap.
  function showPhone(screen: "lock" | "mail") {
    const lock = screen === "lock";
    cur = { ...cur, act: "phone", screen, notif: lock, reg: "wait" };
    if (lock) {
      setOp(el.desk, 0, true);
      setOp(el.phone, 1, true);
      setOp(el.reg, 0.6, true);
    } else {
      el.scr.dataset.screen = "mail";
      setOp(el.lock, 0, true);
      setOp(el.mail, 1, true);
      setOp(el.ground, 1, true);
    }
    setOp(el.notif, lock ? 1 : 0, true);
  }

  /** Lay the picture out again after a resize: the cards and the pointer follow their places. */
  function relayout() {
    if (!drawn) return;
    el.dbox.style.transform = tf(cur.dcard ? deskPlace() : rcptPlace());
    if (cur.pcard !== "gone" || root.querySelector(".gi-scr[data-show]")) el.pbox.style.transform = tf(phonePlace(cur.pcard === "gone" ? "centre" : cur.pcard));
    writeCard(dcard, cur.names, cur.date);
    writeCard(pcard, NAMES, DATE);
    if (cur.ptr && cur.act === "desk") pointer.place(ptrAt(cur.ptr));
  }

  /** A colour token, resolved, for an animation's keyframes. */
  const tok = (name: string) => getComputedStyle(root).getPropertyValue(name).trim() || "transparent";

  /** The picture before a pass: drawn at once the first time; after a finished pass, beat 1 plays the hand-back. */
  // Keep the original styling until all stationary layers decode.
  let preparing = false;
  function prime() {
    if (!preparing && typeof Image.prototype.decode === "function" && matchMedia("(min-width: 1081px) and (prefers-reduced-motion: no-preference)").matches) {
      preparing = true;
      void Promise.all([shellArt, mailArt, cameraArt, torchArt, noticeArt, openArt].map(art => {
        const img = new Image();
        img.src = art.src;
        return img.decode();
      })).then(() => {
        if (root.isConnected) root.setAttribute("data-art-ready", "");
      }).catch(() => { preparing = false; });
    }
    const wall = el.phone.querySelector<HTMLImageElement>(".gi-lock-wall");
    if (wall) {
      wall.loading = "eager";
      void wall.decode?.().catch(() => {});
    }
    if (drawn && cur !== P0) {
      pendingLoop = true;
      return;
    }
    apply(P0, false, 0);
  }

  return {
    el,
    dcard,
    pcard,
    tok,
    apply,
    showPhone,
    prime,
    takeLoop: () => {
      const v = pendingLoop;
      pendingLoop = false;
      return v;
    },
    relayout,
    deskPlace,
    rcptPlace,
    phonePlace,
    cardRect,
    tf,
    ptrAt,
    fingerOn,
    setField,
    setClock,
    setYear,
    setFig,
    focusOn,
    FOCUS,
    box,
    pt,
    get cur() {
      return cur;
    },
    set cur(p: Pic) {
      cur = p;
    },
  };
}
type Scene = ReturnType<typeof createScene>;

/* ── One beat's motion: animations on the film clock, cleared when they land ── */

type Hand = { show: (p: Pt) => void; tap: (at: number) => void; hide: (at?: number) => void };
type Kit = { ctx: BeatCtx; A: AnimFn; at: (ms: number) => Promise<void>; s: Scene; ptr: Pointer; hand: Hand; loop?: boolean };

function curveOf(e?: string) {
  return e === "travel" ? TRAVEL : !e || e === "ease" ? EASE : e;
}

/* ── The section ────────────────────────────────────────────────────── */

export function GiftHandover() {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const trackRef = useRef<(a: Animation) => Animation>((a) => a);
  const { ref: ptrRef, pointer: ptrCtl } = usePointer({ track: (a) => trackRef.current(a) });
  const ptr = useMemo(() => ({ pointer: ptrCtl }), [ptrCtl]);
  const [shown, setShown] = useState(false);
  const showAnims = useRef<Animation[]>([]);

  // The scene is made before the film mounts (layout effects run before the film's effect).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    sceneRef.current = createScene(root, ptr.pointer);
    if (readMotion().reduced) root.querySelectorAll(".gc").forEach((g) => g.classList.add("is-still"));
    const ro = new ResizeObserver(() => sceneRef.current?.relayout());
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
      for (const e of entries) page.toggleAttribute("data-gi-quiet", e.isIntersecting);
    });
    io.observe(frame);
    return () => {
      io.disconnect();
      page.removeAttribute("data-gi-quiet");
    };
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
        S().focusOn(S().FOCUS[i]());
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
        // The finger on the phone: no arrow and no travel. A disc where it lands, pressed, then gone.
        const t = S().el.touch;
        let here: Pt = { x: 0, y: 0 };
        const hand: Hand = {
          show: (p) => {
            here = p;
            t.style.transform = `translate(${p.x}px, ${p.y}px)`;
          },
          tap: (ms) => {
            A(t, [{ opacity: 0, transform: `translate(${here.x}px, ${here.y}px) scale(1.15)` }, { opacity: 1, transform: `translate(${here.x}px, ${here.y}px) scale(1)` }], { d: 140, delay: ms, fill: "none" });
            A(t, [{ opacity: 1, transform: `translate(${here.x}px, ${here.y}px) scale(1)` }, { opacity: 1, transform: `translate(${here.x}px, ${here.y}px) scale(0.85)` }], { d: 120, delay: ms + 140, fill: "none" });
            A(t, [{ opacity: 1, transform: `translate(${here.x}px, ${here.y}px) scale(0.85)` }, { opacity: 0, transform: `translate(${here.x}px, ${here.y}px) scale(0.85)` }], { d: 240, delay: ms + 260, e: CURVE.in, fill: "none" });
          },
          hide: () => {
            t.style.opacity = "0";
          },
        };
        await body({ ctx, A, at, s: S(), ptr: ptr.pointer, hand, loop });
        await Promise.allSettled(list.map((a) => a.finished));
        if (ctx.cancelled) return;
        for (const a of list) a.cancel();
        ptr.pointer.place(ptr.pointer.pos);
        S().apply(PICS[i], true, i);
      };
    const settle = (i: number) => () => S().apply(PICS[i], false, i);
    const press = async (k: Kit, from = 0) => {
      await k.at(from);
      k.ptr.press();
      await k.at(from + 80);
      k.ptr.release();
    };
    /** A control gives under a press. */
    const give = (k: Kit, e: Element, at: number, to = 0.97) => {
      k.A(e, [{ transform: "scale(1)" }, { transform: `scale(${to})` }], { d: 80, delay: at, fill: "none" });
      k.A(e, [{ transform: `scale(${to})` }, { transform: "scale(1)" }], { d: 160, delay: at + 80, fill: "none" });
    };
    const clockRun = (k: Kit, i: number, ms: number) => {
      const base = startOf(i) + leadOf(SCRIPT[i].lead);
      k.ctx.clock(ms, (_p, t) => k.s.setClock(base + t));
    };
    const rise = (k: Kit, e: Element, at: number, d = 320, y = 10) => k.A(e, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], { d, delay: at, fill: "backwards" });

    const scripts: Array<(k: Kit) => Promise<void>> = [
      // 1. At the desk, the day they book: the clock starts and the pointer is there at once; it goes to the first
      //    field, presses, and their names are typed from about 0.65s (55ms a character, 60ms more after a space or "&"),
      //    the card taking them. Then it moves on to the date field. After a finished pass the old picture fades out
      //    (480), 200ms of ground, and the desk fades in (420) first.
      async (k) => {
        const { s, A } = k;
        let t = 0;
        if (k.loop) {
          k.ptr.hide();
          for (const e of [s.el.desk, s.el.phone, s.el.reg]) A(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { d: 480, e: CURVE.in, fill: "forwards" });
          await k.at(480);
          s.apply(P0, true, 0);
          for (const e of [s.el.phone, s.el.reg]) e.style.opacity = "0";
          // Held at 1 once in (eval run 3): with "backwards" the fade-out above, held at 0, showed through again and
          // the stage stood empty until the beat landed.
          A(s.el.desk, [{ opacity: 0 }, { opacity: 0, offset: 200 / 620 }, { opacity: 1 }], { d: 620, e: "linear", fill: "both" });
          t = 480 + 620;
        }
        clockRun(k, 0, 2200 - leadOf(SCRIPT[0].lead));
        await k.at(t);
        const f = s.box(s.el.form);
        k.ptr.show({ x: f.x + f.w * 0.7, y: f.y + f.h * 0.82 });
        await k.at(t + 40);
        k.ptr.moveTo(s.ptrAt("names"), { ms: 420 });
        await press(k, t + 480);
        s.setField(s.el.names, "", true);
        const p = { ...s.cur };
        const { at, end } = typeTimes(NAMES);
        const t0 = t + 640;
        for (let c = 1; c <= NAMES.length; c++) {
          await k.at(t0 + at[c - 1]);
          const v = NAMES.slice(0, c);
          s.setField(s.el.names, v, true);
          p.names = v;
          writeCard(s.dcard, p.names, p.date, true);
        }
        await k.at(t0 + end + 40);
        s.setField(s.el.names, NAMES, false);
        k.ptr.moveTo(s.ptrAt("date"), { ms: 420 });
        s.cur = { ...s.cur, names: NAMES, ptr: "date" };
        await k.at(t0 + end + 40 + 420);
      },
      // 2. Their names and their date: a press in the date field and the date typed; the card takes it.
      async (k) => {
        const { s } = k;
        clockRun(k, 1, 2200 - leadOf(SCRIPT[1].lead));
        const p = { ...s.cur };
        void press(k, 0);
        await k.at(80);
        s.setField(s.el.date, "", true);
        const t0 = 160;
        // The pointer starts for the button while the date is still being typed.
        void (async () => {
          await k.at(t0 + 520);
          k.ptr.moveTo(s.ptrAt("btn"), { ms: 520 });
        })();
        const { at, end } = typeTimes(DATE);
        for (let c = 1; c <= DATE.length; c++) {
          await k.at(t0 + at[c - 1]);
          const v = DATE.slice(0, c);
          s.setField(s.el.date, v, true);
          p.date = v;
          writeDate(s.dcard, v);
        }
        await k.at(t0 + end + 40);
        s.setField(s.el.date, DATE, false);
        await k.at(Math.max(t0 + end + 40, t0 + 520 + 520));
      },
      // 3. Sealed in their names: the seal first; the card grows to 1.04; then the count and the square. The form stays
      //    as it is (no dim and return), so nothing on the desk flickers.
      async (k) => {
        const { s, A } = k;
        clockRun(k, 2, SCRIPT[2].hold - leadOf(SCRIPT[2].lead));
        void press(k, 0);
        give(k, s.el.btn, 0);
        await k.at(80);
        const hit = 80 + sealIt(s.dcard, A);
        A(s.dcard.inner, [{ transform: "scale(1)" }, { transform: "scale(1.04)" }], { d: 360 });
        A(s.dcard.inner, [{ transform: "scale(1.04)" }, { transform: "scale(1)" }], { d: 420, delay: hit - 80 + 140, fill: "forwards" });
        // 150ms after the seal lands, and not before: 57 rolls to 56, and this plan's square takes its outline.
        const roll = hit - 80 + 150;
        await k.at(roll);
        s.setFig("given");
        A(s.el.fig.querySelector('[data-roll="old"]'), [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { d: 220, e: "travel", fill: "backwards" });
        A(s.el.fig.querySelector('[data-roll="new"]'), [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { d: 220, e: "travel", fill: "backwards" });
        s.setYear("given");
        A(s.el.sq, [{ opacity: 0, transform: "scale(0.7)" }, { opacity: 1, transform: "scale(1)" }], { d: 220, fill: "backwards" });
        A(s.el.ring, [{ opacity: 0, transform: "scale(1.4)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 1, transform: "scale(1)", offset: 0.55 }, { opacity: 0, transform: "scale(1)" }], { d: 600, delay: 0, fill: "none" });
      },
      // 4. One tap sends it to them: the fields give way to their address; Send invite; the envelope lifts and scales
      //    down into the receipt: the same envelope, small, "Sent to Mara & Finn", a tick drawn in. The
      //    beat ends on that whole picture (the venue chapter's last); the desk leaves at the start of the next beat.
      async (k) => {
        const { s, A } = k;
        clockRun(k, 3, SEND_PRESS);
        A(s.el.fields, [{ opacity: 1 }, { opacity: 0 }], { d: 180, e: CURVE.in, fill: "forwards" });
        A(s.el.to, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 260, delay: 160, fill: "backwards" });
        // A label never leaves the button empty and never sits on top of the next: inside the button's clip the old one
        // rolls up and out as the new one rolls up from below, together, like a counter.
        const roll = (from: string, to: string) => {
          s.el.btn.dataset.label = to;
          A(s.el.btn.querySelector(`[data-l="${from}"]`), [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-2.2em)" }], { d: 280, e: CURVE.ease, fill: "backwards" });
          A(s.el.btn.querySelector(`[data-l="${to}"]`), [{ opacity: 0, transform: "translateY(2.2em)" }, { opacity: 1, transform: "none" }], { d: 280, e: CURVE.ease, fill: "backwards" });
        };
        roll("make", "send");
        s.el.fields.style.opacity = "0";
        s.el.to.style.opacity = "1";
        void press(k, SEND_PRESS);
        give(k, s.el.btn, SEND_PRESS);
        // Eval run 2: one envelope. It lifts (1.02, leaning 1.5 degrees, so its corner stays under the title bar and
        // its clock), then scales down and travels into the receipt's envelope box, where it rests as the receipt's
        // own; the receipt's words come up under it as it lands.
        const from = s.deskPlace();
        const to = s.rcptPlace();
        const L = 160;
        const F = 620;
        const t0 = SEND_PRESS + 120;
        const mid = (p: Place) => ({ x: p.x + (CARD.ew * p.s) / 2, y: p.y + (CARD.eh * p.s) / 2 });
        const c0 = mid(from);
        const c1 = mid(to);
        sampled(
          A,
          s.dcard.root,
          L + F,
          t0,
          (t) => {
            const ms = t * (L + F);
            if (ms <= L) {
              const u = EASE_AT(ms / L);
              return { transform: s.tf(from, 1.5 * u, 1 + 0.02 * u) };
            }
            const g = EASE_AT((ms - L) / F);
            const sc = from.s + (to.s - from.s) * g;
            const cx = c0.x + (c1.x - c0.x) * g;
            const cy = c0.y + (c1.y - c0.y) * g;
            return { transform: s.tf({ x: cx - (CARD.ew * sc) / 2, y: cy - (CARD.eh * sc) / 2, s: sc }, 1.5 * (1 - g), 1.02 - 0.02 * g) };
          },
          "forwards",
        );
        // The pool of light under the envelope goes with it, in step with the lift.
        A(s.el.pool, [{ opacity: 1 }, { opacity: 0 }], { d: 200, delay: t0, e: CURVE.in, fill: "forwards" });
        // The receipt's words, as the envelope comes to rest in its place above them.
        const rAt = t0 + L + Math.round(F * 0.55);
        A(s.el.rcpt, [{ opacity: 1 }, { opacity: 1 }], { d: 1, delay: 0, fill: "both" });
        rise(k, s.el.rcptT, rAt, 360, 8);
        rise(k, s.el.rcptS, rAt + 60, 360, 8);
        A(s.el.rcptTick, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 320, delay: rAt + 160, e: CURVE.ease, fill: "backwards" });
        // The button: Invite sent, a tick drawn in.
        const sent = t0 + 200;
        await k.at(sent);
        roll("send", "sent");
        A(s.el.btn, [{ backgroundColor: s.tok("--gi-ind") }, { backgroundColor: s.tok("--dk-fill") }], { d: 240, fill: "backwards" });
        A(s.el.tick, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 320, delay: 160, e: CURVE.ease, fill: "backwards" });
        k.ptr.hide();
        await k.at(Math.max(L + F + t0, rAt + 160 + 320));
      },
      // 5. That evening, it arrives: first the desk leaves to the left, as the envelope left to the right (x 0 to -160px,
      //    0.94, faded over 420ms); then the phone comes in from the right, so the two are never both on screen. The
      //    register card waits beside it at 60%. The notification drops in, carrying the same envelope.
      async (k) => {
        const { s, A } = k;
        const X = 420;
        const ease = "cubic-bezier(0.4, 0, 0.7, 0.2)";
        A(s.el.desk, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-160px) scale(0.94)" }], { d: X, e: ease, fill: "both" });
        s.showPhone("lock");
        const P = X;
        A(s.el.phone, [{ transform: "translateX(200px) scale(0.96)" }, { transform: "none" }], { d: 640, delay: P, e: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
        A(s.el.phone, [{ opacity: 0 }, { opacity: 1 }], { d: 420, delay: P, e: CURVE.ease, fill: "backwards" });
        A(s.el.reg, [{ opacity: 0, transform: "translateX(-24px)" }, { opacity: 0.6, transform: "none" }], { d: 520, delay: P + 160, e: CURVE.ease, fill: "backwards" });
        A(s.el.notif, [{ opacity: 0, transform: "translateY(-18px) scale(0.96)" }, { opacity: 1, transform: "none" }], { d: 380, delay: P + 760, e: CURVE.spring, fill: "backwards" });
      },
      // 6. It opens like an invitation: a tap on the notification; the lock screen cross-fades to the email.
      async (k) => {
        const { s, A, hand } = k;
        hand.show(s.fingerOn(s.el.notif, 0.66, 0.6));
        hand.tap(0);
        give(k, s.el.notif, 140, 0.98);
        await k.at(260);
        s.showPhone("mail");
        A(s.el.mail, [{ opacity: 0 }, { opacity: 1 }], { d: 240, fill: "backwards" });
        A(s.el.notif, [{ opacity: 1 }, { opacity: 0 }], { d: 200, e: CURVE.in, fill: "backwards" });
        A(s.el.lock, [{ opacity: 1 }, { opacity: 1 }], { d: 240, fill: "backwards" });
        // Eval run 2: the dark ground comes up only once the email is whole, so the lock screen cross-fades straight
        // to the email with no flat grey between them.
        A(s.el.ground, [{ opacity: 0 }, { opacity: 0 }], { d: 240, fill: "backwards" });
        A(s.el.status, [{ color: s.tok("--gi-on-dark") }, { color: s.tok("--gi-ink") }], { d: 240, fill: "backwards" });
        s.el.mail.querySelectorAll(".gi-mail-head, .gi-mail-env, .gi-mail-n, .gi-mail-d, .gi-mail-p, .gi-mail-btn, .gi-mail-f").forEach((e, i) => rise(k, e, 60 + i * 50, 320, 8));
      },
      // 7. Sealed, until they open it: a tap on Open your plan; the email slides away; the envelope comes up and opens.
      async (k) => {
        const { s, A, hand } = k;
        hand.show(s.fingerOn(s.el.openBtn, 0.6, 0.55));
        hand.tap(0);
        give(k, s.el.openBtn, 140);
        await k.at(220);
        const from = s.phonePlace("mail");
        const to = s.phonePlace("centre");
        s.apply({ ...s.cur, screen: "open", pcard: "centre" }, true);
        // Eval run 2: the email is gone (180ms) before the couple's envelope shows (from 170ms): never two seals.
        A(s.el.mail, [{ transform: "none" }, { transform: "translateY(-120px)" }], { d: 320, e: CURVE.in, fill: "backwards" });
        A(s.el.mail, [{ opacity: 1 }, { opacity: 0 }], { d: 170, e: CURVE.in, fill: "backwards" });
        // The dark ground is already whole under the email, so nothing of the lock screen shows as it leaves.
        A(s.el.status, [{ color: s.tok("--gi-ink") }, { color: s.tok("--gi-on-dark") }], { d: 320, fill: "backwards" });
        // The couple's own envelope comes up out of the email's, from its middle, and grows to the centre.
        A(s.el.pbox, [{ transform: s.tf(from) }, { transform: s.tf(to) }], { d: 520, e: CURVE.ease, fill: "backwards" });
        A(s.el.pcard, [{ opacity: 0 }, { opacity: 1 }], { d: 200, delay: 170, e: CURVE.ease, fill: "backwards" });
        await k.at(220 + 380);
        openIt(s.pcard, A);
        // The card, out, holds clean for about 1.3s before its paper grows (eval run 2: 450ms from the register's hold).
        await k.at(220 + 380 + OPEN.END + 450);
      },
      // 8. A place of their own: the card's paper grows to the screen; its lettering gives way to the welcome screen.
      async (k) => {
        const { s, A } = k;
        const p = s.phonePlace("centre");
        const c = s.cardRect(p);
        const ins = (g: number) => {
          const r = 1 - g;
          return `inset(${(c.y * r).toFixed(2)}px ${((SCR.w - c.x - c.w) * r).toFixed(2)}px ${((SCR.h - c.y - c.h) * r).toFixed(2)}px ${(c.x * r).toFixed(2)}px round ${(8 * p.s * r + 52 * g).toFixed(2)}px)`;
        };
        const R = 560;
        s.apply({ ...s.cur, screen: "welcome", pcard: "gone" }, true);
        sampled(A, s.el.sheet, R, 0, (t) => ({ clipPath: ins(GROW_AT(t)) }), "backwards");
        // The welcome screen, fading in over the growing paper, keeps to the paper's shape: no grey band of it, half
        // faded over the dark ground, round the sheet (eval run 2).
        sampled(A, s.el.wel, R, 0, (t) => ({ clipPath: ins(GROW_AT(t)) }), "backwards");
        A(s.el.sheet, [{ opacity: 1 }, { opacity: 1 }], { d: R, fill: "backwards" });
        const cf = Math.round(R * 0.4);
        A(s.el.pcard, [{ opacity: 1 }, { opacity: 0 }], { d: 240, delay: cf, fill: "both" });
        A(s.el.wel, [{ opacity: 0 }, { opacity: 1 }], { d: 240, delay: cf, fill: "backwards" });
        A(s.el.ground, [{ opacity: 1 }, { opacity: 1 }], { d: R, fill: "backwards" });
        A(s.el.status, [{ color: s.tok("--gi-on-dark") }, { color: s.tok("--gi-on-dark"), offset: 0.4 }, { color: s.tok("--gi-ink") }], { d: R, fill: "backwards" });
        s.el.parts.forEach((e, i) => rise(k, e, cf + i * 60, 360, 12));
        // The ring draws, and the number counts up to the day.
        const ringAt = cf + 3 * 60;
        // The ring's track draws round from today, then today's dot lands at the top with its label.
        A(s.el.arc, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { d: 720, delay: ringAt, e: CURVE.carry, fill: "backwards" });
        A(s.el.day, [{ opacity: 0, transform: "translateX(-4px)" }, { opacity: 1, transform: "none" }], { d: 260, delay: ringAt + 760, fill: "backwards" });
        A(s.el.dot, [{ opacity: 0, transform: "scale(0.4)" }, { opacity: 1, transform: "scale(1)" }], { d: 360, delay: ringAt + 700, e: CURVE.spring, fill: "backwards" });
        updateText(s.el.count, "0");
        await k.at(ringAt);
        k.ctx.clock(700, (pr) => {
          updateText(s.el.count, String(Math.round(COUNTDOWN * EASE_AT(pr))));
        });
        await k.at(ringAt + 720);
      },
      // 9. The Orchard sees that they started: a tap on Set your budget; the waiting register card comes to full strength
      //    as the finger presses, and its state changes as the finger lifts (about 0.3s after the tap), so cause and
      //    effect read together: an indigo pill, a hairline drawn under it, the square filled indigo, the count.
      async (k) => {
        const { s, A, hand } = k;
        hand.show(s.fingerOn(s.el.budget, 0.58, 0.5));
        hand.tap(0);
        give(k, s.el.budget, 140);
        const upAt = 140;
        A(s.el.reg, [{ opacity: 0.6, transform: "scale(0.985)" }, { opacity: 1, transform: "none" }], { d: 240, delay: upAt, e: CURVE.ease, fill: "backwards" });
        await k.at(upAt);
        s.apply({ ...s.cur, reg: "started" }, true);
        s.el.reg.dataset.state = "not";
        const flip = 280;
        await k.at(flip);
        s.el.reg.dataset.state = "started";
        s.el.reg.querySelectorAll('[data-s="not"]').forEach((e) => A(e, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { d: 160, e: CURVE.in, fill: "backwards" }));
        s.el.reg.querySelectorAll('[data-s="started"]').forEach((e) => A(e, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { d: 260, delay: 80, fill: "backwards" }));
        A(s.el.line, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { d: 360, delay: 120, e: CURVE.ease, fill: "backwards" });
        A(s.el.regSq, [{ transform: "scale(0.6)" }, { transform: "scale(1.08)", offset: 0.55 }, { transform: "scale(1)" }], { d: 520, e: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "backwards" });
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
    // The rest picture is the film's last: the welcome screen with the register card beside it, started.
    rest: () => sceneRef.current?.apply(PICS[PICS.length - 1], true, PICS.length - 1),
    restCaption: SCRIPT[SCRIPT.length - 1].caption,
    // One pass, then the film ends on its last picture and holds it: no loop.
    passes: 1,
    onYield: () => ptr.pointer.yield(),
  });

  // Once the film has ended (or rests with Play), "See their card" is the visitor's.
  const st = film.snapshot.state;
  const live = st === "ended" || (st === "waiting" && !film.snapshot.autoplay);
  const [wasLive, setWasLive] = useState(live);
  if (wasLive !== live) {
    setWasLive(live);
    if (!live) setShown(false);
  }

  const putAway = useCallback((animate = true) => {
    const s = sceneRef.current;
    if (!s) return;
    showAnims.current.forEach((a) => a.cancel());
    showAnims.current = [];
    const slow = readMotion().slow || 1;
    const done = () => {
      s.el.scr.removeAttribute("data-show");
      s.el.pcard.style.opacity = "0";
      s.el.scrim.style.opacity = "0";
      setCard(s.pcard, { env: "out", face: "front" });
    };
    if (!animate) return done();
    const a = s.el.pcard.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(16px)" }], { duration: 220 * slow, easing: CURVE.in, fill: "forwards" });
    s.el.scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 * slow, easing: CURVE.in, fill: "forwards" });
    a.finished.then(() => {
      done();
      s.el.pcard.getAnimations().forEach((x) => x.cancel());
      s.el.scrim.getAnimations().forEach((x) => x.cancel());
    }, () => {});
  }, []);

  const toggleCard = () => {
    const s = sceneRef.current;
    if (!s) return;
    if (shown) {
      putAway();
      setShown(false);
      return;
    }
    const m = readMotion();
    const slow = m.slow || 1;
    const A: AnimFn = (e, kf, o) => {
      if (!e) return null;
      const a = e.animate(kf, { duration: o.d * slow, delay: (o.delay ?? 0) * slow, easing: curveOf(o.e), fill: o.fill ?? "both" });
      showAnims.current.push(a);
      return a;
    };
    s.pcard.ob.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    setCard(s.pcard, { env: "out", face: "front" });
    s.el.pbox.style.transform = s.tf(s.phonePlace("centre"));
    s.el.scr.setAttribute("data-show", "");
    s.el.pcard.style.opacity = "1";
    s.el.scrim.style.opacity = "1";
    if (m.reduced) {
      A(s.el.scrim, [{ opacity: 0 }, { opacity: 1 }], { d: 200 });
      A(s.el.pcard, [{ opacity: 0 }, { opacity: 1 }], { d: 200 });
      turnCardReduced(s.pcard, A, "back");
    } else {
      A(s.el.scrim, [{ opacity: 0 }, { opacity: 1 }], { d: 280 });
      A(s.el.pcard, [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { d: 420, e: CURVE.ease });
      window.setTimeout(() => {
        if (!s.el.scr.hasAttribute("data-show")) return;
        const list = turnCard(s.pcard, A, "back" as Face, 900);
        Promise.allSettled(list.map((a) => a.finished)).then(() => list.forEach((a) => a.cancel()));
      }, 460 * slow);
    }
    setShown(true);
  };

  // Escape puts the card away.
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      putAway();
      setShown(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, putAway]);
  // A film that plays again takes the card away at once.
  useEffect(() => {
    if (!live) putAway(false);
  }, [live, putAway]);

  // The visitor's control, under the film bar at the stage's right edge (not in the couple's phone). It is drawn
  // into the stage's own box (.fs), so it lines up with the bar at every width; it takes no room in the flow.
  const [fsHost, setFsHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setFsHost(rootRef.current?.closest<HTMLElement>(".fs") ?? null);
  }, []);
  const liveBtn = (
    <div className="gi-after">
      <button type="button" className="gi-live" aria-expanded={shown} tabIndex={live ? 0 : -1} hidden={!live} onClick={toggleCard}>
        <svg className="gi-live-g" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <rect x="4.25" y="2.75" width="11.5" height="14.5" rx="1.75" />
          <path d="M7.5 7.25h5M7.5 10.25h5" />
        </svg>
        {shown ? "Put the card away" : `See ${NAMES}\u2019s card`}
      </button>
    </div>
  );

  return (
    <section className="gv gi-sec" id="venues" aria-labelledby="venue-title">
      <div className="m-stage dk g-ink">
        <div className="dk-fit">
          <div className="dk-canvas">
            <div className="gi-head">
              <p className="d-kicker d-label">For venues</p>
              <h2 className="d-head d-headline gv-head" id="venue-title">
                Give every couple a private place to plan their wedding.
              </h2>
              <p className="gi-lede d-lead">It takes ten seconds at the desk. They open it at home. You see that they started, and nothing they plan.</p>
            </div>
            <p className="sr" id="gi-says">
              {DESCRIPTION}
            </p>
            <FilmStage film={film} aspect={16 / 9} className="gi-fs" frameClassName="gi-frame">
              <FilmCanvas width={1440} height={810}>
                <div className="gi-sc" ref={rootRef}>
                  <GiftDesk />
                  <GiftPhone />
                  <GiftRegister />
                  <i className="gi-touch" aria-hidden="true" />
                  <FilmPointer ref={ptrRef} />
                </div>
              </FilmCanvas>
            </FilmStage>
            {fsHost ? createPortal(liveBtn, fsHost) : null}
            <div className="gv-ask">
              <a href="mailto:hello@signalstudio.ie?subject=Venues" className="gv-ask-btn">
                Ask us a question
              </a>
              <p className="d-small gv-ask-s">A person at Signal Studio replies.</p>
            </div>
            <p className="d-foot d-small">
              {VENUE} and {NAMES} are the product&rsquo;s own sample, not customers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
