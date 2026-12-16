/**
 * The one sample wedding the landing page tells, and the launch date. Hand-placed, not from the canvas
 * port. Keep this file when re-porting.
 *
 * Every scene takes its couple, venue and dates from here, so the board, the wedding tools and the
 * Timeline cannot drift apart. No React and no styles, so it is unit tested (sample-wedding.test.ts).
 * Invented people and places only: the repo is public.
 */

/** The one wedding the whole landing page tells: every scene imports from here. */
export const COUPLE = "Mara & Finn";
export const COUPLE_FIRST = ["Mara", "Finn"] as const;
export const COUPLE_EMAIL = "mara.and.finn@example.com";
export const VENUE = "The Orchard";
export const VENUE_PLACE = "The Orchard · Ballinvale";
export const COORDINATOR = "Tess Kinsella";
/** Saturday 18 September 2027. */
export const WEDDING = { y: 2027, m: 9, d: 18 } as const;
export const WEDDING_SHORT = "18 September 2027";
export const WEDDING_WEEKDAY = "Saturday";
export const WEDDING_LONG = "Saturday 18 September 2027";
/** The day they booked the venue, and the day the venue gives them their plan: the Timeline's "Venue booked". */
export const BOOKED = { y: 2026, m: 3, d: 14 } as const;
export const BOOKED_LONG = "Saturday 14 March 2026";
/** Whole days from a to b (UTC, so no clock change moves it). */
export function daysBetween(a: { y: number; m: number; d: number }, b: { y: number; m: number; d: number }) {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}
/** 553: the countdown on the day the plan is given. */
export const DAYS_FROM_BOOKING = daysBetween(BOOKED, WEDDING);

/** When Signal Studio opens. Written once. */
export const LAUNCH = "March 1, 2027";
export const LAUNCH_SHORT = "March 1";
