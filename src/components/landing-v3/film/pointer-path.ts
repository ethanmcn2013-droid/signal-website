/**
 * The drawn pointer's paths, as numbers: no DOM, so they are unit tested (film.test.ts). pointer.tsx turns
 * them into Web Animations. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/00-shared-kit.md, section 5.
 */

export type Pt = { x: number; y: number };

/** The pointer's trip to a target: 450ms for a short hop, up to 700ms across the stage (800px or more). */
export function travelMs(distance: number) {
  const d = Math.max(0, distance);
  return Math.round(450 + 250 * Math.min(1, d / 800));
}

export const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Points along the trip, for a keyframe list. `bow` is how far the middle of the path leaves the straight
 * line: a number bows it sideways (to the left of travel, which reads as a hand's lift, 10px by default,
 * less for a short hop); a point offsets the middle by exactly that (the board's own carry path).
 */
export function arcFrames(from: Pt, to: Pt, bow: number | Pt = 10): Pt[] {
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  let off: Pt;
  if (bow === 0) return [{ ...from }, { ...to }];
  if (typeof bow === "number") {
    const d = dist(from, to);
    if (d < 1) return [from, to];
    const b = bow * Math.min(1, d / 120);
    // the normal to the left of travel; on a level move that is up the screen
    off = { x: ((to.y - from.y) / d) * b, y: (-(to.x - from.x) / d) * b };
    if (to.x < from.x) off = { x: -off.x, y: -off.y }; // always bow upwards, whichever way it goes
  } else off = bow;
  const steps = 8;
  if (typeof bow !== "number") return [from, { x: mid.x + off.x, y: mid.y + off.y }, to];
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = 4 * t * (1 - t); // 0 at the ends, 1 in the middle
    out.push({ x: from.x + (to.x - from.x) * t + off.x * s, y: from.y + (to.y - from.y) * t + off.y * s });
  }
  out[out.length - 1] = { ...to };
  return out;
}

/**
 * The carried object's lean: 2 degrees into the direction of travel at once, back to upright by 85% of the
 * move. Offsets are for a keyframe list; the move itself eases on --m-carry and trails the pointer by 50ms.
 */
export function carryFrames(from: Pt, to: Pt): Array<{ offset: number; x: number; y: number; rotate: number }> {
  const lean = to.x === from.x ? 0 : to.x > from.x ? 2 : -2;
  const at = (p: number) => ({ x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p });
  return [
    { offset: 0, ...at(0), rotate: 0 },
    { offset: 0.2, ...at(0.2), rotate: lean },
    { offset: 0.85, ...at(0.85), rotate: 0 },
    { offset: 1, ...at(1), rotate: 0 },
  ];
}

/** How long the carried object trails the pointer, and its set-down. */
export const CARRY = { trail: 50, settle: 260, settleScale: [1.02, 0.995, 1] } as const;

/** The press: down to 0.86 over 80ms, a ring that grows for 500ms, up over 140ms. */
export const PRESS = { scale: 0.86, down: 80, up: 140, ring: 500 } as const;

/** Fades: in over 220ms as it arrives, out over 160ms when it yields or leaves. */
export const FADE = { in: 220, out: 160 } as const;
