import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CARDS, CARRIES, DONE_CARDS, DONE_SHOWN, FINAL, LANES, START, move, openIds, pulse, type LaneKey } from "./board-data";
import { LIFE, PHONE_LIFE, beats } from "./board-life";
import { ARRIVE, BOARD_COPY, FOLD, HINGE, MESSAGES, foldMs } from "./hero-data";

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

  it("plays its beats one after another, each card down before the pointer sets off for the next", () => {
    for (let i = 0; i < CARRIES.length; i++) {
      const b = beats(i);
      assert.ok(b.start < b.press && b.press < b.fly && b.fly < b.slot && b.slot < b.land, `move ${i} in order`);
      if (i > 0) assert.ok(b.start > beats(i - 1).land, `move ${i} starts once the one before is down`);
    }
    assert.ok(LIFE.pointer < LIFE.moves[0]);
    assert.deepEqual([...LIFE.moves], [600, 2300, 3700]);
    assert.ok(LIFE.reach[1] < LIFE.reach[0] && LIFE.carry[1] < LIFE.carry[0], "the middle move is the quick one");
    // Each carry is long enough to read; the last, across two columns, the longest.
    for (const ms of LIFE.carry) assert.ok(ms >= 600);
    assert.ok(LIFE.carry[2] > LIFE.carry[0]);
  });

  it("walks the Done moment in order, card to count to summary to bar, then folds the card and lets go", () => {
    assert.ok(LIFE.complete < LIFE.count && LIFE.count < LIFE.sum && LIFE.sum < LIFE.bar);
    assert.ok(LIFE.bar < LIFE.compact, "the bar is growing before the card folds");
    assert.ok(LIFE.compact + LIFE.fold <= LIFE.leave + LIFE.cue, "the card has folded before the board is handed over");
    assert.equal(LIFE.leave, 900);
    assert.equal(LIFE.leave + LIFE.cue, 1300);
  });

  it("lands the Done moment within twelve seconds of the film starting", () => {
    const pile = ARRIVE.land[ARRIVE.land.length - 1] + HINGE.desk + foldMs(7);
    const done = pile + beats(CARRIES.length - 1).land + 50;
    assert.ok(pile <= 6350, `the messages land by ${pile}ms`);
    assert.ok(done < 12_000, `the Done moment at ${done}ms`);
    assert.equal(PHONE_LIFE.tap, 400);
    assert.ok(done + LIFE.leave + LIFE.cue < 13_600, "the board is handed over by about 13.5s");
  });
});

describe("the hero's messages", () => {
  it("are twelve, the last the question the board answers, landing alone after a hush", () => {
    assert.equal(MESSAGES.length, 12);
    assert.equal(MESSAGES[11].text, "Can someone just make a list?");
    const land = ARRIVE.land;
    assert.equal(land.length, 12);
    for (let i = 1; i < land.length; i++) assert.ok(land[i] > land[i - 1]);
    assert.ok(land[11] - land[10] >= 350, "nothing moves for a beat before the last lands");
    assert.ok(HINGE.desk >= 700);
  });

  it("hold the straightened list, readable, before anything flies, and show the board first", () => {
    assert.ok(FOLD.show - Math.max(FOLD.fold, FOLD.extras) >= 500, "the list holds on its own, nothing of the board under it");
    assert.ok(FOLD.show < FOLD.fly, "the board is coming up before the first message leaves");
    // Eval run 4: a message is in the air for FOLD.flight and the next leaves FOLD.stagger later, so this keeps it to three.
    assert.ok(FOLD.flight < 3 * FOLD.stagger, "never more than three messages in the air");
    assert.equal(FOLD.stagger, 160);
    assert.equal(FOLD.flight, 470);
  });

  it("each share a word with the card they land on, and that card keeps their mark", () => {
    const words = (t: string) => new Set(t.toLowerCase().replace(/[’']s\b/g, "").split(/[^a-z]+/).filter((w) => w.length >= 4));
    let flown = 0;
    for (const m of MESSAGES) {
      if (!m.to) continue;
      flown++;
      const card = CARDS[m.to];
      const shared = [...words(m.text)].filter((w) => words(card.title).has(w));
      assert.ok(shared.length > 0, `"${m.text}" and "${card.title}" share a noun`);
      assert.ok(card.source, `${m.to} keeps the mark of its message`);
      assert.ok(card.source!.line.endsWith(m.text), `${m.to}'s mark quotes its message`);
      assert.equal(card.source!.look, m.look === "mail" ? "mail" : m.look === "call" ? "call" : "chat");
    }
    assert.equal(flown, 7);
    for (const [id, c] of Object.entries(CARDS)) if (c.source) assert.ok(MESSAGES.some((m) => m.to === id), `${id} has a message`);
  });

  it("say nothing the brand rules out", () => {
    for (const w of [...MESSAGES.map((m) => m.text), ...Object.values(CARDS).map((c) => c.source?.line ?? ""), ...Object.values(BOARD_COPY)]) assert.doesNotMatch(w, BANNED, w);
  });
});
