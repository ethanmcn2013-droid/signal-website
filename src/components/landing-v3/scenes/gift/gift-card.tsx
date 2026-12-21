/**
 * The sealed plan card: card, envelope, seal and cover. Hand-placed, not from the canvas port. Keep this
 * file when re-porting.
 *
 * Ported, not redrawn, from the gift prototype (public/landing/gift/gift-film.html, removed in the same
 * PR: "GIFT · H · THE HYBRID: A'S CARD IN C'S ENVELOPE"). The markup is its objHTML at size m; the CSS is
 * gift-card.css; the motion below is its playMint (the venue seals it), playOpen (the couple lift the
 * seal and the card comes out) and turnAnim / anglePath (the 3D turn), with the same timings, curves,
 * perspectives and sampled paths. Two changes: the lockups on the card carry the name without the
 * ring-and-dot mark (the page shows one Signal Studio mark, its own), and the seal lands from above
 * rather than flying off the shelf (the plan puts the seal first and the shelf after, never together).
 *
 * One object at its native size (card 296 x 418, envelope 320 x 452); the scene places and scales the
 * whole object with a transform as it is carried across the stage (gift-handover.tsx).
 *
 * The controller works on the DOM directly, on the film clock: every animation goes through the `A`
 * it is given (gift-handover.tsx hands it ctx.track), so pause holds it and ?slow stretches it.
 */
import { forwardRef, type CSSProperties } from "react";
import { updateText } from "../../motion/update-text";
import { VENUE, monogram } from "./gift-data";
import "./gift-card.css";

/** The spare key printed on the card's cover. The film no longer shows a code anywhere else. */
const CODE = "VENUE-RCNW6-GFTH8";

/* ── The native size, one table (the prototype's OBJ.m) ─────────────── */
export const CARD = { cw: 296, ch: 418, ew: 320, eh: 452, fd: 186, sl: 56, pi: 10, pp: 16, thr: 34, li: 5, tip: 13 } as const;

/* The flap in its own box (ew by fd): 2px top corners, a rounded point. up: the liner's side. */
function flapPts(ew: number, fd: number, t: number) {
  const w = ew / 2;
  const L = Math.hypot(w, fd);
  return { w, a: (t * w) / L, b: (t * fd) / L };
}
function flapPath(ew: number, fd: number, r: number, t: number, up: boolean) {
  const p = flapPts(ew, fd, t);
  const Y = (y: number) => +(up ? fd - y : y).toFixed(2);
  return (
    `M0 ${Y(r)} Q0 ${Y(0)} ${r} ${Y(0)} H${ew - r} Q${ew} ${Y(0)} ${ew} ${Y(r)}` +
    ` L${(p.w + p.a).toFixed(2)} ${Y(fd - p.b)} Q${p.w} ${Y(fd)} ${(p.w - p.a).toFixed(2)} ${Y(fd - p.b)} Z`
  );
}
function flapEdge(ew: number, fd: number, r: number, t: number, up: boolean) {
  const p = flapPts(ew, fd, t);
  const Y = (y: number) => +(up ? fd - y : y).toFixed(2);
  return `M0 ${Y(r)} L${(p.w - p.a).toFixed(2)} ${Y(fd - p.b)} Q${p.w} ${Y(fd)} ${(p.w + p.a).toFixed(2)} ${Y(fd - p.b)} L${ew} ${Y(r)}`;
}
const L_FLAP = Math.hypot(CARD.ew / 2, CARD.fd);
const SHAPE = {
  "--flap": `path("${flapPath(CARD.ew, CARD.fd, 2, CARD.tip, false)}")`,
  "--flap-in": `path("${flapPath(CARD.ew, CARD.fd, 2, CARD.tip, true)}")`,
  "--lx": `${Math.round((CARD.li * L_FLAP) / CARD.fd)}px`,
  "--ly": `${Math.round((CARD.li * L_FLAP) / (CARD.ew / 2))}px`,
} as CSSProperties;

/* The liner: the shelf's 80 squares, the 24th in white. */
function Liner() {
  const rects = [];
  for (let i = 0; i < 80; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    rects.push(<rect key={i} className={i === 23 ? "is-this" : undefined} x={col * 24 + 3} y={(7 - row) * 24 + 3} width="18" height="18" rx="3" />);
  }
  return (
    <svg viewBox="0 0 240 192" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      {rects}
    </svg>
  );
}

/* The seal: w on the envelope, k kept on the card. */
function Seal({ kind }: { kind: "w" | "k" }) {
  return (
    <span className={`seal is-${kind}`} aria-hidden="true">
      <i className="seal-sh is-rest" />
      <i className="seal-sh is-up" />
      <i className="seal-face" />
    </span>
  );
}

/* The imprint: the name as the card prints it (the ring-and-dot mark is the page's alone). */
function Imprint({ cls }: { cls?: string }) {
  return <span className={`lk${cls ? ` ${cls}` : ""}`}>Signal Studio</span>;
}

function Room({ kind }: { kind: "env" | "card" }) {
  return (
    <i className={`obj-room is-${kind}`} aria-hidden="true">
      <i className="obj-floor" />
      <i className="obj-contact" />
    </i>
  );
}

/** The card, sealed in its envelope or out of it. Native size; the scene scales the wrapper. */
export const GiftCard = forwardRef<HTMLDivElement, { className?: string; style?: CSSProperties }>(function GiftCard({ className, style }, ref) {
  return (
    <div ref={ref} className={`gc${className ? ` ${className}` : ""}`} style={style} aria-hidden="true">
      <div className="gc-in">
        <div className="obj is-m has-env env-off" data-face="front" style={SHAPE}>
          <i className="obj-light" aria-hidden="true" />
          <Room kind="env" />
          <Room kind="card" />
          <i className="obj-glow" aria-hidden="true" />
          <div className="o-arr">
            <div className="o-cam">
              <div className="o-stage">
                {/* the liner, behind the card */}
                <div className="o-liner">
                  <div className="ol-hinge">
                    <div className="ol-paper">
                      <div className="ol-shape">
                        <Liner />
                      </div>
                    </div>
                    <svg className="ol-edge" focusable="false" aria-hidden="true">
                      <path d={flapEdge(CARD.ew, CARD.fd, 2, CARD.tip, true)} />
                    </svg>
                  </div>
                  <i className="ol-back" />
                </div>
                {/* the card */}
                <div className="o-card">
                  <div className="arrive">
                    <div className="lift">
                      <i className="rest-edge" />
                      <div className="turn">
                        <div className="face face-front">
                          <div className="plate">
                            <i className="seat-sq sq-blind">
                              {/* The Orchard's own mark, while the seat is empty (the desk's card shows it; gift-handover.css). */}
                              <i className="seat-om">
                                <svg viewBox="0 0 56 56" focusable="false" aria-hidden="true">
                                  <circle className="seat-om-c" cx="28" cy="28" r="21.5" />
                                  <circle className="seat-om-o" cx="28" cy="28" r="9.25" />
                                  <path className="seat-om-l" d="M28 18.75c1.6-3.4 4.6-5.2 8.2-5.1-0.9 3.4-3.8 5.6-8.2 5.1z" />
                                </svg>
                              </i>
                              <Seal kind="k" />
                            </i>
                            <div className="f-from">
                              <span className="f-k">With warm wishes from</span>
                              <span className="f-v">{VENUE}</span>
                            </div>
                            <div className="f-mid">
                              <div className="gram is-empty" data-gram="">
                                <span className="ini" data-ini="0" />
                                <span className="amp">&amp;</span>
                                <span className="ini" data-ini="1" />
                              </div>
                              <div className="f-names is-empty" data-f="names">
                                Their names
                              </div>
                              <div className="f-date is-empty" data-f="date">
                                Their wedding date
                              </div>
                            </div>
                            <div className="f-foot">
                              <div className="s13">A private wedding plan</div>
                              <Imprint />
                            </div>
                          </div>
                        </div>
                        <div className="face face-back">
                          <div className="gc-cover">
                            <div className="cv-title" data-b="names">
                              Their names
                            </div>
                            <div className="cv-from">From {VENUE}</div>
                            <div className="cv-well">
                              <i className="cv-imp" />
                            </div>
                            <p className="cv-told">One of the plans {VENUE} gives each year, kept for you.</p>
                            <div className="cv-key">
                              <div className="b-lab">
                                <span>Your code</span>
                              </div>
                              <div className="b-row">
                                <div className="b-code">
                                  <span>{CODE}</span>
                                </div>
                                <span className="gc-key">Copy code</span>
                              </div>
                              <p className="b-note">A spare key. If the link ever fails, type it in Settings, under Access code.</p>
                            </div>
                            <div className="cv-print">
                              <Imprint cls="cv-wm" />
                            </div>
                          </div>
                        </div>
                        <i className="edge e-l" />
                        <i className="edge e-r" />
                        <i className="edge e-t" />
                        <i className="edge e-b" />
                      </div>
                    </div>
                  </div>
                </div>
                {/* the envelope's body, in front of the card */}
                <div className="o-body">
                  <i className="ob-seams" />
                  <i className="seal-bed is-body sq-blind" />
                  <i className="ob-thr is-l" />
                  <i className="ob-thr is-r" />
                  <div className="ob-for">For</div>
                  <div className="ob-names" data-ob="names">
                    Their names
                  </div>
                  <div className="ob-from">From {VENUE}</div>
                  <div className="ob-what">A private wedding plan</div>
                  <Imprint cls="ob-wm" />
                </div>
                {/* the flap and the seal */}
                <div className="o-flap">
                  <div className="of-bands">
                    <i className="of-band is-l" />
                    <i className="of-band is-r" />
                  </div>
                  <div className="of-hinge">
                    <div className="of-shape">
                      <i className="seal-bed is-flap sq-blind" />
                      <div className="of-print">{VENUE}</div>
                    </div>
                    <svg className="of-edge" focusable="false" aria-hidden="true">
                      <path d={flapEdge(CARD.ew, CARD.fd, 2, CARD.tip, false)} />
                    </svg>
                  </div>
                </div>
                <div className="o-sealb">
                  <div className="os-x">
                    <span className="os-s">
                      <Seal kind="w" />
                    </span>
                  </div>
                  <i className="ping" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

/* ── The controller ─────────────────────────────────────────────────── */

export type Env = "off" | "sealed" | "out";
export type Face = "front" | "back";

/** One animation, on the film clock. d and delay in ms at pace 1; e "travel" is the prototype's second curve. */
export type AnimFn = (
  el: Element | null | undefined,
  kf: Keyframe[],
  o: { d: number; delay?: number; e?: "travel" | "ease" | string; fill?: FillMode },
) => Animation | null;

/** The prototype's two curves. */
export const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
export const TRAVEL = "cubic-bezier(0.77, 0, 0.175, 1)";

/** A CSS cubic-bezier evaluated: y at x. */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const B = (a: number, b: number, s: number) => {
    const r = 1 - s;
    return 3 * r * r * s * a + 3 * r * s * s * b + s * s * s;
  };
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (B(x1, x2, m) < x) lo = m;
      else hi = m;
    }
    return B(y1, y2, (lo + hi) / 2);
  };
}
export const TRAVEL_AT = bezier(0.77, 0, 0.175, 1);
export const sm3 = (x: number) => x * x * (3 - 2 * x);
export const sm5 = (x: number) => x * x * x * (x * (6 * x - 15) + 10);

/**
 * A sampled path (the prototype's sampled()): one keyframe every 10ms, linear between samples, so the
 * value follows fn(t) in time exactly.
 */
export function sampled(A: AnimFn, el: Element | null | undefined, d: number, delay: number, fn: (t: number) => Keyframe, fill: FillMode = "both") {
  const n = Math.max(1, Math.round(d / 10));
  const kf: Keyframe[] = [];
  for (let i = 0; i <= n; i++) kf.push({ ...fn(i / n), offset: i / n, easing: "linear" });
  return A(el, kf, { d, delay, e: "linear", fill });
}

const $ = <T extends Element = HTMLElement>(root: Element, sel: string) => root.querySelector<T>(sel);

export function cardParts(root: HTMLElement) {
  const ob = $(root, ".obj")!;
  return {
    root,
    inner: $(root, ".gc-in")!,
    ob,
    arr: $(ob, ".o-arr"),
    card: $(ob, ".o-card"),
    arrive: $(ob, ".arrive"),
    liner: $(ob, ".o-liner"),
    body: $(ob, ".o-body"),
    flap: $(ob, ".o-flap"),
    sealb: $(ob, ".o-sealb"),
    osx: $(ob, ".os-x"),
    oss: $(ob, ".os-s"),
    w: $(ob, ".seal.is-w"),
    k: $(ob, ".seal.is-k"),
    ping: $(ob, ".ping"),
    ofHinge: $(ob, ".of-hinge"),
    olHinge: $(ob, ".ol-hinge"),
    ofBands: $(ob, ".of-bands"),
    roomEnv: $(ob, ".obj-room.is-env"),
    roomCard: $(ob, ".obj-room.is-card"),
    light: $(ob, ".obj-light"),
    glow: $(ob, ".obj-glow"),
  };
}
export type CardParts = ReturnType<typeof cardParts>;

/** Typing the date leaves the printed names and optical margins intact. */
export function writeDate(p: CardParts, date: string) {
  const dEl = $(p.ob, '[data-f="date"]')!;
  updateText(dEl, date || "Their wedding date");
  dEl.classList.toggle("is-empty", !date);
}

export function writeCard(p: CardParts, names: string, date: string, typing = false) {
  const g = $(p.ob, "[data-gram]")!;
  const m = monogram(names);
  const [a, c] = Array.from(g.querySelectorAll<HTMLElement>(".ini"));
  const amp = $(g, ".amp")!;
  const first = m?.first ?? "";
  const last = m?.last ?? "";
  // Only new initials change the optical margins during typing. Always
  // remeasure on relayout, including when the real font becomes available.
  if (!typing || a.textContent !== first || c.textContent !== last) {
    g.className = !m ? "gram is-empty" : last ? "gram" : "gram is-one";
    updateText(a, first);
    updateText(c, last);
    amp.style.display = m && !last ? "none" : "";
    gramMargins(g);
  }
  const n = names.trim();
  for (const el of p.ob.querySelectorAll<HTMLElement>('[data-f="names"], [data-b="names"], [data-ob="names"]')) {
    updateText(el, n || "Their names");
    el.classList.toggle("is-empty", !n);
  }
  writeDate(p, date);
}

/* The monogram's optical margins (the prototype's gramMargins): the first initial's ink meets the plate's
   edge, and the ampersand sits 5% and 4% of the size from its neighbours' ink. */
let mctx: CanvasRenderingContext2D | null = null;
function ink(ch: string, el: HTMLElement) {
  if (typeof document === "undefined") return { l: 0, r: 0 };
  mctx ??= document.createElement("canvas").getContext("2d");
  if (!mctx) return { l: 0, r: 0 };
  const cs = getComputedStyle(el);
  mctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = mctx.measureText(ch);
  return { l: -m.actualBoundingBoxLeft, r: m.width - m.actualBoundingBoxRight };
}
function gramMargins(g: HTMLElement) {
  const inis = Array.from(g.querySelectorAll<HTMLElement>(".ini")).filter((x) => x.textContent);
  const amp = $(g, ".amp")!;
  const first = inis[0] ?? amp;
  const fs = parseFloat(getComputedStyle(first).fontSize) || 0;
  if (!fs) return;
  const f = ink(first.textContent || "&", first);
  const over = inis[0] && /^[CGOQS]$/.test(first.textContent || "") ? 0.008 * fs : 0;
  const margin = `${(-(f.l + over)).toFixed(2)}px`;
  if (inis.length === 2) {
    const am = ink("&", amp);
    const last = ink(inis[1].textContent || "", inis[1]);
    amp.style.marginLeft = `${(0.05 * fs - f.r - am.l).toFixed(2)}px`;
    amp.style.marginRight = `${(0.04 * fs - am.r - last.l).toFixed(2)}px`;
  } else {
    amp.style.marginLeft = "";
    amp.style.marginRight = "";
  }
  g.style.marginLeft = margin;
}

/** The envelope's state and the face, at once (the settled picture). */
export function setCard(p: CardParts, o: { env: Env; face?: Face; kept?: boolean }) {
  const cl = p.ob.classList;
  cl.remove("is-clip", "is-turning");
  for (const state of ["off", "sealed", "out"]) cl.toggle("env-" + state, state === o.env);
  cl.toggle("has-seal", o.kept ?? o.env === "out");
  p.ob.setAttribute("data-face", o.face ?? "front");
}

/**
 * The venue seals it (the prototype's playMint, desk timings): the envelope rises behind the card (900,
 * travel), clipped at the object's foot, so the pocket closes over the card from the bottom up; the flap
 * swings shut from 115 degrees (340, 560 travel); the seal comes down onto the flap's point and takes it at
 * 1.08 (920), presses (80) and meets the paper at 1000 (140); one ring (400); the card gives under it.
 * Returns the ms of contact. The DOM is the sealed picture from the first frame.
 */
export function sealIt(p: CardParts, A: AnimFn) {
  const T = { rise: 900, flapAt: 340, flapD: 560, flapFrom: 115, land: 920, ping: 400 };
  const hit = T.land + 80;
  setCard(p, { env: "sealed" });
  p.ob.classList.add("is-clip");
  const eh = CARD.eh;
  for (const el of [p.body, p.flap, p.liner, p.sealb]) A(el, [{ transform: `translateY(${eh}px)` }, { transform: "none" }], { d: T.rise, e: "travel" });
  A(p.liner, [{ opacity: 0 }, { opacity: 1 }], { d: 140, delay: 80 });
  A(p.roomEnv, [{ opacity: 0 }, { opacity: 1 }], { d: 560, delay: 340 });
  A(p.roomCard, [{ opacity: 1 }, { opacity: 0 }], { d: 560, delay: 340 });
  // The flap swings shut from open while the envelope is still low, so its point never stands above the resting top.
  A(p.ofHinge, [{ transform: `perspective(1100px) rotateX(${T.flapFrom}deg)` }, { transform: "perspective(1100px) rotateX(0deg)" }], { d: T.flapD, delay: T.flapAt, e: "travel" });
  A(p.olHinge, [{ transform: `perspective(1100px) rotateX(${T.flapFrom - 180}deg)` }, { transform: "perspective(1100px) rotateX(-180deg)" }], { d: T.flapD, delay: T.flapAt, e: "travel" });
  A(p.ofBands, [{ opacity: 0 }, { opacity: 1 }], { d: 140, delay: T.flapAt + T.flapD - 140 });
  // The seal comes down onto the point, lifted (its far shadow), and takes over at 1.08.
  A(p.w, [{ opacity: 0 }, { opacity: 1 }], { d: 140, delay: T.land - 360 });
  A(p.w, [{ transform: "translateY(-28px) scale(1.3)" }, { transform: "scale(1.08)" }], { d: 360, delay: T.land - 360, e: "ease" });
  A(p.w, [{ transform: "scale(1.08)" }, { transform: "scale(0.94)" }], { d: 80, delay: T.land, e: "travel", fill: "forwards" });
  A(p.w, [{ transform: "scale(0.94)" }, { transform: "none" }], { d: 140, delay: hit, fill: "forwards" });
  A(p.w?.querySelector(".seal-sh.is-up"), [{ opacity: 1 }, { opacity: 0 }], { d: 80, delay: T.land, e: "travel" });
  A(p.w?.querySelector(".seal-sh.is-rest"), [{ opacity: 0 }, { opacity: 1 }], { d: 140, delay: hit });
  A(p.ping, [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(2.4)" }], { d: T.ping, delay: hit, fill: "none" });
  A(p.arr, [{ transform: "none" }, { transform: "scale(0.985)" }], { d: 80, delay: hit - 40, e: "travel", fill: "forwards" });
  A(p.arr, [{ transform: "scale(0.985)" }, { transform: "none" }], { d: 360, delay: hit + 40, fill: "forwards" });
  A(p.glow, [{ opacity: 0.4 }, { opacity: 1 }], { d: 360, delay: hit });
  return hit;
}

/* The opening's beats (the prototype's FLAP, GLOW, RISE, LEAVE, LAYBACK, LAND, HIT). */
export const OPEN = { FLAP: 160, GLOW: 500, RISE: 1120, LEAVE: 1280, LAYBACK: 1300, LAND: 2020, HIT: 2100, TURNCTL: 2180, END: 2240 } as const;

/**
 * The couple lift the seal (the prototype's playOpen): the seal lifts whole and its shadow widens (560); the
 * flap lets go and turns back (160, 900 travel); the envelope and the card dip to make room; the card rises
 * into its place (1120, 560 travel) as the seal leaves the envelope for the card on its sampled path (900);
 * the envelope leaves below the floor (1280, 900 travel); the flap's inside lies back (1300); the card's own
 * seal takes over at 1.08, presses (2020) and settles (2100); the card gives under it.
 */
export function openIt(p: CardParts, A: AnimFn) {
  const at = (y: number) => `translateY(${y}px)`;
  const ch = CARD.ch;
  const eh = CARD.eh;
  const d1 = Math.ceil(ch * 0.22);
  const r = d1;
  const rest = Math.round(eh - r);
  // From the seal's place on the flap's point, dipped, to the seat at the plate's top right.
  const seatX = (CARD.ew - CARD.cw) / 2 + CARD.cw - CARD.pi - CARD.pp - CARD.sl / 2;
  const seatY = (CARD.eh - CARD.ch) / 2 + CARD.pi + CARD.pp + CARD.sl / 2;
  const dx = Math.round(seatX - CARD.ew / 2);
  const dy = Math.round(seatY - (CARD.fd + d1));
  const { FLAP, GLOW, RISE, LEAVE, LAYBACK, LAND, HIT } = OPEN;

  setCard(p, { env: "out", kept: true });
  p.ob.classList.add("is-clip");
  const lifted = "translateY(-10px) rotate(-6deg) scale(1.14)";
  // The seal lifts, whole, and its shadow widens.
  A(p.oss, [{ transform: "none" }, { transform: lifted }], { d: 560 });
  A(p.w?.querySelector(".seal-sh.is-rest"), [{ opacity: 1 }, { opacity: 0 }], { d: 220 });
  A(p.w?.querySelector(".seal-sh.is-up"), [{ opacity: 0 }, { opacity: 1 }], { d: 220 });
  // The flap lets go and turns back; its inside comes up; its shadow strips go.
  A(p.ofHinge, [{ transform: "perspective(1600px) rotateX(0deg)" }, { transform: "perspective(1600px) rotateX(180deg)" }], { d: 900, delay: FLAP, e: "travel" });
  A(p.olHinge, [{ transform: "perspective(1600px) rotateX(-180deg)" }, { transform: "perspective(1600px) rotateX(0deg)" }], { d: 900, delay: FLAP, e: "travel" });
  A(p.ofBands, [{ opacity: 1 }, { opacity: 0 }], { d: 140, delay: 440 });
  // The envelope's contact shadow leaves as it starts to move; the card's floor comes up as the card arrives.
  A(p.roomEnv, [{ opacity: 1 }, { opacity: 0 }], { d: 140, fill: "backwards" });
  A(p.roomCard, [{ opacity: 0 }, { opacity: 1 }], { d: 560, delay: RISE, fill: "both" });
  // The envelope and the card dip to make room for the liner.
  for (const el of [p.liner, p.body, p.flap, p.sealb, p.card]) A(el, [{ transform: at(0) }, { transform: at(d1) }], { d: 900, delay: FLAP, e: "travel" });
  // The indigo bounce.
  A(p.glow, [{ opacity: 0 }, { opacity: 1 }], { d: 560, delay: GLOW });
  // The card rises into its place.
  A(p.card, [{ transform: at(d1) }, { transform: "none" }], { d: 560, delay: RISE, e: "travel", fill: "forwards" });
  // The seal leaves the envelope for the card, and squares up as it goes.
  sampled(A, p.osx, 900, RISE, (t) => {
    const u = sm5(t);
    const q = 1 - u;
    return { transform: `translate(${(2 * q * u * 0.1 * dx + u * u * dx).toFixed(2)}px, ${(2 * q * u * 0.7 * dy + u * u * dy).toFixed(2)}px)` };
  });
  sampled(
    A,
    p.oss,
    900,
    RISE,
    (t) => {
      const u = sm5(t);
      return { transform: `translateY(${(-10 * (1 - u)).toFixed(2)}px) rotate(${(-6 * (1 - u)).toFixed(2)}deg) scale(${(1.14 - 0.06 * u).toFixed(4)})` };
    },
    "forwards",
  );
  A(p.sealb, [{ opacity: 1 }, { opacity: 1 }], { d: 900, delay: RISE, fill: "backwards" });
  // The flap's inside lies back, and is gone edge-on.
  A(p.olHinge, [{ transform: "perspective(1600px) rotateX(0deg)" }, { transform: "perspective(1600px) rotateX(90deg)" }], { d: 560, delay: LAYBACK, e: "travel", fill: "forwards" });
  A(p.liner, [{ opacity: 1 }, { opacity: 1 }], { d: 560, delay: LAYBACK, fill: "backwards" });
  // The envelope leaves below the floor, opaque until it has left.
  const lv = Math.max(rest, Math.min(Math.floor(1.09 * eh), Math.ceil(rest / TRAVEL_AT((1940 - LEAVE) / 900))));
  for (const el of [p.liner, p.body, p.flap]) A(el, [{ transform: at(d1) }, { transform: at(d1 + lv) }], { d: 900, delay: LEAVE, e: "travel", fill: "forwards" });
  for (const el of [p.body, p.flap, p.liner]) A(el, [{ opacity: 1 }, { opacity: 1 }], { d: 900, delay: LEAVE, fill: "backwards" });
  A(p.olHinge, [{ opacity: 1 }, { opacity: 1 }], { d: 560, delay: LAYBACK, fill: "backwards" });
  // The card's own seal takes over at 1.08, presses and settles.
  A(p.k, [{ opacity: 0 }, { opacity: 0 }], { d: 900, delay: RISE, fill: "backwards" });
  A(p.k, [{ transform: "scale(1.08)" }, { transform: "scale(0.94)" }], { d: 80, delay: LAND, e: "travel", fill: "backwards" });
  A(p.k?.querySelector(".seal-sh.is-up"), [{ opacity: 1 }, { opacity: 0 }], { d: 80, delay: LAND, e: "travel", fill: "backwards" });
  A(p.k, [{ transform: "scale(0.94)" }, { transform: "none" }], { d: 140, delay: HIT, fill: "forwards" });
  A(p.k?.querySelector(".seal-sh.is-rest"), [{ opacity: 0 }, { opacity: 1 }], { d: 140, delay: HIT, fill: "backwards" });
  // The card gives under it.
  A(p.arrive, [{ transform: "none" }, { transform: "scale(0.985)" }], { d: 80, delay: HIT - 40, e: "travel", fill: "forwards" });
  A(p.arrive, [{ transform: "scale(0.985)" }, { transform: "none" }], { d: 220, delay: HIT + 40, fill: "forwards" });
}

/* ── The turn (the prototype's anglePath and turnAnim) ──────────────── */

export const TURN_V = 91.42;
/** One angle path with no plateau: its speed rises to one peak and falls to rest. */
export function anglePath(a0: number, a1: number, v: number, n: number, d: number) {
  return (t: number) => a1 + (a0 - a1) * (1 - sm3(t)) + v * (d / 1000) * t * Math.pow(1 - t, n);
}

/**
 * Turn the card to `to` on its angle path over d ms (900 for the turn, as the prototype). The card lifts
 * (12px, 4px small) with the angle, its painted edge shows edge-on, and its light and floor narrow. The
 * faces exchange by their own backfaces at edge-on. Returns the animations; the card carries is-turning
 * while they run.
 */
export function turnCard(p: CardParts, A: AnimFn, to: Face, d = 900, small = false, ease?: (t: number) => number) {
  const [a0, a1] = to === "back" ? [0, 180] : [180, 0];
  // The turn's own angle path; or, given a curve (the turn back), the angle eased along it.
  const f = ease ? (t: number) => a0 + (a1 - a0) * ease(t) : to === "back" ? anglePath(0, 180, TURN_V, 3, d) : anglePath(180, 0, -TURN_V, 3, d);
  const up = small ? 4 : 12;
  const rad = Math.PI / 180;
  const z = "translateZ(-2.5px) ";
  const K = (t: number) => Math.max(0, Math.min(1, Math.sin(f(t) * rad)));
  p.ob.classList.add("is-turning");
  p.ob.setAttribute("data-face", to);
  const list = [
    sampled(A, p.ob.querySelector(".turn"), d, 0, (t) => ({ transform: `${z}rotateY(${f(t).toFixed(2)}deg)` }), "none"),
    sampled(A, p.ob.querySelector(".lift"), d, 0, (t) => ({ transform: `translateY(${(-up * K(t)).toFixed(2)}px)` }), "none"),
    sampled(
      A,
      p.ob.querySelector(".rest-edge"),
      d,
      0,
      (t) => {
        const a = f(t);
        return { opacity: Math.max(0, Math.min(1, 1 - Math.min(a, 180 - a) / 24)).toFixed(3) };
      },
      "none",
    ),
    sampled(A, p.glow, d, 0, (t) => ({ transform: `scaleX(${(1 - 0.6 * K(t)).toFixed(4)})` }), "none"),
    sampled(
      A,
      p.ob.querySelector(".obj-room.is-card .obj-contact"),
      d,
      0,
      (t) => {
        const k = K(t);
        return { transform: `scaleX(${(1 - 0.9 * k).toFixed(4)})`, opacity: (1 - 0.5 * k).toFixed(3) };
      },
      "none",
    ),
  ].filter((a): a is Animation => !!a);
  const first = list[0];
  first?.finished.then(
    () => p.ob.classList.remove("is-turning"),
    () => {},
  );
  return list;
}

/** Reduced motion: the incoming face fades in over 220 above the outgoing one, which stays whole. */
export function turnCardReduced(p: CardParts, A: AnimFn, to: Face) {
  p.ob.setAttribute("data-face", to);
  const inn = p.ob.querySelector(to === "back" ? ".face-back" : ".face-front");
  const out = p.ob.querySelector(to === "back" ? ".face-front" : ".face-back");
  return [A(inn, [{ opacity: 0 }, { opacity: 1 }], { d: 220 }), A(out, [{ opacity: 1 }, { opacity: 1 }], { d: 220 })].filter((a): a is Animation => !!a);
}
