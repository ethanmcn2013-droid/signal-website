"use client";
/**
 * The weddings page's motion kit, React side. Hand-placed, not from the canvas port.
 *
 * useScene plays a scene once, as it comes into view. useStations holds a scene of several stations:
 * nothing pins, so the scene sits in the page with every station shown, and each scene plays its own
 * parts once as they come into view (its `stacked` effect). The pinned walk through the stations, step
 * by step with the scroll, read as choppy (founder, December 2026); its path stays below, unused, until
 * the flow is accepted. Both settle at once when the reader leaves mid-beat.
 *
 * A scene renders its rest picture by default: that is what the server sends, what reduced motion and
 * ?rest show, and what every beat ends on. prime() puts the scene at its first frame while it is still
 * out of view; the beat plays from there to rest. data-scene (waiting, playing, rest) and data-station
 * on the element say where it is, for the render harness and the browser tests.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { readSwitches, restCtx, startBeat, stationAt, type Beat, type Ctx } from "./clock";
import { setSlow } from "../film/slow";
import "./motion.css";
import "./deck.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Where stations stop pinning and stack: everywhere (see above). */
export const STACK_QUERY = "all";

export type Motion = { slow: number; rest: boolean; reduced: boolean };

export function readMotion(): Motion {
  if (typeof window === "undefined") return { slow: 1, rest: true, reduced: false };
  const { slow, rest } = readSwitches(window.location.search);
  let reduced = false;
  try {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {}
  return { slow, rest, reduced };
}

const toMs = (list: string) =>
  list.split(",").map((x) => {
    const v = x.trim();
    return v.endsWith("ms") ? Number.parseFloat(v) : Number.parseFloat(v) * 1000;
  });

/** The [data-m] entrance of one scene: primed while out of view, landed once. */
function lander(el: HTMLElement) {
  let timer = 0;
  const parts = () => Array.from(el.querySelectorAll<HTMLElement>("[data-m]"));
  return {
    prime() {
      el.classList.add("m-entering");
    },
    land() {
      el.classList.add("m-entering");
      void el.offsetWidth; // the offsets are now the starting values
      el.classList.add("m-landing");
      el.classList.remove("m-entering");
      let end = 0;
      for (const n of parts()) {
        const cs = getComputedStyle(n);
        const d = toMs(cs.transitionDuration);
        const l = toMs(cs.transitionDelay);
        d.forEach((v, i) => (end = Math.max(end, (v || 0) + (l[i % l.length] || 0))));
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = 0;
        el.classList.remove("m-landing");
      }, end + 60);
    },
    /** End the entrance now; parts go to their places with no transition (the caller holds m-still). */
    halt() {
      window.clearTimeout(timer);
      timer = 0;
      el.classList.remove("m-entering", "m-landing");
      if (typeof CSSTransition === "undefined") return;
      for (const n of parts()) for (const a of n.getAnimations?.() ?? []) if (a instanceof CSSTransition) a.cancel();
    },
  };
}

/** Draw a picture at once: nothing in the scene transitions while React commits it. Never call from render. */
function stillDraw(el: HTMLElement, draw: () => void, before?: () => void) {
  el.classList.add("m-still");
  before?.();
  flushSync(draw);
  void el.offsetWidth;
  el.classList.remove("m-still");
}

export type SceneHooks = {
  /** The first frame, set while the scene is still out of view. */
  prime?(): void;
  /** The beat: from the first frame to rest. ctx.animate is false where it is drawn at rest. */
  enter?(ctx: Ctx): void;
  /** The rest picture, at once (a beat cut short ends here). */
  settle?(): void;
};

export function useScene<T extends HTMLElement = HTMLElement>(hooks: SceneHooks, options: { playOnLoad?: boolean } = {}) {
  const ref = useRef<T>(null);
  const latest = useRef(hooks);
  const replayRef = useRef<() => void>(() => {});
  const playOnLoad = !!options.playOnLoad;
  useIsoLayoutEffect(() => {
    latest.current = hooks;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const m = readMotion();
    setSlow(el, m.slow);
    const mark = (s: string) => el.setAttribute("data-scene", s);
    if (m.rest || m.reduced) {
      mark("rest");
      replayRef.current = () => {};
      return;
    }
    const land = lander(el);
    let beat: Beat | null = null;
    let seen = false;
    let raf = 0;

    const toRest = () => {
      beat?.cancel();
      beat = null;
      stillDraw(el, () => latest.current.settle?.(), land.halt);
      mark("rest");
    };
    const run = (entrance: boolean) => {
      seen = true;
      beat?.cancel();
      mark("playing");
      if (entrance) land.land();
      beat = startBeat((ctx) => latest.current.enter?.(ctx), {
        slow: m.slow,
        onDone: () => {
          beat = null;
          mark("rest");
        },
      });
    };
    replayRef.current = () => {
      beat?.cancel();
      beat = null;
      stillDraw(el, () => latest.current.prime?.(), land.halt);
      run(false);
    };

    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      // On screen as the page loads: show it, or play it where the scene asks to (the hero).
      seen = true;
      mark("rest");
      if (playOnLoad)
        raf = requestAnimationFrame(() => {
          stillDraw(el, () => latest.current.prime?.());
          run(true);
        });
    } else {
      // Out of view: the first frame now, before anyone can see it.
      el.classList.add("m-still");
      land.prime();
      latest.current.prime?.();
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => el.classList.remove("m-still"))));
      mark("waiting");
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !seen) run(true);
          else if (!e.isIntersecting && beat) toRest();
        }
      },
      { rootMargin: "0px 0px -20% 0px", threshold: 0 },
    );
    io.observe(el);
    // The keyboard never waits for an entrance: focus arriving first shows the scene at rest.
    const onFocus = () => {
      if (!seen) {
        seen = true;
        toRest();
      }
    };
    el.addEventListener("focusin", onFocus);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("focusin", onFocus);
      beat?.cancel();
    };
  }, [playOnLoad]);

  const replay = useCallback(() => replayRef.current(), []);
  return { ref, replay };
}

export type StationHooks = {
  /** How many stations the scene has. */
  count: number;
  /** The first frame of station 0, set while the scene is out of view. */
  prime?(): void;
  /** Station i: played (ctx.animate) when the reader moves forward onto it, drawn at rest otherwise. */
  step(i: number, ctx: Ctx): void;
};

export function useStations<T extends HTMLElement = HTMLElement>(
  hooks: StationHooks,
  options: { span?: number; lead?: number } = {},
) {
  const ref = useRef<T>(null);
  const latest = useRef(hooks);
  const [stacked, setStacked] = useState(false);
  const count = hooks.count;
  const span = options.span ?? 0.7;
  const lead = options.lead ?? 0.4;
  useIsoLayoutEffect(() => {
    latest.current = hooks;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const m = readMotion();
    setSlow(el, m.slow);
    el.style.setProperty("--m-n", String(count));
    el.style.setProperty("--m-span", `${span * 100}svh`);
    const mq = window.matchMedia(STACK_QUERY);
    const land = lander(el);
    let beat: Beat | null = null;
    let cur = -1;
    let seen = false;
    let raf = 0; // the next scroll frame, 0 when none is waiting
    let primeRaf = 0;
    let listening = false;

    const mark = (s: string) => {
      el.setAttribute("data-scene", s);
      el.setAttribute("data-station", String(cur));
    };
    const drawRest = (i: number) => {
      beat?.cancel();
      beat = null;
      cur = i;
      stillDraw(el, () => latest.current.step(i, restCtx()), land.halt);
      mark("rest");
    };
    const playTo = (i: number) => {
      if (beat && cur >= 0) drawRest(cur); // a beat cut short ends at its own rest first
      if (i - cur > 1) drawRest(i - 1); // stations a fast scroll skipped are passed at rest
      beat?.cancel();
      cur = i;
      mark("playing");
      if (i === 0) land.land();
      beat = startBeat((ctx) => latest.current.step(i, ctx), {
        slow: m.slow,
        onDone: () => {
          beat = null;
          mark("rest");
        },
      });
    };
    // The stage pins at the top of the screen (motion.css), so the scroll into the scene is how far its top has passed it.
    const where = () => stationAt(-el.getBoundingClientRect().top, window.innerHeight * span, count, lead);
    const update = () => {
      raf = 0;
      if (!seen) return;
      const i = where();
      if (i === cur) return;
      if (m.rest || i < cur) drawRest(i);
      else playTo(i);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const listen = (on: boolean) => {
      if (on === listening) return;
      listening = on;
      if (on) window.addEventListener("scroll", onScroll, { passive: true });
      else window.removeEventListener("scroll", onScroll);
    };

    let io: IntersectionObserver | null = null;
    const pin = () => {
      const r = el.getBoundingClientRect();
      const visible = r.top < window.innerHeight && r.bottom > 0;
      if (m.rest || visible) {
        seen = true;
        raf = requestAnimationFrame(() => {
          raf = 0;
          drawRest(where());
        });
      } else {
        el.classList.add("m-still");
        land.prime();
        latest.current.prime?.();
        primeRaf = requestAnimationFrame(() => (primeRaf = requestAnimationFrame(() => el.classList.remove("m-still"))));
        mark("waiting");
      }
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            listen(e.isIntersecting);
            if (e.isIntersecting && !seen) {
              seen = true;
              const i = where();
              if (i === 0) playTo(0);
              else drawRest(i);
            } else if (!e.isIntersecting && beat) drawRest(cur);
          }
        },
        { rootMargin: "0px 0px -20% 0px", threshold: 0 },
      );
      io.observe(el);
    };
    const unpin = () => {
      io?.disconnect();
      io = null;
      listen(false);
      beat?.cancel();
      beat = null;
      el.removeAttribute("data-station");
      el.setAttribute("data-scene", "rest");
    };
    const apply = () => {
      setStacked(mq.matches);
      if (mq.matches) unpin();
      else if (!io) pin();
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(primeRaf);
      unpin();
    };
  }, [count, span, lead]);

  return { ref, stacked };
}

/**
 * Scale a deck slide (a .dk-canvas inside this .dk-fit) to one screen under the header: as large as
 * fits, never past 1.2, and never below 0.8 of the width's fit (a short window scrolls the slide rather
 * than shrinking its words). On phones the slide flows instead (--k 1).
 */
export function useFit<T extends HTMLElement = HTMLElement>(w = 1440, h = 900) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const phone = window.matchMedia("(max-width: 1080px)");
    const fit = () => {
      if (phone.matches) {
        el.style.setProperty("--k", "1");
        return;
      }
      const stage = el.parentElement;
      const pad = stage ? Number.parseFloat(getComputedStyle(stage).paddingTop) || 0 : 0;
      const byWidth = el.clientWidth / w;
      const byHeight = (window.innerHeight - pad) / h;
      const k = Math.min(1.2, byWidth, Math.max(byHeight, 0.8 * byWidth));
      el.style.setProperty("--k", (k > 0 ? k : 1).toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    phone.addEventListener("change", fit);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      phone.removeEventListener("change", fit);
      window.removeEventListener("resize", fit);
    };
  }, [w, h]);
  return ref;
}

