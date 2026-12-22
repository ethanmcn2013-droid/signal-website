"use client";
/**
 * The hero's wordmark, drawn in (founder, December 2026). Hand-placed, not from the canvas port. Keep
 * this file, hero-wordmark.css and hero-wordmark-data.ts in the page's hero when re-porting, with the
 * hero's paragraph and form as its children; the hero's ink ground stays in hero-signal.css.
 *
 * One indigo dot does all of it. It sets off along the baseline and the letters of "Signal Studio" are
 * drawn in its wake, one pen stroke a letter, each anchor appearing as the stroke passes it. At the
 * end of the word the ring closes around it and it parks: the mark. The construction then resolves,
 * left to right: anchors go, guides retract the way they were drawn, the outline firms to a full white
 * line. A dot drops out of the mark to the next line, returns to its start like a carriage, stands up
 * as the cursor and types the headline. It blinks once and settles as the full stop: the same dot.
 * Nothing after that moves, and nothing ever pulses or loops.
 *
 * What stays is the sheet: the baseline and x-height lines, to the edges of the screen, and the two
 * outer bounds, all very quiet. The paragraph hangs under "Signal", the form under "Studio".
 *
 * CSS draws the sheet immediately. The pen waits for the initial layout, with a bounded fallback if
 * hydration is slow or unavailable. The headline is real text in the h1 from the first byte (each
 * keystroke only changes a character's colour), so its space is held, nothing shifts, and a screen
 * reader or a translator reads the sentence as it is. The drawing is an image labelled "Signal Studio".
 *
 * The small script at the start runs before first paint. It reads ?slow=N (every time N times longer)
 * and ?rest (the settled picture). The full draw plays on every load (?again shows the short return:
 * the settled picture with the ring traced and the dot landing; ?play is still accepted and does
 * nothing). It clears the old seven-day memory key, so no browser keeps it. The page's root arrives marked as under the hero's ink with the wordmark in view (landing-v3.tsx), so the
 * header shows only its ring and dot from its first frame; the script unmarks it when the page opens elsewhere (a
 * link to a section), and an effect keeps it current. Reduced motion shows the settled picture at once (hero-wordmark.css).
 */
import { Fragment, memo, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { WORDMARK, type Guide, type Pt } from "./hero-wordmark-data";
import "./hero-signal.css";
import "./hero-wordmark.css";

const WORDS = "Project management for weddings";

/** Times in ms. The sheet starts at first paint, the pen after startup layout. */
export const T = {
  /** The sheet: baseline and x-height lines cross the screen; cap and descender lines follow. */
  sheet: 0,
  sheetDur: 440,
  hLines: 50,
  hLineStep: 50,
  hLineDur: 440,
  /** Letter-bound verticals drop in ahead of the pen, left to right. */
  vLines: 60,
  vLineSpan: 560,
  vLineDur: 300,
  /** The dot appears on the baseline, then travels; each letter is drawn as it passes. */
  pen: 90,
  penIn: 130,
  run: 190,
  runDur: 890,
  /** On a phone the word is two rows: the first, a carriage return, the second. */
  row1Dur: 400,
  backDur: 130,
  /** A letter's stroke: a base time plus its length (in wordmark units) at the pen's pace. */
  strokeBase: 70,
  strokePace: 0.15,
  /** The mark: the ring closes from six o'clock as the dot rises into it. Both end together. */
  ring: 1080,
  ringDur: 420,
  /** The refine, left to right: per letter, anchors out and the outline firms. Guides retract with it. */
  refine: 1540,
  refineStep: 30,
  refineDur: 200,
  retractDur: 220,
  /** A dot leaves the mark for the headline's baseline, returns to the line's start, and stands up. */
  drop: 1950,
  dropDur: 150,
  back: 2100,
  returnDur: 250,
  stand: 2350,
  standDur: 90,
  /** The original carriage return and typing cue. Keep the single blink at the end. */
  type: 2480,
  /** After the last word the cursor blinks once, then settles as the full stop. */
  blink: 200,
  settleDur: 280,
} as const;

/** The caption rises as the ring closes, the window 80ms later (hero-signal.css). */
export const BOARD_AT = T.ring + T.ringDur - 220;

/** A CSS cubic-bezier, both ways: progress at a time, and the time a progress is reached. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  const solve = (a: number, b: number, target: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (at(a, b, mid) < target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return {
    css: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`, // ds-allow — the three curves below, each with its reason; the letters' start times are worked out from them
    timeOf: (progress: number) => at(x1, x2, solve(y1, y2, progress)),
  };
}

/** The dot's travel: it sets off at pace and keeps it, easing only as it nears the ring, so the letters come evenly. */
const RUN = bezier(0.22, 0.12, 0.55, 1);
/** One row of the phone's two: a little firmer at both ends. */
const ROW = bezier(0.35, 0, 0.45, 1);
/** A pen stroke: decisive, no dawdling at the start, a clean landing. */
const STROKE = bezier(0.4, 0, 0.2, 1);

const { w: W, h: H, baseline, xHeight, words, glyphs, guides, mark } = WORDMARK;
const [WORD_A, WORD_B] = words;
const WA = WORD_A.x1 - WORD_A.x0;
const WB = WORD_B.x1 - WORD_B.x0;
/** On a phone: the space between the two rows, in wordmark units. */
const ROW_GAP = 14;
const ROW_2 = H + ROW_GAP;

/** When the dot reaches x on the one-line wordmark, and on the two-row one. */
const wideAt = (x: number) => T.run + RUN.timeOf(Math.min(1, x / mark.cx)) * T.runDur;
const row2Dur = T.runDur - T.row1Dur - T.backDur;
const narrowAt = (x: number, word: 0 | 1) =>
  word === 0
    ? T.run + ROW.timeOf(Math.min(1, x / WA)) * T.row1Dur
    : T.run + T.row1Dur + T.backDur + ROW.timeOf(Math.min(1, (x - WORD_B.x0) / (mark.cx - WORD_B.x0))) * row2Dur;

const strokeDur = (len: number) => Math.round(T.strokeBase + len * T.strokePace);
/** The mark is the last thing refined. */
const refineAt = (i: number) => T.refine + i * T.refineStep;
export const REFINED_AT = refineAt(glyphs.length) + T.refineDur;

/** Deterministic keystroke times (server and browser agree): quick, uneven, a breath between words. */
function keystrokes(): number[] {
  let seed = 0x5eed;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: number[] = [];
  let t = T.type;
  for (let i = 0; i < WORDS.length; i++) {
    const ch = WORDS[i];
    const prev = WORDS[i - 1];
    if (i > 0) {
      let gap = 27 + rand() * 20; // 27 to 47ms a key
      if (prev === " ") gap += 22 + rand() * 22; // the start of a word
      if (ch === "w" && prev === " ") gap += 30; // a held breath before "weddings"
      t += gap;
    }
    out.push(Math.round(t));
  }
  return out;
}

const KEYS = keystrokes();
/** When the last letter lands; the cursor's blink and its settling run from here. */
export const TYPED_AT = KEYS[KEYS.length - 1];
const TAIL = 2 * T.blink + T.settleDur;
/** When everything is at rest. */
export const DONE_AT = TYPED_AT + TAIL;

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const v = (o: Record<string, string | number>) => o as Vars;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Fading stops for one guide's tail, as the wallpaper has them (power 2.4 over ten steps). */
function stops(g: Guide) {
  const [kind, x1, y1, x2, y2, tail, alpha] = g;
  const len = (kind === "h" ? x2 - x1 : y2 - y1) + 2 * tail;
  const fade = Array.from({ length: 11 }, (_, i) => [i / 10, alpha * (1 - i / 10) ** 2.4] as const);
  return [
    ...[...fade].reverse().map(([t, a]) => [((1 - t) * tail) / len, a] as const),
    ...fade.map(([t, a]) => [(len - tail + t * tail) / len, a] as const),
  ];
}

/** A guide's two ends, tails included. */
function ends([kind, x1, y1, x2, y2, tail]: Guide) {
  return kind === "h" ? { sx: x1 - tail, sy: y1, ex: x2 + tail, ey: y2 } : { sx: x1, sy: y1 - tail, ex: x2, ey: y2 + tail };
}

/**
 * The construction lines of one word. A line fades along its length and not across it, so lines of one length and
 * tone share one gradient: the 22 uprights had one each, and their stops were a third of everything a browser had to
 * style before it could show the page.
 */
function Guides({ list, id, only }: { list: Guide[]; id: string; only?: "narrow" }) {
  const fades: string[] = [];
  return (
    <>
      {list.map((g, i) => {
        const [kind, , , , , , alpha, purple] = g;
        const { sx, sy, ex, ey } = ends(g);
        const key = `${kind} ${kind === "h" ? `${sx} ${ex}` : `${sy} ${ey}`} ${alpha} ${purple}`;
        const first = !fades.includes(key);
        if (first) fades.push(key);
        const fade = `${id}${fades.indexOf(key)}`;
        return (
          <Fragment key={i}>
            {first ? (
              <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1={sx} y1={sy} x2={ex} y2={ey}>
                {stops(g).map(([o, a], k) => (
                  <stop key={k} offset={o.toFixed(4)} className={purple ? "hw-gs-p" : "hw-gs"} stopOpacity={a.toFixed(4)} />
                ))}
              </linearGradient>
            ) : null}
            <GuideLine g={g} fade={fade} only={only} />
          </Fragment>
        );
      })}
    </>
  );
}

/**
 * One construction line. It draws from its start (the mark's own centre lines open from their middle)
 * and retracts the same way: horizontals off to the right, verticals on down.
 */
function GuideLine({ g, fade, only }: { g: Guide; fade: string; only?: "narrow" }) {
  const [kind, x1, y1, , , , , purple] = g;
  const { sx, sy, ex, ey } = ends(g);
  const frac = x1 / W;
  const delay = purple ? T.ring - 120 : kind === "h" ? T.hLines + (y1 > H / 2 ? T.hLineStep : 0) : T.vLines + frac * T.vLineSpan;
  const dur = purple ? 320 : kind === "h" ? T.hLineDur : T.vLineDur;
  const out = purple ? refineAt(glyphs.length) : kind === "h" ? T.refine : T.refine + frac * (glyphs.length * T.refineStep);
  const outDur = kind === "h" && !purple ? glyphs.length * T.refineStep + T.refineDur : T.retractDur;
  return (
    <line
      className={`hw-gl hw-gl-${purple ? "p" : kind}${only ? " hw-narrow" : ""}`}
      x1={sx}
      y1={sy}
      x2={ex}
      y2={ey}
      stroke={`url(#${fade})`}
      style={v({ "--d": Math.round(delay), "--dur": dur, "--o": Math.round(out), "--odur": outDur })}
    />
  );
}

/** A letter's points. Each anchor (square) and its handles arrive as the pen's stroke reaches them. */
function Points({ pts, dur }: { pts: Pt[]; dur: number }) {
  return (
    <>
      {pts.map(([x, y, frac, anchor, ...hs], k) => {
        const handles = Array.from({ length: hs.length / 2 }, (_, n) => [hs[2 * n], hs[2 * n + 1]]);
        return (
          <g key={k} className="hw-pt" style={v({ "--at": Math.round(STROKE.timeOf(frac) * dur) })}>
            {handles.length ? <path className="hw-hl" d={handles.map(([c, d]) => `M${x} ${y}L${c} ${d}`).join("")} /> : null}
            {handles.length ? <path className="hw-hd" d={handles.map(([c, d]) => `M${c} ${d}h0`).join("")} /> : null}
            {anchor ? <path className="hw-an" d={`M${x} ${y}h0`} /> : null}
          </g>
        );
      })}
    </>
  );
}

/** One word's letters: each a group with its own start (one line, and two rows) and refine times. */
function Letters({ word }: { word: 0 | 1 }) {
  return (
    <>
      {glyphs.map((g, i) => {
        if (g.word !== word) return null;
        const dur = strokeDur(g.len);
        return (
          <g
            key={i}
            className="hw-g"
            style={v({ "--dw": Math.round(wideAt(g.x0)), "--dn": Math.round(narrowAt(g.x0, g.word)), "--ld": dur, "--f": refineAt(i) })}
          >
            <path className="hw-l" d={g.d} pathLength={1} />
            <g className="hw-pts">
              <Points pts={g.pts} dur={dur} />
            </g>
          </g>
        );
      })}
    </>
  );
}

/** The dot's stations, as transforms from its parked place in the ring (in wordmark units). */
const station = (x: number, y: number) => `translate(${r2(x - mark.cx)}px, ${r2(y - mark.cy)}px) scale(var(--hw-pen))`;
const RING_FOOT = mark.cy + mark.r;

/** The rest of the timeline and the geometry, handed to hero-wordmark.css. */
const VARS = v({
  "--wa": r2(WA),
  "--wb": r2(WB),
  "--gap": r2(WORD_B.x0 - WORD_A.x1),
  "--h": H,
  "--row-gap": ROW_GAP,
  "--base": baseline,
  "--xh": xHeight,
  "--mx": mark.cx,
  "--my": mark.cy,
  "--mr": mark.dot,
  "--bx": WORD_B.x0,
  "--row2": ROW_2,
  "--sheet": T.sheet,
  "--sheet-dur": T.sheetDur,
  "--pen-at": T.pen,
  "--pen-in": T.penIn,
  "--run": T.run,
  "--run-dur": T.runDur,
  "--row1-dur": T.row1Dur,
  "--back-dur": T.backDur,
  "--row2-dur": row2Dur,
  "--ring": T.ring,
  "--ring-dur": T.ringDur,
  "--refine": T.refine,
  "--refine-dur": T.refineDur,
  "--refine-all": glyphs.length * T.refineStep + T.refineDur,
  "--f-mark": refineAt(glyphs.length),
  "--drop": T.drop,
  "--drop-dur": T.dropDur,
  "--ret": T.back,
  "--ret-dur": T.returnDur,
  "--stand": T.stand,
  "--stand-dur": T.standDur,
  "--type": T.type,
  "--typed": TYPED_AT,
  "--tail": TAIL,
  "--settle": T.settleDur,
  "--run-ease": RUN.css,
  "--row-ease": ROW.css,
  "--stroke-ease": STROKE.css,
  // one line: along the baseline to the ring's foot
  "--pw0": station(0, baseline),
  "--pw1": station(mark.cx, RING_FOOT),
  // two rows: the first, back to the start of the second, along it to the ring's foot
  "--pn0": station(WORD_B.x0, baseline - ROW_2),
  "--pn1": station(WORD_B.x0 + WA, baseline - ROW_2),
  "--pn2": station(WORD_B.x0, baseline),
});

const BOOT = `(function(){var e=document.getElementById("hw");if(!e)return;try{var q=new URLSearchParams(location.search),s=parseFloat(q.get("slow")),r=q.get("rest");if(s>1)e.style.setProperty("--hw-slow",String(Math.min(20,s)));if(r!==null&&r!=="0"&&r!=="false")e.setAttribute("data-hw","rest");else if(q.has("again"))e.setAttribute("data-hw","again")}catch(x){}try{localStorage.removeItem("ss-hero-drawn")}catch(x){}var o=e.closest(".ss")||e,h=location.hash;if(h&&h!=="#top"&&h!=="#tasks"){o.removeAttribute("data-wm");o.removeAttribute("data-under-ink")}
if(!e.hasAttribute("data-hw")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(!h||h==="#top"||h==="#tasks")){
  e.setAttribute("data-prep","");
  setTimeout(function(){e.removeAttribute("data-prep")},1200);
}})()`;

/** The drawing and the headline never change. They are kept apart from the form below them, so a key typed there does not
 *  go over their thousand parts again. */
const Drawing = memo(function Drawing() {
  const horizontals = guides.filter((g) => g[0] === "h" && !g[7]);
  return (
    <div className="hw-stage" role="img" aria-label="Signal Studio">
      {/* the sheet's baseline and x-height lines, to the edges of the screen: they stay too */}
      <span className="hw-rule hw-rule-x" aria-hidden="true" />
      <span className="hw-rule hw-rule-b" aria-hidden="true" />
      <span className="hw-rule hw-rule-x hw-rule-2" aria-hidden="true" />
      <span className="hw-rule hw-rule-b hw-rule-2" aria-hidden="true" />
      <svg className="hw-svg hw-sv-a" viewBox={`${WORD_A.x0} 0 ${r2(WA)} ${H}`} width={r2(WA)} height={H} focusable="false" aria-hidden="true">
        <g className="hw-scaf hw-lines">
          <Guides list={[...horizontals, ...guides.filter((g) => g[0] === "v" && g[8] === 0)]} id="hw-ga" />
        </g>
        <Letters word={0} />
      </svg>
      <svg className="hw-svg hw-sv-b" viewBox={`${WORD_B.x0} 0 ${r2(WB)} ${H}`} width={r2(WB)} height={H} focusable="false" aria-hidden="true">
        <g className="hw-scaf hw-lines">
          <Guides list={horizontals.map((g) => ["h", WORD_B.x0, g[2], W, g[4], g[5], g[6], 0, 1])} id="hw-gn" only="narrow" />
          <Guides list={guides.filter((g) => g[8] === 1)} id="hw-gb" />
        </g>
        <Letters word={1} />
        <g className="hw-g hw-g-mark" style={v({ "--ld": T.ringDur, "--f": refineAt(glyphs.length) })}>
          <circle className="hw-ring" cx={mark.cx} cy={mark.cy} r={r2(mark.r - 1.1)} pathLength={1} transform={`rotate(90 ${mark.cx} ${mark.cy})`} />
          <g className="hw-pts">
            <Points pts={mark.pts} dur={T.ringDur} />
          </g>
        </g>
        <circle className="hw-dot" cx={mark.cx} cy={mark.cy} r={mark.dot} />
      </svg>
    </div>
  );
});

const Headline = memo(function Headline() {
  return (
    <h1 className="h1 hw-line" id="hero-title">
      <span className="hw-k hw-k0" aria-hidden="true" />
      {Array.from(WORDS).map((ch, i) => (
        <span key={i} className="hw-k" style={v({ "--t": KEYS[i], "--dt": (KEYS[i + 1] ?? KEYS[i]) - KEYS[i] })}>
          {ch}
        </span>
      ))}
      <span className="hw-kz">
        <span className="hw-kz-t">.</span>
        <span className="hw-stop" aria-hidden="true" />
      </span>
    </h1>
  );
});

export function HeroWordmark({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // A cold renderer can spend the first few frames painting the sheet.
    // Wait for two short intervals after hydration. The inline timer bounds
    // this even on a busy machine or a background tab.
    let frame = 0;
    let last = -Infinity;
    let steady = 0;
    const ready = (now: number) => {
      if (!el.hasAttribute("data-prep")) return;
      steady = now - last <= 35 ? steady + 1 : 0;
      last = now;
      if (steady >= 2) el.removeAttribute("data-prep");
      else frame = requestAnimationFrame(ready);
    };
    if (el.hasAttribute("data-prep")) frame = requestAnimationFrame(ready);
    // The construction (anchors, handles and guides, some 500 parts) leaves the picture as soon as the last guide has
    // retracted, so the typing and the films below do not carry it on every frame. It also leaves the outline on the
    // page's own pixels: over the finished parts' layers an ordinary screen showed it a little soft, for good.
    // The rest lets go as the full stop settles, with the rules ?rest uses.
    const ended = (e: AnimationEvent) => {
      if (el.hasAttribute("data-hw")) return;
      if (e.animationName === "hw-shrink") el.setAttribute("data-built", "");
      if (e.animationName === "hw-settle") el.setAttribute("data-hw", "drawn");
    };
    el.addEventListener("animationend", ended);
    // while the wordmark is on screen the header shows only its ring and dot (site-header.css)
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : // The latest entry wins: after a fast scroll one callback can carry both the wordmark's entering and
          // its leaving, and reading the first left the header without its name (the Timeline review, ended-1920).
          new IntersectionObserver((entries) => (el.closest(".ss") ?? el).toggleAttribute("data-wm", entries[entries.length - 1].isIntersecting), { rootMargin: "-80px 0px 0px 0px", threshold: 0 });
    const stage = el.querySelector(".hw-stage");
    if (stage) io?.observe(stage);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("animationend", ended);
      io?.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="hw" id="hw" suppressHydrationWarning style={VARS}>
      {/* First, so the drawing below is styled once, already held: after it, its thousand elements were styled twice. */}
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      {/* the sheet's two outer bounds: they stay */}
      <span className="hw-bound hw-bound-l" aria-hidden="true" />
      <span className="hw-bound hw-bound-r" aria-hidden="true" />
      <Drawing />
      <Headline />
      {/* the dot that leaves the mark for the headline */}
      <span className="hw-drop" aria-hidden="true" />
      {children ? <div className="hw-below">{children}</div> : null}
    </div>
  );
}
