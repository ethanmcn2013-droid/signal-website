import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { REACH, REACH_TILES, order, stage } from "./reach-tiles";
import { N_IE, N_UK, VM_BEAT, countAt, ieDelay, phoneShift, ukDelay } from "./venue-map-beat";

const FIRST_UK = REACH_TILES.filter((t) => stage(t) < 2).length;
const lands = (st: 1 | 2) =>
  REACH_TILES.filter((t) => stage(t) === st).map((t) => [st === 1 ? VM_BEAT.ireland + ieDelay(order(t)) + VM_BEAT.count : VM_BEAT.uk + ukDelay(order(t) - FIRST_UK) + VM_BEAT.count, t.v] as const);

describe("the venue map's sequence", () => {
  it("counts end exactly on 919 and 11,533, on the last square of each wave that holds venues", () => {
    const ie = lands(1);
    const uk = lands(2);
    // (an empty square such as Shetland may land after it, and adds nothing)
    const lastIe = Math.max(...ie.filter(([, v]) => v > 0).map(([at]) => at));
    const lastUk = Math.max(...uk.filter(([, v]) => v > 0).map(([at]) => at));
    assert.equal(countAt(ie, lastIe, REACH.limerick, REACH.ireland), 919);
    assert.equal(countAt(uk, lastUk, 0, REACH.uk), 11533);
    assert.ok(countAt(ie, lastIe - 1, REACH.limerick, REACH.ireland) < 919);
    assert.ok(countAt(uk, lastUk - 1, 0, REACH.uk) < 11533);
    assert.equal(countAt(ie, 0, REACH.limerick, REACH.ireland), 24);
    assert.equal(countAt(uk, 0, 0, REACH.uk), 0);
  });

  it("counts only ever go up", () => {
    const uk = lands(2);
    let last = -1;
    for (let ms = 0; ms <= 3000; ms += 10) {
      const n = countAt(uk, ms, 0, REACH.uk);
      assert.ok(n >= last);
      last = n;
    }
  });

  it("the UK takes visibly longer than Ireland, starting near Ireland", () => {
    const ieSpan = ieDelay(N_IE);
    const ukSpan = ukDelay(N_UK - 1);
    assert.ok(ukSpan >= 2.5 * ieSpan, `${ukSpan} vs ${ieSpan}`);
    assert.equal(ukDelay(0), 0);
    assert.ok(ukDelay(1) < ukDelay(N_UK - 1) / N_UK, "eased: it starts slowly near Ireland");
  });

  it("holds the beat's order: bars lead their waves, the close ends on Limerick", () => {
    const b = VM_BEAT;
    assert.ok(b.bar1 < b.ireland && b.ireland - b.bar1 === 120);
    assert.ok(b.bar2 < b.uk && b.uk - b.bar2 === 120);
    assert.ok(b.uk + b.ukSpan < b.close && b.close < b.home2 && b.home2 < b.end);
    assert.ok(b.ireland + ieDelay(N_IE) < b.uk, "Ireland is done, with a hold, before the UK");
    assert.ok(b.close < b.replay && b.replay < b.end, "Replay fades in before rest");
  });

  it("on a phone the UK runs 1400ms and the close moves with it", () => {
    assert.equal(ukDelay(N_UK - 1, VM_BEAT.ukSpanPhone), 1400);
    assert.ok(VM_BEAT.uk + VM_BEAT.ukSpanPhone < VM_BEAT.close + phoneShift());
  });
});
