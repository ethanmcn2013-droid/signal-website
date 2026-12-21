/**
 * The film kit's rules (landing-review/build/00-shared-kit.md, sections 3 and 7), on a fake clock.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { Scheduler } from "../motion/clock";
import { FILM, chapterProgress, createFilm, holdOf, type Beat, type BeatCtx, type FilmDef, type Trackable } from "./film";
import { arcFrames, carryFrames, travelMs } from "./pointer-path";
import { createRegistry, visibleShare } from "./registry";
import { setSlow, slowRoot } from "./slow";

/* ---------- a clock we move by hand ---------- */

function fakeClock() {
  let now = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void; seq: number }>();
  const frames = new Map<number, () => void>();
  const sched: Scheduler = {
    now: () => now,
    setTimeout(fn, ms) {
      const id = ++seq;
      timers.set(id, { at: now + Math.max(0, ms), fn, seq: id });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id as number);
    },
    frame(fn) {
      const id = ++seq;
      frames.set(id, fn);
      return id;
    },
    cancelFrame(id) {
      frames.delete(id as number);
    },
  };
  /** Move time on by ms, running timers in order and frames every 16ms. */
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      let next: [number, { at: number; fn: () => void; seq: number }] | null = null;
      for (const e of timers) if (e[1].at <= end && (!next || e[1].at < next[1].at || (e[1].at === next[1].at && e[1].seq < next[1].seq))) next = e;
      const frameAt = frames.size ? Math.min(end, Math.floor(now / 16) * 16 + 16) : Infinity;
      if (next && next[1].at <= frameAt) {
        now = Math.max(now, next[1].at);
        timers.delete(next[0]);
        next[1].fn();
        continue;
      }
      if (frames.size && frameAt <= end && frameAt > now) {
        now = frameAt;
        const list = Array.from(frames.values());
        frames.clear();
        list.forEach((f) => f());
        continue;
      }
      break;
    }
    now = end;
  };
  return { sched, advance, get now() {
    return now;
  } };
}

/** A storage stand-in. */
const memStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

/** Three beats that write what they draw into a log, so every picture can be checked. */
function fixture(opts: { holds?: number[]; leads?: Beat["lead"][]; passes?: number } = {}) {
  const log: string[] = [];
  const holds = opts.holds ?? [3000, 2400, 3000];
  const ids = ["one", "two", "three"];
  const beats: Beat[] = ids.map((id, i) => ({
    id,
    chapter: i < 2 ? "first" : "second",
    caption: `Caption ${id}`,
    hold: holds[i],
    lead: opts.leads?.[i],
    run: (ctx: BeatCtx) => {
      log.push(`run ${id}`);
      ctx.at(500, () => log.push(`mid ${id}`));
    },
    settle: () => log.push(`settle ${id}`),
  }));
  const def: FilmDef = { name: "test", label: "the test film", beats, prime: () => log.push("prime"), passes: opts.passes };
  return { def, log };
}

function setup(opts: Parameters<typeof fixture>[0] & { slow?: number; manual?: boolean; registry?: ReturnType<typeof createRegistry> } = {}) {
  const c = fakeClock();
  const { def, log } = fixture(opts);
  const storage = memStorage();
  const film = createFilm(def, { scheduler: c.sched, storage, registry: opts.registry ?? createRegistry(), slow: opts.slow ?? 1 });
  film.mount({ manual: opts.manual });
  return { c, film, log, storage, def };
}

/** Scrolled into view: the film starts once the page has been still for the scroll quiet, at the end of this. */
const bringIn = (t: ReturnType<typeof setup>) => {
  t.film.scrolled();
  t.film.view(1);
  t.c.advance(FILM.scrollQuiet);
};

/* ---------- the rules ---------- */

describe("the film player", () => {
  it("starts only when 60% in view, the tab is showing and the page has been still for 120ms", () => {
    const t = setup();
    t.film.view(0.59);
    t.c.advance(1000);
    assert.equal(t.film.snapshot().state, "waiting");
    t.film.tab(false);
    t.film.view(0.8);
    t.c.advance(1000);
    assert.equal(t.film.snapshot().state, "waiting", "not while the tab is hidden");
    t.film.tab(true);
    t.film.scrolled();
    t.c.advance(60);
    t.film.scrolled();
    t.c.advance(100);
    assert.equal(t.film.snapshot().state, "waiting", "not while scrolling");
    t.c.advance(30);
    assert.equal(t.film.snapshot().state, "playing");
    assert.equal(t.film.snapshot().beat, "one");
    assert.equal(t.log.filter(event => event === "prime").length, 1, "reuse the opening picture on autoplay");
  });

  it("never shows a caption for under 2200ms", () => {
    const t = setup({ holds: [400, 1000, 2600] });
    assert.equal(holdOf({ hold: 400 }), FILM.minCaption);
    bringIn(t);
    const changes: Array<[number, string | null]> = [];
    t.film.subscribe(() => {
      const s = t.film.snapshot();
      if (changes[changes.length - 1]?.[1] !== s.beat) changes.push([t.c.now, s.beat]);
    });
    changes.push([t.c.now, t.film.snapshot().beat]);
    t.c.advance(20000);
    for (let i = 1; i < changes.length; i++) assert.ok(changes[i][0] - changes[i - 1][0] >= FILM.minCaption, `caption ${changes[i - 1][1]} for ${changes[i][0] - changes[i - 1][0]}ms`);
  });

  it("shows the caption first: the motion follows 520ms later for a press, 360ms for typing", () => {
    const t = setup({ leads: ["press", "type", 0] });
    bringIn(t);
    t.c.advance(FILM.lead.press - 1);
    assert.ok(!t.log.includes("run one"));
    t.c.advance(1);
    assert.ok(t.log.includes("run one"));
    t.c.advance(holdOf({ hold: 3000 }) - FILM.lead.press + FILM.lead.type - 1);
    assert.equal(t.film.snapshot().beat, "two");
    assert.ok(!t.log.includes("run two"));
    t.c.advance(1);
    assert.ok(t.log.includes("run two"));
  });

  it("pauses as a pause: the beat, its timers and its animations stop where they are, and play goes on", () => {
    const t = setup();
    let anim: Trackable & { paused: number; played: number } = null!;
    t.def.beats[0].run = (ctx) => {
      t.log.push("run one");
      anim = ctx.track({ paused: 0, played: 0, playbackRate: 1, pause() { this.paused++; }, play() { this.played++; }, cancel() { t.log.push("cancelled"); } });
      ctx.at(1000, () => t.log.push("late one"));
    };
    bringIn(t);
    t.c.advance(FILM.lead.press + 400);
    t.film.toggle();
    assert.equal(t.film.snapshot().state, "paused");
    assert.equal(anim.paused, 1);
    const at = t.film.elapsed();
    t.c.advance(60000);
    assert.equal(t.film.elapsed(), at, "the film clock stood still");
    assert.equal(t.film.snapshot().beat, "one");
    assert.ok(!t.log.includes("late one"));
    t.film.toggle();
    assert.equal(t.film.snapshot().state, "playing");
    assert.equal(t.film.snapshot().beat, "one", "the same beat");
    assert.equal(anim.played, 1);
    assert.equal(t.log.filter((l) => l === "run one").length, 1, "not restarted");
    t.c.advance(599);
    assert.ok(!t.log.includes("late one"));
    t.c.advance(2);
    assert.ok(t.log.includes("late one"));
    assert.ok(!t.log.includes("cancelled"));
  });

  it("resumes the interrupted beat after leaving for under 90 seconds", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(holdOf({ hold: 3000 }) + 300); // into beat two
    assert.equal(t.film.snapshot().beat, "two");
    t.film.view(0.2);
    t.c.advance(FILM.leaveDebounce - 1);
    assert.equal(t.film.snapshot().state, "playing", "a 250ms debounce");
    t.c.advance(1);
    assert.equal(t.film.snapshot().state, "paused");
    t.c.advance(30000);
    t.log.length = 0;
    bringIn(t);
    assert.equal(t.film.snapshot().state, "playing");
    assert.equal(t.film.snapshot().beat, "two");
    assert.deepEqual(t.log, ["prime", "settle one"], "the picture at the start of beat two");
    t.c.advance(FILM.returnLead + FILM.lead.press - 1);
    assert.ok(!t.log.includes("run two"), "after a 400ms lead");
    t.c.advance(1);
    assert.ok(t.log.includes("run two"));
  });

  it("rewinds to the first beat after more than 90 seconds away", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(holdOf({ hold: 3000 }) + 300);
    t.film.view(0);
    t.c.advance(FILM.leaveDebounce + FILM.rewindAfter + 1);
    t.log.length = 0;
    bringIn(t);
    assert.equal(t.film.snapshot().beat, "one");
    assert.deepEqual(t.log, ["prime"]);
  });

  it("keeps the finished picture during a scroll before looping", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(8390);
    t.film.scrolled();
    t.c.advance(80);
    t.film.scrolled();
    t.c.advance(FILM.scrollQuiet - 1);
    assert.equal(t.film.snapshot().beat, "three");
    assert.equal(t.film.snapshot().pass, 1);
    t.c.advance(2);
    assert.equal(t.film.snapshot().pass, 2);
    assert.equal(t.film.snapshot().beat, "one");
  });

  it("plays twice by itself, then ends on the last beat's finished picture and remembers it", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(60000);
    const s = t.film.snapshot();
    assert.equal(s.state, "ended");
    assert.equal(s.beat, "three");
    assert.equal(t.log.filter((l) => l === "run one").length, 2);
    assert.equal(t.log[t.log.length - 1], "settle three");
    assert.equal(t.storage.m.get("lv3-film-test"), "1");
    assert.ok(t.film.seen());
    // Replay is one pass, because the visitor asked for it.
    t.log.length = 0;
    t.film.replay();
    t.c.advance(60000);
    assert.equal(t.log.filter((l) => l === "run one").length, 1);
    assert.equal(t.film.snapshot().state, "ended");
  });

  it("waits for a beat's own motion when it runs past its hold", () => {
    const t = setup();
    let done: () => void = () => {};
    t.def.beats[0].run = (ctx) => {
      done = ctx.hold();
    };
    bringIn(t);
    t.c.advance(10000);
    assert.equal(t.film.snapshot().beat, "one");
    done();
    t.c.advance(0);
    assert.equal(t.film.snapshot().beat, "two");
  });

  it("seeks: every earlier beat settled, and that beat played", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(300);
    t.log.length = 0;
    t.film.seek("three");
    assert.deepEqual(t.log, ["prime", "settle one", "settle two"]);
    assert.equal(t.film.snapshot().beat, "three");
    assert.equal(t.film.snapshot().state, "playing");
    t.c.advance(FILM.lead.press);
    assert.ok(t.log.includes("run three"));
  });

  it("never autoplays in reduced motion, ?rest or on a return visit, and plays once with full motion on Play", () => {
    const t = setup({ manual: true });
    assert.deepEqual(t.log, ["prime", "settle one", "settle two", "settle three"], "the finished picture, by default");
    assert.equal(t.film.snapshot().autoplay, false);
    bringIn(t);
    t.c.advance(60000);
    assert.equal(t.film.snapshot().state, "waiting");
    t.film.play();
    assert.equal(t.film.snapshot().state, "playing");
    t.c.advance(60000);
    assert.equal(t.log.filter((l) => l === "run one").length, 1, "one pass");
    assert.ok(t.log.includes("mid two"), "with its motion");
    assert.equal(t.film.snapshot().state, "ended");
  });

  it("yields to a press on the board, and goes on 1200ms after it leaves unless paused", () => {
    const t = setup();
    let yielded = 0;
    t.def.onYield = () => yielded++;
    bringIn(t);
    t.c.advance(FILM.lead.press + 100);
    t.film.interruptBoard();
    assert.equal(yielded, 1);
    assert.equal(t.film.snapshot().state, "paused");
    t.film.pointerLeft();
    t.c.advance(FILM.yieldResume - 1);
    assert.equal(t.film.snapshot().state, "paused");
    t.c.advance(1);
    assert.equal(t.film.snapshot().state, "playing");
    assert.equal(t.film.snapshot().beat, "one");
    // paused by the visitor while yielded: stays paused
    t.c.advance(FILM.returnLead + FILM.lead.press + 100);
    t.film.interruptBoard();
    t.film.pause();
    t.film.pointerLeft();
    t.c.advance(5000);
    assert.equal(t.film.snapshot().state, "paused");
  });

  it("settles to the finished picture and stops when keyboard focus comes in", () => {
    const t = setup();
    bringIn(t);
    t.c.advance(500);
    t.log.length = 0;
    t.film.focusIn();
    assert.equal(t.film.snapshot().state, "ended");
    assert.deepEqual(t.log, ["prime", "settle one", "settle two", "settle three"]);
    assert.equal(t.storage.m.get("lv3-film-test"), undefined, "not counted as seen");
  });

  it("plays only one film at a time: the one most in view", () => {
    const registry = createRegistry();
    const a = setup({ registry });
    const b = setup({ registry });
    // one clock for both
    const b2 = createFilm(fixture().def, { scheduler: a.c.sched, registry, storage: memStorage() });
    b.film.unmount();
    b2.mount();
    a.film.view(0.7);
    b2.view(0.9);
    a.c.advance(FILM.scrollQuiet);
    assert.equal(b2.snapshot().state, "playing");
    assert.equal(a.film.snapshot().state, "waiting");
    b2.view(0.65);
    a.film.view(0.95);
    a.c.advance(FILM.scrollQuiet);
    assert.equal(a.film.snapshot().state, "playing");
    assert.equal(b2.snapshot().state, "paused");
    assert.deepEqual(b2.snapshot().holds, ["other"]);
    const playing = [a.film, b2].filter((f) => f.snapshot().state === "playing");
    assert.equal(playing.length, 1);
  });

  it("fills each chapter's track from real time in the beat", () => {
    const beats = [
      { chapter: "a", hold: 3000 },
      { chapter: "a", hold: 1000 }, // counts as 2200
      { chapter: "b", hold: 4000 },
    ];
    const p = chapterProgress(beats, 1, 1100, "playing");
    assert.equal(p.a, (3000 + 1100) / (3000 + 2200));
    assert.equal(p.b, 0);
    assert.deepEqual(chapterProgress(beats, 2, 0, "ended"), { a: 1, b: 1 });
    assert.deepEqual(chapterProgress(beats, -1, 0, "waiting"), { a: 0, b: 0 });
  });

  it("?slow=4 stretches the film: its delays and its durations", () => {
    const t = setup({ slow: 4 });
    let rate = 0;
    t.def.beats[0].run = (ctx) => {
      t.log.push("run one");
      rate = ctx.track({ playbackRate: 1, pause() {}, play() {}, cancel() {} }).playbackRate;
      ctx.at(500, () => t.log.push("mid one"));
    };
    bringIn(t);
    t.c.advance(FILM.lead.press * 4 - 1);
    assert.ok(!t.log.includes("run one"), "the lead, four times longer");
    t.c.advance(1);
    assert.ok(t.log.includes("run one"));
    assert.equal(rate, 0.25, "tracked animations run four times slower");
    t.c.advance(500 * 4);
    assert.ok(t.log.includes("mid one"));
    assert.equal(t.film.snapshot().beat, "one");
    t.c.advance(holdOf({ hold: 3000 }) * 4 - FILM.lead.press * 4 - 500 * 4);
    assert.equal(t.film.snapshot().beat, "two", "the hold, four times longer");
  });

  it("carries a beat's caption link in the snapshot, and the last beat's with the rest picture", () => {
    const t = setup({ manual: true });
    const last = t.def.beats[2];
    t.film.define({ ...t.def, beats: [...t.def.beats.slice(0, 2), { ...last, link: { text: "Read on.", href: "#next" } }] });
    t.film.play();
    assert.equal(t.film.snapshot().link, null, "the first beat has none");
    t.film.seek("three");
    assert.deepEqual(t.film.snapshot().link, { text: "Read on.", href: "#next" });
    t.c.advance(10_000);
    assert.equal(t.film.snapshot().state, "ended");
    assert.deepEqual(t.film.snapshot().link, { text: "Read on.", href: "#next" });
  });
});

/* ---------- ?slow in the CSS ---------- */

describe("?slow=N in the stylesheets", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const css = fs.readFileSync(path.join(here, "../motion/motion.css"), "utf8");
  const root = css.match(/\.ss\s*\{([^}]*)\}/)![1];

  it("computes every duration token on .ss from --m-slow", () => {
    const tokens = Array.from(root.matchAll(/(--m-[a-z-]+):\s*([^;]+);/g)).map((m) => [m[1], m[2].trim()] as const);
    const durations = tokens.filter(([, v]) => /ms|\ds\b/.test(v));
    assert.ok(durations.length >= 8);
    for (const [k, v] of durations) assert.match(v, /^calc\(\d+ms \* var\(--m-slow\)\)$/, `${k} scales`);
    for (const k of ["--m-glow", "--m-caption-out", "--m-caption-in", "--m-ease-in", "--m-carry", "--m-reach", "--m-spring", "--m-grow"])
      assert.ok(tokens.some(([t]) => t === k), `${k} is declared`);
  });

  it("is written on the .ss root, where the tokens are resolved, so both delays and durations scale", () => {
    const set: Record<string, string> = {};
    const rootEl = { style: { setProperty: (k: string, v: string) => void (set[`root ${k}`] = v) } };
    const scene = { closest: (q: string) => (q === ".ss" ? rootEl : null), style: { setProperty: (k: string, v: string) => void (set[`scene ${k}`] = v) } };
    assert.equal(slowRoot(scene), rootEl);
    setSlow(scene, 4);
    assert.deepEqual(set, { "root --m-slow": "4" });
    // A resolver as the browser does it: tokens declared on .ss read --m-slow from .ss itself.
    const resolve = (slowOnRoot: number) => {
      const move = Number(root.match(/--m-move:\s*calc\((\d+)ms/)![1]) * slowOnRoot;
      const delay = 120 * slowOnRoot; // calc(var(--d) * var(--m-slow)) where it is used
      return { move, delay };
    };
    assert.deepEqual(resolve(4), { move: 2240, delay: 480 });
  });

  it("is never set below the root by the motion kit", () => {
    for (const f of ["../motion/scene.tsx", "../scenes/hero-messages.tsx", "use-film.ts"]) {
      const src = fs.readFileSync(path.join(here, f), "utf8");
      assert.ok(!/setProperty\(\s*["']--m-slow/.test(src), `${f} uses setSlow`);
    }
  });
});

/* ---------- the drawn pointer's paths ---------- */

describe("the drawn pointer", () => {
  it("takes 450 to 700ms to reach a target, by distance", () => {
    assert.equal(travelMs(0), 450);
    assert.equal(travelMs(10000), 700);
    const mid = travelMs(400);
    assert.ok(mid > 450 && mid < 700);
    assert.ok(travelMs(200) < travelMs(600));
  });

  it("travels on a slight arc, about 10px of bow, ending exactly on the target", () => {
    const f = arcFrames({ x: 0, y: 0 }, { x: 400, y: 0 });
    assert.equal(f[0].x, 0);
    assert.deepEqual(f[f.length - 1], { x: 400, y: 0 });
    const peak = Math.max(...f.map((p) => Math.abs(p.y)));
    assert.ok(peak > 8 && peak <= 10.5, `bow ${peak}`);
    const flat = arcFrames({ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 0, y: -10 });
    assert.equal(flat[1].y, -10);
    assert.equal(flat[1].x, 200);
  });

  it("carries: the object leans 2 degrees into the move and is upright by 85%", () => {
    const k = carryFrames({ x: 0, y: 0 }, { x: 300, y: 40 });
    assert.equal(k[0].rotate, 0);
    assert.ok(k.some((f) => f.rotate === 2));
    const upright = k.find((f) => f.offset === 0.85)!;
    assert.equal(upright.rotate, 0);
    assert.equal(k[k.length - 1].rotate, 0);
    const left = carryFrames({ x: 300, y: 0 }, { x: 0, y: 0 });
    assert.ok(left.some((f) => f.rotate === -2));
  });
});

/* ---------- the sticky bar ---------- */

describe("the quiet sticky bar", () => {
  it("measures in-view share against the element or the screen, whichever is shorter", () => {
    assert.equal(visibleShare({ top: 0, bottom: 400 }, 800), 1);
    assert.equal(visibleShare({ top: 600, bottom: 1000 }, 800), 0.5);
    assert.equal(visibleShare({ top: -200, bottom: 2000 }, 800), 1, "a tall element filling the screen");
    assert.equal(visibleShare({ top: 900, bottom: 1200 }, 800), 0);
  });
});
