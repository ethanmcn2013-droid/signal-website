/**
 * The sample board under the hero: Mara & Finn's wedding at The Orchard (sample-wedding.ts), drawn as the app's board (the board
 * header tidy, round two, December 2026: the top bar's crumbs and progress, the summary line, the view tabs and
 * five equal columns with Done as a full column of its latest work). Hand-placed, not from the canvas port. Keep
 * this file, sample-board.tsx, board-life.ts and their CSS when re-porting.
 *
 * Invented couples, people and venues only: the repo is public. No React and no styles here, so the unit
 * tests can read it.
 */

import { COUPLE_FIRST, VENUE } from "../sample-wedding";

const [BRIDE, GROOM] = COUPLE_FIRST;

export type LaneKey = "todo" | "doing" | "check" | "wait" | "done";
export type OpenLane = Exclude<LaneKey, "done">;

/** The app's columns, in the app's order, with the line under each name. */
export const LANES: readonly { key: LaneKey; name: string; note: string }[] = [
  { key: "todo", name: "To do", note: "Agreed and ready to start" },
  { key: "doing", name: "In progress", note: "In motion right now" },
  { key: "check", name: "To check", note: "Ready for someone to check" },
  { key: "wait", name: "Waiting", note: "Held by a reply or a delivery" },
  { key: "done", name: "Done", note: "Finished work" },
];

export type Tone = "plum" | "blue" | "amber" | "green" | "teal" | "rose";
export type Card = {
  title: string;
  /** The date chip: a late date, today, or a plain day. None is "with no date". */
  due?: { label: string; kind: "late" | "today" | "day" };
  priority?: "high" | "normal";
  /** The label pill, with its dot's tone (the app's label tones). */
  label?: { name: string; tone: "accent" | "success" | "warning" | "neutral" };
  comments?: number;
  /** Who has it: initials and a face tone. */
  faces: readonly (readonly [string, Tone])[];
  /** A Waiting card says what it is held by. */
  waitingOn?: string;
  /**
   * The message it came from (hero-data.ts MESSAGES, the one that lands on it): a small mark beside its label, a
   * chat bubble, an envelope or a phone, and the message itself, one line, on hover or focus.
   */
  source?: { look: "chat" | "mail" | "call"; line: string };
};

/**
 * The open cards. c4 to c9 and c12 are where the hero's messages land (hero-data.ts): keep their ids with their
 * titles, and each one's source with its message (board-life.test.ts checks both). c10 and c11 fill To check and
 * Waiting, so no column stands more than a quarter empty at rest.
 */
export const CARDS: Readonly<Record<string, Card>> = {
  c0: { title: "Confirm marquee sides with the hire company", due: { label: "Wed", kind: "day" }, priority: "normal", label: { name: "Venue", tone: "success" }, comments: 1, faces: [["OB", "plum"]] },
  c1: { title: "Send final guest numbers to the kitchen", due: { label: "Fri", kind: "day" }, priority: "high", label: { name: "Catering", tone: "warning" }, comments: 2, faces: [["AW", "teal"]] },
  c2: { title: "Reprint the faded welcome sign", due: { label: "3 days late", kind: "late" }, priority: "high", label: { name: "Venue", tone: "success" }, faces: [["NK", "amber"]] },
  c3: { title: "Hire extra glassware for the drinks reception", due: { label: "1 day late", kind: "late" }, label: { name: "Bar", tone: "neutral" }, faces: [["DQ", "green"]] },
  c4: { title: "Order tonic and the good olives", due: { label: "2 days late", kind: "late" }, label: { name: "Bar", tone: "neutral" }, faces: [["DQ", "green"]], source: { look: "chat", line: "Dara: We are nearly out of tonic" } },
  c5: { title: `Menu tasting at ${VENUE}`, due: { label: "Today", kind: "today" }, priority: "high", label: { name: "Catering", tone: "warning" }, comments: 4, faces: [["AW", "teal"]], source: { look: "chat", line: "Text: What time is the menu tasting?" } },
  c6: { title: "Build the Saturday run-sheet", due: { label: "Tue", kind: "day" }, priority: "normal", label: { name: "Ceremony", tone: "accent" }, comments: 2, faces: [["AW", "teal"]], source: { look: "chat", line: "You: Has anyone started Saturday’s run-sheet?" } },
  c7: { title: "Approve the seating plan", due: { label: "Tomorrow", kind: "day" }, priority: "high", label: { name: "Ceremony", tone: "accent" }, comments: 3, faces: [["AW", "teal"]], source: { look: "mail", line: `${BRIDE}: Re: Re: Re: Final final seating plan` } },
  c8: { title: "Chase the florist deposit", due: { label: "Mon", kind: "day" }, label: { name: "Suppliers", tone: "neutral" }, faces: [["AW", "teal"]], waitingOn: "Fern and Furrow", source: { look: "chat", line: "Aoife: Did anyone pay the florist?" } },
  c9: { title: "Confirm the band’s arrival time", due: { label: "Tue", kind: "day" }, label: { name: "Suppliers", tone: "neutral" }, comments: 1, faces: [["NK", "amber"]], waitingOn: "The Lindens", source: { look: "chat", line: "You: Who’s ringing the band about Saturday?" } },
  c10: { title: "Proof the printed order of service", due: { label: "Thu", kind: "day" }, label: { name: "Ceremony", tone: "accent" }, comments: 1, faces: [["NK", "amber"]] },
  c11: { title: "Collect the cake stand", due: { label: "Fri", kind: "day" }, label: { name: "Catering", tone: "warning" }, faces: [["OB", "plum"]], waitingOn: "Crumb and Co" },
  c12: { title: "Lay out the long table for twenty", label: { name: "Venue", tone: "success" }, faces: [["NK", "amber"]], source: { look: "chat", line: "Niamh: Is the long table for twenty or twenty-two?" } },
};

/** Finished work, latest first. `week` marks what was done this week. */
export const DONE_CARDS: Readonly<Record<string, { title: string; week?: boolean }>> = {
  d0: { title: `Walk the gardens with ${BRIDE} and ${GROOM}`, week: true },
  d1: { title: "Pay the band deposit", week: true },
  d2: { title: "Send the drinks menu to the couple" },
  d3: { title: "Book the ceremony room" },
  d4: { title: "Agree the wedding date" },
  d5: { title: "Send the welcome pack" },
  d6: { title: "Hold the guest rooms" },
  d7: { title: "Share the supplier list" },
  d8: { title: "Sign the booking form" },
};

/** How many done rows the Done column shows before "Show all". */
export const DONE_SHOWN = 9;

export type Lanes = Record<LaneKey, readonly string[]>;

/** The board when the working moment starts (and as the hero's messages find it). */
export const START: Lanes = {
  todo: ["c2", "c3", "c1", "c0"],
  doing: ["c5", "c6", "c4"],
  check: ["c7", "c12", "c10"],
  wait: ["c8", "c9", "c11"],
  done: ["d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"],
};

/**
 * The three moves of the working moment, in order, each one column or more to the right, each set down at the
 * top of its new column (index 0). The last goes into Done.
 */
export const CARRIES = [
  { id: "c2", from: "todo", to: "doing" },
  { id: "c6", from: "doing", to: "check" },
  { id: "c7", from: "check", to: "done" },
] as const satisfies readonly { id: string; from: OpenLane; to: LaneKey }[];

/** One card from where it is to the top of another column. */
export function move(lanes: Lanes, id: string, to: LaneKey, at = 0): Lanes {
  const next = {} as Record<LaneKey, string[]>;
  for (const key of Object.keys(lanes) as LaneKey[]) next[key] = lanes[key].filter((x) => x !== id);
  next[to].splice(at, 0, id);
  return next;
}

/** The board once the moment has played: what the server sends, and what reduced motion and ?rest show. */
export const FINAL: Lanes = CARRIES.reduce<Lanes>((l, c) => move(l, c.id, c.to), START);

/** The open (not done) cards on the board, in reading order. */
export const openIds = (lanes: Lanes) => (["todo", "doing", "check", "wait"] as const).flatMap((k) => lanes[k]);

/** The numbers the top bar and the summary line say. */
export function pulse(lanes: Lanes) {
  const open = openIds(lanes);
  const done = lanes.done.length;
  const total = open.length + done;
  return {
    done,
    total,
    open: open.length,
    percent: total ? Math.round((done / total) * 100) : 0,
    week: lanes.done.filter((id) => (DONE_CARDS[id] ? !!DONE_CARDS[id].week : true)).length,
    late: open.filter((id) => CARDS[id].due?.kind === "late").length,
    today: open.filter((id) => CARDS[id].due?.kind === "today").length,
    undated: open.filter((id) => !CARDS[id].due).length,
  };
}

/** A card's title, open or done. */
export const titleOf = (id: string) => (CARDS[id] ? CARDS[id].title : DONE_CARDS[id]?.title ?? "");
