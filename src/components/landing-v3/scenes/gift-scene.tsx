"use client";
/**
 * Give every couple a private place to plan their wedding: the venue's gift, on flat ink.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Two films of the real gift prototype, one under the other, as a hand-over down the page: the venue
 * gives a plan at its desk, then the couple open it. Each film is the prototype itself in film mode
 * (public/landing/gift/gift-film.html: the gift at 1920 x 1080, scaled to its frame, a drawn pointer
 * pressing its real controls, a caption row under it, no sound), framed same-origin. Not a video.
 *
 *   - Each frame gets its src only as it comes within a screen of view (#side=...&pace=0.8&wait), and
 *     holds until this page posts {gift: "film", on: true}.
 *   - A film plays only while it is well in view (half or more) and stops as it leaves. At most one plays:
 *     the one most in view. Pause stops it for good, until Play. The button says what it will do
 *     and which film it is for; it carries no pressed state, so it is never read as the opposite.
 *   - The films are a demonstration, not a form: the frames are inert (no pointer, no tab stop, hidden
 *     from assistive tech), and a visually hidden line says what each one shows. The film presses the
 *     gift's real controls, which take focus; the page takes focus straight back (holdFocus), so a
 *     keyboard user stays where they were and Pause always answers.
 *   - Reduced motion and ?rest: the films load but do not start by themselves; each shows the gift's
 *     sealed plan at rest, and its Play button starts it. Everyone else gets Pause (WCAG 2.2.2).
 * Sample names throughout: Glenmara House, Orla & Conor.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { readMotion, useScene } from "../motion/scene";
import "./gift-scene.css";

/** The film, served from public/ beside the landing's other media. */
export const FILM_SRC = "/landing/gift/gift-film.html";
/** The reading pace: shorter holds and caption leads, the gift's own motion untouched. */
export const FILM_PACE = 0.8;
/** Bumped with each release of the film, so a copy a browser already holds is not reused. */
export const FILM_VERSION = "2026-12-16b";
export const filmSrc = (side: Side) => `${FILM_SRC}?v=${FILM_VERSION}#side=${side}&pace=${FILM_PACE}&wait`;

type Side = "venue" | "couple";

const FILMS: Array<{ side: Side; n: string; label: string; line: string; title: string; says: string; film: string }> = [
  {
    side: "venue",
    n: "01",
    label: "At the venue",
    line: "The venue gives a plan. Their names and date go in, and the plan is sealed and handed over.",
    title: "The venue gives a plan, played through",
    film: "the venue's film",
    says:
      "A film of the venue's side. At Glenmara House the coordinator types Orla & Conor and their date, makes their plan and seals it. They copy a message with the couple's link and code, show a code to scan, and mark the plan as handed over.",
  },
  {
    side: "couple",
    n: "02",
    label: "With the couple",
    line: "The couple open it. It arrives sealed, from the venue, and becomes a plan of their own.",
    title: "The couple open their plan, played through",
    film: "the couple's film",
    says:
      "A film of the couple's side. Orla & Conor's email arrives, they open their plan from it, lift the seal, turn the card to its cover and back, and start their plan. The card becomes their start page.",
  },
];

/** How much of a frame must show before it plays. */
const PLAY_AT = 0.5;
/**
 * A film someone has just asked to play with its button, or whose button has focus, plays with less of
 * it showing: reaching the button can scroll the page so it shows, and with it less than half of a tall frame.
 */
const ASKED_AT = 0.25;

/** If a film has taken focus, give it back to the page element that last had it, or to the page. */
export function holdFocus(films: Array<HTMLIFrameElement | null>, last: HTMLElement | null) {
  const active = document.activeElement;
  if (!active || !films.includes(active as HTMLIFrameElement)) return;
  window.focus();
  if (last && last.isConnected) last.focus({ preventScroll: true });
  else (active as HTMLIFrameElement).blur();
}

export function GiftScene() {
  const { ref } = useScene<HTMLElement>({});
  const frames = useRef<Array<HTMLIFrameElement | null>>([]);
  const [paused, setPaused] = useState<[boolean, boolean]>([false, false]);
  const pausedRef = useRef(paused);
  const asked = useRef<[boolean, boolean]>([false, false]);
  const [handed, setHanded] = useState(false);
  const sync = useRef<() => void>(() => {});

  useEffect(() => {
    const els = frames.current;
    if (els.some((el) => !el)) return;
    const m = readMotion();
    // Reduced motion and ?rest: nothing starts by itself.
    if (m.rest || m.reduced) {
      pausedRef.current = [true, true];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync to the reader's motion preference
      setPaused([true, true]);
    }
    const ratio = [0, 0];
    const loaded = [false, false];
    const on = [false, false];
    // The film whose own button has focus: tabbing to it can scroll half of a tall frame away.
    let focused = -1;
    const post = (i: number, value: boolean) => {
      if (on[i] === value) return;
      on[i] = value;
      els[i]!.contentWindow?.postMessage({ gift: "film", on: value }, window.location.origin);
      els[i]!.closest(".gf-film")?.setAttribute("data-film", value ? "playing" : "still");
    };
    // The one most in view plays, if it is half in view, loaded and not paused. The other stops.
    const decide = () => {
      let pick = -1;
      for (let i = 0; i < els.length; i++) {
        const near = asked.current[i] || focused === i;
        if (!loaded[i] || pausedRef.current[i] || ratio[i] < (near ? ASKED_AT : PLAY_AT)) continue;
        if (pick < 0 || ratio[i] > ratio[pick]) pick = i;
      }
      els.forEach((_, i) => {
        if (i !== pick) post(i, false);
      });
      if (pick >= 0) post(pick, true);
    };
    sync.current = decide;

    const loads = els.map((el, i) => {
      const onLoad = () => {
        if (!el!.getAttribute("src")) return;
        loaded[i] = true;
        on[i] = false;
        decide();
      };
      el!.addEventListener("load", onLoad);
      return () => el!.removeEventListener("load", onLoad);
    });

    // Lazily: each frame gets its film as it comes within a screen of view.
    const lazy = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLIFrameElement;
          const i = els.indexOf(el);
          if (!el.getAttribute("src")) el.setAttribute("src", filmSrc(FILMS[i].side));
          lazy.unobserve(el);
        }
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) ratio[els.indexOf(e.target as HTMLIFrameElement)] = e.isIntersecting ? e.intersectionRatio : 0;
        // The hand-over draws down as the couple's film comes up into view.
        if (ratio[1] >= 0.2) setHanded(true);
        decide();
      },
      { threshold: [0, ASKED_AT, PLAY_AT, 0.75, 1] },
    );
    for (const el of els) {
      lazy.observe(el!);
      seen.observe(el!);
    }

    // The film presses the gift's real controls, and they take focus as it does. Keep focus on the
    // page: when it moves into a film, hand it back to wherever it was, without scrolling.
    let last: HTMLElement | null = null;
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement) || els.includes(t as HTMLIFrameElement)) return;
      last = t;
      const own = els.findIndex((el) => el!.closest(".gf-film")?.contains(t));
      if (own !== focused) {
        focused = own;
        decide();
      }
    };
    let pending = 0;
    const onBlur = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => holdFocus(els, last), 0);
    };
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("blur", onBlur);

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("blur", onBlur);
      window.clearTimeout(pending);
      lazy.disconnect();
      seen.disconnect();
      loads.forEach((off) => off());
      els.forEach((_, i) => post(i, false));
      sync.current = () => {};
    };
  }, []);

  const toggle = (i: number) => {
    const next: [boolean, boolean] = [...pausedRef.current] as [boolean, boolean];
    next[i] = !next[i];
    asked.current[i] = !next[i];
    pausedRef.current = next;
    setPaused(next);
    sync.current();
  };

  return (
    <section ref={ref} className="gv gf m-stations" id="venues" aria-labelledby="venue-title" data-handed={handed ? "" : undefined}>
      <div className="m-stage dk g-ink">
        <div className="dk-fit">
          <div className="dk-canvas">
            <p className="d-kicker d-label" data-m="">
              For venues
            </p>
            <h2 className="d-head d-headline gv-head" id="venue-title" data-m="" style={{ "--d": "80ms" } as CSSProperties}>
              Give every couple a private place to plan their wedding.
            </h2>
            <ol className="gf-acts">
              {FILMS.map((f, i) => (
                <li className="gf-act" key={f.side} data-side={f.side}>
                  <div className="gf-say" data-m="" style={{ "--d": i === 0 ? "160ms" : "0ms" } as CSSProperties}>
                    <p className="gf-k d-label">
                      <span className="gf-n">{f.n}</span> {f.label}
                    </p>
                    <p className="gf-line d-lead">{f.line}</p>
                  </div>
                  <div className="gf-film" data-film="still" data-m="window" style={{ "--d": i === 0 ? "240ms" : "80ms" } as CSSProperties}>
                    <p className="sr" id={`gf-says-${f.side}`}>
                      {f.says}
                    </p>
                    <div className="gf-frame" aria-hidden="true">
                      <iframe
                        ref={(el) => {
                          frames.current[i] = el;
                        }}
                        title={f.title}
                        tabIndex={-1}
                        aria-hidden="true"
                        data-side={f.side}
                      />
                    </div>
                    <button
                      type="button"
                      className="gf-play"
                      aria-describedby={`gf-says-${f.side}`}
                      onClick={() => toggle(i)}
                    >
                      {paused[i] ? `Play ${f.film}` : `Pause ${f.film}`}
                    </button>
                  </div>
                  {i === 0 ? <i className="gf-hand" aria-hidden="true" /> : null}
                </li>
              ))}
            </ol>
            <div className="gv-ask" data-m="fade">
              <a href="mailto:hello@signalstudio.ie?subject=Venues" className="gv-ask-btn">
                Ask us a question
              </a>
              <p className="d-small gv-ask-s">A person at Signal Studio replies.</p>
            </div>
            <p className="d-foot d-small" data-m="fade" style={{ "--d": "80ms" } as CSSProperties}>
              Glenmara House and Orla &amp; Conor are the product’s own sample, not customers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
