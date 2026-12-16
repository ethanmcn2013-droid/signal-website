import assert from "node:assert/strict";
import test from "node:test";
import { PLAN_INDEX, PLAN_ROW, YEAR, clockText, daysToGo, monogram, qrModules, squares, tally } from "./gift-data";

test("left plus given is 80 before and after the plan is made", () => {
  for (const stage of ["before", "given", "started"] as const) {
    const t = tally(stage);
    assert.equal(t.left + t.given, YEAR.total, stage);
  }
  assert.equal(tally("before").left, 57);
  assert.equal(tally("given").left, 56);
  assert.equal(tally("started").left, 56);
});

test("the new plan is the 8th outlined square, then the 17th filled one", () => {
  assert.equal(tally("before").started, 16);
  assert.equal(tally("before").outlined, 7);
  assert.equal(tally("given").outlined, 8);
  assert.equal(tally("given").started, 16);
  assert.equal(tally("started").started, 17);
  assert.equal(tally("started").outlined, 7);
});

test("the square that fills is the square outlined for this plan, and nothing else changes", () => {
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
  // The phone's single row of ten holds it.
  assert.equal(PLAN_ROW, 2);
  assert.ok(PLAN_INDEX >= PLAN_ROW * 10 && PLAN_INDEX < PLAN_ROW * 10 + 10);
});

test("the card's monogram follows the typing", () => {
  assert.equal(monogram(""), null);
  assert.deepEqual(monogram("Orla"), { first: "O", last: "" });
  assert.deepEqual(monogram("Orla &"), { first: "O", last: "" });
  assert.deepEqual(monogram("Orla & C"), { first: "O", last: "C" });
  assert.deepEqual(monogram("Orla & Conor"), { first: "O", last: "C" });
  assert.deepEqual(monogram("niamh and ruairí"), { first: "N", last: "R" });
});

test("the countdown, the clock and the code drawing", () => {
  assert.equal(daysToGo(), 422);
  assert.equal(clockText(0), "0:00");
  assert.equal(clockText(10_400), "0:10");
  assert.equal(clockText(61_000), "1:01");
  const q = qrModules();
  assert.equal(q.length, 25);
  assert.equal(q[0][0], true);
  assert.equal(q[1][1], false);
  assert.equal(q[3][3], true);
  assert.deepEqual(qrModules(), q);
});
