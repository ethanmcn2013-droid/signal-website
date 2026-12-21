/**
 * The landing page's film player: one state machine for every scripted scene. Hand-placed, not from the
 * canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/00-shared-kit.md (section 3). No React here, so every rule is unit tested
 * (film.test.ts) on a fake clock; use-film.ts binds it to the page, film-bar.tsx draws its controls and
 * stage.tsx frames it.
 *
 * A film is a list of beats. A beat shows its caption first, then plays its motion `lead` ms later (520
 * for a press, 360 for typing), and lasts at least `hold` ms, never under 2200, and never less than its
 * own motion takes. `settle()` draws the beat's finished picture at once, with no motion: the player uses
 * it to seek, to resume a beat from its start, and to show the finished film.
 *
 *   const film = createFilm({ name: "gift", label: "the gift film", beats, prime, rest });
 *   film.mount({ manual: reduced || rest || film.seen() });
 *   film.view(0.72); film.scrolled(); film.tab(true);         // the page's inputs (use-film.ts sends them)
 *   film.toggle(); film.replay(); film.seek("seal");          // the visitor's
 *   film.subscribe(() => render(film.snapshot()));
 *
 * States: waiting (not yet played), playing, paused, ended. use-film.ts writes them on the stage as
 * data-film, and the beat as data-beat, for the capture harness and the browser tests.
 *
 * The rules (each has a test):
 *  1. Start: the stage is at least 60% in view, the tab is showing, no scroll for 120ms, and this film is
 *     the one most in view (registry.ts). Not before.
 *  2. Leave and return: under 30% in view for 250ms pauses. Back in view, the interrupted beat plays again
 *     from its start after a 400ms lead; after 90 seconds away the film rewinds to its first beat.
 *  3. Pause is pause: the film clock stops, and every timer, clock and tracked animation with it. The frame,
 *     the caption and the pointer stay where they are. Play continues the same beat.
 *  4. A caption is on screen for at least 2200ms (hold is clamped up).
 *  5. The caption leads the action (Beat.lead).
 *  6. Two passes by itself, then `ended` on the last beat's finished picture. A Play the visitor asks for
 *     (Replay, or Play in reduced motion) is one pass.
 *  7. Once a film has ended in this browser session (sessionStorage `lv3-film-<name>`), a reload shows the
 *     finished picture with a Play button: mount({ manual: true }).
 *  8. Reduced motion and ?rest: manual too. No autoplay; the rest picture, at full brightness, with Play.
 *  9. seek(id) settles every earlier beat and starts that beat.
 * 10. Yield: a press during the board demonstration pauses the film
 *     and calls onYield (the drawn pointer fades, what it carries lands). 1200ms after the pointer leaves,
 *     the beat plays again from its start, unless the visitor pressed pause.
 * 11. Focus entering the stage settles the finished picture and stops.
 * 12. Only one film plays at a time: the one most in view (registry.ts).
 *
 * Times: every ms in a beat is film time, at pace 1. `?slow=N` makes the film clock run N times slower, so
 * at(), clock() and tracked animations all stretch together, as the CSS tokens do (slow.ts).
 */
import { browserScheduler, type Scheduler } from "../motion/clock";
import { pageRegistry, type FilmRegistry } from "./registry";

export type FilmState = "waiting" | "playing" | "paused" | "ended";

/** How long the caption leads the beat's motion. A number is ms. */
export type Lead = "press" | "type" | "none" | number;

/** The kit's rule values, in ms (film time) unless named otherwise. */
export const FILM = {
  /** The shortest a caption is on screen. */
  minCaption: 2200,
  /** The caption leads a press by this, typing by `type`. */
  lead: { press: 520, type: 360, none: 0 },
  /** In-view share that may start (or resume) a film, and under which it leaves. */
  startRatio: 0.6,
  leaveRatio: 0.3,
  /** Real ms with no scroll before a film may start. */
  scrollQuiet: 120,
  /** Real ms under leaveRatio before the film pauses. */
  leaveDebounce: 250,
  /** Lead before an interrupted beat plays again. */
  returnLead: 400,
  /** Real ms away after which a film rewinds to its first beat. */
  rewindAfter: 90_000,
  /** Real ms after the pointer leaves before a yielded film goes on. */
  yieldResume: 1200,
  /** Passes a film plays by itself. */
  passes: 2,
} as const;

/** The kit's curves, as motion.css has them (--m-ease, --m-ease-in, --m-carry, --m-reach, --m-spring, --m-grow). */
export const CURVE = {
  ease: "cubic-bezier(0.23, 1, 0.32, 1)",
  in: "cubic-bezier(0.4, 0, 1, 1)",
  carry: "cubic-bezier(0.3, 0, 0.15, 1)",
  reach: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  spring: "cubic-bezier(0.34, 1.3, 0.64, 1)",
  grow: "cubic-bezier(0.2, 0, 0, 1)",
} as const;

/** The animation a beat may hand to ctx.track: a Web Animation, or anything shaped like one (tests). */
export type Trackable = { pause(): void; play(): void; cancel(): void; playbackRate: number; playState?: string };

/** What a beat's run() is given. Every time is film time (ms at pace 1), after the beat's lead. */
export type BeatCtx = {
  /** Always true in run(); settle() is the beat's still picture. */
  readonly animate: true;
  /** The page's ?slow factor. Durations handed to track() and CSS tokens already scale; this is for anything else. */
  readonly slow: number;
  /** Run fn at ms after the motion starts. Stops with pause, and never runs once the beat is cut short. */
  at(ms: number, fn: () => void): void;
  /** Call frame(p, t) every frame for ms of film time, p from 0 to 1; frame(1, ms) exactly once at the end. */
  clock(ms: number, frame: (p: number, t: number) => void): void;
  /**
   * Hand the film an animation (el.animate(...) with durations at pace 1). The film slows it for ?slow,
   * pauses and plays it with itself, cancels it when the beat is cut short, and waits for it to finish.
   */
  track<A extends Trackable>(a: A): A;
  /** Keep the beat open until the returned function is called (an animation's own end, say). */
  hold(): () => void;
  /** Runs when the beat is cut short (seek, rewind, leave, focus): stop anything the film does not track. */
  onCancel(fn: () => void): void;
  /** True once the beat has been cut short. */
  readonly cancelled: boolean;
};

export type Beat = {
  id: string;
  /** Chapter key, for the rail (film-bar.tsx). Beats of one chapter sit together. */
  chapter?: string;
  /** Exact copy from the section's plan. */
  caption: string;
  /** A link that follows the caption in the bar (the closing line's "See what it does for the venue."). */
  link?: CaptionLink;
  /** How long the beat lasts at pace 1, caption included. Clamped up to FILM.minCaption. */
  hold: number;
  /** How long the caption leads the motion. Default "press" (520ms). */
  lead?: Lead;
  /** Play the beat's motion, from the previous beat's finished picture. */
  run: (ctx: BeatCtx) => void | Promise<void>;
  /** Jump to the beat's finished picture, no motion. */
  settle: () => void;
};

export type Chapter = { key: string; label: string };

/** A link the bar shows after a caption: real, focusable, and read with it. */
export type CaptionLink = { text: string; href: string };

export type FilmDef = {
  /** Short and unique on the page: the sessionStorage key is `lv3-film-<name>`. */
  name: string;
  /** How the controls name the film: "the gift film" makes "Pause the gift film". */
  label: string;
  beats: Beat[];
  /** Chapter labels for the rail, in order. Default: each beat's chapter key as its own label. */
  chapters?: Chapter[];
  /** The picture before the first beat, at once. Called before every pass. Default: nothing. */
  prime?: () => void;
  /**
   * The section's rest picture (its plan names it): reduced motion, ?rest and return visitors see it with a
   * Play button. Default: every beat's settle(), in order (the finished picture).
   */
  rest?: () => void;
  /** The caption the bar shows with the rest picture. Default: the last beat's caption. */
  restCaption?: string;
  /** The visitor's pointer took over (rule 10): fade the drawn pointer, land what it carries. */
  onYield?: () => void;
  /** Passes by itself. Default 2; never more. */
  passes?: number;
};

/** Why a film is paused. A film plays again only when no reason is left. */
export type Hold = "user" | "away" | "yield" | "other" | "tab";

export type FilmSnapshot = {
  state: FilmState;
  /** Index of the current beat, -1 before the first. */
  index: number;
  beat: string | null;
  caption: string;
  /** The link after the caption, if its beat has one. */
  link: CaptionLink | null;
  chapter: string | null;
  /** 1 or 2 while playing. */
  pass: number;
  /** False where the visitor has to press Play (reduced motion, ?rest, a return visit). */
  autoplay: boolean;
  holds: Hold[];
  /** Bumped by every seek, so the rail knows to ease to its new place rather than jump. */
  seekCount: number;
};

export type FilmEnv = {
  scheduler?: Scheduler;
  /** sessionStorage, or a stand-in. Missing or throwing storage is treated as empty. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
  registry?: FilmRegistry;
  slow?: number;
};

export type Film = ReturnType<typeof createFilm>;

const leadMs = (l: Lead | undefined) => (typeof l === "number" ? Math.max(0, l) : FILM.lead[l ?? "press"]);
/** A beat's length on screen: never under the minimum caption time. */
export const holdOf = (b: Pick<Beat, "hold">) => Math.max(b.hold, FILM.minCaption);

function safe(fn: () => void) {
  try {
    fn();
  } catch (e) {
    console.error(e);
  }
}

/** The chapters of a film, in order: the def's, or one per chapter key the beats use. */
export function chaptersOf(def: Pick<FilmDef, "beats" | "chapters">): Chapter[] {
  if (def.chapters?.length) return def.chapters;
  const out: Chapter[] = [];
  for (const b of def.beats) if (b.chapter && !out.some((c) => c.key === b.chapter)) out.push({ key: b.chapter, label: b.chapter });
  return out;
}

/**
 * How full each chapter's track is (0 to 1), from the real time spent in the current beat. Earlier
 * chapters are full, later ones empty; the current one fills by time, as each beat's hold is spent.
 */
export function chapterProgress(
  beats: Pick<Beat, "chapter" | "hold">[],
  index: number,
  elapsed: number,
  state: FilmState,
): Record<string, number> {
  const total: Record<string, number> = {};
  const done: Record<string, number> = {};
  beats.forEach((b, i) => {
    if (!b.chapter) return;
    const h = holdOf(b);
    total[b.chapter] = (total[b.chapter] ?? 0) + h;
    let d = 0;
    if (state === "ended" || i < index) d = h;
    else if (i === index) d = Math.min(h, Math.max(0, elapsed));
    done[b.chapter] = (done[b.chapter] ?? 0) + d;
  });
  const out: Record<string, number> = {};
  for (const k of Object.keys(total)) out[k] = state === "waiting" ? 0 : total[k] > 0 ? done[k] / total[k] : 0;
  return out;
}

type Timer = { due: number; fn: () => void };

/** One beat being played: its timers, clocks and animations, all on the film clock. */
type Run = {
  timers: Timer[];
  clocks: Array<{ start: number; ms: number; frame: (p: number, t: number) => void; over: boolean }>;
  anims: Trackable[];
  pending: number;
  cancelled: boolean;
  cancels: Array<() => void>;
};

export function createFilm(initial: FilmDef, env: FilmEnv = {}) {
  const s = env.scheduler ?? browserScheduler;
  const registry = env.registry ?? pageRegistry;
  let def = initial;
  let slow = env.slow ?? 1;
  let storage = env.storage;

  let state: FilmState = "waiting";
  let autoplay = true;
  let mounted = false;
  let index = -1;
  let pass = 1;
  let passes = Math.min(def.passes ?? FILM.passes, FILM.passes);
  let seekCount = 0;
  const holds = new Set<Hold>();
  let restartOnResume = false;

  // The film clock: ms at pace 1, standing still while paused.
  let filmBase = 0;
  let realSince = s.now();
  let ticking = false;
  const filmNow = () => filmBase + (ticking ? (s.now() - realSince) / slow : 0);
  const startClock = () => {
    if (ticking) return;
    realSince = s.now();
    ticking = true;
  };
  const stopClock = () => {
    if (!ticking) return;
    filmBase = filmNow();
    ticking = false;
  };

  // The beat: when its caption came up, when its motion begins, and when its hold is spent.
  let beatAt = 0;
  let run: Run | null = null;
  let beatTimers: Timer[] = [];
  let holdSpent = false;
  let realTimer: unknown = null;
  let frameId: unknown = null;

  // Page inputs.
  let ratio = 0;
  let tabShowing = true;
  let lastScroll = -Infinity;
  let startTimer: unknown = null;
  let leaveTimer: unknown = null;
  let yieldTimer: unknown = null;
  let awayAt: number | null = null;
  let leader = true;

  const listeners = new Set<() => void>();
  let snap: FilmSnapshot = makeSnap();
  function makeSnap(): FilmSnapshot {
    const b = index >= 0 ? def.beats[index] : null;
    let caption = "";
    let link: CaptionLink | null = null;
    if (b) {
      caption = b.caption;
      link = b.link ?? null;
    } else if (!autoplay || state === "ended") {
      const last = def.beats[def.beats.length - 1];
      caption = def.restCaption ?? last?.caption ?? "";
      link = def.restCaption === undefined ? (last?.link ?? null) : null;
    } else caption = def.beats[0]?.caption ?? "";
    return {
      state,
      index,
      beat: b?.id ?? null,
      caption,
      link,
      chapter: b?.chapter ?? null,
      pass,
      autoplay,
      holds: Array.from(holds),
      seekCount,
    };
  }
  const emit = () => {
    snap = makeSnap();
    listeners.forEach((l) => safe(l));
  };

  /* ---------- timers on the film clock ---------- */

  const allTimers = () => beatTimers.concat(run ? run.timers : []);
  const arm = () => {
    if (realTimer !== null) s.clearTimeout(realTimer);
    realTimer = null;
    if (!ticking) return;
    const list = allTimers();
    if (!list.length) return;
    const due = Math.min(...list.map((t) => t.due));
    realTimer = s.setTimeout(fire, Math.max(0, (due - filmNow()) * slow));
  };
  const fire = () => {
    realTimer = null;
    const now = filmNow() + 1e-6;
    // Due timers run in time order; each may change the film (end the beat, start another).
    for (;;) {
      const list = allTimers().filter((t) => t.due <= now).sort((a, b) => a.due - b.due);
      const t = list[0];
      if (!t || !ticking) break;
      beatTimers = beatTimers.filter((x) => x !== t);
      if (run) run.timers = run.timers.filter((x) => x !== t);
      t.fn();
    }
    arm();
  };
  const frameLoop = () => {
    frameId = null;
    if (!ticking || !run) return;
    const now = filmNow();
    const r = run;
    for (const c of r.clocks) {
      if (c.over) continue;
      const t = Math.min(c.ms, Math.max(0, now - c.start));
      safe(() => c.frame(c.ms > 0 ? t / c.ms : 1, t));
      if (t >= c.ms) {
        c.over = true;
        part(r);
      }
      if (run !== r) return;
    }
    if (run && run.clocks.some((c) => !c.over)) frameId = s.frame(frameLoop);
  };
  const armFrames = () => {
    if (frameId !== null) s.cancelFrame(frameId);
    frameId = null;
    if (ticking && run && run.clocks.some((c) => !c.over)) frameId = s.frame(frameLoop);
  };

  /* ---------- a beat ---------- */

  const part = (r: Run) => {
    r.pending--;
    if (r === run) maybeAdvance();
  };

  const cancelRun = () => {
    const r = run;
    run = null;
    beatTimers = [];
    if (frameId !== null) s.cancelFrame(frameId);
    frameId = null;
    if (!r) return;
    r.cancelled = true;
    r.anims.forEach((a) => safe(() => a.cancel()));
    r.cancels.forEach((fn) => safe(fn));
  };

  /**
   * An animation a pause or a play may touch: not one that has finished or that its scene cancelled once it landed
   * (eval run 3). Pausing a cancelled animation brings it back at its first frame, and playing a finished one plays
   * it again, so a pause in the gap between a beat's motion and the end of its hold drew a broken picture.
   */
  const inPlay = (a: Trackable) => a.playState !== "idle" && a.playState !== "finished";

  const makeRun = (): Run => ({ timers: [], clocks: [], anims: [], pending: 0, cancelled: false, cancels: [] });

  const beginMotion = (r: Run, beat: Beat) => {
    const t0 = filmNow();
    const ctx: BeatCtx = {
      animate: true,
      slow,
      at(ms, fn) {
        if (r.cancelled) return;
        r.pending++;
        r.timers.push({
          due: t0 + Math.max(0, ms),
          fn: () => {
            if (r.cancelled) return;
            safe(fn);
            part(r);
          },
        });
        if (r === run) arm();
      },
      clock(ms, frame) {
        if (r.cancelled) return;
        r.pending++;
        r.clocks.push({ start: filmNow(), ms: Math.max(0, ms), frame, over: false });
        if (r === run) armFrames();
      },
      track(a) {
        if (r.cancelled) {
          safe(() => a.cancel());
          return a;
        }
        safe(() => {
          a.playbackRate = 1 / slow;
          if (!ticking) a.pause();
        });
        r.anims.push(a);
        const fin = (a as unknown as { finished?: Promise<unknown> }).finished;
        if (fin && typeof fin.then === "function") {
          r.pending++;
          fin.then(
            () => !r.cancelled && part(r),
            () => !r.cancelled && part(r),
          );
        }
        return a;
      },
      hold() {
        r.pending++;
        let open = true;
        return () => {
          if (!open || r.cancelled) return;
          open = false;
          part(r);
        };
      },
      onCancel(fn) {
        r.cancels.push(fn);
      },
      get cancelled() {
        return r.cancelled;
      },
    };
    r.pending++;
    let out: void | Promise<void> = undefined;
    try {
      out = beat.run(ctx);
    } catch (e) {
      console.error(e);
    }
    if (out && typeof (out as Promise<void>).then === "function") {
      r.pending++;
      (out as Promise<void>).then(
        () => !r.cancelled && part(r),
        (e) => {
          console.error(e);
          if (!r.cancelled) part(r);
        },
      );
    }
    part(r);
  };

  /** Show beat i's caption now; its motion follows after `pre` and its lead. */
  const startBeat = (i: number, pre = 0) => {
    cancelRun();
    index = i;
    const beat = def.beats[i];
    beatAt = filmNow();
    holdSpent = false;
    const r = makeRun();
    r.pending = 1; // the motion, until it has begun
    run = r;
    beatTimers.push({
      due: beatAt + pre + leadMs(beat.lead),
      fn: () => {
        if (run !== r) return;
        r.pending--;
        beginMotion(r, beat);
      },
    });
    beatTimers.push({
      due: beatAt + pre + holdOf(beat),
      fn: () => {
        if (run !== r) return;
        holdSpent = true;
        maybeAdvance();
      },
    });
    emit();
    arm();
  };

  const maybeAdvance = () => {
    const r = run;
    if (!r || !holdSpent || r.pending > 0 || state !== "playing") return;
    // Starting another automatic pass can rebuild an entire scene while
    // it scrolls out. Preserve the final frame until the same quiet window
    // as first playback. A pause or seek owns this timer like any beat.
    if (index === def.beats.length - 1 && pass < passes) {
      const remaining = lastScroll + FILM.scrollQuiet - s.now();
      if (remaining > 0.01) {
        holdSpent = false;
        beatTimers.push({
          due: filmNow() + remaining / slow,
          fn: () => { holdSpent = true; maybeAdvance(); },
        });
        arm();
        return;
      }
    }
    run = null;
    if (index < def.beats.length - 1) {
      startBeat(index + 1);
      return;
    }
    if (pass < passes) {
      pass++;
      safe(() => def.prime?.());
      startBeat(0);
      return;
    }
    end(true);
  };

  /** The picture at the start of beat i: prime, then every earlier beat settled. */
  const drawBefore = (i: number) => {
    safe(() => def.prime?.());
    for (let k = 0; k < i; k++) safe(() => def.beats[k].settle());
  };
  const drawFinished = () => {
    safe(() => def.prime?.());
    def.beats.forEach((b) => safe(() => b.settle()));
  };
  const drawRest = () => {
    if (def.rest) safe(() => def.rest!());
    else drawFinished();
  };

  const end = (natural: boolean) => {
    cancelRun();
    stopClock();
    clearInputTimers();
    if (natural) {
      const last = def.beats[def.beats.length - 1];
      if (last) safe(() => last.settle());
      try {
        storage?.setItem(`lv3-film-${def.name}`, "1");
      } catch {}
    } else drawFinished();
    state = "ended";
    index = def.beats.length - 1;
    holds.clear();
    restartOnResume = false;
    awayAt = null;
    emit();
    registry.done(id);
  };

  /* ---------- playing and holding ---------- */

  const go = () => {
    state = "playing";
    startClock();
    if (run) for (const a of run.anims) if (inPlay(a)) safe(() => a.play());
    arm();
    armFrames();
  };

  const hold = (why: Hold) => {
    const was = holds.size;
    holds.add(why);
    if (why === "away" || why === "tab") {
      if (awayAt === null) awayAt = s.now();
      restartOnResume = true;
    }
    if (why === "yield") restartOnResume = true;
    if (state === "playing") {
      stopClock();
      if (run) for (const a of run.anims) if (inPlay(a)) safe(() => a.pause());
      if (realTimer !== null) s.clearTimeout(realTimer);
      realTimer = null;
      if (frameId !== null) s.cancelFrame(frameId);
      frameId = null;
      state = "paused";
      emit();
    } else if (holds.size !== was) emit();
  };

  /** With no reason left, the film plays on, or plays its interrupted beat again from its start. */
  const resumeIfFree = () => {
    if (holds.size || state !== "paused") {
      emit();
      return;
    }
    if (restartOnResume) {
      restartOnResume = false;
      const away = awayAt !== null ? s.now() - awayAt : 0;
      awayAt = null;
      const rewind = away > FILM.rewindAfter;
      const i = rewind ? 0 : Math.max(0, index);
      if (rewind) pass = 1;
      cancelRun();
      drawBefore(i);
      state = "playing";
      startClock();
      startBeat(i, FILM.returnLead);
      return;
    }
    go();
    emit();
  };
  /** Take a reason away. */
  const release = (why: Hold) => {
    if (holds.delete(why)) resumeIfFree();
  };

  /** A pass from the first beat, played because of the page (autoplay) or the visitor (one pass). */
  const playFrom = (i: number, opts: { passes: number; pre?: number; prepared?: boolean }) => {
    clearInputTimers();
    holds.clear();
    restartOnResume = false;
    awayAt = null;
    passes = Math.min(opts.passes, FILM.passes);
    pass = 1;
    cancelRun();
    // Mount has already drawn the opening picture for autoplay. Explicit
    // plays, seeks and replays still need their own starting picture.
    if (!opts.prepared) drawBefore(i);
    state = "playing";
    startClock();
    startBeat(i, opts.pre ?? 0);
  };

  /* ---------- the page's inputs ---------- */

  const clearInputTimers = () => {
    if (startTimer !== null) s.clearTimeout(startTimer);
    if (leaveTimer !== null) s.clearTimeout(leaveTimer);
    if (yieldTimer !== null) s.clearTimeout(yieldTimer);
    startTimer = leaveTimer = yieldTimer = null;
  };

  const mayStart = () => mounted && ratio >= FILM.startRatio && tabShowing && leader;

  /** Starts the film, or brings it back, once the page is still and the stage is in view. */
  const consider = () => {
    if (startTimer !== null) s.clearTimeout(startTimer);
    startTimer = null;
    if (!mayStart()) return;
    const wantsStart = state === "waiting" && autoplay;
    const wantsReturn = state === "paused" && (holds.has("away") || holds.has("tab"));
    if (!wantsStart && !wantsReturn) return;
    const wait = Math.max(0, lastScroll + FILM.scrollQuiet - s.now());
    startTimer = s.setTimeout(() => {
      startTimer = null;
      if (!mayStart()) return;
      if (state === "waiting" && autoplay) playFrom(0, { prepared: true, passes: Math.min(def.passes ?? FILM.passes, FILM.passes) });
      else if (state === "paused") {
        const back = holds.delete("tab");
        if (holds.delete("away") || back) resumeIfFree();
      }
    }, wait);
  };

  const id = `${initial.name}-${Math.random().toString(36).slice(2, 8)}`;
  const contender = {
    id,
    ratio: () => ratio,
    wants: () => mounted && (state === "playing" || (state === "paused" && holds.has("other")) || (state === "waiting" && autoplay)),
    lead(on: boolean) {
      leader = on;
      if (!on && state === "playing") hold("other");
      else if (on) {
        if (holds.has("other")) release("other");
        consider();
      }
    },
  };

  /* ---------- the handle ---------- */

  return {
    /** The film's definition (beats may be redefined each render, keeping their ids). */
    get def() {
      return def;
    },
    get slow() {
      return slow;
    },
    define(next: FilmDef) {
      def = next;
    },
    configure(opts: { slow?: number; storage?: FilmEnv["storage"] }) {
      if (opts.slow && opts.slow > 0) slow = opts.slow;
      if (opts.storage !== undefined) storage = opts.storage;
    },
    /** Whether this film has ended once in this browser session (rule 7). */
    seen() {
      try {
        return storage?.getItem(`lv3-film-${def.name}`) === "1";
      } catch {
        return false;
      }
    },
    /**
     * Put the film on the page. manual: no autoplay, the rest picture with a Play button (reduced motion,
     * ?rest, a return visit). Otherwise the first frame, waiting to start.
     */
    mount(opts: { manual?: boolean } = {}) {
      mounted = true;
      autoplay = !opts.manual;
      state = "waiting";
      index = -1;
      if (autoplay) safe(() => def.prime?.());
      else drawRest();
      registry.register(contender);
      emit();
      consider();
    },
    unmount() {
      mounted = false;
      cancelRun();
      stopClock();
      clearInputTimers();
      if (realTimer !== null) s.clearTimeout(realTimer);
      realTimer = null;
      registry.unregister(id);
    },

    /** How much of the stage is in view, 0 to 1 (use-film.ts measures it against the screen). */
    view(r: number) {
      const before = ratio;
      ratio = Math.max(0, Math.min(1, r));
      registry.update();
      // Playing, or held by something other than the visitor's own pause: leaving counts as away.
      const live = state === "playing" || (state === "paused" && !holds.has("user") && !holds.has("away"));
      if (ratio < FILM.leaveRatio && live) {
        if (leaveTimer === null)
          leaveTimer = s.setTimeout(() => {
            leaveTimer = null;
            if (ratio < FILM.leaveRatio && (state === "playing" || state === "paused")) hold("away");
          }, FILM.leaveDebounce);
      } else if (ratio >= FILM.leaveRatio && leaveTimer !== null) {
        s.clearTimeout(leaveTimer);
        leaveTimer = null;
      }
      if (ratio >= FILM.startRatio && (before < FILM.startRatio || state === "waiting" || holds.has("away"))) consider();
    },
    /** A scroll event fired: nothing starts until the page has been still for 120ms. */
    scrolled() {
      lastScroll = s.now();
      if (startTimer !== null) consider();
    },
    /** The tab was shown or hidden. */
    tab(showing: boolean) {
      tabShowing = showing;
      if (!showing && state === "playing") hold("tab");
      else if (showing) consider();
    },
    /** The visitor pressed the working board during a demonstration (rule 10). */
    interruptBoard() {
      if (yieldTimer !== null) {
        s.clearTimeout(yieldTimer);
        yieldTimer = null;
      }
      if (state !== "playing") return;
      safe(() => def.onYield?.());
      hold("yield");
    },
    /** The visitor's pointer left the stage: a yielded film goes on 1200ms later. */
    pointerLeft() {
      if (!holds.has("yield")) return;
      if (yieldTimer !== null) s.clearTimeout(yieldTimer);
      yieldTimer = s.setTimeout(() => {
        yieldTimer = null;
        release("yield");
      }, FILM.yieldResume);
    },
    /** Keyboard focus entered the stage (rule 11): the finished picture, still. */
    focusIn() {
      if (state === "ended") return;
      if (state === "waiting" && !autoplay) return;
      end(false);
    },

    /** Pause, from the bar or a tap on the stage. */
    pause() {
      if (state === "playing" || state === "paused") hold("user");
    },
    /** Play: continue a paused beat, or play the film once from a waiting or ended picture. */
    play() {
      registry.claim(id);
      if (state === "paused") {
        holds.clear();
        resumeIfFree();
      } else if (state === "waiting" || state === "ended") playFrom(0, { passes: 1 });
    },
    toggle() {
      if (state === "playing") this.pause();
      else this.play();
    },
    replay() {
      registry.claim(id);
      playFrom(0, { passes: 1 });
    },
    /** Settle every beat before `beatId` and play from it (rule 9). Plays out the current pass. */
    seek(beatId: string) {
      const i = def.beats.findIndex((b) => b.id === beatId);
      if (i < 0) return;
      registry.claim(id);
      const keepPasses = state === "playing" || state === "paused" ? passes : 1;
      const keepPass = state === "playing" || state === "paused" ? pass : 1;
      cancelRun();
      clearInputTimers();
      holds.clear();
      restartOnResume = false;
      awayAt = null;
      passes = keepPasses;
      pass = keepPass;
      seekCount++;
      drawBefore(i);
      state = "playing";
      startClock();
      startBeat(i);
    },

    /** Film ms spent in the current beat (for the rail), caption included. */
    elapsed() {
      return index >= 0 && state !== "waiting" ? filmNow() - beatAt : 0;
    },
    progress() {
      return chapterProgress(def.beats, index, this.elapsed(), state);
    },
    chapters() {
      return chaptersOf(def);
    },
    snapshot() {
      return snap;
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
