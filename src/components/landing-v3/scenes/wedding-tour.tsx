"use client";
/**
 * The couple's three tools (Guests, Money, Seating), played through under the hero.
 * Hand-placed, not from the canvas port. Keep this file, and its element after the hero, when re-porting.
 *
 * The walkthrough is the real product, live: the app's wedding tools and their scripted tour, bundled
 * into one page this site serves (public/landing/wedding-tour/live/, built from the app's own source:
 * TourStage with the sample wedding) and framed here same-origin, as the gift film is. Not a video, and
 * the page asks nothing of the app.
 *
 *   - What loads first is a picture of the tour's first frame (public/landing/wedding-tour/). The frame
 *     is added only once the section is within a screen of view and the browser is idle, over the
 *     picture, in a box whose shape is reserved: nothing moves when it arrives.
 *   - The frame is drawn at the product's own size and scaled to its box, so the product lays itself
 *     out as it really does. The wide frame (1920 x 1080) is sized as the Timeline's window in the venue
 *     gift section, and from 1080px down the phone frame (390 x 760) stands
 *     in a quiet outline, beside the caption and chapters from 700px and above them on a phone.
 *   - It plays once: from `ready`, while half of it is in view and the tab is showing. It pauses as it
 *     leaves and resumes on return. After `ended` only the reader starts it again.
 *   - The chapter lines glide: each runs on the time since its beat's message, at the pace the beats
 *     were last seen to keep, and catches up when the next message lands.
 *   - The frame is a demonstration, not a form: inert, hidden from assistive tech, no pointer, no tab
 *     stop. The caption, the chapters and the buttons are this page's own. A hidden list gives the
 *     fourteen captions as the text alternative.
 *   - Reduced motion and ?rest: no frame at all. Three pictures, stepped with tabs and Back and Next.
 *     The same view stands in if the frame has not said `ready` in eight seconds, or reports an error.
 *
 * The frame speaks first ({ type: "wedding-tour", event, beat, ... }) and takes play, pause, replay and
 * seek. Every message is checked: its origin, its window and its type. The captions shown are this
 * file's own copy of the tour's, picked by the beat's number; no text from a message is ever drawn.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { getImageProps, type StaticImageData } from "next/image";
import { readMotion, useScene } from "../motion/scene";
import "./wedding-tour.css";
// The tour's pictures (see STILLS below). Imported, so each address carries its file's hash: replace a
// file under the same name and the page asks for the new one.
import l1920_0 from "../../../../public/landing/wedding-tour/tour-light-1920-0.png";
import l1920_5 from "../../../../public/landing/wedding-tour/tour-light-1920-5.png";
import l1920_9 from "../../../../public/landing/wedding-tour/tour-light-1920-9.png";
import l1920_13 from "../../../../public/landing/wedding-tour/tour-light-1920-13.png";
import l390_0 from "../../../../public/landing/wedding-tour/tour-light-390-0.png";
import l390_5 from "../../../../public/landing/wedding-tour/tour-light-390-5.png";
import l390_9 from "../../../../public/landing/wedding-tour/tour-light-390-9.png";
import l390_13 from "../../../../public/landing/wedding-tour/tour-light-390-13.png";
import d1920_0 from "../../../../public/landing/wedding-tour/tour-dark-1920-0.png";
import d1920_5 from "../../../../public/landing/wedding-tour/tour-dark-1920-5.png";
import d1920_9 from "../../../../public/landing/wedding-tour/tour-dark-1920-9.png";
import d1920_13 from "../../../../public/landing/wedding-tour/tour-dark-1920-13.png";
import d390_0 from "../../../../public/landing/wedding-tour/tour-dark-390-0.png";
import d390_5 from "../../../../public/landing/wedding-tour/tour-dark-390-5.png";
import d390_9 from "../../../../public/landing/wedding-tour/tour-dark-390-9.png";
import d390_13 from "../../../../public/landing/wedding-tour/tour-dark-390-13.png";

type Tool = "guests" | "money" | "seating";
type Theme = "light" | "dark";
type Mode = "film" | "stills";
type Command = "play" | "pause" | "replay" | "seek";

/** The tour's captions, in order (final copy, the product's own). */
export const CAPTIONS = [
  "Start with the people.",
  "Each household replies together.",
  "Guests reply on their own link.",
  "They get a thank-you. You get the answer.",
  "The count is always right.",
  "One number for the venue.",
  "The same 80, now with a price.",
  "Every payment, in date order.",
  "Paid, and the budget already knows.",
  "A page for whoever is helping.",
  "Now give everyone a seat.",
  "Drag a household. They sit together.",
  "Everyone has a place.",
  "And the caterer has the same 80.",
] as const;

/** Three chapters. `still` is the beat whose last frame stands for the chapter when nothing moves. */
export const CHAPTERS: ReadonlyArray<{ tool: Tool; label: string; from: number; to: number; still: number }> = [
  { tool: "guests", label: "Guests", from: 1, to: 6, still: 5 },
  { tool: "money", label: "Money", from: 7, to: 10, still: 9 },
  { tool: "seating", label: "Seating", from: 11, to: 14, still: 13 },
];

/**
 * Pictures of the tour: tour-<theme>-<width>-<beat>.png for light and dark, 1920 and 390 wide, and beats
 * 0 (the first frame), 5, 9 and 13 (the ends of those beats).
 * The 1920 x 1080 pictures (15 Dec 2026) are cut from the live bundle this site serves: beat 0 at rest
 * before play, the others with ?hold=N. The 390 pictures are still the PLACEHOLDERS of 14 Dec 2026, shot
 * from the embed while it was being finished; replace them with the tour's own stills, same names.
 */
const STILLS: Record<Theme, Record<1920 | 390, Record<number, StaticImageData>>> = {
  light: { 1920: { 0: l1920_0, 5: l1920_5, 9: l1920_9, 13: l1920_13 }, 390: { 0: l390_0, 5: l390_5, 9: l390_9, 13: l390_13 } },
  dark: { 1920: { 0: d1920_0, 5: d1920_5, 9: d1920_9, 13: d1920_13 }, 390: { 0: d390_0, 5: d390_5, 9: d390_9, 13: d390_13 } },
};
/** One picture through the site's image pipeline: WebP where the browser takes it, the PNG where not. */
function still(theme: Theme, width: 1920 | 390, beat: number) {
  // Only the addresses are taken from here; the element below sets its own lazy loading. "eager" is said
  // to the pipeline so that its development-only check (a lazy picture as the largest paint) stays quiet
  // about a picture that is a screen below the fold.
  const { props } = getImageProps({ src: STILLS[theme][width][beat], alt: "", loading: "eager" });
  return { src: props.src, srcSet: props.srcSet, width: Number(props.width), height: Number(props.height) };
}
/** Where the phone frame stands in for the wide one: the same width as in wedding-tour.css. */
const PHONE = "(max-width: 1080px)";

/** How much of the stage must show before it plays; less once the reader has asked for it. */
const PLAY_AT = 0.5;
const ASKED_AT = 0.25;
/** How long the frame has to say it is ready. */
const READY_WAIT = 8000;

/** Bumped with each release of the live bundle (also on tour.js and tour.css in its index.html). */
export const TOUR_VERSION = "2026-12-16c";
export const tourSrc = (origin: string, theme: Theme, slow: number) =>
  `${origin}/landing/wedding-tour/live/index.html?v=${TOUR_VERSION}&theme=${theme}${slow > 1 ? `&slow=${slow}` : ""}`;

/**
 * How long each beat ran when last measured (ms, 14 December 2026, the wide and phone tours averaged).
 * A first guess only: every beat watched from start to finish replaces its own figure for the next run.
 */
export const BEAT_MS = [1310, 1660, 5300, 2780, 2610, 1640, 2470, 1760, 4250, 5370, 1540, 3490, 4380, 2960];
const sum = (ms: readonly number[], from: number, to: number) => {
  let t = 0;
  for (let i = from; i <= to; i++) t += ms[i - 1];
  return t;
};
/** Each chapter's share of the rail: its share of the tour's time, so the line keeps one pace across all three. */
const SHARES = CHAPTERS.map((c) => `${Math.round(sum(BEAT_MS, c.from, c.to) / 100)}fr`).join(" ");

/**
 * How far along a chapter's line is, 0 to 1: the beats before this one in full, and this one by the
 * time it has run (`into`, ms), never past its own length. Time, not beats, so the pace is even.
 */
export function chapterProgress(beat: number, into: number, from: number, to: number, ended: boolean, ms: readonly number[] = BEAT_MS) {
  if (ended || beat > to) return 1;
  if (beat < from) return 0;
  return (sum(ms, from, beat - 1) + Math.min(Math.max(into, 0), ms[beat - 1])) / sum(ms, from, to);
}

const watch = (query: string) => (changed: () => void) => {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", changed);
  return () => mq.removeEventListener("change", changed);
};
const watchScheme = watch("(prefers-color-scheme: dark)");
const watchMotion = watch("(prefers-reduced-motion: reduce)");
/** The page's own rule: ?theme=light|dark, else the device. */
function readTheme(): Theme {
  const q = new URLSearchParams(window.location.search).get("theme");
  if (q === "light" || q === "dark") return q;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function readMode(): Mode {
  const m = readMotion();
  return m.rest || m.reduced ? "stills" : "film";
}
const unknown = () => null;

function whenIdle(run: () => void) {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: 1500 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}

/** One picture of the tour, for the wide stage or the phone. Until the theme is known, the device decides. */
function Still({ beat, theme, on = true }: { beat: number; theme: Theme | null; on?: boolean }) {
  const wide = still(theme ?? "light", 1920, beat);
  const phone = (t: Theme, media: string) => {
    const p = still(t, 390, beat);
    return <source media={media} srcSet={p.srcSet ?? p.src} width={p.width} height={p.height} />;
  };
  return (
    <picture className="wt-still" data-on={on ? "" : undefined}>
      {theme ? (
        phone(theme, PHONE)
      ) : (
        <>
          {phone("dark", `${PHONE} and (prefers-color-scheme: dark)`)}
          {phone("light", PHONE)}
          <source media="(prefers-color-scheme: dark)" srcSet={still("dark", 1920, beat).srcSet} width={1920} height={1080} />
        </>
      )}
      <img src={wide.src} srcSet={wide.srcSet} width={wide.width} height={wide.height} alt="" loading="lazy" decoding="async" draggable={false} />
    </picture>
  );
}

const ICONS = {
  pause: <path d="M4.5 3v10M11.5 3v10" />,
  play: <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" />,
  again: <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.6h2.6" />,
  back: <path d="M9.8 3.2 5 8l4.8 4.8" />,
  next: <path d="M6.2 3.2 11 8l-4.8 4.8" />,
};
const ACTS = ["pause", "play", "again"] as const;
const FACES = { pause: "Pause", play: "Play", again: "Play again" } as const;
function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function WeddingTour() {
  return <Tour />;
}

/** Where the chapter lines are: the beat on show, how long it has run, and how long each beat is taken to be. */
type Glide = {
  beat: number;
  /** ms this beat ran before `since`; time held is never counted. */
  acc: number;
  since: number;
  run: boolean;
  ended: boolean;
  /** This beat was watched from its own message on, so its length can be learned. */
  clean: boolean;
  /** A chapter was asked for: the next beat message starts its beat from nothing, whatever its number. */
  cued: boolean;
  ms: number[];
  shown: number[];
  raf: number;
  last: number;
  kick(): void;
};
const into = (g: Glide, now: number) => g.acc + (g.run ? now - g.since : 0);
function cue(g: Glide, beat: number) {
  g.beat = beat;
  g.acc = 0;
  g.run = false;
  g.ended = false;
  g.clean = false;
  g.cued = true;
  g.kick();
}

function Tour() {
  /** The film is this site's own page: the frame and every message are held to this origin. */
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const { ref } = useScene<HTMLElement>({});
  const theme = useSyncExternalStore<Theme | null>(watchScheme, readTheme, unknown);
  const motion = useSyncExternalStore<Mode | null>(watchMotion, readMode, unknown);

  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const glide = useRef<Glide>({ beat: 0, acc: 0, since: 0, run: false, ended: false, clean: false, cued: false, ms: [...BEAT_MS], shown: [0, 0, 0], raf: 0, last: 0, kick() {} });
  /** The frame, once it is wanted: near the screen, and the browser idle. */
  const [frame, setFrame] = useState<{ slow: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<"still" | "playing" | "paused" | "ended">("still");
  /** The beat on show, 1 to 14; 0 before the first. */
  const [beat, setBeat] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  /** The chapter just pressed, for the 150ms it shows it. */
  const [pressed, setPressed] = useState(-1);
  const pressing = useRef(0);
  const pausedRef = useRef(false);
  const asked = useRef(false);
  const wanted = useRef<Tool | null>(null);
  const live = useRef<{ send(command: Command, tool?: Tool): void; decide(): void; state: { ended: boolean; on: boolean; ready: boolean; landing: boolean } } | null>(null);

  const mode: Mode | null = failed ? "stills" : motion;
  const src = mode === "film" && frame && theme ? tourSrc(origin, theme, frame.slow) : null;

  // The frame's box: the product is drawn at its own size and scaled to the box.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const phone = window.matchMedia(PHONE);
    // The product's width is the stylesheet's to say (--wt-fw); the box's is measured to the part of a pixel.
    const fit = (width = box.getBoundingClientRect().width) => {
      const own = Number.parseFloat(getComputedStyle(box).getPropertyValue("--wt-fw")) || 1920;
      if (width > 0) box.style.setProperty("--wt-s", (width / own).toFixed(5));
    };
    const ro = new ResizeObserver((entries) => fit(entries[0]?.contentBoxSize?.[0]?.inlineSize));
    const refit = () => fit();
    ro.observe(box);
    phone.addEventListener("change", refit);
    fit();
    return () => {
      ro.disconnect();
      phone.removeEventListener("change", refit);
    };
  }, []);

  // The chapter lines, drawn straight onto the rail: no render per frame, and nothing runs once they rest.
  useEffect(() => {
    const g = glide.current;
    const rail = railRef.current;
    if (mode !== "film" || !rail) return;
    const lines = Array.from(rail.querySelectorAll<HTMLElement>(".wt-ch i"));
    const frame = (now: number) => {
      g.raf = 0;
      // The line closes on where it should be (a 70ms lag at most), which is also how it catches up.
      const k = 1 - Math.exp(-Math.min(Math.max(now - g.last, 0), 100) / 70);
      g.last = now;
      let moving = g.run;
      CHAPTERS.forEach((c, i) => {
        const to = chapterProgress(g.beat, into(g, now), c.from, c.to, g.ended, g.ms);
        let v = g.shown[i] + (to - g.shown[i]) * k;
        if (Math.abs(to - v) < 0.0005) v = to;
        else moving = true;
        if (v === g.shown[i]) return;
        g.shown[i] = v;
        lines[i]?.style.setProperty("--p", v.toFixed(4));
      });
      if (moving) g.raf = requestAnimationFrame(frame);
    };
    g.kick = () => {
      if (g.raf) return;
      g.last = performance.now();
      g.raf = requestAnimationFrame(frame);
    };
    g.kick();
    return () => {
      cancelAnimationFrame(g.raf);
      g.raf = 0;
      g.kick = () => {};
      g.shown = [0, 0, 0];
    };
  }, [mode]);
  useEffect(() => () => window.clearTimeout(pressing.current), []);

  // The frame is wanted once the stage is within a screen of view and the browser has a quiet moment.
  useEffect(() => {
    const box = boxRef.current;
    if (mode !== "film" || !box) return;
    let cancel = () => {};
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        cancel = whenIdle(() => {
          const slow = readMotion().slow;
          glide.current.ms = BEAT_MS.map((ms) => ms * slow);
          setFrame({ slow });
        });
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    near.observe(box);
    return () => {
      near.disconnect();
      cancel();
    };
  }, [mode]);

  // One session with one frame: listen, decide when it plays, and give up on it if it never answers.
  useEffect(() => {
    const el = frameRef.current;
    const box = boxRef.current;
    if (!src || !el || !box) return;
    const state = { ready: false, ended: false, on: false, landing: false, ratio: 0 };
    const g = glide.current;
    const send = (command: Command, tool?: Tool) =>
      el.contentWindow?.postMessage({ type: "wedding-tour", command, ...(tool ? { tool } : {}) }, origin);
    const decide = () => {
      if (!state.ready || state.ended) return;
      const want = !pausedRef.current && !document.hidden && state.ratio >= (asked.current ? ASKED_AT : PLAY_AT);
      if (want === state.on) return;
      state.on = want;
      if (!want) state.landing = false;
      send(want ? "play" : "pause");
    };
    const fail = () => setFailed(true);

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== el.contentWindow) return;
      const d = e.data as Record<string, unknown> | null;
      if (!d || typeof d !== "object" || d.type !== "wedding-tour") return;
      const event = d.event;
      if (d.error === true) return fail();
      if (event === "ready") {
        if (state.ready) return;
        state.ready = true;
        window.clearTimeout(wait);
        setReady(true);
        const tool = wanted.current;
        wanted.current = null;
        if (tool) {
          state.on = true;
          state.landing = true;
          send("seek", tool);
        } else decide();
      } else if (event === "beat") {
        const n = d.beat;
        if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > CAPTIONS.length) return;
        const now = performance.now();
        // A beat watched from its message to the next one's says how long it is, for the next time round.
        const ran = into(g, now);
        if (n === g.beat + 1 && g.clean && ran > 300 && ran < 30000) g.ms[g.beat - 1] = ran;
        if (n !== g.beat || g.cued) {
          g.acc = 0;
          g.clean = true;
        }
        if (!g.run || n !== g.beat) g.since = now;
        g.cued = false;
        g.beat = n;
        g.ended = false;
        g.run = true;
        g.kick();
        setBeat(n);
        state.ended = false;
        setStatus("playing");
      } else if (event === "playing") {
        if (!g.run) {
          g.since = performance.now();
          g.run = true;
          g.kick();
        }
        setStatus("playing");
      } else if (event === "paused") {
        if (g.run) {
          g.acc = into(g, performance.now());
          g.run = false;
        }
        setStatus("paused");
        // A seek made while the tour was held lands on the chapter's first picture and waits there.
        // The reader pressed a chapter to watch it, so it is told to go on, once, now that it has landed.
        if (state.landing && state.on) send("play");
        state.landing = false;
      } else if (event === "ended") {
        state.ended = true;
        state.on = false;
        state.landing = false;
        const ran = into(g, performance.now());
        if (g.beat === CAPTIONS.length && g.clean && ran > 300 && ran < 30000) g.ms[g.beat - 1] = ran;
        g.beat = CAPTIONS.length;
        g.run = false;
        g.ended = true;
        g.kick();
        setBeat(CAPTIONS.length);
        setStatus("ended");
      }
    };

    const wait = window.setTimeout(() => {
      if (!state.ready) fail();
    }, READY_WAIT);
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) state.ratio = e.isIntersecting ? e.intersectionRatio : 0;
        decide();
      },
      { threshold: [0, ASKED_AT, PLAY_AT, 0.75, 1] },
    );
    seen.observe(box);

    // The frame is inert and the tour holds its own focus calls while framed. If focus lands in it
    // all the same, hand it back to where it was.
    let last: HTMLElement | null = null;
    let handing = 0;
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target !== el) last = e.target;
    };
    const onBlur = () => {
      window.clearTimeout(handing);
      handing = window.setTimeout(() => {
        if (document.activeElement !== el) return;
        window.focus();
        if (last && last.isConnected) last.focus({ preventScroll: true });
        else el.blur();
      }, 0);
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", decide);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("blur", onBlur);
    live.current = { send, decide, state };
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", decide);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("blur", onBlur);
      window.clearTimeout(wait);
      window.clearTimeout(handing);
      seen.disconnect();
      live.current = null;
      // The frame is going (a new theme, or the stills took over): whatever replaces it starts fresh.
      setReady(false);
      setStatus("still");
      setBeat(0);
      cue(g, 0);
      g.cued = false;
    };
  }, [src, origin]);

  const ended = status === "ended";
  const toggle = () => {
    const l = live.current;
    asked.current = true;
    if (ended && l) {
      pausedRef.current = false;
      setPaused(false);
      setBeat(0);
      setStatus("still");
      l.state.ended = false;
      l.state.on = true;
      l.state.landing = false;
      cue(glide.current, 0);
      glide.current.cued = false;
      l.send("replay");
      return;
    }
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    l?.decide();
  };
  const seek = (tool: Tool, from: number) => {
    const l = live.current;
    asked.current = true;
    pausedRef.current = false;
    setPaused(false);
    setBeat(from);
    cue(glide.current, from);
    if (!l || !l.state.ready) {
      // Pressed before the frame is ready: it starts there when it is.
      wanted.current = tool;
      return;
    }
    // Seek alone: the tour plays on from the chapter, or lands there held and says `paused` (see above).
    // A `play` sent with it could reach the tour between the two and start it from the top.
    setStatus("still");
    l.state.ended = false;
    l.state.on = true;
    l.state.landing = true;
    l.send("seek", tool);
  };
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "stills") return;
    const to = e.key === "ArrowRight" ? step + 1 : e.key === "ArrowLeft" ? step - 1 : e.key === "Home" ? 0 : e.key === "End" ? CHAPTERS.length - 1 : -1;
    if (to < 0 || to >= CHAPTERS.length) return;
    e.preventDefault();
    setStep(to);
    tabsRef.current[to]?.focus();
  };

  const stills = mode === "stills";
  const caption = stills ? CAPTIONS[CHAPTERS[step].still - 1] : CAPTIONS[Math.max(beat, 1) - 1];
  // The caption before this one, kept for the length of the crossfade.
  const [line, setLine] = useState({ now: caption as string, was: "", n: 0 });
  if (line.now !== caption) setLine({ now: caption, was: line.now, n: line.n + 1 });
  const current = stills ? step : CHAPTERS.findIndex((c) => Math.max(beat, 1) <= c.to);
  const show = stills ? "stills" : !src ? "poster" : !ready ? "loading" : status === "still" ? "ready" : status;
  // What the one button does next. It follows what the reader asked for, never the frame's own reports,
  // so a chapter landing (held, then playing) does not make it blink.
  const act = ended ? "again" : paused ? "play" : "pause";
  const press = (i: number) => {
    setPressed(i);
    window.clearTimeout(pressing.current);
    pressing.current = window.setTimeout(() => setPressed(-1), 150);
  };

  return (
    <section ref={ref} className="sec wt" id="tools" aria-labelledby="wt-title" data-tour={show}>
      <div className="wrap">
        <header className="wt-head">
          <p className="eyebrow" data-m="">
            For the couple
          </p>
          <h2 className="h2" id="wt-title" data-m="" style={{ "--d": "40ms" } as CSSProperties}>
            <span>One list of people.</span> <span>Everything else follows.</span>
          </h2>
          <p className="sub" data-m="" style={{ "--d": "80ms" } as CSSProperties}>
            Guests, Money and Seating share that list, so the number for the venue, every payment and every place card agree.
          </p>
        </header>
        <figure className="wt-fig">
          <div className="wt-win" data-m="window" style={{ "--d": "160ms" } as CSSProperties}>
            <div className="wt-mac" aria-hidden="true">
              <span className="wt-lights">
                <i />
                <i />
                <i />
              </span>
              <span className="wt-url">
                <svg viewBox="0 0 12 12">
                  <rect x="2.5" y="5.25" width="7" height="5" rx="1.25" />
                  <path d="M4 5.25V4a2 2 0 0 1 4 0v1.25" />
                </svg>
                signalstudio.ie
              </span>
            </div>
            <div className="wt-box" ref={boxRef} aria-hidden="true" data-ready={ready ? "" : undefined}>
              {stills ? CHAPTERS.map((c, i) => <Still key={c.tool} beat={c.still} theme={theme} on={i === step} />) : <Still beat={0} theme={theme} />}
              {src ? (
                <iframe
                  key={src}
                  ref={frameRef}
                  className="wt-frame"
                  src={src}
                  title="The wedding tools, played through"
                  inert
                  aria-hidden="true"
                  tabIndex={-1}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </div>
          </div>
          <p
            className="wt-cap"
            id="wt-cap"
            data-m="fade"
            style={{ "--d": "240ms" } as CSSProperties}
            aria-live={stills ? "polite" : "off"}
            role={stills ? "tabpanel" : undefined}
            aria-labelledby={stills ? `wt-tab-${CHAPTERS[step].tool}` : undefined}
          >
            {line.n > 0 ? (
              <span key={line.n - 1} className="wt-cap-out" aria-hidden="true">
                {line.was}
              </span>
            ) : null}
            <span key={line.n} className={line.n > 0 ? "wt-cap-in" : undefined}>
              {line.now}
            </span>
          </p>
          <div className="wt-bar" data-m="fade" data-mode={mode ?? undefined} style={{ "--d": "280ms" } as CSSProperties}>
            <div className="wt-ctl">
              {mode === "film" ? (
                <button type="button" className="wt-btn wt-play" data-act={act} onClick={toggle} aria-describedby="wt-says">
                  {/* All three faces are always there, one on top of another, so a change of face moves nothing. */}
                  {ACTS.map((a) => (
                    <span key={a} className="wt-face" data-on={a === act ? "" : undefined} aria-hidden={a === act ? undefined : true}>
                      <Icon name={a} />
                      <span>{FACES[a]}</span>
                    </span>
                  ))}
                </button>
              ) : null}
              {stills ? (
                <>
                  <button type="button" className="wt-btn" aria-disabled={step === 0} onClick={() => setStep(Math.max(0, step - 1))}>
                    <Icon name="back" />
                    <span>Back</span>
                  </button>
                  <button type="button" className="wt-btn" aria-disabled={step === CHAPTERS.length - 1} onClick={() => setStep(Math.min(CHAPTERS.length - 1, step + 1))}>
                    <span>Next</span>
                    <Icon name="next" />
                  </button>
                </>
              ) : null}
            </div>
            <div
              ref={railRef}
              className="wt-rail"
              role={stills ? "tablist" : "group"}
              aria-label={stills ? "The three tools" : "Chapters of the walkthrough"}
              style={{ "--wt-shares": SHARES } as CSSProperties}
              onKeyDown={onTabKey}
            >
              {CHAPTERS.map((c, i) => (
                <button
                  key={c.tool}
                  ref={(el) => {
                    tabsRef.current[i] = el;
                  }}
                  type="button"
                  className="wt-ch"
                  data-on={i === current ? "" : undefined}
                  data-pressed={i === pressed ? "" : undefined}
                  {...(stills
                    ? { role: "tab", id: `wt-tab-${c.tool}`, "aria-selected": i === step, "aria-controls": "wt-cap", tabIndex: i === step ? 0 : -1, onClick: () => setStep(i) }
                    : { "aria-label": `${c.label}: play from here`, "aria-current": i === current ? ("step" as const) : undefined, onClick: () => (press(i), seek(c.tool, c.from)) })}
                >
                  <i aria-hidden="true" style={stills ? ({ "--p": i === step ? 1 : 0 } as CSSProperties) : undefined} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="sr">
            <p id="wt-says">The walkthrough in fourteen steps, on a sample wedding.</p>
            <ol>
              {CAPTIONS.map((c, i) => (
                <li key={c}>
                  {CHAPTERS.find((ch) => i + 1 <= ch.to)!.label}: {c}
                </li>
              ))}
            </ol>
          </div>
          <figcaption className="wt-note" data-m="fade" style={{ "--d": "320ms" } as CSSProperties}>
            The real tools, played through on a sample wedding. The couple and their guests are invented.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
