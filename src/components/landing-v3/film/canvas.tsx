"use client";
/**
 * FilmCanvas: a scene drawn once at a fixed size and scaled whole to its stage, like a picture.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 * Plan: landing-review/build/round-3/pr2-canvas.md, section 1.
 *
 *   <FilmStage film={film} aspect={1440 / 900} ...>
 *     <FilmCanvas width={1440} height={900}> ...the scene, laid out for 1440 x 900... </FilmCanvas>
 *   </FilmStage>
 *
 * Inside, container units (cqi, cqw, cqh) resolve against the fixed canvas, so a layout written in them is
 * always at its design size: no pixel floors, no reflow. The scale is pure CSS (stage.css), so the server's
 * picture is already right. From 1080px down the canvas steps aside and the scene's phone layout flows.
 *
 * Measuring inside a canvas: getBoundingClientRect() is in screen pixels, but anything you position inside the
 * canvas is in canvas pixels. Use canvasK() and boxIn() below; never mix the two.
 */
import type { CSSProperties, ReactNode } from "react";

export function FilmCanvas({ width, height, className, children }: { width: number; height: number; className?: string; children: ReactNode }) {
  const style = { "--fc-w": `${width}px`, "--fc-h": `${height}px`, "--fc-ar": `${width} / ${height}` } as CSSProperties;
  return (
    <div className={`fc${className ? ` ${className}` : ""}`} style={style}>
      <div className="fc-in">{children}</div>
    </div>
  );
}

/** Screen pixels per canvas pixel for the canvas that holds `el` (1 where there is none, or on a phone). */
export function canvasK(el: Element): number {
  const inner = el.closest<HTMLElement>(".fc-in");
  if (!inner || !inner.offsetWidth) return 1;
  return inner.getBoundingClientRect().width / inner.offsetWidth;
}

/** `el`'s box relative to `host`, in the canvas's own pixels: what a left/top or translate inside the canvas needs. */
export function boxIn(el: Element, host: Element) {
  const k = canvasK(host);
  const h = host.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: (r.left - h.left) / k, y: (r.top - h.top) / k, w: r.width / k, h: r.height / k };
}
