import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HOME, REACH, REACH_TILES, order, stage } from "./reach-tiles";

// The figures the page shows and the tiles under them: neither drifts silently (reach-tiles.ts says why).
describe("the venues we are for", () => {
  it("shows the full counts, which add up", () => {
    assert.deepEqual(REACH, { limerick: 24, ireland: 1302, britain: 11150, all: 12452 });
    assert.ok(REACH.limerick <= REACH.ireland);
    assert.equal(REACH.ireland + REACH.britain, REACH.all);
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

  it("ripples through the island of Ireland before the United Kingdom", () => {
    const firstBritain = Math.min(...REACH_TILES.filter((t) => stage(t) === 2).map(order));
    for (const t of REACH_TILES) if (stage(t) === 1) assert.ok(order(t) < firstBritain, t.name);
    for (const t of REACH_TILES) if (t.nation === "NI") assert.equal(stage(t), 1, t.name);
    for (const t of REACH_TILES) if (t.nation === "GB") assert.equal(stage(t), 2, t.name);
    assert.equal(REACH_TILES.filter((t) => stage(t) === 1).length, 31, "25 counties and the six Northern Ireland tiles");
  });
});
