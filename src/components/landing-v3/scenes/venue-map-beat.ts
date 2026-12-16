/**
 * The venue map's beat, as numbers: no React and no DOM, so it is tested (venue-map.test.ts).
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 * Plan: landing-review/build/06-venue-map.md, section 3. Every value is ms at pace 1 (?slow multiplies).
 */
import { REACH_TILES, stage } from "./reach-tiles";

export const VM_BEAT = {
  /** Limerick lands. */
  home: 0,
  /** Its ring goes out. */
  ring: 120,
  /** The 919 row's bar thickens, 120ms ahead of its wave. */
  bar1: 480,
  /** Ireland's wave starts, 14ms a square. */
  ireland: 600,
  step: 14,
  /** The 11,533 row's bar thickens. */
  bar2: 1480,
  /** The UK's wave starts, over 1100ms on eased delays. */
  uk: 1600,
  ukSpan: 1100,
  /** On a phone the UK runs longer, so its count can be read in the caption slot (below 600px). */
  ukSpanPhone: 1400,
  ukCurve: 1.3,
  /** The 919 and 11,533 bars ease back to 4px grey (280ms) while Limerick holds its 6px indigo. */
  close: 2900,
  /** Limerick's ring goes out a second time. */
  home2: 3000,
  /** The Replay control fades in beside the key. */
  replay: 3400,
  end: 3600,
  /** A square counts once it shows at full shade, 120ms into its landing. */
  count: 120,
} as const;

export const N_IE = REACH_TILES.filter((t) => stage(t) === 1).length;
export const N_UK = REACH_TILES.filter((t) => stage(t) === 2).length;

/** Ireland's delay for a square of ripple order o (1 is the first after Limerick), from Ireland's start. */
export const ieDelay = (o: number) => (o - 1) * VM_BEAT.step;

/** The UK's delay for its i-th square (0-based, ripple order), from the UK wave's start. */
export const ukDelay = (i: number, span: number = VM_BEAT.ukSpan) => span * Math.pow(i / Math.max(1, N_UK - 1), VM_BEAT.ukCurve);

/** How much later the close comes on a phone, where the UK runs longer: the beat after the UK moves with it. */
export const phoneShift = () => VM_BEAT.ukSpanPhone - VM_BEAT.ukSpan;

/**
 * The count a stage shows at `ms` into the sequence: the running sum of venues over the squares that have
 * landed (list: [land time, venues]), scaled from `from` to `to`, so the last square lands exactly on the
 * page's figure (the tiles place 10,738 of the 12,452 counted).
 */
export function countAt(list: ReadonlyArray<readonly [number, number]>, ms: number, from: number, to: number) {
  const total = list.reduce((s, [, v]) => s + v, 0) || 1;
  let sum = 0;
  let all = true;
  for (const [at, v] of list) {
    if (at <= ms) sum += v;
    else all = false;
  }
  return all ? to : Math.round(from + ((to - from) * sum) / total);
}
