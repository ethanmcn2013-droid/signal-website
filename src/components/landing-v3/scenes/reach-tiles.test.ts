import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HOME, REACH, REACH_TILES, order, stage } from "./reach-tiles";

// The figures the page shows and the tiles under them: neither drifts silently (reach-tiles.ts says why).
describe("the venues we are for", () => {
  it("shows the full counts, which add up", () => {
    assert.deepEqual(REACH, { limerick: 24, ireland: 919, uk: 11533, all: 12452 });
    assert.equal(REACH.ireland + REACH.uk, REACH.all);
  });

  it("places 10,738 of the 12,452 venues on 137 squares", () => {
    assert.equal(REACH_TILES.length, 137);
    assert.equal(REACH_TILES.reduce((s, t) => s + t.v, 0), 10738);
    assert.equal(new Set(REACH_TILES.map((t) => t.name)).size, REACH_TILES.length);
    assert.equal(new Set(REACH_TILES.map((t) => `${t.x},${t.y}`)).size, REACH_TILES.length);
  });

  it("starts in Limerick, with its 24", () => {
    assert.equal(HOME.name, "Limerick");
    assert.equal(HOME.v, REACH.limerick);
    assert.equal(order(HOME), 0);
    assert.equal(stage(HOME), 0);
  });

  it("ripples through Ireland before the UK, Northern Ireland with the UK", () => {
    const firstUk = Math.min(...REACH_TILES.filter((t) => stage(t) === 2).map(order));
    for (const t of REACH_TILES) if (stage(t) === 1) assert.ok(order(t) < firstUk, t.name);
    for (const t of REACH_TILES) if (t.nation === "NI") assert.equal(stage(t), 2, t.name);
  });
});
