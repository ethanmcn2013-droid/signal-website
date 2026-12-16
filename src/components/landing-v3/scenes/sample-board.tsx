"use client";
/**
 * The sample board under the hero, as the app draws its board now (the board header tidy, round two, December
 * 2026): the top bar reads Signal Studio / Tasks / Mara & Finn with the progress meter, Share and New task; then
 * the summary line, the view tabs, and five equal columns, Done among them as a full column of its latest work.
 * Hand-placed, not from the canvas port. Keep this file, board-data.ts, board-life.ts and board-life.css, and its
 * element in .win-wrap after <HeroMessages />, when re-porting.
 *
 * The hero's messages fly onto its cards (hero-messages.tsx finds them by data-card and .bv-title), then it plays
 * its working moment once (board-life.ts). It is a working sample: a press on any card, or its circle, ticks it
 * done; it goes to the top of Done and the numbers move; Undo puts it back. Nothing is saved or sent.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { readMotion } from "../motion/scene";
import { CARDS, CARRIES, DONE_SHOWN, FINAL, LANES, START, move, openIds, pulse, titleOf, type Card, type LaneKey, type Lanes } from "./board-data";
import { EASE_APP, EASE_IO, EASE_OUT, LIFE, beats, boxIn, ghostOf, settled } from "./board-life";
import "./board-life.css";

type Shape = "empty" | "half" | "three" | "waiting" | "done";
const SHAPE: Record<LaneKey, Shape> = { todo: "empty", doing: "half", check: "three", wait: "waiting", done: "done" };
const UNDO_FOR = 9000;
const UNDO_LINGER = 3000;
/** From a tick to the card leaving its column for Done. */
const TICK_HOLD = 700;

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
    <span className="bv-face" style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone}-fg)` } as CSSProperties}>
      {who}
    </span>
  );
}

type CardView = {
  shape: Shape;
  ticked: boolean;
  placed: boolean;
  cue: boolean;
  hidden: boolean;
  tab: number;
  onTick?: (id: string, e: MouseEvent) => void;
};

function CardFace({ id, card, v }: { id: string; card: Card; v: CardView }) {
  const cls = ["bv-card", v.ticked ? "is-ticked" : "", v.placed ? "is-placed" : "", v.cue ? "is-cue" : "", v.hidden ? "is-gone" : ""].filter(Boolean).join(" ");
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
          aria-label={`Mark done: ${card.title}`}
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

export function SampleBoard() {
  const winRef = useRef<HTMLDivElement>(null);
  const [lanes, setLanes] = useState<Lanes>(FINAL);
  const [carry, setCarry] = useState<Carry | null>(null);
  const [trail, setTrail] = useState<Record<string, { lane: LaneKey; index: number }>>({});
  const [drop, setDrop] = useState<LaneKey | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const [finishing, setFinishing] = useState<Finishing | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [toast, setToast] = useState<string[]>([]);
  const [say, setSay] = useState("");
  const [cue, setCue] = useState<string | null>(null);
  const [lateCue, setLateCue] = useState(false);
  const [rover, setRover] = useState<string | null>(null);
  const [meterMs, setMeterMs] = useState(0);
  /** The card in the air: out of its column, but still counted where it was until it lands. */
  const [air, setAir] = useState<{ id: string; from: LaneKey } | null>(null);

  const lanesRef = useRef(lanes);
  useLayoutEffect(() => {
    lanesRef.current = lanes;
  }, [lanes]);
  const timers = useRef<number[]>([]);
  const anims = useRef<Animation[]>([]);
  const ghost = useRef<{ el: HTMLElement; id: string; to: LaneKey; finale: boolean } | null>(null);
  const ptrPos = useRef({ x: 0, y: 0 });
  const state = useRef({ armed: false, played: false, touched: false, playing: false, dead: false, rest: false, seen: false, whole: true, slow: 1 });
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

  /* ---------- the reader's tick, and the team's ---------- */

  const tick = useCallback(
    (id: string, opts: { team?: boolean; kb?: boolean } = {}) => {
      const from = laneOf(lanesRef.current, id);
      if (!from || from === "done") return;
      const index = lanesRef.current[from].indexOf(id);
      setTicked((t) => (t.includes(id) ? t : t.concat(id)));
      if (!opts.team) {
        setSay(`${titleOf(id)} marked done. Undo is in the message at the foot of the board.`);
        setToast((t) => t.concat(id));
        undoUntil.current = Date.now() + UNDO_FOR;
        window.clearTimeout(toastT.current);
        toastT.current = later(() => setToast([]), UNDO_FOR);
      }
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

  /* ---------- the working moment (board-life.ts) ---------- */

  const ptr = () => $(".bv-ptr");
  const ptrTo = (x: number, y: number, ms: number, easing = EASE_IO) => {
    const el = ptr();
    if (!el) return;
    const a = ptrPos.current;
    anims.current.push(
      el.animate([{ transform: `translate(${a.x}px,${a.y}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: ms, easing, fill: "forwards" }),
    );
    ptrPos.current = { x, y };
  };
  const ptrPress = (down: boolean) => {
    const svg = ptr()?.firstElementChild as HTMLElement | null;
    if (!svg) return;
    anims.current.push(svg.animate([{ transform: down ? "scale(1)" : "scale(.88)" }, { transform: down ? "scale(.88)" : "scale(1)" }], { duration: 160, easing: EASE_OUT, fill: "forwards" }));
  };

  /** Ends the moment where it stands: whatever is in the air lands, and the board is coherent and still. */
  const stop = useCallback(() => {
    const s = state.current;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    anims.current.forEach((a) => a.cancel());
    anims.current = [];
    ptr()?.classList.remove("is-on");
    const g = ghost.current;
    if (g) {
      g.el.remove();
      ghost.current = null;
      setLanes((l) => (l[g.to].includes(g.id) ? l : move(l, g.id, g.to)));
      if (g.finale) setFinishing(null);
    }
    if (s.playing) {
      setAir(null);
      setCarry(null);
      setDrop(null);
      setTrail({});
      setPlaced(null);
      setFinishing((f) => (f ? null : f));
      setLateCue(false);
    }
    s.playing = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const play = useCallback(() => {
    const s = state.current;
    if (s.played || s.touched || s.dead) return;
    s.played = true;
    const m = readMotion();
    if (m.rest || m.reduced) return;
    const win = winRef.current;
    if (!win || !win.animate) return;
    const slow = m.slow;
    s.slow = slow;
    s.playing = true;
    win.style.setProperty("--b-slow", String(slow));
    setMeterMs(LIFE.meter * slow);
    const at = (ms: number, fn: () => void) =>
      later(() => {
        if (!s.touched && !s.dead) fn();
      }, ms * slow);

    // Where the board scrolls sideways, the moves would be out of sight: a card in view is ticked done in place.
    if (!s.whole) {
      at(LIFE.moves[0], () => {
        const first = lanesRef.current.todo[0];
        if (first) tick(first, { team: true });
      });
      at(LIFE.moves[0] + 2400, () => {
        s.playing = false;
      });
      return;
    }

    at(LIFE.pointer, () => {
      const lane = $('[data-lane="todo"]');
      const el = ptr();
      if (!lane || !el) return;
      const b = boxIn(lane, win);
      ptrPos.current = { x: b.x + b.w * 0.78, y: b.y + b.h * 0.7 };
      el.style.transform = `translate(${ptrPos.current.x}px,${ptrPos.current.y}px)`;
      el.classList.add("is-on");
    });

    CARRIES.forEach((c, i) => {
      const b = beats(i);
      const finale = c.to === "done";
      let lift: { dx: number; dy: number } = { dx: 0, dy: 0 };
      // the pointer goes to the card
      at(b.start, () => {
        const el = cardEl(c.id);
        if (!el) return;
        const box = boxIn(el, win);
        ptrTo(box.x + Math.min(box.w * 0.56, 150), box.y + 24, LIFE.reach * slow);
      });
      // pressed: the card lifts off its column, which closes up behind it
      at(b.press, () => {
        const el = cardEl(c.id);
        if (!el) return;
        ptrPress(true);
        const { ghost: g } = ghostOf(el, win);
        ghost.current = { el: g, id: c.id, to: c.to, finale };
        anims.current.push(
          g.animate(
            [
              { transform: "none", boxShadow: "var(--b-rest)" },
              { transform: "translateY(-2px) rotate(-0.6deg) scale(1.02)", boxShadow: "var(--b-lift)" },
            ],
            { duration: LIFE.press * slow, easing: EASE_APP, fill: "forwards" },
          ),
        );
        const index = lanesRef.current[c.from].indexOf(c.id);
        setLanes((l) => without(l, c.id));
        setAir({ id: c.id, from: c.from });
        setTrail((t) => ({ ...t, [c.id]: { lane: c.from, index } }));
      });
      // carried to the top of its new column, with the pointer
      at(b.fly, () => {
        const g = ghost.current;
        const first = $(`[data-lane="${c.to}"] .bv-w`) ?? $(`[data-lane="${c.to}"] .bv-body`);
        if (!g || !first) return;
        const from = { x: parseFloat(g.el.style.left), y: parseFloat(g.el.style.top) };
        const to = boxIn(first, win);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        lift = { dx, dy };
        const ms = LIFE.carry[i] * slow;
        anims.current.push(
          g.el.animate(
            [
              { transform: "translate(0,-2px) rotate(-0.6deg) scale(1.02)", boxShadow: "var(--b-lift)" },
              { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 10}px) rotate(1deg) scale(1.02)`, boxShadow: "var(--b-lift)", offset: 0.5 },
              { transform: `translate(${dx}px,${dy - 2}px) rotate(0deg) scale(1.02)`, boxShadow: "var(--b-lift)" },
            ],
            { duration: ms, easing: EASE_IO, fill: "forwards" },
          ),
        );
        const p = ptrPos.current;
        const el = ptr();
        if (el) {
          anims.current.push(
            el.animate(
              [
                { transform: `translate(${p.x}px,${p.y}px)` },
                { transform: `translate(${p.x + dx * 0.5}px,${p.y + dy * 0.5 - 10}px)`, offset: 0.5 },
                { transform: `translate(${p.x + dx}px,${p.y + dy - 2}px)` },
              ],
              { duration: ms, easing: EASE_IO, fill: "forwards" },
            ),
          );
          ptrPos.current = { x: p.x + dx, y: p.y + dy - 2 };
        }
      });
      // over its new column: the column lights and opens a place, and the cards below make room
      at(b.slot, () => {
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
      // set down
      at(b.land, () => {
        const g = ghost.current;
        if (!g) return;
        flushSync(() => {
          setLanes((l) => move(l, c.id, c.to));
          setCarry(null);
          setDrop(null);
          setAir(null);
          if (finale) setFinishing({ id: c.id, phase: "card" });
          else setPlaced(c.id);
        });
        ptrPress(false);
        const settle = g.el.animate(
          [
            { transform: `translate(${lift.dx}px,${lift.dy - 2}px) scale(1.02)`, boxShadow: "var(--b-lift)" },
            { transform: `translate(${lift.dx}px,${lift.dy}px) scale(1)`, boxShadow: "var(--b-rest)" },
          ],
          { duration: LIFE.settle * slow, easing: EASE_APP, fill: "forwards" },
        );
        anims.current.push(settle);
        void settled(settle).then(() => {
          if (ghost.current === g) {
            g.el.remove();
            ghost.current = null;
          }
        });
        if (!finale) later(() => setPlaced((p) => (p === c.id ? null : p)), 1300 * slow);
      });
    });

    // The last card is done: its circle fills and ticks, and the numbers move on.
    const last = beats(CARRIES.length - 1).land;
    const fid = CARRIES[CARRIES.length - 1].id;
    at(last + LIFE.complete, () => setFinishing({ id: fid, phase: "tick" }));
    at(last + LIFE.leave, () => {
      const p = ptrPos.current;
      ptrTo(p.x + 70, p.y + 120, 900 * slow, EASE_OUT);
      ptr()?.classList.remove("is-on");
    });
    // and it folds into Done's list
    at(last + LIFE.compact, () => {
      const w = $(`[data-lane="done"] [data-card="${fid}"]`);
      const h0 = w ? w.offsetHeight : 0;
      flushSync(() => setFinishing({ id: fid, phase: "row" }));
      if (w) {
        const h1 = w.offsetHeight;
        anims.current.push(
          w.animate([{ height: `${h0}px`, overflow: "clip" }, { height: `${h1}px`, overflow: "clip" }], { duration: 380 * slow, easing: EASE_IO }),
        );
      }
      later(() => {
        setFinishing(null);
        s.playing = false;
      }, 600 * slow);
    });
    at(LIFE.cue, () => {
      const first = openIds(lanesRef.current)[0];
      setLateCue(true);
      later(() => {
        if (!s.touched) setCue(first);
      }, 520 * slow);
      later(() => {
        setCue(null);
        setLateCue(false);
      }, 2600 * slow);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [later, tick]);

  useEffect(() => {
    const s = state.current;
    s.dead = false;
    s.played = false;
    const win = winRef.current;
    const wrap = win?.closest<HTMLElement>(".win-wrap");
    if (!win || !wrap) return;
    const m = readMotion();
    // The track shows all five columns, or scrolls sideways (a phone, a narrow window).
    const track = win.querySelector<HTMLElement>(".bv-lanes");
    const lastLane = win.querySelector<HTMLElement>('[data-lane="done"]');
    s.whole = !!(track && lastLane && lastLane.getBoundingClientRect().right <= track.getBoundingClientRect().right + 1);
    // The hero's messages are about to play over the board's place (the boot hides the board meanwhile): the board
    // goes back to how it was before the moment, out of sight, so the messages find their cards there.
    const boot = document.getElementById("hm-boot");
    if (!m.rest && !m.reduced && boot && boot.hasAttribute("data-own") && s.whole) {
      s.armed = true;
      setLanes(START);
    }
    const go = () => {
      if (s.rest && s.seen && (s.armed || !s.whole)) play();
    };
    const hm = wrap.querySelector(".hm");
    s.rest = !hm || hm.getAttribute("data-scene") === "rest";
    const onRest = () => {
      s.rest = true;
      go();
    };
    wrap.addEventListener("board:rest", onRest);
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (en) => {
          for (const e of en) {
            if (e.intersectionRatio >= 0.5) {
              s.seen = true;
              io?.disconnect();
              go();
            }
          }
        },
        { threshold: [0.5] },
      );
      io.observe(win);
    }
    // pressing or focusing anything on the board ends the moment for good
    const onTouch = () => {
      if (s.touched) return;
      s.touched = true;
      stop();
    };
    win.addEventListener("pointerdown", onTouch);
    win.addEventListener("focusin", onTouch);
    return () => {
      s.dead = true;
      wrap.removeEventListener("board:rest", onRest);
      win.removeEventListener("pointerdown", onTouch);
      win.removeEventListener("focusin", onTouch);
      io?.disconnect();
      timers.current.forEach(clearTimeout);
      timers.current = [];
      anims.current.forEach((a) => a.cancel());
      anims.current = [];
      ghost.current?.el.remove();
      ghost.current = null;
    };
  }, [play, stop]);

  /* ---------- what the board shows ---------- */

  // The numbers count a ticked card as done the moment its circle fills; the last card of the moment, set down in
  // Done, counts once its circle fills.
  let counted: Lanes = lanes;
  for (const id of ticked) counted = move(counted, id, "done");
  const hold = finishing && finishing.phase === "card" ? 1 : 0;
  const p0 = pulse(air ? move(counted, air.id, air.from) : counted);
  const p = { ...p0, done: p0.done - hold, open: p0.open + hold, week: p0.week - hold, percent: Math.round(((p0.done - hold) / p0.total) * 100) };
  const vis = openIds(lanes).filter((id) => !ticked.includes(id));
  const roverId = rover && vis.includes(rover) ? rover : vis[0];

  const onTick = (id: string, e: MouseEvent) => {
    state.current.touched = true;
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
    <div ref={winRef} className={`win bv${lateCue ? " is-late-cue" : ""}`} role="group" aria-label="A working sample of the task board for Mara & Finn's wedding at The Orchard" data-reveal="board">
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
              Mara &amp; Finn
            </span>
          </span>
          <span className="bv-acts" aria-hidden="true">
            <span className="bv-meter">
              <span className="bv-meter-t">
                <b>
                  <Roll v={p.done} />
                </b>{" "}
                of {p.total} done
              </span>
              <span className="bv-track">
                <i style={{ transform: `scaleX(${p.percent / 100})`, transitionDuration: `${meterMs}ms` } as CSSProperties} />
              </span>
              <span className="bv-pct">
                <CountUp v={p.percent} ms={meterMs} />%
              </span>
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
            <span className="bv-me">AW</span>
          </span>
        </div>
        <div className="bv-head" aria-hidden="true">
          <p className="bv-sum">
            <span className="bv-ring" style={{ "--p": `${p.percent}%` } as CSSProperties} />
            <span>
              <b>
                <Roll v={p.week} />
              </b>{" "}
              done this week
            </span>
            <span className="bv-g">
              <span className="bv-dot">·</span>
              <span>
                <b>
                  <Roll v={p.open} />
                </b>{" "}
                open
              </span>
            </span>
            {p.late ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span className="bv-late">
                  <Roll v={p.late} /> late
                </span>
              </span>
            ) : null}
            {p.today ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span>
                  <Roll v={p.today} /> due today
                </span>
              </span>
            ) : null}
            {p.undated ? (
              <span className="bv-g">
                <span className="bv-dot">·</span>
                <span>
                  <Roll v={p.undated} /> with no date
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
        <div className="bv-lanes" onKeyDown={onKey}>
          {LANES.map((lane) => {
            const n = counted[lane.key].length - (lane.key === "done" ? hold : 0);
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
                    <span className="bv-lane-c">
                      <Roll v={n} />
                    </span>
                  </span>
                  <span className="bv-lane-note">{lane.note}</span>
                </header>
                {/* A column scrolls when its cards outgrow it (a phone's shorter board): it takes focus so the keyboard can scroll it too. */}
                <div className="bv-body" tabIndex={0}>
                  {items(lane.key).map((it) => renderItem(lane.key, it))}
                  {lane.key === "done" ? (
                    <span className="bv-all" aria-hidden="true">
                      Show all <Roll v={p.done} />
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
      <span className="bv-ptr" aria-hidden="true">
        <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true" focusable="false">
          <path d="M4 2.6v16.6l4.3-4.1 2.8 6.4 3.1-1.4-2.8-6.3 6-.4z" />
        </svg>
      </span>
      <div
        className={`bv-toast${toast.length ? " on" : ""}`}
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
          {toast.length > 1 ? `${toast.length} done` : toast.length ? "Done" : ""}
          <span className="bv-toast-w">{toast.length === 1 ? `: ${titleOf(toast[0])}` : ""}</span>
        </span>
        <button type="button" className="bv-undo" onClick={undo} tabIndex={toast.length ? 0 : -1}>
          Undo
        </button>
      </div>
      <div className="sr" role="status">
        {say}
      </div>
    </div>
  );
}
