// The wedding tools' numbers agree (landing-review/build/02-wedding-tools.md, section 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BUDGET,
  FINAL,
  HOUSEHOLDS,
  PER_ADULT,
  PER_CHILD,
  PAYMENT,
  ROWAN_AFTER,
  ROWAN_BEFORE,
  SHOWN,
  TABLES,
  VENUE_SEATS,
  caterer,
  costs,
  dinnerFor,
  euro,
  guestCounts,
  household,
  listOf,
  money,
  seatLabels,
  seatOrder,
  seatedAs,
  seating,
  tableOrder,
  takenBefore,
} from "./tools-data";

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

// Round 3, PR 4: an open table.
test("Rowan seats nine: exactly the Lynches, the Dunnes and the Costellos, households side by side", () => {
  const order = seatOrder("rowan");
  assert.equal(order.length, 9);
  const want = ["lynch", "dunne", "costello"].flatMap((id) => household(id).people.map((p) => p.name));
  assert.deepEqual(order, want);
  assert.deepEqual(order, ["Gráinne", "Tadhg", "Rían", "Saoirse", "Ailish", "Rory", "Eithne", "Tomás", "Nuala"]);
});

test("the film's move: before and after are the same nine, they differ, and Saoirse ends beside Gráinne", () => {
  const sorted = (l: string[]) => [...l].sort();
  assert.deepEqual(sorted(ROWAN_BEFORE), sorted(seatOrder("rowan")));
  assert.deepEqual(sorted(ROWAN_AFTER), sorted(ROWAN_BEFORE));
  assert.notDeepEqual(ROWAN_AFTER, ROWAN_BEFORE);
  // Before: the derived order with exactly Saoirse and Ailish swapped.
  const d = seatOrder("rowan");
  const swapped = d.map((x) => (x === "Saoirse" ? "Ailish" : x === "Ailish" ? "Saoirse" : x));
  assert.deepEqual(ROWAN_BEFORE, swapped);
  const near = (l: string[], name: string) => {
    const i = l.indexOf(name);
    return [l[(i + l.length - 1) % l.length], l[(i + 1) % l.length]];
  };
  assert.ok(!near(ROWAN_BEFORE, "Saoirse").includes("Gráinne"));
  assert.ok(near(ROWAN_AFTER, "Saoirse").includes("Gráinne"));
  assert.equal(seatedAs("rowan", "Saoirse")?.diet, "nut");
});

test("every table has a seat order the size of the table; 80 seats in all, before and after the move", () => {
  let all = 0;
  for (const t of TABLES) {
    const o = seatOrder(t.key);
    assert.equal(o.length, t.seats, t.name);
    all += o.length;
  }
  assert.equal(all, 80);
  const after = TABLES.reduce((n, t) => n + (t.key === "rowan" ? ROWAN_AFTER.length : seatOrder(t.key).length), 0);
  assert.equal(after, 80);
  assert.equal(seatOrder("top").length, 8);
});

test("first names at one table are unique (two Gráinnes, at different tables)", () => {
  for (const t of TABLES) {
    const o = seatOrder(t.key);
    assert.equal(new Set(o).size, o.length, t.name);
    assert.deepEqual(seatLabels(t.key, o), o, t.name);
  }
  assert.ok(seatOrder("rowan").includes("Gráinne") && seatOrder("elm").includes("Gráinne"));
});

// Round 3, the seating list: every guest beside the room, with their table and seat.
test("the list beside the room names all 80, each once, with the seats the room draws", () => {
  for (const moved of [false, true]) {
    const all = TABLES.flatMap((t) => listOf(t.key, moved));
    assert.equal(all.length, 80);
    assert.equal(new Set(all.map((g) => `${g.table}/${g.name}`)).size, 80);
    for (const t of TABLES) assert.deepEqual(listOf(t.key, moved).map((g) => g.seat), Array.from({ length: t.seats }, (_, i) => i + 1), t.name);
  }
  // Before the drag, Rowan has five seats taken and four empty for the Lynches: 76 in all.
  assert.equal(TABLES.reduce((n, t) => n + takenBefore(t.key).filter(Boolean).length, 0), 76);
  assert.deepEqual(takenBefore("rowan"), [false, false, false, true, false, true, true, true, true]);
});

test("the move in the list: Saoirse from seat 5 to seat 2, Tadhg, Rían and Ailish one seat on", () => {
  const seat = (moved: boolean, name: string) => listOf("rowan", moved).find((g) => g.name === name)!.seat;
  assert.equal(seat(false, "Saoirse"), 5);
  assert.equal(seat(true, "Saoirse"), 2);
  for (const [n, a, b] of [["Tadhg", 2, 3], ["Rían", 3, 4], ["Ailish", 4, 5]] as const) {
    assert.equal(seat(false, n), a, n);
    assert.equal(seat(true, n), b, n);
  }
  assert.ok(listOf("rowan", true).find((g) => g.name === "Saoirse")!.nut);
  assert.deepEqual(tableOrder("hazel", true), seatOrder("hazel"));
});

test("the Guests view lists eight households, the Lynches fifth", () => {
  assert.equal(SHOWN.length, 8);
  assert.equal(SHOWN[4], "lynch");
  assert.equal(household("lynch").people.length, 4);
});
