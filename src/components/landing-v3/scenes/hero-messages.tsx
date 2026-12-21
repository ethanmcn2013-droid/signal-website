"use client";
/**
 * The hero's messages become the board: the first beat of the board's film (board-film.tsx). From the what it is
 * deck (slide 4, chats; the move to slide 5, product; as updated on 7 and 8 December 2026). Hand-placed, not from
 * the canvas port. Keep this file, its element in .win-wrap, hero-data.ts and the boot script in landing-page.tsx
 * when re-porting.
 *
 * In the sample board's place, the messages of one wedding arrive the way they really do, as a phone's own
 * messages, group chats, email and a missed call: the first from others typed, then faster and faster, eleven by
 * 2640ms. Then the hinge: nothing moves, and the last, "Can someone just make a list?", lands alone and holds. The
 * page answers it: the five extras give way, the seven straighten into one list and hold there, readable, while the
 * board comes up under them; then each flies onto its own card, in column order, shedding its bubble so only its
 * words travel, and hands over to the card's title. Each card answers with a ring (hero-data.ts has the timings).
 *
 * It has no clock of its own: the film kit plays it (film/film.ts), so it starts when the board's place is in view,
 * pauses, resumes and replays with the rest of the film. prime() is its first frame, run() the beat, settle() the
 * board in place. While the messages are up the board is out of sight (hero-data.ts says how) and set back to how it
 * was before its working moment, so the messages find their cards there.
 */
import { forwardRef, useImperativeHandle, useRef, type CSSProperties } from "react";
import type { BeatCtx } from "../film/film";
import { bezier, clamp, ease, lerp } from "../motion/clock";
import { LANES } from "./board-data";
import { ARRIVE, FOLD, HERO_STYLE_ID, HINGE, MESSAGES, PILE, fromOthers, type Message } from "./hero-data";
import "./hero-messages.css";

const PHONE = "(max-width: 760px)";
const easeIO = bezier(0.77, 0, 0.175, 1);
const easeApp = bezier(0.2, 0.8, 0.2, 1);

/** One message as the deck draws it: its look, and the one cue that says where it came from. */
function Bubble({ msg }: { msg: Message }) {
  const cls = ["hm-b", `hm-${msg.look}`, msg.look === "im" || msg.look === "wa" ? (msg.out ? "hm-out" : "hm-in") : "hm-card", msg.to ? "" : "hm-x"]
    .filter(Boolean)
    .join(" ");
  const style = { "--bx": `${msg.bx}px`, "--by": `${msg.by}px`, "--r": `${msg.r}deg` } as CSSProperties;
  return (
    <li className={cls} data-to={msg.to} style={style}>
      {msg.look === "call" ? (
        <svg className="hm-ico" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.5 4h3l1.5 4-2 1.3a10 10 0 0 0 4.7 4.7L14 12l4 1.5v3A2 2 0 0 1 16 18.5 13.5 13.5 0 0 1 3.5 6 2 2 0 0 1 5.5 4z" />
          <path d="M15 4.5l4.5 4.5M19.5 4.5L15 9" />
        </svg>
      ) : null}
      {msg.look === "mail" ? (
        <>
          <span className="hm-env">
            <svg className="hm-ico" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5.5" width="18" height="13" rx="2" />
              <path d="M3.5 7l8.5 6 8.5-6" />
            </svg>
          </span>
          <span className="hm-mb">
            <span className="hm-t">{msg.text}</span>
            <span className="hm-from">{msg.meta}</span>
          </span>
        </>
      ) : (
        <>
          {msg.who ? <span className="hm-who">{msg.who}</span> : null}
          <span className="hm-t">{msg.text}</span>
        </>
      )}
      {msg.look === "wa" ? (
        <span className="hm-meta">
          {msg.meta}
          <svg className="hm-tick" viewBox="0 0 18 12" aria-hidden="true">
            <path d="M1 6.5l3 3L10.5 2.5M7.5 9.5l1 1L17 2.5" />
          </svg>
        </span>
      ) : null}
      {msg.seen ? <span className="hm-seen">{msg.seen}</span> : null}
    </li>
  );
}


/** The seven that become cards; the five extras give way as the pile folds. */
const KEPT = MESSAGES.map((m) => !!m.to);
/** Whether the page draws it at all (a phone leaves some out). */
const drawn = (el: HTMLElement) => el.getClientRects().length > 0;
/** The flight's curve (blind review): an even in-out, so the words are readable at both ends. */
const flightEase = bezier(0.65, 0, 0.35, 1);

/**
 * Where one message goes: from its place in the pile into the list (fx, fy), then onto its card (x, y, at scale s).
 * `fly` is false for the extras, and on a phone for those whose card is out of view: they give way instead. `order`
 * is its place in the flights (farthest column first, eval run 4), `rank` its place in the list. `edge` is its card's inner
 * right edge and `w` its own width, for the fade at that edge as it lands.
 */
type Path = { fx: number; fy: number; x: number; y: number; s: number; ox: number; oy: number; r: number; fly: boolean; order: number; rank: number; card: string | null; head?: boolean; edge?: number; w?: number };
/** The white sheet behind the straightened list, in the pile's own pixels. */
type Sheet = { x: number; y: number; w: number; h: number } | null;

// Keep the pivot in pile coordinates. The fold and the flight never overlap.
// The flight changes size on a different curve, so sample both at 120 Hz.
function flightFrames(g: Path) {
  const start = FOLD.fly + g.order * FOLD.stagger;
  const duration = start + FOLD.flight;
  const fold = FOLD.fold / (1 + 6 * FOLD.lag);
  const delay = fold * g.rank * FOLD.lag;
  const frames: Keyframe[] = [];
  function add(t: number, d: number, raw: number) {
    const q = flightEase(raw);
    const x = lerp(g.fx * d, g.x, q);
    const y = lerp(g.fy * d, g.y, q);
    const s = lerp(1, g.s, ease(raw));
    const r = g.r * (1 - d);
    frames.push({
      offset: t / duration,
      transform: `translate(${x}px,${y}px) translate(${g.ox}px,${g.oy}px) rotate(${r}deg) translate(${-g.ox}px,${-g.oy}px) scale(${s})`,
    });
  }
  if (delay) add(0, 0, 0);
  const steps = (ms: number) => Math.ceil((ms * 120) / 1000);
  const foldSteps = steps(fold);
  const flySteps = steps(FOLD.flight);
  for (let i = 0; i <= foldSteps; i++) add(delay + fold * i / foldSteps, easeIO(i / foldSteps), 0);
  for (let i = 0; i <= flySteps; i++) add(start + FOLD.flight * i / flySteps, 1, i / flySteps);
  return { frames, duration };
}

const STYLE_PROPS = ["transform", "transform-origin", "opacity", "visibility", "overflow", "--shed", "mask"] as const;
const bare = (el: HTMLElement | null | undefined) => {
  if (el) for (const p of STYLE_PROPS) el.style.removeProperty(p);
};

// Transfer the parser's temporary rules to the stage once. The last flight
// and replays no longer edit the document's stylesheets.
function ownBoot(wrap: HTMLElement | null) {
  wrap?.setAttribute("data-pile", "");
  document.getElementById(HERO_STYLE_ID)?.remove();
}

/** The page header's height, which the straightened list keeps clear of. */
function headerBottom() {
  const root = document.querySelector<HTMLElement>(".ss");
  const v = root ? Number.parseFloat(getComputedStyle(root).getPropertyValue("--hdr-h")) : NaN;
  return Number.isFinite(v) ? v : 72;
}

export type PileHandle = {
  /** The film's first frame: the board out of sight, the messages' place empty and waiting. */
  prime(): void;
  /** The beat: arrival, hinge, fold and flights, on the film's clock. */
  run(ctx: BeatCtx): void;
  /** The beat's finished picture: no messages, the board in its place. */
  settle(): void;
  /** The card the last flight lands on: the drawn pointer starts there. */
  lastCard(): string | null;
};

export const HeroMessages = forwardRef<PileHandle>(function HeroMessages(_props, handle) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const sheet = useRef<Sheet>(null);

  useImperativeHandle(handle, () => {
    const parts = () => {
      const hm = ref.current;
      const wrap = hm?.closest<HTMLElement>(".win-wrap") ?? null;
      const win = wrap?.querySelector<HTMLElement>(".win") ?? null;
      const bubbles = hm ? Array.from(hm.querySelectorAll<HTMLElement>(".hm-b")) : [];
      const typing = hm?.querySelector<HTMLElement>(".hm-typing") ?? null;
      const marks = typing ? Array.from(typing.querySelectorAll<HTMLElement>("i")) : [];
      return { hm, wrap, win, bubbles, typing, marks };
    };
    const still = (hm: HTMLElement, draw: () => void) => {
      hm.classList.add("m-still");
      draw();
      void hm.offsetWidth;
      hm.classList.remove("m-still");
    };
    const quiet = (p: ReturnType<typeof parts>) => {
      p.typing?.classList.remove("is-on");
      for (const k of p.marks) k.classList.remove("is-v");
    };
    let held: HTMLElement[] = [];
    /** Everything the beat set by hand, taken off again. */
    const clean = (p: ReturnType<typeof parts>) => {
      quiet(p);
      p.hm?.classList.remove("is-fold", "is-hinge");
      for (const b of p.bubbles) {
        b.classList.remove("is-in", "is-shed");
        bare(b);
      }
      bare(p.win);
      bare(p.wrap);
      if (p.win) {
        for (const el of Array.from(p.win.querySelectorAll<HTMLElement>(".bv-title, .bv-lanes, .bv-top, .bv-head"))) bare(el);
        for (const el of Array.from(p.win.querySelectorAll<HTMLElement>("[data-here], [data-wait]"))) {
          el.removeAttribute("data-here");
          el.removeAttribute("data-wait");
        }
        p.win.classList.remove("is-arriving");
        for (const card of held) card.style.removeProperty("--hold");
        held = [];
      }
      const sh = p.hm?.querySelector<HTMLElement>(".hm-sheet");
      if (sh) for (const k of ["opacity", "left", "top", "width", "height"]) sh.style.removeProperty(k);
    };

    /** Where each message goes. The board is put in place for a moment to read where its cards are. */
    const measure = (p: ReturnType<typeof parts>, flow: boolean): Path[] => {
      const { hm, win, bubbles } = p;
      if (!hm || !win) return [];
      // The pile is the deck's, at the page's own scale (hero-messages.css): its width says how large.
      const k = hm.offsetWidth / PILE.w || 1;
      const base = hm.getBoundingClientRect();
      win.style.transform = "none";
      const winR = win.getBoundingClientRect();
      // The board may be scaled as a whole to the page's size (board-life.css): its words are that much larger.
      const bk = winR.width / win.offsetWidth || 1;
      const boardR = (win.querySelector(".bv-lanes") ?? win).getBoundingClientRect();
      const shown = (el: Element | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const ok = r.width > 0 && r.left >= boardR.left - 1 && r.right <= boardR.right + 1 && r.bottom <= winR.bottom - 8;
        return ok ? r : null;
      };
      const titles = Array.from(win.querySelectorAll<HTMLElement>(".bv-title"));
      const first = titles.find((el) => shown(el));
      const tcs = first ? getComputedStyle(first) : null;
      const tf = (tcs ? Number.parseFloat(tcs.fontSize) : 13) * bk;
      const tl = tcs ? (Number.parseFloat(tcs.lineHeight) || Number.parseFloat(tcs.fontSize) * 1.35) * bk : tf * 1.35;
      const inLeft = Math.min(...bubbles.filter((b, i) => fromOthers(MESSAGES[i]) && drawn(b)).map((b) => b.offsetLeft));
      // The list keeps clear of the page's header: its top no higher than 16px under it.
      const down = flow ? 0 : Math.max(0, headerBottom() + FOLD.top - base.top);
      // The order of the flights (eval run 4): the farthest column first, and down each column. The list sits over the
      // board's left columns and is laid out in this order, so each message leaves from the top of what is left, crosses
      // only columns whose cards have not landed, lands below the cards already in its column, and the column under the
      // list fills last: no message's words cross a card's, or another message's.
      const laneOrder = LANES.map((l) => l.key as string);
      const place = (id: string) => {
        const w = win.querySelector<HTMLElement>(`[data-card="${id}"]`);
        const lane = w?.closest<HTMLElement>("[data-lane]");
        if (!w || !lane) return 1e6;
        const ids = Array.from(lane.querySelectorAll<HTMLElement>("[data-card]")).map((e) => e.dataset.card);
        return (laneOrder.length - laneOrder.indexOf(lane.dataset.lane ?? "")) * 100 + ids.indexOf(id);
      };
      // The list: the seven, one under another with a little air, so every line can be read. On a computer it is in the
      // order they leave (eval run 4): each message leaves from the top of what is left, so none crosses one still waiting.
      const gap = 12 * k;
      const listY: number[] = [];
      let acc = 0;
      const kept = bubbles.map((_, i) => i).filter((i) => KEPT[i]);
      const seq = flow ? kept : [...kept].sort((a, b) => place(MESSAGES[a].to ?? "") - place(MESSAGES[b].to ?? ""));
      for (const i of seq) {
        listY[i] = acc;
        acc += bubbles[i].offsetHeight + gap;
      }
      const paths: Path[] = bubbles.map((b, i) => {
        const msg = MESSAGES[i];
        const span = b.querySelector<HTMLElement>(".hm-t");
        const scs = span ? getComputedStyle(span) : null;
        const sf = scs ? Number.parseFloat(scs.fontSize) : 16;
        const sl = scs ? Number.parseFloat(scs.lineHeight) || sf * 1.4 : sf * 1.4;
        const s = tf / sf;
        const L = b.offsetLeft;
        const top = b.offsetTop;
        const fx = (flow ? inLeft : 0) - L;
        const fy = flow ? 0 : (KEPT[i] ? listY[i] : msg.fy * k) + down - top;
        const own = { fx, fy, ox: msg.out ? b.offsetWidth : 0, oy: b.offsetHeight, r: flow ? 0 : msg.r, order: 0, rank: KEPT[i] ? seq.indexOf(i) : i };
        // Its own card where the board shows it. Where the board does not (a phone shows one column whole), the
        // message gives way instead: flown to another card, it read as that card's (blind review, December 2026).
        const card = msg.to ? shown(win.querySelector(`[data-card="${msg.to}"] .bv-title`)) : null;
        // On a phone the question itself shrinks into the To do header: the list it asked for.
        if (flow && i === MESSAGES.length - 1) {
          const lane = win.querySelector<HTMLElement>('[data-lane="todo"] .bv-lane-n');
          if (lane) {
            const r = lane.getBoundingClientRect();
            const hs = Number.parseFloat(getComputedStyle(lane).fontSize) / sf;
            return { ...own, x: r.left - base.left - L, y: r.top - base.top + r.height / 2 - (b.offsetHeight / 2) * hs - top, s: hs, fly: false, card: null, head: true };
          }
        }
        if (!card || !msg.to) return { ...own, x: fx, y: fy, s: 1, fly: false, card: null };
        // Where its words sit in it (in an email they are inside the subject's column).
        let sx = 0;
        let sy = 0;
        for (let el: HTMLElement | null = span; el && el !== b; el = el.offsetParent as HTMLElement | null) {
          sx += el.offsetLeft;
          sy += el.offsetTop;
        }
        // Its card's inner right edge: a message's words are longer than the card's title, and past this they would
        // cross the next column's cards (eval run 4), so they dissolve there as they land.
        const box = win.querySelector(`[data-card="${msg.to}"] .bv-card`)?.getBoundingClientRect();
        const edge = (box ? box.right - 8 * bk : card.right) - base.left - L;
        return { ...own, x: card.left - base.left - sx * s - L, y: card.top - base.top + tl / 2 - (sy + sl / 2) * s - top, s, fly: true, card: msg.to, edge, w: b.offsetWidth };
      });
      win.style.removeProperty("transform");
      // One white sheet behind the list, so it reads on its own with nothing of the board under it.
      let maxW = 0;
      bubbles.forEach((b, i) => {
        if (KEPT[i]) maxW = Math.max(maxW, b.offsetWidth);
      });
      const pad = FOLD.sheet.pad * k;
      sheet.current = flow ? null : { x: -pad, y: down - pad, w: maxW + 2 * pad, h: acc - gap + 2 * pad };
      const flying = paths.filter((g) => g.fly).sort((a, b) => place(a.card!) - place(b.card!));
      flying.forEach((g, n) => (g.order = n));
      last.current = flying.length ? flying[flying.length - 1].card : null;
      return paths;
    };

    const settle = () => {
      const p = parts();
      if (!p.hm) return;
      // Hidden bubbles need no forced layout to suppress transitions.
      p.wrap?.removeAttribute("data-pile");
      document.getElementById(HERO_STYLE_ID)?.remove();
      clean(p);
      p.hm.setAttribute("data-scene", "rest");
    };

    return {
      prime() {
        const p = parts();
        if (!p.hm) return;
        last.current = null;
        still(p.hm, () => {
          clean(p);
          ownBoot(p.wrap);
        });
        p.hm.setAttribute("data-scene", "waiting");
      },

      settle,

      lastCard: () => last.current,

      run(ctx) {
        const p = parts();
        const { hm, wrap, win, bubbles, typing, marks } = p;
        if (!hm || !wrap || !win) return;
        ownBoot(p.wrap);
        hm.setAttribute("data-scene", "playing");
        const stack = window.matchMedia(PHONE).matches;
        // A phone shows fewer of them (hero-messages.css): they come one after another, those it shows.
        const shown = bubbles.filter(drawn);
        const typeAt = (i: number) => {
          if (!typing) return;
          const msg = MESSAGES[i];
          typing.style.setProperty("--tx", `${msg.bx}px`);
          typing.style.setProperty("--ty", `${msg.by + 6}px`);
          typing.style.setProperty("--tr", `${msg.r}deg`);
          for (const k of marks) k.classList.remove("is-v");
          typing.classList.add("is-on");
        };
        bubbles.forEach((b, i) => {
          const t = stack ? ARRIVE.stack.first + Math.max(0, shown.indexOf(b)) * ARRIVE.stack.step : ARRIVE.land[i];
          if (!stack && i < ARRIVE.typed && fromOthers(MESSAGES[i])) {
            const t0 = Math.max(0, t - ARRIVE.typeLead);
            ctx.at(t0, () => typeAt(i));
            marks.forEach((k, j) => ctx.at(t0 + ARRIVE.dot + j * ARRIVE.dot, () => k.classList.add("is-v")));
            ctx.at(t, () => typing?.classList.remove("is-on"));
          }
          ctx.at(t, () => b.classList.add("is-in"));
        });
        const lastAt = stack ? ARRIVE.stack.first + (shown.length - 1) * ARRIVE.stack.step : ARRIVE.land[ARRIVE.land.length - 1];
        const F = lastAt + (stack ? HINGE.phone : HINGE.desk);
        ctx.onCancel(() => {
          quiet(p);
          hm.classList.remove("is-hinge");
        });
        // The hinge: as the question settles, the pile steps back and it grows a little, held until the fold.
        if (!stack) ctx.at(lastAt + HINGE.focus, () => hm.classList.add("is-hinge"));

        // Measure during the held question. Re-read if scrolling or layout
        // changed the landing coordinates before the fold.
        const geometry = () => [hm, win].flatMap(el => {
          const r = el.getBoundingClientRect();
          return [r.left, r.top, r.width, r.height];
        });
        const prepare = () => {
          const paths = measure(p, stack);
          return { paths, rect: geometry(), flights: paths.map(g => !stack && g.fly ? flightFrames(g) : null) };
        };
        let ready: ReturnType<typeof prepare> | undefined;
        if (!stack) ctx.at(F - 480, () => { ready = prepare(); });
        ctx.at(F, () => {
          hm.classList.remove("is-hinge");
          hm.setAttribute("data-scene", "folding");
          const plan = ready && geometry().every((v, i) => ready?.rect[i] === v) ? ready : prepare();
          const paths = plan.paths;
          for (const b of bubbles) b.style.transformOrigin = "0 0";
          hm.classList.add("is-fold");
          const flying = plan.flights.map((motion, i) =>
            motion ? ctx.track(bubbles[i].animate(motion.frames, { duration: motion.duration, fill: "both" })) : null,
          );
          const n = paths.filter((g) => g.fly).length;
          const ph = FOLD.phone;
          // On a phone the question holds alone once the rest have gone (ph.wait), then the board comes up.
          const show = stack ? ph.wait : FOLD.show;
          const plate = stack ? ph.plate : FOLD.plate;
          const fly = stack ? ph.plate : FOLD.fly;
          const flights = n ? fly + (n - 1) * FOLD.stagger + FOLD.flight : 0;
          const total = Math.max(stack ? ph.wait + ph.shrink : FOLD.fly, flights);
          const sh = hm.querySelector<HTMLElement>(".hm-sheet");
          const S = sheet.current;
          if (sh && S) Object.assign(sh.style, { left: `${S.x}px`, top: `${S.y}px`, width: `${S.w}px`, height: `${S.h}px`, opacity: "0" });
          const wrapOf = (id: string | null) => (id ? win.querySelector<HTMLElement>(`[data-card="${id}"]`) : null);
          let up = false;

          // The board comes back into its place under the list, a little faint, its cards hidden until their messages
          // land (data-wait), so no message's words cross a card's words; the other cards come in with the last landing.
          ctx.at(F + show, () => {
            up = true;
            if (!stack) {
              for (const g of paths) if (g.fly) wrapOf(g.card)?.setAttribute("data-wait", "");
              win.classList.add("is-arriving");
              // Keep the changing value off the entire board subtree.
              held = Array.from(win.querySelectorAll<HTMLElement>("[data-card]:not([data-wait]) > .bv-wi, .bv-all"));
              for (const card of held) card.style.setProperty("--hold", "0");
            }
            win.style.opacity = "0";
            win.style.transform = `translateY(${stack ? ph.rise : FOLD.lift}px)`;
            win.style.visibility = "visible";
            wrap.style.overflow = "visible";
          });

          // Each card answers its message as it lands: full strength, and a ring of the page's indigo.
          const ring = typeof win.animate === "function" ? getComputedStyle(win).getPropertyValue("--accent").trim() : "";
          const mix = (pct: number) => `color-mix(in srgb, ${ring} ${pct}%, transparent)`;
          const tint = (edge: number, wash: number) => `inset 0 0 0 1.5px ${mix(edge)}, inset 0 0 22px 0 ${mix(wash)}`;
          for (const g of paths) {
            if (!g.fly) continue;
            const at = F + fly + g.order * FOLD.stagger + FOLD.flight - FOLD.words;
            ctx.at(at, () => {
              wrapOf(g.card)?.setAttribute("data-here", "");
              const tk = wrapOf(g.card)?.querySelector<HTMLElement>(".bv-card");
              if (!tk || !ring) return;
              const own = getComputedStyle(tk).boxShadow;
              const under = own && own !== "none" ? `, ${own}` : "";
              // not tracked: the ring is the card's answer, and the hand may set off while it fades
              void tk.animate(
                [
                  { boxShadow: tint(0, 0) + under, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
                  { boxShadow: tint(70, 12) + under, offset: 0.3, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
                  { boxShadow: tint(0, 0) + under },
                ],
                { duration: FOLD.answer * ctx.slow, easing: "linear" },
              );
            });
          }

          // The clock is monotonic. Retire each bubble after its last visible frame.
          const finished = new Set<number>();
          const draw = (t: number) => {
            paths.forEach((g, i) => {
              if (finished.has(i)) return;
              const b = bubbles[i];
              // Straighten: each message a little after the one above it.
              const d = g.fly && !stack ? 1 : easeIO(clamp((t / FOLD.fold) * (1 + 6 * FOLD.lag) - g.rank * FOLD.lag, 0, 1));
              if (g.head) {
                // the question shrinks into the To do header, and is gone as it arrives
                const q = easeIO(clamp((t - ph.wait) / ph.shrink, 0, 1));
                b.style.transform = `translate(${(g.x * q).toFixed(2)}px,${(g.y * q).toFixed(2)}px) scale(${lerp(1, g.s, q).toFixed(4)})`;
                b.style.opacity = String(1 - clamp((t - (ph.wait + ph.shrink - FOLD.words)) / FOLD.words, 0, 1));
                return;
              }
              if (!g.fly) {
                if (t >= (stack ? ph.collapse : FOLD.extras)) finished.add(i);
                if (stack) {
                  b.style.opacity = String(1 - ease(clamp(t / ph.collapse, 0, 1)));
                  return;
                }
                const r = g.r * (1 - d);
                b.style.transform = `translate(${(g.fx * d).toFixed(2)}px,${(g.fy * d).toFixed(2)}px) translate(${g.ox}px,${g.oy}px) rotate(${r.toFixed(3)}deg) translate(${-g.ox}px,${-g.oy}px)`;
                // The old filter brightened the pile while these five faded.
                // Combine the same two curves on the bubble's opacity layer.
                const brighten = i === bubbles.length - 1 ? 1 : lerp(0.3, 1, ease(clamp(t / 560, 0, 1)));
                b.style.opacity = String(brighten * (1 - clamp(t / FOLD.extras, 0, 1)));
                return;
              }
              const a = fly + g.order * FOLD.stagger;
              const raw = clamp((t - a) / FOLD.flight, 0, 1);
              if (!stack && raw === 0) return;
              if (raw === 1) finished.add(i);
              const q = flightEase(raw);
              const x = lerp(g.fx * d, g.x, q);
              // it shrinks toward the card early, so a list enters the cards rather than a collage crossing them
              const s = lerp(1, g.s, ease(raw));
              if (stack) {
                const y = lerp(g.fy * d, g.y, q);
                b.style.transform = `translate(${x}px,${y}px) scale(${s})`;
              }
              // Nothing of it reaches past its card's right edge as it lands: a soft 12px fade there, in the bubble's own
              // pixels, closing in over the flight so nothing is cut while it is still in the list. The mask's box is 24px
              // larger all round, so the bubble's tail is never cut.
              const lim = g.edge !== undefined && raw > 0 ? (g.edge - x) / s + (1 - q) * (g.w ?? 0) : Infinity;
              if (lim < (g.w ?? 0) + 24) {
                // Slide a fixed alpha strip instead of rasterising a gradient with new stops every frame.
                // Its last 12 of 1024 pixels fade out. Undo the current scale to keep that distance constant.
                const width = 1024 / s;
                b.style.setProperty("mask", `var(--hm-flight-edge) ${(lim - width).toFixed(2)}px -24px / ${width.toFixed(2)}px calc(100% + 48px) no-repeat border-box no-clip`);
              } else b.style.removeProperty("mask");
              // It keeps 70% of its fill on the way, so nothing of the board reads through it.
              if (raw > 0) b.classList.add("is-shed");
              b.style.setProperty("--shed", raw.toFixed(3));
              // and its words hand over to the card's own title over the last 160ms
              b.style.opacity = String(1 - clamp((t - (a + FOLD.flight - FOLD.words)) / FOLD.words, 0, 1));
            });
            // The sheet: in with the list, out as the first message leaves.
            if (sh && S) sh.style.opacity = (ease(clamp(t / FOLD.fold, 0, 1)) * (1 - clamp((t - fly) / FOLD.sheet.out, 0, 1))).toFixed(3);
            if (!up) return;
            const e = easeApp(clamp((t - show) / plate, 0, 1));
            if (stack) {
              win.style.transform = `translateY(${(ph.rise * (1 - e)).toFixed(2)}px)`;
              win.style.opacity = e.toFixed(3);
              return;
            }
            // To 85% as it lifts; then, as the messages land, the board's frame comes to full strength. A card waiting
            // for its message stays hidden until it lands (data-here); the cards no message goes to (--hold) come in
            // as the last message lands, with its words' hand-over (160ms; eval run 4: the last now lands beside the To do
            // column, so they wait until it has crossed it).
            const rise = clamp((t - fly) / (FOLD.flight + 3 * FOLD.stagger), 0, 1);
            const op = FOLD.dim * e + (1 - FOLD.dim) * ease(rise);
            win.style.transform = `translateY(${(FOLD.lift * (1 - e)).toFixed(2)}px)`;
            win.style.opacity = op.toFixed(3);
            if (held.length && (!n || t > flights - FOLD.words)) {
              const strength = n ? ease(clamp((t - (flights - FOLD.words)) / FOLD.words, 0, 1)) : e;
              for (const card of held) card.style.setProperty("--hold", strength.toFixed(3));
            }
          };
          ctx.clock(total, (_p, t) => draw(t));
          ctx.at(F + total + 1, () => {
            // The film cancels interrupted beats. Release the filled transforms
            // on a normal landing too, before another pass can reuse the pile.
            for (const animation of flying) animation?.cancel();
            settle();
          });
        });
      },
    };
  }, []);

  return (
    <div ref={ref} className="hm" aria-hidden="true">
      <i className="hm-sheet" />
      <ul className="hm-pile">
        {MESSAGES.map((msg) => (
          <Bubble key={msg.text} msg={msg} />
        ))}
      </ul>
      <i className="hm-typing">
        <i />
        <i />
        <i />
      </i>
    </div>
  );
});
