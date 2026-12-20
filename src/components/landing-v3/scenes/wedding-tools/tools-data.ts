/**
 * The sample wedding behind the wedding tools film: one list of households, and every number the three
 * tools show, worked out from it. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/02-wedding-tools.md, section 2. No React here, so the sums are unit tested
 * (tools-data.test.ts): the 80 in Guests, the 80 priced in Money, the 80 seats in Seating and the 80 on the
 * caterer's sheet are all the same count of the same people, never typed twice.
 *
 * Mara & Finn, The Orchard, Saturday 18 September 2027: the same couple, venue and date as the board and
 * the Timeline. Every name here is invented.
 *
 * The film has two moments in the data:
 *   "before"  the Lynch household has not replied (76 coming to dinner);
 *   "after"   they have replied, all four coming (80).
 * and, in Money, the payment of 900 to Lark Studio (paid share 23% before, 27% after).
 */

import { COUPLE as SAMPLE_COUPLE, VENUE as SAMPLE_VENUE, WEDDING_LONG, WEDDING_SHORT } from "../../sample-wedding";

/** The couple, venue and date come from the one sample wedding (sample-wedding.ts). */
export const COUPLE = SAMPLE_COUPLE;
export const VENUE = SAMPLE_VENUE;
export const DATE_SHORT = WEDDING_SHORT;
export const DATE_LONG = WEDDING_LONG;
/** What The Orchard seats for dinner. */
export const VENUE_SEATS = 84;

export type Reply = "coming" | "cannot" | "none";
export type Diet = "vegetarian" | "gluten" | "nut";
export type Person = { name: string; child?: true; diet?: Diet };
export type TableKey = "top" | "hazel" | "birch" | "rowan" | "ash" | "alder" | "oak" | "elm" | "yew";
export type Household = {
  id: string;
  /** How the list names them. */
  name: string;
  people: Person[];
  /** Their reply before the film's first reply. */
  reply: Reply;
  /** Where the seating plan puts them, once they are coming. */
  table?: TableKey;
};

const p = (name: string, more: Omit<Person, "name"> = {}): Person => ({ name, ...more });
const kid = (name: string, more: Omit<Person, "name" | "child"> = {}): Person => ({ name, child: true, ...more });

/** The household the film is about: they reply during it, and are seated at Rowan. */
export const LYNCH = "lynch";

/** The list: 34 households, 91 people. The first nine are the ones the Guests view shows (the couple is not shown). */
export const HOUSEHOLDS: Household[] = [
  { id: "couple", name: "Mara & Finn", people: [p("Mara"), p("Finn")], reply: "coming", table: "top" },
  { id: "byrne", name: "The Byrnes", people: [p("Aoife"), p("Cian")], reply: "coming", table: "hazel" },
  { id: "gallagher", name: "The Gallaghers", people: [p("Niamh"), p("Dara", { diet: "vegetarian" }), p("Ruth")], reply: "coming", table: "hazel" },
  { id: "obrien", name: "The O'Briens", people: [p("Seán"), p("Eimear")], reply: "cannot" },
  { id: "kavanagh", name: "The Kavanaghs", people: [p("Orlaith"), p("Ronan"), kid("Bláthnaid"), kid("Fiachra")], reply: "coming", table: "birch" },
  { id: LYNCH, name: "The Lynches", people: [p("Gráinne"), p("Tadhg"), kid("Rían"), kid("Saoirse", { diet: "nut" })], reply: "none", table: "rowan" },
  { id: "nolan", name: "The Nolans", people: [p("Clodagh", { diet: "gluten" }), p("Eoin"), kid("Aisling")], reply: "coming", table: "birch" },
  { id: "doyle", name: "The Doyles", people: [p("Peadar"), p("Úna")], reply: "none" },
  { id: "walsh", name: "The Walshes", people: [p("Caoimhe"), p("Diarmuid")], reply: "coming", table: "top" },
  { id: "brennan", name: "The Brennans", people: [p("Sorcha"), p("Colm"), kid("Ailbhe"), kid("Darragh")], reply: "coming", table: "hazel" },
  { id: "murphy", name: "The Murphys", people: [p("Declan"), p("Fionnuala")], reply: "cannot" },
  { id: "healy", name: "Brendan Healy", people: [p("Brendan")], reply: "cannot" },
  { id: "quinn", name: "The Quinns", people: [p("Lorcan"), p("Maeve")], reply: "cannot" },
  { id: "farrell", name: "Róisín Farrell", people: [p("Róisín")], reply: "none" },
  { id: "moran", name: "Ciarán Moran", people: [p("Ciarán")], reply: "none" },
  // Finn's family, at the top table.
  { id: "keane", name: "The Keanes", people: [p("Bernadette"), p("Liam"), p("Oisín"), p("Ellen")], reply: "coming", table: "top" },
  // Seven of two.
  { id: "dunne", name: "The Dunnes", people: [p("Ailish"), p("Rory")], reply: "coming", table: "rowan" },
  { id: "foley", name: "The Foleys", people: [p("Gemma", { diet: "vegetarian" }), p("Shane")], reply: "coming", table: "birch" },
  { id: "hayes", name: "The Hayeses", people: [p("Laoise"), p("Cormac")], reply: "coming", table: "ash" },
  { id: "mahon", name: "The Mahons", people: [p("Treasa"), p("Fergal")], reply: "coming", table: "alder" },
  { id: "tierney", name: "The Tierneys", people: [p("Muireann"), p("Conall")], reply: "coming", table: "oak" },
  { id: "whelan", name: "The Whelans", people: [p("Gráinne"), p("Senan", { diet: "vegetarian" })], reply: "coming", table: "elm" },
  { id: "ryan", name: "The Ryans", people: [p("Deirdre"), p("Padraig")], reply: "coming", table: "yew" },
  // Six of three.
  { id: "costello", name: "The Costellos", people: [p("Eithne"), p("Tomás"), p("Nuala")], reply: "coming", table: "rowan" },
  { id: "daly", name: "The Dalys", people: [p("Sinéad"), p("Kevin"), p("Méabh", { diet: "vegetarian" })], reply: "coming", table: "ash" },
  { id: "egan", name: "The Egans", people: [p("Fiona"), p("Barra"), p("Ide")], reply: "coming", table: "alder" },
  { id: "flood", name: "The Floods", people: [p("Orla"), p("Killian", { diet: "gluten" }), p("Cara")], reply: "coming", table: "oak" },
  { id: "garvey", name: "The Garveys", people: [p("Áine"), p("Donal"), p("Ruairí")], reply: "coming", table: "elm" },
  { id: "hogan", name: "The Hogans", people: [p("Eileen"), p("Brian"), p("Sadhbh")], reply: "coming", table: "yew" },
  // Five of four.
  { id: "kenny", name: "The Kennys", people: [p("Siobhán"), p("Mark"), p("Lughaidh"), p("Ciara")], reply: "coming", table: "ash" },
  { id: "lennon", name: "The Lennons", people: [p("Gobnait"), p("Neil"), p("Shauna", { diet: "vegetarian" }), p("Eamon")], reply: "coming", table: "alder" },
  { id: "madden", name: "The Maddens", people: [p("Áilbhe"), p("Joe"), p("Ultan"), p("Bríd")], reply: "coming", table: "oak" },
  { id: "noone", name: "The Noones", people: [p("Lasairfhíona"), p("Feargal"), p("Jude"), p("Nell")], reply: "coming", table: "elm" },
  { id: "power", name: "The Powers", people: [p("Emer"), p("Aodh"), p("Rose"), p("Tom")], reply: "coming", table: "yew" },
];

/** The eight households the Guests view lists, in order: the Lynches fifth. */
export const SHOWN = ["byrne", "gallagher", "obrien", "kavanagh", LYNCH, "nolan", "doyle", "walsh"] as const;

export type Moment = "before" | "after";
const replyAt = (h: Household, m: Moment): Reply => (h.id === LYNCH && m === "after" ? "coming" : h.reply);
const byId = (id: string) => HOUSEHOLDS.find((h) => h.id === id)!;
export const household = byId;

/** The counts the Guests view shows, at a moment. */
export function guestCounts(m: Moment) {
  let coming = 0;
  let cannot = 0;
  let none = 0;
  let adults = 0;
  let children = 0;
  let invited = 0;
  for (const h of HOUSEHOLDS) {
    const n = h.people.length;
    invited += n;
    const r = replyAt(h, m);
    if (r === "coming") {
      coming += n;
      for (const x of h.people) {
        if (x.child) children++;
        else adults++;
      }
    } else if (r === "cannot") cannot += n;
    else none += n;
  }
  return { households: HOUSEHOLDS.length, invited, coming, cannot, none, adults, children };
}

/** A household's reply, for its row. */
export const replyOf = (id: string, m: Moment) => replyAt(byId(id), m);

/** "Gráinne, Tadhg, Rían and Saoirse" */
export function names(h: Household) {
  const n = h.people.map((x) => x.name);
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

/* ── Money ──────────────────────────────────────────────────────────── */

export const BUDGET = 24_500;
/** Dinner and drinks, a head. */
export const PER_ADULT = 95;
export const PER_CHILD = 40;
/** The payment the film makes: to the photographer. */
export const PAYMENT = { to: "Lark Studio", amount: 900 } as const;

export type CostKey = "venue" | "dinner" | "photo" | "music" | "flowers" | "else";
export type Cost = { key: CostKey; name: string; detail: string; amount: number; paid: number };

export function dinnerFor(m: Moment) {
  const g = guestCounts(m);
  return { people: g.coming, adults: g.adults, children: g.children, amount: g.adults * PER_ADULT + g.children * PER_CHILD };
}

/** "73 adults and 7 children" */
export const dinnerDetail = (m: Moment) => {
  const d = dinnerFor(m);
  return `${d.adults} adults and ${d.children} children`;
};

/** The six cost rows. `paidPhoto`: whether the film's payment has been made. */
export function costs(m: Moment, paidPhoto: boolean): Cost[] {
  const d = dinnerFor(m);
  return [
    { key: "venue", name: "Venue hire", detail: VENUE, amount: 4_500, paid: 4_500 },
    { key: "dinner", name: "Dinner and drinks", detail: dinnerDetail(m), amount: d.amount, paid: 0 },
    { key: "photo", name: "Photography", detail: PAYMENT.to, amount: 1_800, paid: paidPhoto ? PAYMENT.amount : 0 },
    { key: "music", name: "Music", detail: "The Hollow Pines", amount: 2_200, paid: 1_000 },
    { key: "flowers", name: "Flowers", detail: "Wren and Willow", amount: 1_200, paid: 0 },
    { key: "else", name: "Everything else", detail: "Cake, stationery and favours", amount: 6_980, paid: 0 },
  ];
}

export function money(m: Moment, paidPhoto: boolean) {
  const rows = costs(m, paidPhoto);
  const planned = rows.reduce((n, r) => n + r.amount, 0);
  const paid = rows.reduce((n, r) => n + r.paid, 0);
  return { rows, planned, paid, under: BUDGET - planned, paidPct: Math.round((paid / planned) * 100) };
}

/** 7215 → "€7,215" */
const amountFormat = new Intl.NumberFormat("en-IE");
export const euro = (n: number) => `€${amountFormat.format(Math.round(n))}`;

/* ── Seating ────────────────────────────────────────────────────────── */

export type Table = { key: TableKey; name: string; seats: number };
export const TABLES: Table[] = [
  { key: "top", name: "Top table", seats: 8 },
  { key: "hazel", name: "Hazel", seats: 9 },
  { key: "birch", name: "Birch", seats: 9 },
  { key: "rowan", name: "Rowan", seats: 9 },
  { key: "ash", name: "Ash", seats: 9 },
  { key: "alder", name: "Alder", seats: 9 },
  { key: "oak", name: "Oak", seats: 9 },
  { key: "elm", name: "Elm", seats: 9 },
  { key: "yew", name: "Yew", seats: 9 },
];
export const ROUND = TABLES.filter((t) => t.key !== "top");

/** Who sits where. `lynchSeated`: whether the film's drag has happened. */
export function seating(m: Moment, lynchSeated: boolean) {
  const filled: Record<TableKey, number> = { top: 0, hazel: 0, birch: 0, rowan: 0, ash: 0, alder: 0, oak: 0, elm: 0, yew: 0 };
  const unseated: Household[] = [];
  for (const h of HOUSEHOLDS) {
    if (replyAt(h, m) !== "coming") continue;
    if (h.id === LYNCH && !lynchSeated) {
      unseated.push(h);
      continue;
    }
    if (h.table) filled[h.table] += h.people.length;
  }
  const seated = Object.values(filled).reduce((n, v) => n + v, 0);
  const seats = TABLES.reduce((n, t) => n + t.seats, 0);
  return { filled, seated, seats, coming: guestCounts(m).coming, unseated };
}

/* ── An open table: who sits where (round 3, PR 4) ──────────────────── */

/** Who sits where at a table, clockwise from the top seat (the top table: from its left end), by first name. Households sit side by side. */
export function seatOrder(tableKey: TableKey): string[] {
  return HOUSEHOLDS.filter((h) => h.table === tableKey).flatMap((h) => h.people.map((x) => x.name));
}

/**
 * Rowan before and after the film's one move. Saoirse, a child with a nut allergy, has ended up with Ailish Dunne
 * between her and her family (the derived order with Saoirse and Ailish swapped); the planner lifts her and sets her
 * down beside her mother, Gráinne, and Tadhg, Rían and Ailish move one place on.
 */
export const ROWAN_BEFORE = ["Gráinne", "Tadhg", "Rían", "Ailish", "Saoirse", "Rory", "Eithne", "Tomás", "Nuala"];
export const ROWAN_AFTER = ["Gráinne", "Saoirse", "Tadhg", "Rían", "Ailish", "Rory", "Eithne", "Tomás", "Nuala"];

/** The person sitting at a table under a first name. */
export function seatedAs(tableKey: TableKey, name: string): Person | undefined {
  for (const h of HOUSEHOLDS) if (h.table === tableKey) for (const x of h.people) if (x.name === name) return x;
  return undefined;
}

/** The chips' words for a table in an order: first names, with the household's initial where two share a name at one table. */
export function seatLabels(tableKey: TableKey, order: string[]): string[] {
  const n = new Map<string, number>();
  for (const x of order) n.set(x, (n.get(x) ?? 0) + 1);
  const seen = new Map<string, number>();
  return order.map((x) => {
    if ((n.get(x) ?? 0) < 2) return x;
    const k = seen.get(x) ?? 0;
    seen.set(x, k + 1);
    const h = HOUSEHOLDS.filter((hh) => hh.table === tableKey && hh.people.some((p) => p.name === x))[k];
    const initial = h ? h.name.replace(/^The /, "").charAt(0) : "";
    return initial ? `${x} ${initial}.` : x;
  });
}

/* ── The guest list beside the room (round 3, seating list) ─────────── */

/** Who sits at a table, in seat order: Rowan by the film's move, every other table by seatOrder. */
export const tableOrder = (tableKey: TableKey, moved: boolean): string[] =>
  tableKey === "rowan" ? (moved ? ROWAN_AFTER : ROWAN_BEFORE) : seatOrder(tableKey);

export type ListGuest = {
  /** First name, as the table's chips show it. */
  name: string;
  table: TableKey;
  /** 1 to the table's size, clockwise from the top seat (the top table: from its left end). */
  seat: number;
  household: string;
  nut: boolean;
};

/** One table's guests for the list, in seat order. */
export function listOf(tableKey: TableKey, moved: boolean): ListGuest[] {
  return tableOrder(tableKey, moved).map((name, i) => {
    const h = HOUSEHOLDS.find((hh) => hh.table === tableKey && hh.people.some((x) => x.name === name))!;
    return { name, table: tableKey, seat: i + 1, household: h.id, nut: seatedAs(tableKey, name)?.diet === "nut" };
  });
}

/** The seats a table has taken before the film's drag: Rowan's four for the Lynches are empty. */
export function takenBefore(tableKey: TableKey): boolean[] {
  return listOf(tableKey, false).map((g) => g.household !== LYNCH);
}

/* ── The caterer's sheet ────────────────────────────────────────────── */

export const DIETS: Array<{ key: Diet; label: string }> = [
  { key: "vegetarian", label: "Vegetarian" },
  { key: "gluten", label: "No gluten" },
  { key: "nut", label: "Nut allergy" },
];

export function caterer(m: Moment, lynchSeated: boolean) {
  const g = guestCounts(m);
  const s = seating(m, lynchSeated);
  const diets: Record<Diet, number> = { vegetarian: 0, gluten: 0, nut: 0 };
  for (const h of HOUSEHOLDS) {
    if (replyAt(h, m) !== "coming") continue;
    for (const x of h.people) if (x.diet) diets[x.diet]++;
  }
  return { dinner: s.seated, adults: g.adults, children: g.children, diets };
}

/** The finished numbers, as the film ends: what every rest picture shows. */
export const FINAL = {
  guests: guestCounts("after"),
  money: money("after", true),
  seating: seating("after", true),
  caterer: caterer("after", true),
};
