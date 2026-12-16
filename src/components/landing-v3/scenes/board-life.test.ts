import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CARDS, CARRIES, DONE_CARDS, DONE_SHOWN, FINAL, LANES, START, move, openIds, pulse, type LaneKey } from "./board-data";
import { LIFE, beats } from "./board-life";
import { MESSAGES } from "./hero-data";

const order = LANES.map((l) => l.key);
const col = (k: LaneKey) => order.indexOf(k);
const BANNED = /\b(AI|smart|intelligent|recommends?|sprint|kanban|stakeholders?|seamless|delight)\b|[!—]/i;

describe("the sample board", () => {
  it("has the app's five columns, in the app's order", () => {
    assert.deepEqual(order, ["todo", "doing", "check", "wait", "done"]);
    assert.deepEqual(
      LANES.map((l) => l.name),
      ["To do", "In progress", "To check", "Waiting", "Done"],
    );
  });

  it("holds every card once, before and after the moment", () => {
    for (const lanes of [START, FINAL]) {
      const all = order.flatMap((k) => lanes[k]);
      assert.equal(new Set(all).size, all.length);
      for (const id of openIds(lanes)) assert.ok(CARDS[id], `${id} is an open card`);
    }
    assert.equal(openIds(START).length + START.done.length, openIds(FINAL).length + FINAL.done.length);
  });

  it("gives each of the hero's messages its card, in view when the messages land", () => {
    for (const m of MESSAGES) {
      if (!m.to) continue;
      const lane = order.find((k) => START[k].includes(m.to!));
      assert.ok(lane && lane !== "done", `${m.to} is an open card at the start`);
    }
  });

  it("says nothing the brand rules out", () => {
    const words = [...Object.values(CARDS).flatMap((c) => [c.title, c.waitingOn ?? "", c.label?.name ?? ""]), ...Object.values(DONE_CARDS).map((d) => d.title), ...LANES.flatMap((l) => [l.name, l.note])];
    for (const w of words) assert.doesNotMatch(w, BANNED, w);
  });
});

describe("the sample board's working moment", () => {
  it("moves the work left to right, each card to the top of a column further along, the last into Done", () => {
    let lanes = START;
    CARRIES.forEach((c, i) => {
      assert.ok(lanes[c.from].includes(c.id), `${c.id} is in ${c.from} when it is picked up`);
      assert.ok(col(c.to) > col(c.from), "it goes to the right");
      lanes = move(lanes, c.id, c.to);
      assert.equal(lanes[c.to][0], c.id, "it lands at the top");
      if (i > 0) assert.equal(c.from, CARRIES[i - 1].to, "it is picked up from the column the card before it landed in");
    });
    assert.equal(CARRIES[CARRIES.length - 1].to, "done");
    assert.deepEqual(lanes, FINAL);
  });

  it("keeps every column within its room at every step, so none runs past the window", () => {
    let lanes = START;
    const room = (l: typeof START) => {
      for (const k of order) if (k !== "done") assert.ok(l[k].length <= 4, `${k} holds ${l[k].length}`);
    };
    room(lanes);
    for (const c of CARRIES) {
      lanes = move(lanes, c.id, c.to);
      room(lanes);
    }
    // Done shows its latest few: one comes in at the top as the oldest shown goes under "Show all".
    assert.ok(DONE_SHOWN >= 3);
  });

  it("moves the progress on by one card, and only at the end", () => {
    const a = pulse(START);
    const b = pulse(FINAL);
    assert.equal(b.done, a.done + 1);
    assert.equal(b.open, a.open - 1);
    assert.equal(b.total, a.total);
    assert.ok(b.percent > a.percent);
    // The middle moves change no numbers but the columns' own.
    const mid = move(START, CARRIES[0].id, CARRIES[0].to);
    assert.equal(pulse(mid).percent, a.percent);
  });

  it("plays its beats one after another, each card down before the next is picked up", () => {
    for (let i = 0; i < CARRIES.length; i++) {
      const b = beats(i);
      assert.ok(b.start < b.press && b.press < b.fly && b.fly < b.slot && b.slot < b.land, `move ${i} in order`);
      if (i > 0) assert.ok(b.start > beats(i - 1).free + 400, `move ${i} starts a beat after the one before is down`);
    }
    assert.ok(LIFE.pointer < LIFE.moves[0]);
    const last = beats(CARRIES.length - 1).land;
    assert.ok(LIFE.complete < LIFE.leave && LIFE.leave < LIFE.compact);
    // The last card has folded into Done a beat before the board is the reader's.
    assert.ok(LIFE.cue > last + LIFE.compact + 400);
    // Short enough to watch, unhurried enough to follow: the whole moment is under twelve seconds.
    assert.ok(LIFE.cue < 12_000);
    // Each carry is long enough to read; the last, across two columns, the longest.
    for (const ms of LIFE.carry) assert.ok(ms >= 900);
    assert.ok(LIFE.carry[2] > LIFE.carry[0]);
  });
});
