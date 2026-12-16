/**
 * The gift hand-over's sample: one venue, one couple, one year of plans. Hand-placed, not from the canvas
 * port. Keep this file when re-porting. Plan: landing-review/build/03-04-gift-handover.md, section 3.
 *
 * Invented names only (the repo is public). Glenmara House and Orla & Conor are the gift's own sample.
 * gift-data.test.ts holds the sums: left plus given is 80 before and after, started goes 16 to 17, and
 * the square that fills is the one outlined for this plan.
 */

export const VENUE = "Glenmara House";
export const COORDINATOR = "Dara Flynn";
export const NAMES = "Orla & Conor";
export const DATE = "10 June 2028";
/** The day the film is set: the plan is made and started on it. */
export const TODAY = { y: 2027, m: 4, d: 15 } as const;
export const WEDDING = { y: 2028, m: 6, d: 10 } as const;
export const CODE = "VENUE-RCNW6-GFTH8";
/** What the venue's message says, before its link. */
export const MESSAGE = `${NAMES}, ${VENUE} has given you a wedding plan.`;
export const NOTIFICATION = `${VENUE} has given you a private wedding plan.`;
export const PAGE_HEAD = `${VENUE} has given you a wedding plan.`;

/** The year: 80 plans, 23 given before the film. This is plan 24. */
export const YEAR = { total: 80, givenBefore: 23, startedBefore: 16 } as const;
/** The square that stands for this plan (0-based): the 24th. */
export const PLAN_INDEX = YEAR.givenBefore;

export type Square = "started" | "given" | "empty";
export type YearStage = "before" | "given" | "started";

/** The 80 squares at each stage of the film. Started fill first, then given (outlined), then the rest. */
export function squares(stage: YearStage): Square[] {
  const out: Square[] = [];
  for (let i = 0; i < YEAR.total; i++) {
    if (i < YEAR.startedBefore) out.push("started");
    else if (i < YEAR.givenBefore) out.push("given");
    else out.push("empty");
  }
  if (stage === "given") out[PLAN_INDEX] = "given";
  if (stage === "started") out[PLAN_INDEX] = "started";
  return out;
}

/** The shelf's sums at a stage: given counts every plan handed out, started or not. */
export function tally(stage: YearStage) {
  const s = squares(stage);
  const started = s.filter((x) => x === "started").length;
  const outlined = s.filter((x) => x === "given").length;
  const given = started + outlined;
  return { started, outlined, given, left: YEAR.total - given };
}

/** The row of ten that holds this plan's square: the phone shows only it. */
export const PLAN_ROW = Math.floor(PLAN_INDEX / 10);

export type RegisterRow = { names: string; wedding: string; status: string; started?: string; isNew?: boolean };
export const REGISTER: RegisterRow[] = [
  { names: NAMES, wedding: "Wedding 10 June 2028", status: "Not started", started: "Started · today", isNew: true },
  { names: "Niamh & Ruairí", wedding: "Wedding 21 May 2028", status: "Started · 2 Apr" },
  { names: "Emma & Oisín", wedding: "No wedding date yet", status: "Not started" },
];

/** Days from the film's day to the wedding, for the couple's countdown. */
export function daysToGo(from = TODAY, to = WEDDING) {
  return Math.round((Date.UTC(to.y, to.m - 1, to.d) - Date.UTC(from.y, from.m - 1, from.d)) / 86_400_000);
}

export const TODOS = [
  { label: "Add your guests", done: false },
  { label: "Set a budget", done: false },
  { label: `Pick your date with ${VENUE}`, done: true },
] as const;

/** The monogram the card writes as the names are typed: first initial, ampersand, last initial. */
export function monogram(names: string): { first: string; last: string } | null {
  const parts = names
    .split(/\s*(?:&|\band\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const ini = (p: string) => p.charAt(0).toLocaleUpperCase("en-IE");
  return { first: ini(parts[0]), last: parts.length > 1 ? ini(parts[parts.length - 1]) : "" };
}

/** The desk clock, from film ms: m:ss. */
export function clockText(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * A QR-like drawing for the hand-over tile: 25 x 25 modules, the three finder squares, and a fixed
 * pattern from the code. It is a picture of a code, not one to scan.
 */
export function qrModules(seed = CODE, n = 25): boolean[][] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rnd = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
  const grid = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() > 0.52));
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        const R = r0 + r;
        const C = c0 + c;
        if (R < 0 || C < 0 || R >= n || C >= n) continue;
        const ring = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[R][C] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (ring || core);
      }
  };
  finder(0, 0);
  finder(0, n - 7);
  finder(n - 7, 0);
  return grid;
}
