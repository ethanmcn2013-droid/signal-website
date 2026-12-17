/**
 * The guest Timeline's sample: Mara & Finn at The Orchard, married Saturday 18 September 2027. Hand-placed,
 * not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/05-timeline.md. The seven moments and their photos are the app's own Mara & Finn
 * demo (app repo, src/modules/timeline/lib/mara-finn-demo.ts and public/demo/mara-finn/), less the dress,
 * which guests are not shown. Invented people, place and dates.
 *
 * The page is read on its own "today", 16 July 2026: 429 days before the wedding. The film tells time
 * passing with the counter: it holds 429 for the moments already behind that day, then reads the days left
 * on each later moment's date, down to Today. It only ever counts down (timeline-data.test.ts).
 */

import { BOOKED, COUPLE, VENUE as SAMPLE_VENUE, WEDDING as SAMPLE_WEDDING, WEDDING_SHORT, WEDDING_WEEKDAY as SAMPLE_WEEKDAY } from "../../sample-wedding";

/** A sample-wedding date as an ISO day. */
const isoDay = (d: { y: number; m: number; d: number }) => `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;

export const NAMES = COUPLE;
export const VENUE = SAMPLE_VENUE;
export const PLACE = "Ballinvale";
export const GIVEN_BY = `Given by ${VENUE}`;
/** The page's own address in the window's title strip. */
export const ADDRESS = "signalstudio.ie/t/mara-finn";
/** What the window is, said beside its title strip (and above the phone). */
export const CAPTION = "This is the page their guests are given.";
/** What it says while the couple's own share sheet is up, and once they have shared: their view of the same page. */
export const CAPTION_SHARE = `What ${NAMES} see as they share it.`;

/** The day the page is read on, and the wedding day (ISO dates). */
export const TODAY = "2026-07-16";
export const WEDDING = isoDay(SAMPLE_WEDDING);
/** "18 September 2027": the weekday is held apart, in WEDDING_WEEKDAY. */
export const WEDDING_LONG = WEDDING_SHORT;
export const WEDDING_WEEKDAY = SAMPLE_WEEKDAY;
/** The day they booked the venue (sample-wedding.ts): the "Venue booked" moment. */
export const VENUE_BOOKED = isoDay(BOOKED);
export const CEREMONY = "Ceremony at 2pm";

export type Moment = {
  id: string;
  title: string;
  /** ISO date. */
  date: string;
  /** Photo file stem under /landing/timeline/moments/ (480 wide; the wedding day also at 1536). */
  photo: string;
};

export const MOMENTS: readonly Moment[] = [
  { id: "engaged", title: "We got engaged", date: "2025-12-20", photo: "engaged" },
  { id: "venue", title: "Venue booked", date: VENUE_BOOKED, photo: "venue" },
  { id: "save", title: "Save the dates posted", date: "2026-07-04", photo: "save-the-dates" },
  { id: "invites", title: "Invitations sent", date: "2027-05-01", photo: "invitations" },
  { id: "cake", title: "Cake tasting", date: "2027-06-12", photo: "cake" },
  { id: "rehearsal", title: "Rehearsal dinner", date: "2027-09-17", photo: "toast" },
  { id: "wedding", title: "The wedding day", date: WEDDING, photo: "wedding-day" },
];

/** The guest list the couple share with: the wedding tools' list, 91 people (tools-data.ts). */
export const GUESTS = 91;
/** A few of them, as the share sheet's avatars show them. Invented initials. */
export const GUEST_FACES = ["AK", "SO", "JM", "RB", "EL", "TD"] as const;
/** The page's address, as the share sheet shows it. */
export const SHARE_LINK = "signalstudio.ie/t/mara-finn";

/** What the page says under each date still to come (the real page's "Coming up"). */
export const COMING_NOTES: Readonly<Record<string, string>> = {
  invites: "Keep an eye on your post · 3 photos",
  cake: "3 photos",
  rehearsal: "7pm · The Long Room · Ballinvale · 3 photos",
  wedding: "Ceremony at 2pm · The Orchard",
};

export const photoSmall = (m: Pick<Moment, "photo">) => `/landing/timeline/moments/${m.photo}-480.webp`;
export const PHOTO_LARGE = "/landing/timeline/moments/wedding-day-1536.webp";
/** The same photo for phones and tablets (to 1080px), where the page is a 390-wide screen. */
export const PHOTO_MID = "/landing/timeline/moments/wedding-day-960.webp";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Whole days from a to b (ISO dates). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utc(b) - utc(a)) / 86_400_000);
}

/** "20 Dec 2025": the date under a moment's dot. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "20 December 2025": for the moment buttons' names. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
}

/** "20 Dec": the date under a moment's dot, as the page shows it. */
export function dayMonth(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** "Sat 1 May ’27": a coming-up row's date. */
export function rowDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd} ${d} ${MONTHS[m - 1]} ’${String(y).slice(2)}`;
}

/** The counter on the page's own today: 429. */
export const DAYS_TODAY = daysBetween(TODAY, WEDDING);

/** The first moment after the page's today: marked Next. */
export const NEXT_INDEX = MOMENTS.findIndex((m) => utc(m.date) > utc(TODAY));

/** What the counter reads while moment i is open in the film: 0 is the day itself (Today). */
export function countAt(i: number): number {
  const m = MOMENTS[i];
  if (!m || utc(m.date) <= utc(TODAY)) return DAYS_TODAY;
  return daysBetween(m.date, WEDDING);
}

/** The counter's words: the figure, and the line beside it. */
export function counterText(n: number): { figure: string; line: [string, string] } {
  if (n <= 0) return { figure: "Today", line: ["is the", "wedding day"] };
  return { figure: String(n), line: [n === 1 ? "day until" : "days until", "the wedding day"] };
}

/** The page's "Coming up": the next three dates after its today (the wedding day itself is the counter). */
export const COMING_UP = MOMENTS.filter((m) => utc(m.date) > utc(TODAY) && m.date !== WEDDING)
  .slice(0, 3)
  .map((m) => ({ ...m, days: daysBetween(TODAY, m.date), note: COMING_NOTES[m.id] ?? "", when: rowDate(m.date) }));

/*
 * The page as the film's count falls (eval run 1: the big figure read 1 day while Next and Coming up still read as
 * on 16 July 2026). Each later moment the film opens becomes the page's today: `at` is that moment's index, or -1
 * for the page's own today. Next, the rule's ink and Coming up all read from the same day as the counter.
 */

/** The page's today for an `at`: its own, or the date of moment `at`. */
export const todayAt = (at: number) => (at < 0 ? TODAY : MOMENTS[at].date);

/** The moment marked Next: the first after the page's today; none on the wedding day. */
export function nextAt(at: number): number {
  if (at < 0) return NEXT_INDEX;
  return at + 1 < MOMENTS.length ? at + 1 : -1;
}

/** How far along the rail the ink runs, as a share of it: just past the third moment on the page's own today. */
export const INK_OWN = 2.06 / 6;
/** On a phone the rail runs down the screen, and the same day sits a little lower on it. */
export const INK_OWN_PHONE = 2.12 / 6;
export const inkAt = (at: number) => (at < 0 ? null : at / (MOMENTS.length - 1));

/** The moments Coming up can show: every date after the page's own today, the wedding day last. */
export const COMING_ALL = MOMENTS.filter((m) => utc(m.date) > utc(TODAY)).map((m) => ({ ...m, note: COMING_NOTES[m.id] ?? "", when: rowDate(m.date) }));

export type ComingRow = { id: string; /** Days to go, 0 for today. */ days: number; next: boolean };

/**
 * Coming up on a day: the moment that is today first (it reads Today), then the dates after it, the wedding day
 * among them once fewer than three others are left; three rows at most. Next is the first row still to come.
 */
export function comingAt(at: number): ComingRow[] {
  const today = todayAt(at);
  const rows: ComingRow[] = COMING_ALL.filter((m) => utc(m.date) >= utc(today))
    .slice(0, 3)
    .map((m) => ({ id: m.id, days: daysBetween(today, m.date), next: false }));
  const first = rows.find((r) => r.days > 0);
  if (first) first.next = true;
  return rows;
}

/** A row's count: "289 days", "1 day", or "Today". */
export function rowCount(days: number): { n: string; unit: string } {
  if (days <= 0) return { n: "Today", unit: "" };
  return { n: String(days), unit: days === 1 ? "day" : "days" };
}

/** The month axis under the moments, as the page draws it: a month per moment, with a break where months are skipped. */
export const AXIS = ["Dec", "Mar ’26", "Jul", "May ’27", "Jun", "Sep"] as const;
