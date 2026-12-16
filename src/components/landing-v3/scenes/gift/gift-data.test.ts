/**
 * The gift's sums. Hand-placed, not from the canvas port. Keep this file when re-porting.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { BOOKED, WEDDING, daysBetween } from "../../sample-wedding";
import { COUNTDOWN, LOCK_DATE, NAMES, PLAN_INDEX, PLAN_NO, REGISTER, YEAR, clockText, countdownFrom, monogram, squares, startedLine, tally, typeTimes } from "./gift-data";

test("left plus given is 80 before and after the plan is made", () => {
  for (const stage of ["before", "given", "started"] as const) {
    const t = tally(stage);
    assert.equal(t.left + t.given, YEAR.total, stage);
  }
  assert.equal(tally("before").left, 57);
  assert.equal(tally("given").left, 56);
  assert.equal(tally("started").left, 56);
  assert.equal(PLAN_NO, 24);
});

test("started goes from 16 to 17, and the register's foot says so", () => {
  assert.equal(tally("before").started, 16);
  assert.equal(tally("before").outlined, 7);
  assert.equal(tally("given").started, 16);
  assert.equal(tally("given").outlined, 8);
  assert.equal(tally("started").started, 17);
  assert.equal(tally("started").outlined, 7);
  assert.equal(startedLine("started"), "17 of 24 started");
});

test("the square that fills is this plan's, and nothing else changes", () => {
  const before = squares("before");
  const given = squares("given");
  const started = squares("started");
  assert.equal(before[PLAN_INDEX], "empty");
  assert.equal(given[PLAN_INDEX], "given");
  assert.equal(started[PLAN_INDEX], "started");
  for (let i = 0; i < YEAR.total; i++) {
    if (i === PLAN_INDEX) continue;
    assert.equal(given[i], before[i], `square ${i} after the seal`);
    assert.equal(started[i], before[i], `square ${i} after they start`);
  }
});

test("the countdown is the days from booking to the wedding", () => {
  assert.equal(COUNTDOWN, daysBetween(BOOKED, WEDDING));
  assert.equal(COUNTDOWN, countdownFrom());
  assert.equal(COUNTDOWN, 553);
  assert.equal(LOCK_DATE, "Saturday 14 March");
});

test("the monogram of Mara & Finn is M and F, and follows the typing", () => {
  assert.deepEqual(monogram(NAMES), { first: "M", last: "F" });
  assert.equal(monogram(""), null);
  assert.deepEqual(monogram("Mara"), { first: "M", last: "" });
  assert.deepEqual(monogram("Mara &"), { first: "M", last: "" });
  assert.deepEqual(monogram("Mara & F"), { first: "M", last: "F" });
  assert.deepEqual(monogram("aoibhe and hugh"), { first: "A", last: "H" });
});

test("the register's names are new to the page", () => {
  assert.equal(REGISTER[0].names, NAMES);
  assert.equal(REGISTER.length, 3);
});

test("the desk clock and the typing rhythm", () => {
  assert.equal(clockText(0), "0:00");
  assert.equal(clockText(10_400), "0:10");
  assert.equal(clockText(61_000), "1:01");
  const t = typeTimes("A & B");
  assert.deepEqual(t.at, [0, 55, 170, 285, 400]);
  assert.equal(t.end, 455);
});
