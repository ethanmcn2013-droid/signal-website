import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { REACH, REACH_TILES, order, stage } from "./reach-tiles";
import { N_IE, N_BRITAIN, VM_BEAT, countAt, ieDelay, phoneShift, britainDelay } from "./venue-map-beat";

const FIRST_BRITAIN = REACH_TILES.filter((t) => stage(t) < 2).length;
const lands = (st: 1 | 2) =>
  REACH_TILES.filter((t) => stage(t) === st).map((t) => [st === 1 ? VM_BEAT.ireland + ieDelay(order(t)) + VM_BEAT.count : VM_BEAT.britain + britainDelay(order(t) - FIRST_BRITAIN) + VM_BEAT.count, t.v] as const);

describe("the venue map's sequence", () => {
  it("counts end exactly on 1,302 and 11,150, on the last square of each wave that holds venues", () => {
    const ie = lands(1);
    const britain = lands(2);
    // (an empty square such as Shetland may land after it, and adds nothing)
    const lastIe = Math.max(...ie.filter(([, v]) => v > 0).map(([at]) => at));
    const lastBritain = Math.max(...britain.filter(([, v]) => v > 0).map(([at]) => at));
    assert.equal(countAt(ie, lastIe, REACH.limerick, REACH.ireland), 1302);
    assert.equal(countAt(britain, lastBritain, 0, REACH.britain), 11150);
    assert.ok(countAt(ie, lastIe - 1, REACH.limerick, REACH.ireland) < 1302);
    assert.ok(countAt(britain, lastBritain - 1, 0, REACH.britain) < 11150);
    assert.equal(countAt(ie, 0, REACH.limerick, REACH.ireland), 24);
    assert.equal(countAt(britain, 0, 0, REACH.britain), 0);
  });

  it("counts only ever go up", () => {
    const britain = lands(2);
    let last = -1;
    for (let ms = 0; ms <= 3000; ms += 10) {
      const n = countAt(britain, ms, 0, REACH.britain);
      assert.ok(n >= last);
      last = n;
    }
  });

  it("the United Kingdom takes visibly longer than Ireland, starting near Ireland", () => {
    const ieSpan = ieDelay(N_IE);
    const britainSpan = britainDelay(N_BRITAIN - 1);
    assert.ok(britainSpan >= 2.5 * ieSpan, `${britainSpan} vs ${ieSpan}`);
    assert.equal(britainDelay(0), 0);
    assert.ok(britainDelay(1) < britainDelay(N_BRITAIN - 1) / N_BRITAIN, "eased: it starts slowly near Ireland");
  });

  it("holds the beat's order: bars lead their waves, the close ends on Limerick", () => {
    const b = VM_BEAT;
    assert.ok(b.bar1 < b.ireland && b.ireland - b.bar1 === 120);
    assert.ok(b.bar2 < b.britain && b.britain - b.bar2 === 120);
    assert.ok(b.britain + b.britainSpan < b.close && b.close < b.home2 && b.home2 < b.end);
    assert.ok(b.ireland + ieDelay(N_IE) < b.britain, "Ireland is done, with a hold, before the United Kingdom");
    assert.ok(b.close < b.replay && b.replay < b.end, "Replay fades in before rest");
  });

  it("on a phone the United Kingdom runs 1400ms and the close moves with it", () => {
    assert.equal(britainDelay(N_BRITAIN - 1, VM_BEAT.britainSpanPhone), 1400);
    assert.ok(VM_BEAT.britain + VM_BEAT.britainSpanPhone < VM_BEAT.close + phoneShift());
  });
});
