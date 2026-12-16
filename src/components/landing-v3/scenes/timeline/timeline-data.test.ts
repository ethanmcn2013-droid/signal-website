import assert from "node:assert/strict";
import test from "node:test";
import { BOOKED } from "../../sample-wedding";
import { COMING_UP, GUESTS, DAYS_TODAY, MOMENTS, NEXT_INDEX, TODAY, WEDDING, countAt, counterText, daysBetween, shortDate } from "./timeline-data";

test("the counter on the page's today is the days between it and 18 September 2027", () => {
  assert.equal(WEDDING, "2027-09-18");
  assert.equal(DAYS_TODAY, daysBetween(TODAY, WEDDING));
  assert.equal(DAYS_TODAY, 429);
  assert.equal(counterText(DAYS_TODAY).figure, "429");
});

test("seven moments, in date order, ending on the wedding day", () => {
  assert.equal(MOMENTS.length, 7);
  for (let i = 1; i < MOMENTS.length; i++) assert.ok(MOMENTS[i - 1].date < MOMENTS[i].date, MOMENTS[i].title);
  const last = MOMENTS[MOMENTS.length - 1];
  assert.equal(last.title, "The wedding day");
  assert.equal(last.date, WEDDING);
  assert.ok(!MOMENTS.some((m) => /dress/i.test(m.title)), "the dress is not shown to guests");
});

test("the next moment after the page's today is the invitations", () => {
  assert.equal(MOMENTS[NEXT_INDEX].title, "Invitations sent");
});

test("the film's counter only ever counts down, and never shows 0 days", () => {
  const seen = MOMENTS.map((_, i) => countAt(i));
  assert.deepEqual(seen, [429, 429, 429, 140, 98, 1, 0]);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] <= seen[i - 1], `moment ${i + 1}`);
  for (const n of seen) assert.notEqual(counterText(n).figure, "0");
  assert.equal(counterText(0).figure, "Today");
  assert.deepEqual(counterText(1).line, ["day until", "the wedding day"]);
});

test("dates read as a guest would read them", () => {
  assert.equal(shortDate("2025-12-20"), "20 Dec 2025");
  assert.equal(shortDate(WEDDING), "18 Sep 2027");
});

test("coming up: the next three dates, counted from the page's today", () => {
  assert.deepEqual(COMING_UP.map((m) => [m.title, m.days, m.when]), [
    ["Invitations sent", 289, "Sat 1 May ’27"],
    ["Cake tasting", 331, "Sat 12 Jun ’27"],
    ["Rehearsal dinner", 428, "Fri 17 Sep ’27"],
  ]);
});

test("the share sheet's guests are the wedding tools' 91", () => {
  assert.equal(GUESTS, 91);
});

test("the Venue booked moment is the day they booked the venue, from the one sample wedding", () => {
  const venue = MOMENTS.find((m) => m.id === "venue");
  assert.ok(venue);
  assert.equal(venue.title, "Venue booked");
  assert.equal(venue.date, `${BOOKED.y}-${String(BOOKED.m).padStart(2, "0")}-${String(BOOKED.d).padStart(2, "0")}`);
  assert.equal(venue.date, "2026-03-14");
});
