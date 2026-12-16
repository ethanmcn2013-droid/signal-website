"use client";
/**
 * The hero: the messages become the board. From the what it is deck (slide 4, chats; the move to
 * slide 5, product; as updated on 7 and 8 December 2026). Hand-placed, not from the canvas port. Keep
 * this file, its element in .win-wrap, hero-data.ts and the boot script in landing-page.tsx when
 * re-porting.
 *
 * Below the waitlist form, in the sample board's place, the messages of one wedding arrive the way
 * they really do, as a phone's own messages, group chats and email: the first from others typed, then
 * faster and faster, each growing out of its tail (760 to 2640ms), once the board's place has come well
 * into view. Twelve pile up. A moment after the last lands, the five that came last give way, the pile
 * straightens into one list on a 64px pitch and each of the seven flies onto its own card on the board,
 * Mara & Finn's, giving way to it as the board comes up (1200ms); each card answers as its message
 * lands. Nothing waits on the scroll: reaching the place plays the whole of it (founder, December 2026).
 *
 * The board is the sample board's (sample-board.tsx): while the messages are up it is out of sight
 * (hero-data.ts says how), set back to how it was before its working moment, and the messages land on its cards there. Reduced motion,
 * ?rest, a page loaded away from the hero and the keyboard show the board at once.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { EASE, clamp, ease, lerp, startBeat, type Beat } from "../motion/clock";
import { readMotion } from "../motion/scene";
import { ARRIVE, CAPTION_RULE, FOLD, HERO_STYLE_ID, MESSAGES, PILE, WAIT, fromOthers, type Message } from "./hero-data";
import { setSlow } from "../film/slow";
import "./hero-messages.css";

const PHONE = "(max-width: 760px)";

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

/** The seven that become cards; the five that arrive last give way as the pile folds. */
const KEPT = MESSAGES.map((m) => !!m.to);
/** Whether the page draws it at all (a phone leaves some out). */
const drawn = (el: HTMLElement) => el.getClientRects().length > 0;

/** Where one message goes: its fold (from its place in the pile) and its card, in the overlay's px. */
type Path = { fx: number; fy: number; x: number; y: number; s: number; ox: number; oy: number; r: number };

const STYLE_PROPS = ["transform", "transform-origin", "opacity", "visibility", "overflow"] as const;
const bare = (el: HTMLElement | null | undefined) => {
  if (el) for (const p of STYLE_PROPS) el.style.removeProperty(p);
};

/** Takes the boot's caption rule out of its sheet, leaving the board's rules as they are. */
const CAPTION_SELECTOR = CAPTION_RULE.slice(0, CAPTION_RULE.indexOf("{"));
const dropCaptionRule = (boot: HTMLElement) => {
  const sheet = (boot as HTMLStyleElement).sheet;
  if (!sheet) return;
  for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
    if ((sheet.cssRules[i] as CSSStyleRule).selectorText === CAPTION_SELECTOR) sheet.deleteRule(i);
  }
};

export function HeroMessages() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hm = ref.current;
    const boot = document.getElementById(HERO_STYLE_ID);
    const wrap = hm?.closest<HTMLElement>(".win-wrap");
    const win = wrap?.querySelector<HTMLElement>(".win");
    const cap = wrap?.parentElement?.querySelector<HTMLElement>(".win-cap") ?? null;
    if (!hm) return;
    const m = readMotion();
    setSlow(hm, m.slow);
    const mark = (s: string) => {
      hm.setAttribute("data-scene", s);
      // The board is the page's from here: its own working moment may begin (board-life.ts).
      if (s === "rest") hm.dispatchEvent(new Event("board:rest", { bubbles: true }));
    };
    const away = () => {
      if (!wrap) return true;
      const r = wrap.getBoundingClientRect();
      return r.bottom <= 0 || r.top <= window.innerHeight * WAIT.away;
    };
    // Nothing to play: the board, as the server sent it.
    if (!boot || !wrap || !win || m.rest || m.reduced || away()) {
      boot?.remove();
      mark("rest");
      return;
    }
    boot.setAttribute("data-own", "");

    const bubbles = Array.from(hm.querySelectorAll<HTMLElement>(".hm-b"));
    const typing = hm.querySelector<HTMLElement>(".hm-typing");
    const marks = typing ? Array.from(typing.querySelectorAll<HTMLElement>("i")) : [];
    let state: "waiting" | "arriving" | "pile" | "folding" | "rest" = "waiting";
    let beat: Beat | null = null;
    let dwell = 0;
    let raf = 0;
    let unlisten = () => {};

    const still = (draw: () => void) => {
      hm.classList.add("m-still");
      draw();
      void hm.offsetWidth;
      hm.classList.remove("m-still");
    };
    const quiet = () => {
      typing?.classList.remove("is-on");
      for (const k of marks) k.classList.remove("is-v");
    };

    const toRest = () => {
      if (state === "rest") return;
      state = "rest";
      beat?.cancel();
      beat = null;
      window.clearTimeout(dwell);
      unlisten();
      still(() => {
        quiet();
        hm.classList.remove("is-fold");
        for (const b of bubbles) {
          b.classList.remove("is-in");
          bare(b);
        }
        bare(win);
        bare(wrap);
        bare(cap);
        boot.remove();
      });
      mark("rest");
    };

    const typeAt = (i: number) => {
      if (!typing) return;
      const msg = MESSAGES[i];
      typing.style.setProperty("--tx", `${msg.bx}px`);
      typing.style.setProperty("--ty", `${msg.by + 6}px`);
      typing.style.setProperty("--tr", `${msg.r}deg`);
      for (const k of marks) k.classList.remove("is-v");
      typing.classList.add("is-on");
    };

    const arrive = () => {
      state = "arriving";
      mark("playing");
      const stack = window.matchMedia(PHONE).matches;
      // A phone shows fewer of them (hero-messages.css): they come one after another, those it shows.
      const shown = bubbles.filter(drawn);
      beat = startBeat(
        (ctx) => {
          bubbles.forEach((b, i) => {
            const t = stack ? ARRIVE.stack.first + Math.max(0, shown.indexOf(b)) * ARRIVE.stack.step : ARRIVE.land[i];
            if (!stack && i < ARRIVE.typed && fromOthers(MESSAGES[i])) {
              const t0 = t - ARRIVE.typeLead;
              ctx.at(t0, () => typeAt(i));
              marks.forEach((k, j) => ctx.at(t0 + ARRIVE.dot + j * ARRIVE.dot, () => k.classList.add("is-v")));
              ctx.at(t, () => typing?.classList.remove("is-on"));
            }
            ctx.at(t, () => b.classList.add("is-in"));
          });
          const last = stack
            ? ARRIVE.stack.first + (shown.length - 1) * ARRIVE.stack.step
            : ARRIVE.land[ARRIVE.land.length - 1];
          ctx.at(last + ARRIVE.settle, () => {});
        },
        {
          slow: m.slow,
          onDone: () => {
            beat = null;
            state = "pile";
            mark("pile");
            check();
            if (state === "pile") dwell = window.setTimeout(fold, WAIT.dwell * m.slow);
          },
        },
      );
    };

    /** Where each message goes. The board is put at rest for a moment to read where its cards are. */
    const measure = (): Path[] => {
      const flow = window.matchMedia(PHONE).matches;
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
      const foldY = (b: HTMLElement, i: number) => (flow ? b.offsetTop : MESSAGES[i].fy * k);
      const paths = bubbles.map((b, i) => {
        const msg = MESSAGES[i];
        const span = b.querySelector<HTMLElement>(".hm-t");
        const scs = span ? getComputedStyle(span) : null;
        const sf = scs ? Number.parseFloat(scs.fontSize) : 16;
        const sl = scs ? Number.parseFloat(scs.lineHeight) || sf * 1.4 : sf * 1.4;
        const s = tf / sf;
        const L = b.offsetLeft;
        const top = b.offsetTop;
        const fx = (flow ? inLeft : 0) - L;
        const fy = foldY(b, i) - top;
        // Its own card where the board shows it. Where the board does not (a phone shows two of its columns),
        // the message straightens into the list and gives way there: flown to another card, it read as that
        // card's (blind review, December 2026).
        const card = msg.to ? shown(win.querySelector(`[data-card="${msg.to}"] .bv-title`)) : null;
        if (!card) {
          return { fx, fy, x: fx, y: fy, s: 1, ox: msg.out ? b.offsetWidth : 0, oy: b.offsetHeight, r: flow ? 0 : msg.r };
        }
        const tx = card.left;
        const ty = card.top;
        // Where its words sit in it (in an email they are inside the subject's column).
        let sx = 0;
        let sy = 0;
        for (let el: HTMLElement | null = span; el && el !== b; el = el.offsetParent as HTMLElement | null) {
          sx += el.offsetLeft;
          sy += el.offsetTop;
        }
        return {
          fx,
          fy,
          x: tx - base.left - sx * s - L,
          y: ty - base.top + tl / 2 - (sy + sl / 2) * s - top,
          s,
          ox: msg.out ? b.offsetWidth : 0,
          oy: b.offsetHeight,
          r: flow ? 0 : msg.r,
        };
      });
      win.style.removeProperty("transform");
      return paths;
    };

    const fold = () => {
      if (state !== "arriving" && state !== "pile") return;
      // Read away from the place by now: the board is simply there when the reader comes back.
      const r = wrap.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= window.innerHeight) return toRest();
      beat?.cancel();
      beat = null;
      window.clearTimeout(dwell);
      // An arrival cut short ends at its own rest first: every message in its place.
      if (state === "arriving")
        still(() => {
          quiet();
          for (const b of bubbles) b.classList.add("is-in");
        });
      state = "folding";
      mark("folding");
      const paths = measure();
      for (const b of bubbles) b.style.transformOrigin = "0 0";
      hm.classList.add("is-fold");
      const draw = (t: number) => {
        paths.forEach((g, i) => {
          const b = bubbles[i];
          const d = ease(clamp((t / FOLD.fold) * 1.15 - i * FOLD.lag, 0, 1));
          // The five that came last straighten with the rest while they give way: seven make the list.
          if (!KEPT[i]) {
            const r = g.r * (1 - d);
            b.style.transform = `translate(${(g.fx * d).toFixed(2)}px,${(g.fy * d).toFixed(2)}px) translate(${g.ox}px,${g.oy}px) rotate(${r.toFixed(3)}deg) translate(${-g.ox}px,${-g.oy}px)`;
            b.style.opacity = String(1 - clamp(t / FOLD.extras, 0, 1));
            return;
          }
          const a = FOLD.fly[0] + i * FOLD.stagger;
          const z = FOLD.fly[1] + i * FOLD.stagger;
          const q = ease(clamp((t - a) / (z - a), 0, 1));
          const x = lerp(g.fx * d, g.x, q);
          const y = lerp(g.fy * d, g.y, q);
          const s = lerp(1, g.s, q);
          const r = g.r * (1 - d);
          b.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) translate(${g.ox}px,${g.oy}px) rotate(${r.toFixed(3)}deg) translate(${-g.ox}px,${-g.oy}px) scale(${s.toFixed(4)})`;
          b.style.opacity = String(1 - clamp((t - (z - FOLD.fade[0])) / (FOLD.fade[0] + FOLD.fade[1]), 0, 1));
        });
        if (t < FOLD.show) return;
        const p = clamp((t - FOLD.plate[0]) / (FOLD.plate[1] - FOLD.plate[0]), 0, 1);
        const o = String(Math.min(1, p * 1.6));
        win.style.transform = `translateY(${(FOLD.lift * (1 - ease(p))).toFixed(2)}px)`;
        win.style.opacity = o;
        if (cap) cap.style.opacity = o;
      };
      beat = startBeat(
        (ctx) => {
          // The board comes back into its place, and into its own observer, just under the messages.
          ctx.at(FOLD.show, () => {
            win.style.opacity = "0";
            win.style.transform = `translateY(${FOLD.lift}px)`;
            win.style.visibility = "visible";
            wrap.style.overflow = "visible";
            // The caption's words come back under its fade (hero-data.ts says why only they waited).
            if (cap) cap.style.opacity = "0";
            dropCaptionRule(boot);
          });
          // Each card answers its message as it lands: its edge takes the page's indigo, with a faint wash
          // inside, holds a beat and lets it go. The ring sits inside the card, since the card's wrapper clips
          // anything outside it; the card keeps its own shadow under it, and each leg eases on its own, so the
          // ring is there long enough to be seen rather than spent in the first frames.
          if (!m.reduced && typeof win.animate === "function") {
            const ring = getComputedStyle(win).getPropertyValue("--accent").trim();
            const mix = (pct: number) => `color-mix(in srgb, ${ring} ${pct}%, transparent)`;
            const tint = (edge: number, wash: number) => `inset 0 0 0 1.5px ${mix(edge)}, inset 0 0 22px 0 ${mix(wash)}`;
            MESSAGES.forEach((msg, i) => {
              if (!msg.to || !drawn(bubbles[i])) return;
              const tk = win.querySelector<HTMLElement>(`[data-card="${msg.to}"] .bv-card`);
              if (!tk || !ring) return;
              ctx.at(FOLD.fly[1] + i * FOLD.stagger - FOLD.fade[0] / 2, () => {
                const own = getComputedStyle(tk).boxShadow;
                const under = own && own !== "none" ? `, ${own}` : "";
                tk.animate(
                  [
                    { boxShadow: tint(0, 0) + under, easing: EASE },
                    { boxShadow: tint(70, 12) + under, offset: 0.3, easing: EASE },
                    { boxShadow: tint(0, 0) + under },
                  ],
                  { duration: FOLD.answer * m.slow, easing: "linear" },
                );
              });
            });
          }
          ctx.clock(FOLD.total, (_p, t) => draw(t));
        },
        { slow: m.slow, onDone: toRest },
      );
    };

    const check = () => {
      raf = 0;
      if (state === "rest" || state === "folding") return;
      const r = wrap.getBoundingClientRect();
      if (r.bottom <= 0) return toRest();
      const start = window.innerHeight * (window.matchMedia(PHONE).matches ? WAIT.phone : WAIT.desk);
      if (state === "waiting" && r.top < start) arrive();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    // The keyboard never waits for a beat: the board is there for it at once.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") toRest();
    };
    const onFocus = () => toRest();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("keydown", onKey, true);
    wrap.addEventListener("focusin", onFocus);
    unlisten = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("keydown", onKey, true);
      wrap.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(raf);
      raf = 0;
    };

    mark("waiting");
    check();
    return () => {
      beat?.cancel();
      window.clearTimeout(dwell);
      unlisten();
    };
  }, []);

  return (
    <div ref={ref} className="hm" aria-hidden="true">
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
}
