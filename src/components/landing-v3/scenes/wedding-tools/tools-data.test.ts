// The wedding tools' numbers agree (landing-review/build/02-wedding-tools.md, section 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { BUDGET, FINAL, HOUSEHOLDS, PER_ADULT, PER_CHILD, PAYMENT, SHOWN, TABLES, VENUE_SEATS, caterer, costs, dinnerFor, euro, guestCounts, household, money, seating } from "./tools-data";

test("the list is 34 households and 91 people", () => {
  const g = guestCounts("after");
  assert.equal(g.households, 34);
  assert.equal(g.invited, 91);
});

test("before the Lynch reply 76 are coming; after it, exactly 80", () => {
  assert.equal(guestCounts("before").coming, 76);
  const g = guestCounts("after");
  assert.equal(g.coming, 80);
  assert.equal(g.cannot, 7);
  assert.equal(g.none, 4);
  assert.ok(g.coming <= VENUE_SEATS);
});

test("adults plus children is 80", () => {
  const g = guestCounts("after");
  assert.equal(g.adults, 73);
  assert.equal(g.children, 7);
  assert.equal(g.adults + g.children, g.coming);
});

test("the dinner row prices the same 80: adults x 95 plus children x 40", () => {
  const d = dinnerFor("after");
  assert.equal(d.people, guestCounts("after").coming);
  assert.equal(d.amount, d.adults * PER_ADULT + d.children * PER_CHILD);
  assert.equal(d.amount, 7_215);
  const row = costs("after", true).find((r) => r.key === "dinner")!;
  assert.equal(row.amount, d.amount);
  assert.equal(row.detail, "73 adults and 7 children");
});

test("seats filled after the drag are 80, and the caterer is given the same 80", () => {
  const before = seating("after", false);
  assert.equal(before.seated, 76);
  assert.deepEqual(before.unseated.map((h) => h.id), ["lynch"]);
  const s = seating("after", true);
  assert.equal(s.seated, 80);
  assert.equal(s.seats, 80);
  assert.equal(caterer("after", true).dinner, s.seated);
  assert.equal(caterer("after", true).dinner, guestCounts("after").coming);
});

test("every table is full, and every household sits together", () => {
  const s = seating("after", true);
  for (const t of TABLES) assert.equal(s.filled[t.key], t.seats, t.name);
  for (const h of HOUSEHOLDS) if (h.reply === "coming" || h.id === "lynch") assert.ok(h.table, h.name);
});

test("the planned total is under the budget by what the headline says", () => {
  const m = money("after", true);
  assert.equal(m.planned, 23_895);
  assert.equal(BUDGET - m.planned, m.under);
  assert.equal(m.under, 605);
  assert.equal(euro(m.under), "€605");
  assert.equal(money("before", false).under, 875);
});

test("the paid share before and after the payment matches the ring", () => {
  const before = money("after", false);
  const after = money("after", true);
  assert.equal(before.paid, 5_500);
  assert.equal(after.paid - before.paid, PAYMENT.amount);
  assert.equal(before.paidPct, 23);
  assert.equal(after.paidPct, 27);
  assert.equal(money("before", false).paidPct, 23);
  assert.equal(FINAL.money.paidPct, 27);
});

test("the Guests view lists eight households, the Lynches fifth", () => {
  assert.equal(SHOWN.length, 8);
  assert.equal(SHOWN[4], "lynch");
  assert.equal(household("lynch").people.length, 4);
});
