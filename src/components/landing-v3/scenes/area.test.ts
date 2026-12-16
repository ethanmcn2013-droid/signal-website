import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AREAS, MAX_OPTIONS, answerOf, tagOf, areaOf, captionOf, findAreas, labelOf, neighbour, venuesOf } from "./area";

const names = (q: string) => findAreas(q).map((m) => m.area.name);
const BANNED = /\b(AI|smart|intelligent|recommends?|sprint|kanban|stakeholders?|seamless|delight)\b|[!—]/i;

describe("find your square", () => {
  it("offers Kerry for ker, first", () => {
    assert.equal(names("ker")[0], "Kerry");
    assert.equal(names("KER")[0], "Kerry");
  });

  it("finds a postcode area by its letters, or a whole postcode", () => {
    assert.deepEqual(new Set(names("bt")), new Set(["Antrim", "Armagh", "Down", "Fermanagh", "Londonderry", "Tyrone"]));
    assert.equal(names("CT1 2AB")[0], "Canterbury");
    assert.equal(names("eh")[0], "Edinburgh");
  });

  it("finds the areas of a county people say: Kent", () => {
    assert.deepEqual(new Set(names("kent")), new Set(["Canterbury", "Medway", "Tunbridge Wells", "Dartford"]));
    assert.match(findAreas("kent")[0].hint, /^Kent · [A-Z]{2}$/);
  });

  it("shows at most eight options, and none for nothing", () => {
    assert.ok(findAreas("a").length <= MAX_OPTIONS);
    assert.equal(findAreas("").length, 0);
    assert.equal(findAreas("   ").length, 0);
    assert.equal(findAreas("zzzz").length, 0);
  });

  it("every area can be found by its own name", () => {
    for (const a of AREAS) assert.ok(names(a.name).includes(a.name), a.name);
  });
});

describe("the answer", () => {
  it("says where the visitor is, from the data", () => {
    assert.equal(answerOf(areaOf("Limerick")!), "Limerick: 24 wedding venues. You are in the first 24.");
    assert.equal(answerOf(areaOf("Kerry")!), "Kerry: 56 wedding venues. Ireland comes next.");
    assert.equal(answerOf(areaOf("Canterbury")!), `Canterbury: ${areaOf("Canterbury")!.v} wedding venues. You are in the 11,150 after that.`);
    assert.equal(answerOf(areaOf("Antrim")!), "Antrim: 84 wedding venues. Ireland comes next.");
  });

  it("reads one venue as one", () => {
    assert.equal(venuesOf(1), "1 wedding venue");
    assert.equal(venuesOf(0), "0 wedding venues");
    assert.equal(captionOf(areaOf("Galway")!), "Galway · 63 venues");
    assert.equal(labelOf(areaOf("Galway")!), "Galway, 63 wedding venues");
    assert.equal(tagOf(areaOf("Kerry")!), "Kerry · 56");
  });

  it("keeps to the copy rules", () => {
    for (const a of AREAS) assert.doesNotMatch(answerOf(a), BANNED, a.name);
  });
});

describe("the map's arrow keys", () => {
  it("move to the square next door, and stay put at an edge", () => {
    const lim = areaOf("Limerick")!;
    assert.equal(neighbour(lim, "up").name, "Clare");
    assert.equal(neighbour(lim, "down").name, "Cork");
    const corn = areaOf("Cornwall")!;
    assert.equal(neighbour(corn, "down").name, "Cornwall");
  });
});
