/**
 * The gift's sample: The Orchard gives Mara & Finn their plan on the day they book. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md.
 *
 * The couple, the venue and the dates come from the one sample wedding (../../sample-wedding.ts), so the
 * gift tells the same wedding as the board, the wedding tools and the Timeline. Invented names only (the
 * repo is public). gift-data.test.ts holds the sums: left plus given is 80 before and after, started goes
 * 16 to 17, the square that fills is this plan's, and the countdown is the days from booking to the day.
 */
import { BOOKED, BOOKED_LONG, COORDINATOR, COUPLE, COUPLE_EMAIL, DAYS_FROM_BOOKING, VENUE, WEDDING, WEDDING_LONG, WEDDING_SHORT, daysBetween } from "../../sample-wedding";

export { COUPLE, COUPLE_EMAIL, COORDINATOR, VENUE, WEDDING_LONG, WEDDING_SHORT };

/** What the coordinator types: the couple's names, then their date. */
export const NAMES = COUPLE;
export const DATE = WEDDING_SHORT;

/** The venue's name with a non-breaking space, so it never splits across lines. */
export const VENUE_NB = VENUE.replace(/ /g, "\u00a0");

/** The film's day is the day they book: the phone's lock screen that evening. */
export const TODAY = BOOKED;
export const LOCK_DATE = BOOKED_LONG.replace(/\s+\d{4}$/, "");
export const LOCK_TIME = "18:40";
/** The email's subject. */
export const SUBJECT = "Your wedding plan is ready";
/** Who the email and the notification come from: Signal Studio sends it, for the venue. */
export const STUDIO = "Signal Studio";
export const SENDER = `${VENUE} via ${STUDIO}`;
/** The notification's title and body: the first time anyone says congratulations, and who the gift is from. */
export const NOTE_TITLE = `Congratulations, ${COUPLE}`;
export const NOTE_BODY = `${VENUE}, your venue, has gifted you this wedding planning space.`;
/** The lock screen's wallpaper: their own photo, the warmest touch the phone has (invented, no faces). 733 x 2000,
 *  with a 640-wide copy; the screen draws it about 340 to 393 CSS px wide, so 640 serves 1x and 2x on most laptops. */
export const WALLPAPER = "/landing/gift/engaged-lock.webp";
export const WALLPAPER_SET = "/landing/gift/engaged-lock-640.webp 640w, /landing/gift/engaged-lock.webp 733w";

/** The welcome screen's countdown: the days from the booking to the wedding (553). Never typed. */
export const COUNTDOWN = DAYS_FROM_BOOKING;
/** The same, worked out again from the two dates: the test holds them together. */
export const countdownFrom = (from = BOOKED, to = WEDDING) => daysBetween(from, to);

/** The year: 80 plans, 23 given before the film, 16 of them started. This is plan 24. */
export const YEAR = { total: 80, givenBefore: 23, startedBefore: 16 } as const;
/** The square that stands for this plan (0-based): the 24th. */
export const PLAN_INDEX = YEAR.givenBefore;
/** "Plan 24 of 80", as the form's label says it. */
export const PLAN_NO = PLAN_INDEX + 1;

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

/** The year's sums at a stage: given counts every plan handed out, started or not. */
export function tally(stage: YearStage) {
  const s = squares(stage);
  const started = s.filter((x) => x === "started").length;
  const outlined = s.filter((x) => x === "given").length;
  const given = started + outlined;
  return { started, outlined, given, left: YEAR.total - given };
}

/** The venue's register. The first row is this plan; the other two are the year's others. */
export type RegisterRow = { names: string; wedding: string; status: string; started?: string; isNew?: boolean };
export const REGISTER: RegisterRow[] = [
  { names: COUPLE, wedding: `Wedding ${WEDDING_SHORT}`, status: "Not started", started: "Started · just now", isNew: true },
  { names: "Aoibhe & Hugh", wedding: "Wedding 21 May 2027", status: "Started" },
  { names: "Clare & Cathal", wedding: "No wedding date yet", status: "Not started" },
];

/** The register card's foot after they start: "17 of 24 started". */
export const startedLine = (stage: YearStage) => {
  const t = tally(stage);
  return `${t.started} of ${t.given} started`;
};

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

/** The typing rhythm: 55ms a character, 60ms more after a space or an ampersand. Returns each character's ms. */
export function typeTimes(text: string, perChar = 55, pause = 60) {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i < text.length; i++) {
    out.push(t);
    t += perChar + (text[i] === " " || text[i] === "&" ? pause : 0);
  }
  return { at: out, end: t };
}
