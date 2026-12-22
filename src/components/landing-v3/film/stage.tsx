"use client";
/**
 * The film stage: a frame that is never small and never covered, with the film bar under it.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/00-shared-kit.md, section 6. Styles in stage.css (.fs).
 *
 *   const film = useFilm({ name: "gift", label: "the gift film", beats, prime, rest, onYield });
 *   <FilmStage film={film} aspect={1440 / 900}>
 *     <FilmCanvas width={1440} height={900}>
 *       <div className="my-scene">...</div>
 *       <FilmPointer ref={ptr.ref} />
 *     </FilmCanvas>
 *   </FilmStage>
 *
 * - Width: with `aspect`, the stage (frame and bar) is as wide as its column, narrowed only so the frame and
 *   its bar fit one screen under the floating header (100svh - --hdr-h - --fs-gap - the bar's measured height),
 *   and never under 900px on a desktop: a small scroll beats a small picture. Always centred. From 1080px
 *   down it is the column's width and the scene sets its own height. Without `aspect`, the scene does.
 * - Scenes are drawn in a FilmCanvas (canvas.tsx): laid out once at a fixed design size and scaled whole,
 *   so nothing reflows and no type floor bites. Nothing on a 1440-wide canvas is set under 16px.
 *   The frame sets --fp-h so the drawn pointer scales with it; the canvas sets it in canvas pixels.
 * - The scene is aria-hidden and inert (the bar's hidden caption list is its text alternative). Pass
 *   `interactive` where the plan makes a part of it something the visitor uses, and mark that part with
 *   data-film-live so a click on it is its own and not a pause.
 * - A click or tap anywhere else on the frame toggles pause; a 44px badge at the centre shows it for 140ms,
 *   while the film plays or is paused. A stopped picture (reduced motion, ?rest, a return visit, the end)
 *   has no badge over it: the bar's Play button is the control.
 * - The frame registers as a quiet zone (registry.ts), so the phone's sticky waitlist bar keeps clear of it.
 * - data-film and data-beat are on the frame (use-film.ts) and data-film on the stage, for the harness.
 */
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { FilmBar } from "./film-bar";
import { quietZones } from "./registry";
import type { UseFilm } from "./use-film";
import "./stage.css";

const LIVE = "[data-film-live], a, button, input, select, textarea, label, summary";

export type FilmStageProps = {
  film: UseFilm<HTMLDivElement>;
  children: ReactNode;
  /** The frame's shape, width over height. Leave out to let the scene set its own height. */
  aspect?: number;
  /** Some part of the scene is the visitor's to use (mark it data-film-live). */
  interactive?: boolean;
  className?: string;
  /** Extra class for the frame (the scene's ground, say). */
  frameClassName?: string;
};

function Badge({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <rect x="1.5" y="1" width="2.4" height="8" rx="0.6" />
      <rect x="6.1" y="1" width="2.4" height="8" rx="0.6" />
    </svg>
  ) : (
    <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M2.2 1.1v7.8a.5.5 0 0 0 .76.43l6.3-3.9a.5.5 0 0 0 0-.86L2.96.67a.5.5 0 0 0-.76.43z" />
    </svg>
  );
}

export function FilmStage({ film: f, children, aspect, interactive, className, frameClassName }: FilmStageProps) {
  const { film, snapshot: s, stageRef } = f;
  const rootRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const flashT = useRef(0);

  // The bar's real height goes into the fit (--fs-fit, stage.css).
  useEffect(() => {
    const root = rootRef.current;
    const bar = root?.querySelector<HTMLElement>(".fb");
    if (!root || !bar || typeof ResizeObserver === "undefined") return;
    // Updating the parent inside the observer can resize the observed bar again.
    let frame = 0;
    const ro = new ResizeObserver(([entry]) => {
      const height = entry.borderBoxSize?.[0]?.blockSize ?? bar.getBoundingClientRect().height;
      const value = Math.ceil(height) + "px";
      cancelAnimationFrame(frame);
      // Writing it restyles everything in the stage, and the stylesheet's figure is nearly always right.
      if (getComputedStyle(root).getPropertyValue("--fs-bar-h").trim() === value) return;
      frame = requestAnimationFrame(() => root.style.setProperty("--fs-bar-h", value));
    });
    ro.observe(bar, { box: "border-box" });
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  // The sticky waitlist bar keeps clear of the frame.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    return quietZones.add(el);
  }, [stageRef]);

  useEffect(() => () => window.clearTimeout(flashT.current), []);

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as Element | null;
    if (t?.closest?.(LIVE)) return;
    const was = film.snapshot().state;
    film.toggle();
    // The badge answers a tap on a film that is playing or paused, never a stopped picture.
    if (was !== "playing" && was !== "paused") return;
    const b = badgeRef.current;
    if (!b) return;
    b.classList.add("is-flash");
    window.clearTimeout(flashT.current);
    flashT.current = window.setTimeout(() => b.classList.remove("is-flash"), 140 * film.slow + 360);
  };

  const style = (aspect ? { "--stage-ar": String(aspect) } : {}) as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`fs${aspect ? " has-ar" : ""}${className ? ` ${className}` : ""}`}
      data-film={s.state}
      data-autoplay={s.autoplay ? "true" : "false"}
      style={style}
    >
      <div ref={stageRef} className={`fs-frame${frameClassName ? ` ${frameClassName}` : ""}`} onClick={onClick}>
        <div className="fs-scene" aria-hidden={interactive ? undefined : true} inert={interactive ? undefined : true}>
          {children}
        </div>
        <span ref={badgeRef} className="fs-badge" aria-hidden="true">
          <Badge playing={s.state === "playing"} />
        </span>
      </div>
      <FilmBar film={f} />
    </div>
  );
}
