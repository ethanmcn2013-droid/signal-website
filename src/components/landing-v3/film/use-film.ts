"use client";
/**
 * useFilm: the film player (film.ts) bound to the page. Hand-placed, not from the canvas port. Keep this
 * file when re-porting.
 *
 *   const film = useFilm({ name: "gift", label: "the gift film", beats, prime, rest, onYield });
 *   return <FilmStage film={film}>...the scene...</FilmStage>;     // stage.tsx: frame, bar and rules
 *
 * or, for a stage of your own: put `film.stageRef` on the frame and render <FilmBar film={film} /> under it.
 *
 * What it does with the page:
 * - reads ?slow, ?rest and reduced motion (motion/scene.tsx readMotion), writes ?slow on the .ss root
 *   (slow.ts), and mounts the film manual (rest picture, Play button) for reduced motion, ?rest, or a
 *   return visit in this browser session (sessionStorage `lv3-film-<name>`);
 * - measures how much of the stage is in view (registry.ts visibleShare) on scroll, resize and
 *   intersection changes, and tells the film every scroll, for the 120ms scroll quiet;
 * - pauses with the tab hidden;
 * - watches the visitor's own pointer in the stage: past 12px of travel the film yields (onYield), and it
 *   goes on 1200ms after the pointer leaves; a touch never yields (a tap toggles pause, stage.tsx);
 * - settles the finished picture when keyboard focus comes into the stage;
 * - writes data-film (waiting, playing, paused, ended) and data-beat on the stage element;
 * - waits to do any of this until the stage is within a screen of the viewport (round 3, PR 2: a phone does
 *   not set up every film at load). The server's markup is already the scene at its final size, so nothing
 *   moves when it starts.
 *
 * `def` may be a new object every render: the film takes the latest beats before each use. Keep beat ids
 * and their order stable.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { readMotion } from "../motion/scene";
import { FILM, createFilm, type Film, type FilmDef, type FilmSnapshot } from "./film";
import { pageRegistry, visibleShare, type FilmRegistry } from "./registry";
import { setSlow } from "./slow";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type UseFilm<T extends HTMLElement = HTMLDivElement> = {
  /** Put this on the stage's frame: the element measured, watched for the pointer and focus, and marked. */
  stageRef: RefObject<T | null>;
  film: Film;
  snapshot: FilmSnapshot;
  play(): void;
  pause(): void;
  toggle(): void;
  replay(): void;
  seek(beatId: string): void;
};

export function useFilm<T extends HTMLElement = HTMLDivElement>(def: FilmDef, opts: { registry?: FilmRegistry } = {}): UseFilm<T> {
  const stageRef = useRef<T>(null);
  const [film] = useState(() => createFilm(def, { registry: opts.registry ?? pageRegistry, storage: null }));
  useIsoLayoutEffect(() => {
    film.define(def);
  });
  const snapshot = useSyncExternalStore(film.subscribe, film.snapshot, film.snapshot);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    // Near the screen first: within one screen above or below it.
    let stop: (() => void) | null = null;
    if (typeof IntersectionObserver === "undefined") {
      stop = bind(film, el);
      return () => stop?.();
    }
    const near = new IntersectionObserver(
      (entries) => {
        if (stop || !entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        stop = bind(film, el);
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(el);
    return () => {
      near.disconnect();
      stop?.();
    };
  }, [film]);

  const play = useCallback(() => film.play(), [film]);
  const pause = useCallback(() => film.pause(), [film]);
  const toggle = useCallback(() => film.toggle(), [film]);
  const replay = useCallback(() => film.replay(), [film]);
  const seek = useCallback((id: string) => film.seek(id), [film]);
  return { stageRef, film, snapshot, play, pause, toggle, replay, seek };
}

/** Bind the film to the page; returns the undo. */
function bind(film: Film, el: HTMLElement): () => void {
  const m = readMotion();
  setSlow(el, m.slow);
  let storage: Storage | null = null;
  try {
    storage = window.sessionStorage;
  } catch {}
  film.configure({ slow: m.slow, storage });

  const mark = () => {
    const s = film.snapshot();
    el.setAttribute("data-film", s.state);
    if (s.beat) el.setAttribute("data-beat", s.beat);
    else el.removeAttribute("data-beat");
  };
  const unsub = film.subscribe(mark);
  film.mount({ manual: m.rest || m.reduced || film.seen() });
  mark();

  let raf = 0;
  const measure = () => {
    raf = 0;
    film.view(visibleShare(el.getBoundingClientRect(), window.innerHeight));
  };
  const ask = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };
  const onScroll = () => {
    film.scrolled();
    ask();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", ask);
  const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(ask, { threshold: [0, 0.3, 0.6, 1] });
  io?.observe(el);
  const onVis = () => film.tab(!document.hidden);
  document.addEventListener("visibilitychange", onVis);
  onVis();
  ask();

  // The visitor's own pointer (rule 10). A touch is a tap, handled by the stage.
  let from: { x: number; y: number } | null = null;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!from) {
      from = { x: e.clientX, y: e.clientY };
      return;
    }
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > FILM.yieldPx) {
      from = { x: e.clientX, y: e.clientY };
      film.pointerMoved();
    }
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    from = null;
    film.pointerLeft();
  };
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerleave", onLeave);
  // Keyboard focus coming in (rule 11). A pointer press that focuses something is the pointer's, not the keyboard's.
  const onFocus = () => {
    let kb = true;
    try {
      kb = el.querySelector(":focus-visible") !== null;
    } catch {}
    if (kb) film.focusIn();
  };
  el.addEventListener("focusin", onFocus);

  return () => {
    unsub();
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", ask);
    io?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerleave", onLeave);
    el.removeEventListener("focusin", onFocus);
    film.unmount();
  };
}
