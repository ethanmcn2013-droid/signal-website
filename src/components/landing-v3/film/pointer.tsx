"use client";
/**
 * The drawn pointer: whoever is using the product in a film. Hand-placed, not from the canvas port. Keep
 * this file when re-porting. Ported from the sample board (sample-board.tsx, .bv-ptr), which now uses it.
 *
 * Plan: landing-review/build/00-shared-kit.md, section 5. Paths and timings are in pointer-path.ts (tested).
 *
 *   const ptr = usePointer({ track: (a) => trackRef.current(a) }); // inside a film: hand animations to ctx.track
 *   <FilmPointer ref={ptr.ref} />                         // inside the stage, which is position: relative
 *   ptr.pointer.show({ x: 40, y: 300 });                  // fade in at a point, in the stage's pixels
 *   await ptr.pointer.moveTo({ x: 420, y: 180 }).finished // 450 to 700ms by distance, on --m-reach, a 10px bow
 *   ptr.pointer.press(); ptr.pointer.release();           // 0.86 over 80ms with a ring; back over 140ms
 *   ptr.pointer.carry(card, from, to);                    // the object trails by 50ms and leans 2 degrees
 *   ptr.pointer.setDown(card, to);                        // a 260ms settle through 1.02, 0.995, 1
 *   ptr.pointer.yield();                                  // the visitor's pointer took over: out over 160ms
 *
 * Every method takes durations at pace 1. Outside a film, pass `slow` (a getter) and `track` (to collect
 * the animations so you can cancel them); inside one, pass `track: ctx.track` and leave `slow` alone (the
 * film slows what it tracks). Positions are in the stage's own pixels (board-life.ts boxIn works them out).
 */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { CURVE } from "./film";
import { CARRY, PRESS, arcFrames, carryFrames, dist, travelMs, type Pt } from "./pointer-path";
import "./pointer.css";

export type { Pt } from "./pointer-path";

export type PointerOptions = {
  /** Where the pointer's element is (a ref's current, read when each move starts). Or use attach(). */
  element?: () => HTMLElement | null;
  /** The page's ?slow, read when each move starts. Leave out inside a film. */
  slow?: () => number;
  /** Every animation the pointer starts is handed here: a film's ctx.track, or a list to cancel. */
  track?: (a: Animation) => Animation;
};

export type MoveOptions = {
  /** Default: travelMs(distance), 450 to 700ms. */
  ms?: number;
  /** Default: --m-reach. */
  easing?: string;
  /** How far the path bows from straight: px (default 10, 0 for straight), or the middle's exact offset. */
  bow?: number | Pt;
};

export type PressOptions = { ms?: number; scale?: number; easing?: string; ring?: boolean };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const translate = (p: Pt) => `translate(${p.x}px,${p.y}px)`;

/**
 * The pointer's moves. Give it its element and options with `configure` (from an effect, where refs may
 * be read): configure({ element: () => ref.current, slow, track }). `attach` is a callback ref for code
 * outside React.
 */
export function createPointer(initial: PointerOptions = {}) {
  let pos: Pt = { x: 0, y: 0 };
  let node: HTMLElement | null = null;
  let opts = initial;
  const get = () => opts.element?.() ?? node;
  const k = () => (opts.slow ? opts.slow() : 1);
  const keep = (a: Animation) => (opts.track ? opts.track(a) : a);
  const svg = () => get()?.querySelector<SVGElement>("svg") ?? null;
  const ring = () => get()?.querySelector<HTMLElement>(".fp-ring") ?? null;

  return {
    /** The callback ref for <FilmPointer>. */
    attach: (el: HTMLElement | null) => {
      node = el;
    },
    configure(next: PointerOptions) {
      opts = next;
    },
    /** Where the pointer is (or is going: a move sets it at once), in the stage's pixels. */
    get pos() {
      return pos;
    },
    /** Put it at p at once, unseen or seen. */
    place(p: Pt) {
      pos = { ...p };
      const el = get();
      if (el) el.style.transform = translate(pos);
    },
    /** Put it at p and fade it in. */
    show(p: Pt) {
      this.place(p);
      const el = get();
      el?.classList.remove("is-yield");
      el?.classList.add("is-on");
    },
    /** Fade it out (the section's --fp-out, 160ms by default). */
    hide() {
      get()?.classList.remove("is-on");
    },
    /** The visitor's pointer took over: out over 160ms. */
    yield() {
      const el = get();
      if (!el) return;
      el.classList.add("is-yield");
      el.classList.remove("is-on");
    },
    /** Travel to p. Returns the animation (or null without an element). */
    moveTo(p: Pt, o: MoveOptions = {}) {
      const el = get();
      const from = pos;
      pos = { ...p };
      if (!el) return null;
      const ms = (o.ms ?? travelMs(dist(from, p))) * k();
      const pts = arcFrames(from, p, o.bow ?? 10);
      return keep(el.animate(pts.map((q) => ({ transform: translate(q) })), { duration: ms, easing: o.easing ?? CURVE.reach, fill: "forwards" }));
    },
    /** Press: down to 0.86 over 80ms, and a ring that grows for 500ms. */
    press(o: PressOptions = {}) {
      const s = svg();
      if (!s) return null;
      const scale = o.scale ?? PRESS.scale;
      const a = keep(
        s.animate([{ transform: "scale(1)" }, { transform: `scale(${scale})` }], { duration: (o.ms ?? PRESS.down) * k(), easing: o.easing ?? CURVE.ease, fill: "forwards" }),
      );
      const r = ring();
      if (r && o.ring !== false)
        keep(
          r.animate(
            [
              { opacity: 0.55, transform: "scale(0.35)" },
              { opacity: 0, transform: "scale(1.6)" },
            ],
            { duration: PRESS.ring * k(), easing: CURVE.ease, fill: "forwards" },
          ),
        );
      return a;
    },
    /** Let go: back to full size over 140ms. */
    release(o: PressOptions = {}) {
      const s = svg();
      if (!s) return null;
      const scale = o.scale ?? PRESS.scale;
      return keep(
        s.animate([{ transform: `scale(${scale})` }, { transform: "scale(1)" }], { duration: (o.ms ?? PRESS.up) * k(), easing: o.easing ?? CURVE.ease, fill: "forwards" }),
      );
    },
    /**
     * Carry obj (absolutely placed at `from`, in the stage's pixels) to `to` with the pointer: it trails by
     * 50ms on --m-carry, leans 2 degrees into the move and is upright by 85%. Move the pointer with
     * moveTo(..., { ms }) using the same ms.
     */
    carry(obj: HTMLElement, from: Pt, to: Pt, o: { ms?: number } = {}) {
      const ms = (o.ms ?? travelMs(dist(from, to))) * k();
      const frames = carryFrames({ x: 0, y: 0 }, { x: to.x - from.x, y: to.y - from.y });
      return keep(
        obj.animate(
          frames.map((f) => ({ offset: f.offset, transform: `translate(${f.x}px,${f.y}px) rotate(${f.rotate}deg)` })),
          { duration: ms, delay: CARRY.trail * k(), easing: CURVE.carry, fill: "forwards" },
        ),
      );
    },
    /** Set a carried object down where carry() left it (`by`, its offset from where it started). */
    setDown(obj: HTMLElement, by: Pt = { x: 0, y: 0 }) {
      const t = `translate(${by.x}px,${by.y}px)`;
      return keep(
        obj.animate(
          CARRY.settleScale.map((sc, i) => ({ offset: i / (CARRY.settleScale.length - 1), transform: `${t} scale(${sc})` })),
          { duration: CARRY.settle * k(), easing: CURVE.ease, fill: "forwards" },
        ),
      );
    },
  };
}

export type Pointer = ReturnType<typeof createPointer>;

/** A pointer controller, made once, and the ref for its <FilmPointer>. Options are taken after each render. */
export function usePointer(opts: Omit<PointerOptions, "element"> = {}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pointer] = useState(() => createPointer());
  useIsoLayoutEffect(() => {
    pointer.configure({ ...opts, element: () => ref.current });
  });
  return { ref, pointer };
}

/** The drawn pointer. Place it inside the stage (position: relative); it is aria-hidden and never takes a click. */
export const FilmPointer = forwardRef<HTMLSpanElement, { className?: string; style?: CSSProperties }>(function FilmPointer({ className, style }, ref) {
  return (
    <span ref={ref} className={className ? `fp ${className}` : "fp"} style={style} aria-hidden="true">
      <span className="fp-ring" />
      <svg viewBox="0 0 22 24" aria-hidden="true" focusable="false">
        <path d="M4 2.6v16.6l4.3-4.1 2.8 6.4 3.1-1.4-2.8-6.3 6-.4z" />
      </svg>
    </span>
  );
});
