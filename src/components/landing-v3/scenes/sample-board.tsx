"use client";
/**
 * The sample board under the hero, as the app draws its board now (the board header tidy, round two, December
 * 2026): the top bar reads Signal Studio / Tasks / Mara & Finn with the progress meter, Share and New task; then
 * the summary line, the view tabs, and five equal columns, Done among them as a full column of its latest work.
 * Hand-placed, not from the canvas port. Keep this file, board-data.ts, board-life.ts and board-life.css, and its
 * element in .win-wrap after <HeroMessages />, when re-porting.
 *
 * The hero's messages fly onto its cards (hero-messages.tsx finds them by data-card and .bv-title), and each card a
 * message landed on keeps a small mark of where it came from. Then someone works three cards across it to Done
 * (board-life.ts), as beats of the board's film (board-film.tsx): the film kit plays, pauses, yields and resumes
 * them, and the board answers through the handle below. It is a working sample: a press on any card, or its circle,
 * ticks it done; it goes to the top of Done and the numbers move; Undo puts it back. Nothing is saved or sent.
 */
import { afterDraw } from "../motion/when-near";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { BeatCtx } from "../film/film";
import { FilmPointer, createPointer } from "../film/pointer";
import { CARRY } from "../film/pointer-path";
import { readMotion } from "../motion/scene";
import { CARDS, CARRIES, DONE_SHOWN, FINAL, LANES, START, move, openIds, pulse, titleOf, type Card, type LaneKey, type Lanes } from "./board-data";
import { EASE_APP, EASE_OUT, LIFE, PHONE_LIFE, boxIn, ghostOf, settled } from "./board-life";
import { COUPLE, VENUE } from "../sample-wedding";
import "./board-life.css";

type Shape = "empty" | "half" | "three" | "waiting" | "done";
const SHAPE: Record<LaneKey, Shape> = { todo: "empty", doing: "half", check: "three", wait: "waiting", done: "done" };
const UNDO_FOR = 9000;
const UNDO_LINGER = 3000;
/** From a tick to the card leaving its column for Done. */
const TICK_HOLD = 700;
const REACH = "cubic-bezier(0.2, 0.8, 0.2, 1)";


/* ---------- Drawing ---------- */

function Glyph({ shape, size = 16 }: { shape: Shape; size?: number }) {
  return (
    <svg className="bv-glyph" data-shape={shape} viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" focusable="false">
      {shape === "done" ? (
        <>
          <circle className="bv-disc" cx="8" cy="8" r="7" />
          <path className="bv-tick" d="M5 8.3 7.1 10.4 11 6" pathLength={1} />
        </>
      ) : (
        <>
          <circle className="bv-ring" cx="8" cy="8" r="6.25" />
          {shape === "half" ? <path className="bv-fill" d="M8 3.25a4.75 4.75 0 0 1 0 9.5Z" /> : null}
          {shape === "three" ? <path className="bv-fill" d="M8 3.25a4.75 4.75 0 1 1-4.75 4.75H8Z" /> : null}
          {shape === "waiting" ? <path className="bv-hands" d="M8 5v3.2l2 1.3" /> : null}
          <path className="bv-hover" d="M5.2 8.3 7.1 10.2 10.8 6.3" pathLength={1} />
        </>
      )}
    </svg>
  );
}

const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  analytics: <path d="M5 20v-6M12 20V5M19 20v-9" />,
  files: (
    <>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  projects: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  timeline: <path d="M4 6h9M8 12h12M4 18h7" />,
  guests: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.5A6.5 6.5 0 0 1 21.5 20" />
    </>
  ),
  money: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18M16 14.5h2" />
    </>
  ),
  seating: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.2a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.1-2.4 3.6M12 17.2h.01" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
    </>
  ),
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  bell: <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  apps: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <path d="M16.75 13.5v6.5M13.5 16.75H20" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  board: (
    <>
      <rect x="3.5" y="4" width="7" height="16" rx="1.5" />
      <path d="M14 4h5a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 19 13h-5" />
    </>
  ),
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  display: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
  comment: <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />,
  tasks: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor" stroke="none" />
      <path d="m8 12.2 2.8 2.8L16.2 9.6" stroke="var(--b-chrome)" />
    </>
  ),
} as const;

function Icon({ name, size = 15, w = 2 }: { name: keyof typeof I; size?: number; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {I[name]}
    </svg>
  );
}

function Priority({ level }: { level: "high" | "normal" }) {
  const on = level === "high" ? 3 : 2;
  return (
    <svg className="bv-pri" data-level={level} viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" focusable="false">
      {[0, 1, 2].map((i) => (
        <rect key={i} className={i < on ? "on" : "off"} x={1.5 + i * 4} y={9 - i * 3} width="3" height={4 + i * 3} rx="1" />
      ))}
    </svg>
  );
}

/** A number that drops into place when it changes (never on the first draw). */
function Roll({ v }: { v: number | string }) {
  const [first] = useState(String(v));
  const s = String(v);
  return (
    <span key={s} className={s === first ? "bv-n" : "bv-n is-roll"}>
      {s}
    </span>
  );
}

/** A percentage that counts to its new value, over `ms` (at once when `ms` is 0). */
function CountUp({ v, ms }: { v: number; ms: number }) {
  const [shown, setShown] = useState<number | null>(null);
  const prev = useRef(v);
  useLayoutEffect(() => {
    const a = prev.current;
    prev.current = v;
    if (a === v || ms <= 0) return;
    // Before the first paint of the new value, so it never shows ahead of the count.
    setShown(a);
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setShown(p < 1 ? Math.round(a + (v - a) * (1 - Math.pow(1 - p, 3))) : null);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v, ms]);
  return <>{shown ?? v}</>;
}

function Face({ who, tone }: { who: string; tone: string }) {
  return (
    <span className="bv-face" data-artwork="" style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone}-fg)` } as CSSProperties}>
      {who}
    </span>
  );
}

/** The mark of the message a card came from (board-data.ts source): a chat bubble, an envelope or a phone. */
function SourceMark({ source }: { source: NonNullable<Card["source"]> }) {
  return (
    <span className="bv-src" data-look={source.look}>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
        {source.look === "mail" ? (
          <>
            <rect x="1.25" y="2.5" width="9.5" height="7" rx="1.4" />
            <path d="M1.8 3.4 6 6.3l4.2-2.9" />
          </>
        ) : source.look === "call" ? (
          <path d="M3 1.6h1.7l.8 2.2-1.1.8a5.6 5.6 0 0 0 2.9 2.9l.8-1.1 2.2.8v1.7a1.1 1.1 0 0 1-1.2 1.1A8.3 8.3 0 0 1 1.9 2.8 1.1 1.1 0 0 1 3 1.6z" />
        ) : (
          <>
            <path d="M1.3 2.6a1.2 1.2 0 0 1 1.2-1.2h4.6a1.2 1.2 0 0 1 1.2 1.2v2.7a1.2 1.2 0 0 1-1.2 1.2H4.2L2.3 8V6.5h0a1.2 1.2 0 0 1-1-1.2z" />
            <path d="M9.6 4.4a1.2 1.2 0 0 1 1.1 1.2v2.7a1.2 1.2 0 0 1-1.1 1.2v1.4L8 9.5H6.1a1.2 1.2 0 0 1-1.1-.8" />
          </>
        )}
      </svg>
    </span>
  );
}

/** A number that lands with a small pulse when it changes (never on the first draw). */
function Bump({ v, className, children }: { v: number | string; className?: string; children: ReactNode }) {
  const [first] = useState(String(v));
  const s = String(v);
  return (
    <span key={s} className={[className, s === first ? "" : "is-bump"].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}

type CardView = {
  shape: Shape;
  ticked: boolean;
  placed: boolean;
  cue: boolean;
  tap: boolean;
  hidden: boolean;
  tab: number;
  onTick?: (id: string, e: MouseEvent) => void;
};

/** What the tick button says: the card, and when it is due ("3 days late", "due Fri"). */
function tickLabel(card: Card) {
  const d = card.due;
  const when = !d ? "" : d.kind === "late" ? `, ${d.label}` : d.kind === "today" ? ", due today" : `, due ${d.label}`;
  return `Mark done: ${card.title}${when}`;
}

function CardFace({ id, card, v }: { id: string; card: Card; v: CardView }) {
  const cls = ["bv-card", v.ticked ? "is-ticked" : "", v.placed ? "is-placed" : "", v.cue ? "is-cue" : "", v.tap ? "is-tap" : "", v.hidden ? "is-gone" : "", card.source ? "has-src" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <article
      className={cls}
      onClick={(e) => {
        if (v.ticked || !v.onTick || (e.target as HTMLElement).closest(".bv-toggle")) return;
        v.onTick(id, e);
      }}
    >
      <div className="bv-main">
        <button
          type="button"
          className="bv-toggle"
          tabIndex={v.tab}
          aria-pressed={v.ticked}
          aria-label={tickLabel(card)}
          onClick={(e) => {
            e.stopPropagation();
            if (!v.ticked && v.onTick) v.onTick(id, e);
          }}
        >
          <Glyph shape={v.ticked ? "done" : v.shape} />
          {v.ticked ? (
            <span className="bv-burst" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : null}
        </button>
        <span className="bv-title" aria-hidden="true">
          {card.title}
        </span>
      </div>
      {card.waitingOn ? (
        <p className="bv-note" aria-hidden="true">
          Waiting on <b>{card.waitingOn}</b>
        </p>
      ) : null}
      <div className="bv-meta" aria-hidden="true">
        <span className="bv-chips">
          {card.due ? (
            <span className="bv-due" data-kind={card.due.kind}>
              <Icon name="calendar" size={11} w={2.2} />
              {card.due.label}
            </span>
          ) : null}
          {card.priority ? <Priority level={card.priority} /> : null}
          {card.label ? (
            <span className="bv-label" data-tone={card.label.tone}>
              <i />
              {card.label.name}
            </span>
          ) : null}
          {card.source ? <SourceMark source={card.source} /> : null}
        </span>
        <span className="bv-end">
          {card.comments ? (
            <span className="bv-count">
              <Icon name="comment" size={12} w={2} />
              {card.comments}
            </span>
          ) : null}
          {card.faces.map(([who, tone]) => (
            <Face key={who} who={who} tone={tone} />
          ))}
        </span>
      </div>
      {card.source ? (
        <span className="bv-tip" aria-hidden="true">
          {card.source.line}
        </span>
      ) : null}
    </article>
  );
}

/* ---------- The board ---------- */

type Item = { id: string; mode: "card" | "trail" | "slot" | "row" | "shut"; fresh?: boolean };
type Carry = { id: string; to: LaneKey; h: number };
type Finishing = { id: string; phase: "card" | "tick" | "row" };

const without = (lanes: Lanes, id: string): Lanes => {
  const next = {} as Record<LaneKey, string[]>;
  for (const k of Object.keys(lanes) as LaneKey[]) next[k] = lanes[k].filter((x) => x !== id);
  return next;
};
const laneOf = (lanes: Lanes, id: string) => (Object.keys(lanes) as LaneKey[]).find((k) => lanes[k].includes(id));
const FILM_IDS: readonly string[] = CARRIES.map((c) => c.id);
/** The Done moment's steps, in order: the circle, Done's count, the "of" count, the bar. */
const STAGE = { card: 0, tick: 1, count: 2, sum: 3, bar: 4, all: 9 } as const;

/** How the film drives the board (board-film.tsx). Every time is film time; the kit pauses and slows it. */
export type BoardHandle = {
  /** The film's first frame: the board as the messages find it, nothing in the air. */
  prime(): void;
  /**
   * Bring the board forward to a beat's finished picture, never back: 1, the messages have landed (whatever is in the
   * air lands); 2 or more, the working moment is done (the three moves made, unless the visitor took the board over).
   */
  advance(stage: number): void;
  /** The rest picture: the board after the three moves, still. */
  rest(): void;
  /** The working moment, from wherever it got to. `from` is the card the last message landed on. */
  runWork(ctx: BeatCtx, from: string | null): void;
  /** The board is the visitor's: the first open card's circle asks once. */
  runYours(ctx: BeatCtx): void;
  /** The visitor's own pointer moved on the board: the drawn one fades, and a card in the air lands. */
  yieldNow(): void;
  /** The visitor ticked a card while the film played: from now the film never moves a card. */
  takeover(): void;
};

export type BoardProps = {
  /** The visitor ticked a card (board-film.tsx hands the board over if the film is playing). */
  onVisitorTick?: () => void;
  /** The visitor pressed the board while a card was in the air: the film yields. */
  onInterrupt?: () => void;
};

export const SampleBoard = forwardRef<BoardHandle, BoardProps>(function SampleBoard({ onVisitorTick, onInterrupt }, handle) {
  const winRef = useRef<HTMLDivElement>(null);
  const [lanes, setLanes] = useState<Lanes>(FINAL);
  const [carry, setCarry] = useState<Carry | null>(null);
  const [trail, setTrail] = useState<Record<string, { lane: LaneKey; index: number }>>({});
  const [drop, setDrop] = useState<LaneKey | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const [finishing, setFinishing] = useState<Finishing | null>(null);
  const [stage, setStage] = useState<number>(STAGE.all);
  const [ticked, setTicked] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [toast, setToast] = useState<string[]>([]);
  /** The scripted tick's toast on a phone: words only, no Undo. */
  const [note, setNote] = useState<string | null>(null);
  const [say, setSay] = useState("");
  const [cue, setCue] = useState<string | null>(null);
  const [tap, setTap] = useState<string | null>(null);
  const [rover, setRover] = useState<string | null>(null);
  const [meterMs, setMeterMs] = useState(0);
  /** The card in the air: out of its column, but still counted where it was until it lands. */
  const [air, setAir] = useState<{ id: string; from: LaneKey } | null>(null);

  const lanesRef = useRef(lanes);
  useLayoutEffect(() => {
    lanesRef.current = lanes;
  }, [lanes]);
  /** The visitor's own timers (ticks, Undo, toast) and the yield's landings: never the film's. */
  const timers = useRef<number[]>([]);
  const ghost = useRef<{ el: HTMLElement; id: string; to: LaneKey; finale: boolean; i: number } | null>(null);
  /** How far the film has got, so a beat played again carries on rather than starts over. */
  const prog = useRef({ moves: 0, paid: false, phone: false, takeover: false });
  const slowRef = useRef(1);
  const swallow = useRef(0);
  // The pointer of whoever is using the board: the film kit's drawn pointer (film/pointer.tsx), at its defaults.
  // Its animations go to the beat playing (ctx.track), so the film pauses, slows and cancels them.
  const ctxRef = useRef<BeatCtx | null>(null);
  const ptrEl = useRef<HTMLSpanElement>(null);
  const [pointer] = useState(() => createPointer());
  useEffect(() => {
    pointer.configure({
      element: () => ptrEl.current,
      track: (a) => {
        const c = ctxRef.current;
        return c && !c.cancelled ? c.track(a) : a;
      },
    });
  }, [pointer]);
  const undoFrom = useRef<Record<string, { lane: LaneKey; index: number }>>({});
  const tickT = useRef<Record<string, number>>({});
  const toastT = useRef(0);
  const undoUntil = useRef(0);

  const later = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timers.current.push(t);
    return t;
  }, []);
  const $ = (sel: string) => winRef.current?.querySelector<HTMLElement>(sel) ?? null;
  const cardEl = (id: string) => $(`[data-card="${id}"] .bv-card`);

  useEffect(() => {
    const m = readMotion();
    slowRef.current = m.slow;
    if (m.slow !== 1) winRef.current?.style.setProperty("--b-slow", String(m.slow)); // board-life.css says 1
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ?slow is read once, on the client
    setMeterMs(LIFE.meter * m.slow);
    const ts = timers;
    return () => {
      ts.current.forEach(clearTimeout);
      ts.current = [];
      ghost.current?.el.remove();
      ghost.current = null;
    };
  }, []);

  /* ---------- the window's height: its tallest column, at any point of the film, plus 24px ---------- */

  const heights = useRef<Record<string, number>>({});
  useEffect(() => {
    const target = winRef.current;
    if (!target) return;
    return afterDraw(target, function setup() {
      const win = winRef.current;
      const wrap = win?.closest<HTMLElement>(".win-wrap");
      if (!win || !wrap) return;
      const fit = () => {
        const lanesEl = win.querySelector<HTMLElement>(".bv-lanes");
        if (!lanesEl || !win.offsetHeight) return;
        const k = win.getBoundingClientRect().height / win.offsetHeight || 1;
        const hs = heights.current;
        for (const w of Array.from(win.querySelectorAll<HTMLElement>('[data-lane]:not([data-lane="done"]) [data-card]'))) {
          const height = w.offsetHeight;
          if (w.dataset.card && height > 20) hs[w.dataset.card] = height;
        }
        const known = Object.values(hs).sort((a, b) => a - b);
        if (!known.length) return;
        const mid = known[Math.floor(known.length / 2)];
        const h = (id: string) => hs[id] ?? mid;
        const now = lanesRef.current;
        const todo = win.querySelector<HTMLElement>('[data-lane="todo"]');
        const done = win.querySelector<HTMLElement>('[data-lane="done"]');
        if (!todo || !done) return;
        // a column's own frame (header, padding, Add a task): its height less its cards'
        const frame = todo.offsetHeight - now.todo.reduce((n, id) => n + h(id), 0);
        // every arrangement the film passes through, with a card set down at the top of its new column (a phone's
        // film ticks one card in place, so its window is sized to that, not to the computer's carries: round 3, PR 5)
        const phone = window.matchMedia("(max-width: 760px)").matches;
        // (a phone starts from the finished carries, FINAL, as prime() sets it)
        let stage = START;
        const stages = phone ? [FINAL, move(FINAL, FINAL.todo[0], "done")] : [START];
        if (!phone) for (const c of CARRIES) stages.push((stage = move(stage, c.id, c.to)));
        let tallest = done.offsetHeight;
        for (const st of stages) for (const key of ["todo", "doing", "check", "wait"] as const) tallest = Math.max(tallest, frame + st[key].reduce((n, id) => n + h(id), 0));
        // A phone shows one column, To do: the window is sized to it alone, with no foot of its own (eval run 1: sized to
        // the tallest column out of sight plus a foot for the toast, it left a blank under To do and pushed the film
        // bar off the screen). The toast comes once the ticked card has folded away, into the room it leaves. A column
        // swiped to that runs longer goes under the window's faded foot (landing-v3.css).
        if (phone) tallest = Math.max(...stages.map((st) => frame + st.todo.reduce((n, id) => n + h(id), 0)));
        const top = (todo.getBoundingClientRect().top - win.getBoundingClientRect().top) / k;
        const foot = 0;
        wrap.style.setProperty("--bv-h", `${Math.ceil(top + tallest + 24 + 8 + foot)}px`);
      };
      fit();
      let t = 0;
      const onResize = () => {
        window.clearTimeout(t);
        t = window.setTimeout(fit, 120);
      };
      window.addEventListener("resize", onResize);
      if (document.fonts?.status === "loading") void document.fonts.ready.then(() => { if (win.isConnected) fit(); });
      return () => {
        window.removeEventListener("resize", onResize);
        window.clearTimeout(t);
      };
    });
  }, []);

  /* ---------- the reader's tick ---------- */

  const tick = useCallback(
    (id: string, opts: { kb?: boolean } = {}) => {
      const from = laneOf(lanesRef.current, id);
      if (!from || from === "done") return;
      const index = lanesRef.current[from].indexOf(id);
      setTicked((t) => (t.includes(id) ? t : t.concat(id)));
      setSay(`${titleOf(id)} marked done. Undo is in the message at the foot of the board.`);
      setNote(null);
      setToast((t) => t.concat(id));
      undoUntil.current = Date.now() + UNDO_FOR;
      window.clearTimeout(toastT.current);
      toastT.current = later(() => setToast([]), UNDO_FOR);
      setCue(null);
      tickT.current[id] = later(() => {
        undoFrom.current[id] = { lane: from, index };
        // keyboard: focus goes on to the next card, as it would in the app
        const vis = openIds(lanesRef.current);
        const next = vis[vis.indexOf(id) + 1] ?? vis[vis.indexOf(id) - 1];
        setLanes((l) => move(l, id, "done"));
        setTrail((t) => ({ ...t, [id]: { lane: from, index } }));
        setTicked((t) => t.filter((x) => x !== id));
        setFresh((f) => f.concat(id));
        if (opts.kb && next) {
          setRover(next);
          later(() => cardEl(next)?.querySelector<HTMLElement>(".bv-toggle")?.focus(), 30);
        }
        later(() => {
          setTrail((t) => {
            const n = { ...t };
            delete n[id];
            return n;
          });
          setFresh((f) => f.filter((x) => x !== id));
        }, 420);
      }, TICK_HOLD);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later],
  );

  const undo = () => {
    const ids = toast;
    if (!ids.length) return;
    window.clearTimeout(toastT.current);
    let l = lanesRef.current;
    for (const id of ids) {
      window.clearTimeout(tickT.current[id]);
      const back = undoFrom.current[id];
      if (back && l.done.includes(id)) l = move(l, id, back.lane, Math.min(back.index, l[back.lane].length));
    }
    setLanes(l);
    setTicked((t) => t.filter((x) => !ids.includes(x)));
    setFresh((f) => f.concat(ids));
    later(() => setFresh((f) => f.filter((x) => !ids.includes(x))), 420);
    setToast([]);
    setSay(ids.length === 1 ? `${titleOf(ids[0])} is back on the board.` : `${ids.length} cards are back on the board.`);
    setRover(ids[0]);
    later(() => cardEl(ids[0])?.querySelector<HTMLElement>(".bv-toggle")?.focus(), 40);
  };

  /* ---------- the working moment (board-life.ts), as the film's beats ---------- */

  useImperativeHandle(handle, () => {
    /** The track shows all five columns, or scrolls sideways (a phone, a narrow window). */
    const isWhole = () => {
      const win = winRef.current;
      const track = win?.querySelector<HTMLElement>(".bv-lanes");
      const lastLane = win?.querySelector<HTMLElement>('[data-lane="done"]');
      return !!(track && lastLane && lastLane.getBoundingClientRect().right <= track.getBoundingClientRect().right + 1);
    };
    const filmTrail = (t: Record<string, { lane: LaneKey; index: number }>) => {
      const n = { ...t };
      for (const id of FILM_IDS) delete n[id];
      return n;
    };

    /** Takes the film's own marks off the board; a card in the air is set down where it was going. */
    const clearFilm = () => {
      const s = prog.current;
      pointer.hide();
      const g = ghost.current;
      ghost.current = null;
      if (g) {
        g.el.remove();
        if (s.moves <= g.i) s.moves = g.i + 1;
        if (g.finale) s.paid = true;
      }
      flushSync(() => {
        if (g) setLanes((l) => (l[g.to].includes(g.id) ? l : move(l, g.id, g.to)));
        setAir(null);
        setCarry(null);
        setDrop(null);
        setPlaced(null);
        setFinishing(null);
        setStage(STAGE.all);
        setCue(null);
        setTap(null);
        setTrail(filmTrail);
      });
      if (s.moves >= CARRIES.length) s.paid = true;
    };

    /** The pointer's hand: where the last message landed, or where it last let a card go, or over To do. */
    const handAt = (from: string | null) => {
      const win = winRef.current!;
      const last = prog.current.moves > 0 ? CARRIES[prog.current.moves - 1].id : from;
      const el = last ? $(`[data-card="${last}"] .bv-title`) : null;
      if (el) {
        const b = boxIn(el, win);
        return { x: b.x + Math.min(b.w * 0.5, 120), y: b.y + b.h * 0.7 };
      }
      const lane = $('[data-lane="todo"]');
      const b = lane ? boxIn(lane, win) : { x: 200, y: 300, w: 0, h: 0 };
      return { x: b.x + b.w * 0.78, y: b.y + b.h * 0.7 };
    };

    /** One move: reach, press and lift, carry, slot, set down. S is its start, in the beat's time. */
    const moveAt = (ctx: BeatCtx, i: number, S: number) => {
      const c = CARRIES[i];
      const finale = c.to === "done";
      const win = winRef.current!;
      const press = S + LIFE.reach[i];
      const fly = press + LIFE.press;
      const land = fly + LIFE.carry[i] + CARRY.trail;
      ctx.at(S, () => {
        const el = cardEl(c.id);
        if (!el) return;
        const box = boxIn(el, win);
        pointer.moveTo({ x: box.x + Math.min(box.w * 0.56, 150), y: box.y + 24 }, { ms: LIFE.reach[i] });
      });
      // pressed: the card lifts off its column, which closes up behind it
      ctx.at(press, () => {
        const el = cardEl(c.id);
        if (!el) return;
        pointer.press();
        const { ghost: g } = ghostOf(el, win);
        ghost.current = { el: g, id: c.id, to: c.to, finale, i };
        ctx.track(
          g.animate(
            [
              { scale: "1", boxShadow: "var(--b-rest)" },
              { scale: "1.02", boxShadow: "var(--b-lift)" },
            ],
            { duration: LIFE.press, easing: EASE_APP, fill: "forwards" },
          ),
        );
        const index = lanesRef.current[c.from].indexOf(c.id);
        setLanes((l) => without(l, c.id));
        setAir({ id: c.id, from: c.from });
        setTrail((t) => ({ ...t, [c.id]: { lane: c.from, index } }));
      });
      // carried to the top of its new column with the pointer: it trails by 50ms and leans into the move
      ctx.at(fly, () => {
        const g = ghost.current;
        const first = $(`[data-lane="${c.to}"] .bv-w`) ?? $(`[data-lane="${c.to}"] .bv-body`);
        if (!g || !first) return;
        const from = { x: parseFloat(g.el.style.left), y: parseFloat(g.el.style.top) };
        const to = boxIn(first, win);
        const p = pointer.pos;
        pointer.moveTo({ x: p.x + to.x - from.x, y: p.y + to.y - from.y }, { ms: LIFE.carry[i], easing: "cubic-bezier(0.3, 0, 0.15, 1)" });
        pointer.carry(g.el, from, to, { ms: LIFE.carry[i] });
      });
      // over its new column: the column lights and opens a place, and the cards below make room
      ctx.at(fly + LIFE.carry[i] * LIFE.slot, () => {
        const g = ghost.current;
        if (!g) return;
        setDrop(c.to);
        setCarry({ id: c.id, to: c.to, h: boxIn(g.el, win).h / 1.02 });
        setTrail((t) => {
          const n = { ...t };
          delete n[c.id];
          return n;
        });
      });
      // set down: the card takes its place and settles through 1.02, 0.995, 1; the pointer lets go
      ctx.at(land, () => {
        const g = ghost.current;
        if (!g) return;
        flushSync(() => {
          setLanes((l) => move(l, c.id, c.to));
          setCarry(null);
          setDrop(null);
          setAir(null);
          if (finale) {
            setFinishing({ id: c.id, phase: "card" });
            setStage(STAGE.card);
          } else setPlaced(c.id);
        });
        g.el.remove();
        ghost.current = null;
        prog.current.moves = i + 1;
        pointer.release();
        const real = cardEl(c.id);
        if (real)
          ctx.track(
            real.animate(
              CARRY.settleScale.map((sc, j, all) => ({
                offset: j / (all.length - 1),
                scale: String(sc),
                ...(finale ? {} : { boxShadow: j === all.length - 1 ? "var(--b-rest)" : "var(--b-lift)" }),
              })),
              { duration: LIFE.settle, easing: EASE_OUT },
            ),
          );
        if (!finale) ctx.at(land + 1300, () => setPlaced((x) => (x === c.id ? null : x)));
      });
      return land;
    };

    /** The Done moment, from the instant the last card lands at L: the card, then the numbers, one by one. */
    const momentAt = (ctx: BeatCtx, L: number) => {
      const fid = CARRIES[CARRIES.length - 1].id;
      ctx.at(L + LIFE.complete, () => {
        setFinishing({ id: fid, phase: "tick" });
        setStage(STAGE.tick);
      });
      ctx.at(L + LIFE.count, () => setStage(STAGE.count));
      ctx.at(L + LIFE.sum, () => setStage(STAGE.sum));
      ctx.at(L + LIFE.bar, () => setStage(STAGE.bar));
      // it folds into Done's list
      ctx.at(L + LIFE.compact, () => {
        const w = $(`[data-lane="done"] [data-card="${fid}"]`);
        const h0 = w ? w.offsetHeight : 0;
        flushSync(() => setFinishing({ id: fid, phase: "row" }));
        if (w) {
          const h1 = w.offsetHeight;
          // its place closes to a row's height as the row fades in, in the same frames, and Done's rows below follow
          ctx.track(w.animate([{ height: `${h0}px`, overflow: "clip" }, { height: `${h1}px`, overflow: "clip" }], { duration: LIFE.fold, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }));
        }
      });
      ctx.at(L + LIFE.compact + LIFE.fold + 40, () => {
        setFinishing(null);
        setStage(STAGE.all);
        prog.current.paid = true;
      });
      // the pointer leaves; the board is the reader's 400ms later (the next beat)
      ctx.at(L + LIFE.leave, () => {
        const p = pointer.pos;
        pointer.moveTo({ x: p.x + 50, y: p.y + 80 }, { ms: 360, easing: EASE_OUT, bow: 0 });
        pointer.hide();
      });
      ctx.at(L + LIFE.leave + LIFE.cue, () => {});
    };

    /** A phone: a card in view is ticked in place, with a tap first, then the toast and Done's pill. */
    const phoneAt = (ctx: BeatCtx) => {
      const s = prog.current;
      if (s.phone) return;
      const id = lanesRef.current.todo[0];
      if (!id) return;
      const T = PHONE_LIFE.tap + PHONE_LIFE.ripple;
      ctx.at(PHONE_LIFE.tap, () => setTap(id));
      ctx.at(T, () => {
        setTap(null);
        setTicked((t) => (t.includes(id) ? t : t.concat(id)));
      });
      ctx.at(T + PHONE_LIFE.hold, () => {
        const from = laneOf(lanesRef.current, id);
        if (!from || from === "done") return;
        const index = lanesRef.current[from].indexOf(id);
        const next = move(lanesRef.current, id, "done");
        setLanes(next);
        setTicked((t) => t.filter((x) => x !== id));
        setTrail((t) => ({ ...t, [id]: { lane: from, index } }));
        setFresh((f) => f.concat(id));
        setNote(`Done. ${pulse(next).week} this week`);
        s.phone = true;
      });
      ctx.at(T + PHONE_LIFE.hold + 420, () => {
        setTrail((t) => {
          const n = { ...t };
          delete n[id];
          return n;
        });
        setFresh((f) => f.filter((x) => x !== id));
      });
      ctx.at(T + PHONE_LIFE.hold + PHONE_LIFE.toast, () => setNote(null));
    };

    return {
      prime() {
        timers.current.forEach(clearTimeout);
        timers.current = [];
        ghost.current?.el.remove();
        ghost.current = null;
        pointer.hide();
        const whole = isWhole();
        prog.current = { moves: whole ? 0 : CARRIES.length, paid: !whole, phone: false, takeover: false };
        flushSync(() => {
          setLanes(whole ? START : FINAL);
          setCarry(null);
          setTrail({});
          setDrop(null);
          setPlaced(null);
          setFinishing(null);
          setStage(STAGE.all);
          setTicked([]);
          setFresh([]);
          setToast([]);
          setNote(null);
          setSay("");
          setCue(null);
          setTap(null);
          setAir(null);
          setRover(null);
        });
      },

      advance(n) {
        clearFilm();
        const s = prog.current;
        if (n < 2 || s.takeover) return;
        if (isWhole()) {
          if (s.moves < CARRIES.length) flushSync(() => setLanes(FINAL));
        }
        s.moves = CARRIES.length;
        s.paid = true;
      },

      rest() {
        prog.current = { moves: CARRIES.length, paid: true, phone: true, takeover: false };
        pointer.hide();
        setLanes(FINAL);
      },

      runWork(ctx, from) {
        ctxRef.current = ctx;
        const s = prog.current;
        if (s.takeover || !winRef.current) return;
        if (!isWhole()) return phoneAt(ctx);
        const k0 = s.moves;
        if (k0 >= CARRIES.length && s.paid) return;
        ctx.at(LIFE.pointer, () => pointer.show(handAt(from)));
        // What is left of the moment, at its own spacing, the first of it 600ms in.
        const shift = LIFE.moves[Math.min(k0, CARRIES.length - 1)] - LIFE.moves[0];
        let L: number = LIFE.pointer;
        for (let i = k0; i < CARRIES.length; i++) L = moveAt(ctx, i, LIFE.moves[i] - shift);
        if (k0 >= CARRIES.length)
          ctx.at(0, () => {
            const fid = CARRIES[CARRIES.length - 1].id;
            setFinishing({ id: fid, phase: "card" });
            setStage(STAGE.card);
          });
        momentAt(ctx, L);
      },

      runYours(ctx) {
        ctxRef.current = ctx;
        if (prog.current.takeover) return;
        const first = openIds(lanesRef.current)[0];
        if (!first) return;
        ctx.at(0, () => setCue(first));
        ctx.at(1400, () => setCue(null));
      },

      yieldNow() {
        const win = winRef.current;
        pointer.yield();
        const g = ghost.current;
        const s = prog.current;
        const k = slowRef.current;
        if (g && win) {
          // Where it is now, held there; then it lands in its place over 200ms. Never a jump.
          const now = getComputedStyle(g.el).transform;
          g.el.getAnimations().forEach((a) => a.cancel());
          g.el.style.transform = now === "none" ? "" : now;
          g.el.style.scale = "1.02";
          g.el.style.boxShadow = "var(--b-lift)";
          const h = boxIn(g.el, win).h / 1.02;
          flushSync(() => {
            setCarry({ id: g.id, to: g.to, h });
            setDrop(null);
            setTrail((t) => {
              const n = { ...t };
              delete n[g.id];
              return n;
            });
          });
          const slot = $(`[data-lane="${g.to}"] .bv-slot`)?.parentElement?.parentElement ?? $(`[data-lane="${g.to}"] .bv-w`);
          const to = slot ? boxIn(slot, win) : { x: parseFloat(g.el.style.left), y: parseFloat(g.el.style.top) };
          const dx = to.x - parseFloat(g.el.style.left);
          const dy = to.y - parseFloat(g.el.style.top);
          const a = g.el.animate(
            [
              { transform: g.el.style.transform || "none", scale: "1.02", boxShadow: "var(--b-lift)" },
              { transform: `translate(${dx}px,${dy}px)`, scale: "1", boxShadow: "var(--b-rest)" },
            ],
            { duration: 200 * k, easing: REACH, fill: "forwards" },
          );
          ghost.current = null;
          if (s.moves <= g.i) s.moves = g.i + 1;
          void settled(a).then(() => {
            flushSync(() => {
              setLanes((l) => (l[g.to].includes(g.id) ? l : move(l, g.id, g.to)));
              setCarry(null);
              setAir(null);
              if (g.finale) {
                setFinishing(null);
                setStage(STAGE.all);
              }
            });
            g.el.remove();
            if (g.finale) s.paid = true;
          });
          return;
        }
        setDrop(null);
        // The Done moment under way: it finishes at once, its numbers rolling on.
        if (s.moves >= CARRIES.length && !s.paid) {
          setFinishing(null);
          setStage(STAGE.all);
          s.paid = true;
        }
      },

      takeover() {
        prog.current.takeover = true;
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointer]);

  /* ---------- what the board shows ---------- */

  // The numbers count a ticked card as done the moment its circle fills. The last card of the moment counts in
  // steps: Done's count, then the summary's "of" count, then the bar and its percentage.
  let counted: Lanes = lanes;
  for (const id of ticked) counted = move(counted, id, "done");
  const base = pulse(air ? move(counted, air.id, air.from) : counted);
  const held = (n: number) => (finishing && stage < n ? 1 : 0);
  const shift = (h: number) => ({ ...base, done: base.done - h, open: base.open + h, week: base.week - h, percent: Math.round(((base.done - h) / base.total) * 100) });
  const pCount = shift(held(STAGE.count));
  const pSum = shift(held(STAGE.sum));
  const pBar = shift(held(STAGE.bar));
  // The progress pill swells as its count moves (never on the first draw).
  const meterRef = useRef<HTMLSpanElement>(null);
  const firstDone = useRef(pSum.done);
  useEffect(() => {
    const el = meterRef.current;
    if (!el || pSum.done === firstDone.current) return;
    firstDone.current = pSum.done;
    el.classList.remove("is-pulse");
    void el.offsetWidth;
    el.classList.add("is-pulse");
  }, [pSum.done]);
  const vis = openIds(lanes).filter((id) => !ticked.includes(id));
  const roverId = rover && vis.includes(rover) ? rover : vis[0];

  const onTick = (id: string, e: MouseEvent) => {
    // A press that caught a card in the air lands it; it does not also tick what was under it.
    if (swallow.current) {
      swallow.current = 0;
      return;
    }
    onVisitorTick?.();
    tick(id, { kb: e.detail === 0 });
  };
  const onKey = (e: KeyboardEvent) => {
    const keys: Record<string, number | "first" | "last"> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: "first", End: "last" };
    if (!(e.key in keys) || !vis.length) return;
    const k = keys[e.key];
    const atI = Math.max(0, vis.indexOf(roverId ?? ""));
    const to = k === "first" ? 0 : k === "last" ? vis.length - 1 : Math.min(vis.length - 1, Math.max(0, atI + k));
    e.preventDefault();
    setRover(vis[to]);
    cardEl(vis[to])?.querySelector<HTMLElement>(".bv-toggle")?.focus();
  };

  const items = (key: LaneKey): Item[] => {
    if (key === "done") {
      const list: Item[] = lanes.done.map((id) => ({
        id,
        mode: finishing && finishing.id === id && finishing.phase !== "row" ? "card" : "row",
        fresh: fresh.includes(id),
      }));
      if (carry && carry.to === "done") list.unshift({ id: carry.id, mode: "slot", fresh: true });
      return list.slice(0, DONE_SHOWN + 1).map((it, i) => (i >= DONE_SHOWN ? { ...it, mode: "shut" } : it));
    }
    const list: Item[] = lanes[key].map((id) => ({ id, mode: "card", fresh: fresh.includes(id) }));
    for (const [id, t] of Object.entries(trail)) if (t.lane === key) list.splice(Math.min(t.index, list.length), 0, { id, mode: "trail" });
    if (carry && carry.to === key) list.unshift({ id: carry.id, mode: "slot", fresh: true });
    return list;
  };

  const renderItem = (key: LaneKey, it: Item) => {
    const card = CARDS[it.id];
    const wcls = ["bv-w", it.mode === "trail" || it.mode === "shut" ? "is-shut" : "", it.fresh ? "is-new" : "", it.mode === "row" || it.mode === "shut" ? "is-row" : ""]
      .filter(Boolean)
      .join(" ");
    let body: ReactNode = null;
    if (it.mode === "slot") body = <div className="bv-slot" style={{ height: `${carry ? carry.h : 80}px` }} />;
    else if ((it.mode === "row" || it.mode === "shut") && key === "done")
      body = (
        <div className={finishing && finishing.id === it.id ? "bv-row is-folded" : "bv-row"} aria-hidden="true">
          <Glyph shape="done" size={14} />
          <span className="bv-row-t">{titleOf(it.id)}</span>
        </div>
      );
    else if (card) {
      const fin = finishing && finishing.id === it.id;
      body = (
        <CardFace
          id={it.id}
          card={card}
          v={{
            shape: key === "done" ? "three" : SHAPE[key],
            ticked: ticked.includes(it.id) || (!!fin && finishing!.phase === "tick"),
            placed: placed === it.id,
            cue: cue === it.id,
            tap: tap === it.id,
            hidden: it.mode === "trail",
            tab: key !== "done" && it.mode === "card" && it.id === roverId ? 0 : -1,
            onTick: key === "done" ? undefined : onTick,
          }}
        />
      );
    }
    return (
      <div key={it.id} className={wcls} data-card={it.id}>
        <div className="bv-wi">{body}</div>
      </div>
    );
  };

  return (
    <div
      ref={winRef}
      className="win bv"
      role="group"
      aria-label={`A working sample of the task board for ${COUPLE}'s wedding at ${VENUE}`}
      data-reveal="board"
      onPointerDownCapture={() => {
        if (!ghost.current) return;
        swallow.current = 1;
        // the click that follows is the press's own; any later one is a tick again
        window.setTimeout(() => (swallow.current = 0), 800);
        onInterrupt?.();
      }}
    >
      <aside className="bv-side" aria-hidden="true">
        <span className="bv-logo">
          <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">
            <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="8" cy="8" r="3" fill="currentColor" />
          </svg>
          Signal Studio
        </span>
        <span className="bv-nav">
          <Icon name="home" />
          Home
        </span>
        <span className="bv-nav">
          <Icon name="analytics" />
          Analytics
        </span>
        <span className="bv-nav">
          <Icon name="files" />
          Files
        </span>
        <span className="bv-sec">Workspace</span>
        <span className="bv-nav">
          <Icon name="projects" />
          Projects
        </span>
        <span className="bv-nav on">
          <Icon name="tasks" />
          Tasks
        </span>
        <span className="bv-nav">
          <Icon name="timeline" />
          Timeline
        </span>
        <span className="bv-sec">Wedding hub</span>
        <span className="bv-nav">
          <Icon name="guests" />
          Guests
        </span>
        <span className="bv-nav">
          <Icon name="money" />
          Money
        </span>
        <span className="bv-nav">
          <Icon name="seating" />
          Seating
        </span>
        <span className="bv-side-foot">
          <span className="bv-nav">
            <Icon name="settings" />
            Settings
          </span>
          <Icon name="help" size={14} />
          <Icon name="sun" size={14} />
        </span>
      </aside>
      <div className="bv-panel">
        <div className="bv-top">
          <span className="bv-crumbs" aria-hidden="true">
            <span className="bv-crumb">Signal Studio</span>
            <span className="bv-slash">/</span>
            <span className="bv-crumb is-here">Tasks</span>
            <span className="bv-slash">/</span>
            <span className="bv-pill">
              <i />
              {COUPLE}
            </span>
          </span>
          <span className="bv-acts" aria-hidden="true">
            <span className="bv-meter" ref={meterRef}>
              <Bump v={pSum.done} className="bv-meter-t">
                <b>
                  <Roll v={pSum.done} />
                </b>{" "}
                of {pSum.total} done
              </Bump>
              <span className="bv-track">
                <i style={{ width: `${pBar.percent}%`, transitionDuration: `${meterMs}ms` } as CSSProperties} />
              </span>
              <Bump v={pBar.percent} className="bv-pct">
                <CountUp v={pBar.percent} ms={meterMs} />%
              </Bump>
            </span>
            {/* A phone's header: this week's done count beside the percentage, so a tick visibly goes somewhere. */}
            <span className="bv-donepill">
              <Glyph shape="done" size={13} />
              Done{" "}
              <Bump v={pSum.week} className="bv-donepill-n">
                <Roll v={pSum.week} />
              </Bump>
            </span>
            <span className="bv-act bv-share">
              <Icon name="share" size={13} />
              Share
            </span>
            <span className="bv-act bv-ico">
              <Icon name="more" size={15} />
            </span>
            <span className="bv-act bv-ico bv-x">
              <Icon name="bell" size={15} />
            </span>
            <span className="bv-act bv-ico bv-x">
              <Icon name="apps" size={15} />
            </span>
            <span className="bv-new">
              <span className="bv-new-m">
                <Icon name="plus" size={14} w={2.4} />
                <span className="bv-new-t">New task</span>
              </span>
              <span className="bv-new-c">
                <Icon name="chevron" size={12} w={2.4} />
              </span>
            </span>
            <span className="bv-me" data-artwork="">AW</span>
          </span>
        </div>
        <div className="bv-head" aria-hidden="true">
          <p className="bv-sum">
            <svg className="bv-progress-ring" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <circle cx="7" cy="7" r="5.625" stroke="var(--b-border-strong)" />
              <circle cx="7" cy="7" r="5.625" stroke="var(--b-text-2)" transform="rotate(-90 7 7)" pathLength="100" strokeDasharray={`${pBar.percent} 100`} />
            </svg>
            <span>
              <b>
                <Roll v={pSum.week} />
              </b>{" "}
              done this week
            </span>
            <span className="bv-g">
              <span className="bv-dot">·</span>
              <span>
                <b>
                  <Roll v={pSum.open} />
                </b>{" "}
                open
              </span>
            </span>
            {pSum.late ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span className="bv-late">
                  <Roll v={pSum.late} /> late
                </span>
              </span>
            ) : null}
            {pSum.today ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span>
                  <Roll v={pSum.today} /> due today
                </span>
              </span>
            ) : null}
            {pSum.undated ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span>
                  <Roll v={pSum.undated} /> with no date
                </span>
              </span>
            ) : null}
          </p>
          <div className="bv-tools">
            <span className="bv-tabs">
              <span className="bv-tab on">
                <Icon name="board" size={14} />
                Board
              </span>
              <span className="bv-tab">
                <Icon name="list" size={14} />
                List
              </span>
              <span className="bv-tab">
                <Icon name="calendar" size={14} />
                Calendar
              </span>
            </span>
            <span className="bv-tool">
              <Icon name="filter" size={14} />
              <span className="bv-tool-t">Filter</span>
            </span>
            <span className="bv-tool">
              <Icon name="display" size={14} />
              <span className="bv-tool-t">Display</span>
            </span>
          </div>
        </div>
        {/* data-clip: the lanes scroll sideways under the window's edge on purpose (scripts/landing/fit-check.mjs). */}
        <div className="bv-lanes" data-clip="ok" onKeyDown={onKey}>
          {LANES.map((lane) => {
            const n = lane.key === "done" ? pCount.done : counted[lane.key].length;
            return (
              <section key={lane.key} className={`bv-lane${drop === lane.key ? " is-drop" : ""}`} data-lane={lane.key} aria-label={`${lane.name}, ${n} ${n === 1 ? "task" : "tasks"}`}>
                <header className="bv-lane-h" aria-hidden="true">
                  <span className="bv-lane-top">
                    <span className="bv-grip">
                      <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" focusable="false">
                        <path d="M3 4h.01M7 4h.01M3 8h.01M7 8h.01M3 12h.01M7 12h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </span>
                    <Glyph shape={SHAPE[lane.key]} size={15} />
                    <b className="bv-lane-n">{lane.name}</b>
                    <Bump v={n} className="bv-lane-c">
                      <Roll v={n} />
                    </Bump>
                  </span>
                  <span className="bv-lane-note">{lane.note}</span>
                </header>
                {/* A column scrolls when its cards outgrow it (a phone's shorter board): it takes focus so the keyboard can scroll it too. */}
                <div className="bv-body" tabIndex={0}>
                  {items(lane.key).map((it) => renderItem(lane.key, it))}
                  {lane.key === "done" ? (
                    <span className="bv-all" aria-hidden="true">
                      Show all <Roll v={pCount.done} />
                    </span>
                  ) : null}
                </div>
                <span className="bv-add" aria-hidden="true">
                  <Icon name="plus" size={14} />
                  Add a task
                </span>
              </section>
            );
          })}
        </div>
      </div>
      <FilmPointer ref={ptrEl} className="bv-ptr" />
      <div
        className={`bv-toast${toast.length || note ? " on" : ""}`}
        onMouseEnter={() => window.clearTimeout(toastT.current)}
        onMouseLeave={() => {
          window.clearTimeout(toastT.current);
          if (toast.length) toastT.current = later(() => setToast([]), Math.max(UNDO_LINGER, undoUntil.current - Date.now()));
        }}
      >
        <span className="bv-toast-ck" aria-hidden="true">
          <Glyph shape="done" size={16} />
        </span>
        <span className="bv-toast-t">
          {toast.length > 1 ? `${toast.length} done` : toast.length ? "Done" : (note ?? "")}
          <span className="bv-toast-w">{toast.length === 1 ? `: ${titleOf(toast[0])}` : ""}</span>
        </span>
        {note && !toast.length ? null : (
          <button type="button" className="bv-undo" onClick={undo} tabIndex={toast.length ? 0 : -1}>
            Undo
          </button>
        )}
      </div>
      <div className="sr" role="status">
        {say}
      </div>
    </div>
  );
});
