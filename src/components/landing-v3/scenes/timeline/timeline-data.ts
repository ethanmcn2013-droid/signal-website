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

export const NAMES = "Mara & Finn";
export const VENUE = "The Orchard";
export const PLACE = "Ballinvale";
export const GIVEN_BY = `Given by ${VENUE}`;
/** The page's own address in the window's title strip. */
export const ADDRESS = "signalstudio.ie/t/mara-finn";
/** What the window is, said beside its title strip (and above the phone). */
export const CAPTION = "This is the page their guests are given.";

/** The day the page is read on, and the wedding day (ISO dates). */
export const TODAY = "2026-07-16";
export const WEDDING = "2027-09-18";
export const WEDDING_LONG = "18 September 2027";
export const WEDDING_WEEKDAY = "Saturday";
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
  { id: "venue", title: "Venue booked", date: "2026-03-14", photo: "venue" },
  { id: "save", title: "Save the dates posted", date: "2026-07-04", photo: "save-the-dates" },
  { id: "invites", title: "Invitations sent", date: "2027-05-01", photo: "invitations" },
  { id: "cake", title: "Cake tasting", date: "2027-06-12", photo: "cake" },
  { id: "rehearsal", title: "Rehearsal dinner", date: "2027-09-17", photo: "toast" },
  { id: "wedding", title: "The wedding day", date: WEDDING, photo: "wedding-day" },
];

export const photoSmall = (m: Pick<Moment, "photo">) => `/landing/timeline/moments/${m.photo}-480.webp`;
export const PHOTO_LARGE = "/landing/timeline/moments/wedding-day-1536.webp";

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
