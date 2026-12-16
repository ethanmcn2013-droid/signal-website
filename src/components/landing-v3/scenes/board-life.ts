/**
 * The sample board's working moment (founder, December 2026: "it looks a bit stale… add some motion, so it feels
 * alive", then "more movement in the board", then, with the app's new board, "it should look like someone is using
 * it"). Hand-placed, not from the canvas port: keep this file, board-life.css, board-data.ts and sample-board.tsx
 * when re-porting.
 *
 * Once the board is at rest and well in view, someone works through Mara & Finn's board, one card at a time, left
 * to right, with a pointer you can follow: the welcome sign is picked up from To do and set down at the top of In
 * progress; the run-sheet goes from In progress to To check; and the seating plan, checked, is carried across
 * Waiting into Done. Each is lifted as the app lifts a card, the column it is carried to lights and opens a place for
 * it, the cards below make room, and it lands with the app's soft wash. Counts change as cards leave and land.
 * The last one is the moment: its circle fills and ticks, a small ring and a soft glow go out from it, the Done
 * count, the progress bar and its percentage move on, and the card folds into Done's list. Then the pointer goes
 * and the board is the reader's.
 *
 * Every card lands where the card before it left room, at the top of its column, so no column is ever over full.
 * It plays once, never on scroll, and stops for good the moment the reader presses or focuses anything on the
 * board. The server sends the board as it is after the moment (board-data.ts, FINAL): reduced motion, ?rest, a page
 * loaded away from the hero and the keyboard show that board, still. Where the board scrolls sideways (a phone),
 * the moves would be out of sight: there, a card in view is ticked done in place, with the same moment.
 */

/**
 * When each beat starts, in ms after the board is at rest (the messages have landed); ?slow stretches them. The
 * whole moment is one beat of the board's film (board-film.tsx), so the kit's player pauses, yields and resumes it.
 */
export const LIFE = {
  /** The pointer fades in where the last message landed: one hand from the messages into the board. */
  pointer: 300,
  /** Each move starts: the pointer sets off for the card. The middle move is the quick one (blind review). */
  moves: [600, 2300, 3700],
  /** The pointer's trip to the card it takes, per move. */
  reach: [520, 380, 520],
  /** Pressed and lifted, before it travels. */
  press: 220,
  /** How long each card is in the air: the last crosses two columns, so it takes longer. */
  carry: [820, 620, 1150],
  /** Where in the flight its new column lights and opens its place (the pointer is over that column). */
  slot: 0.45,
  /** Set down: the card settles into its place (1.02, 0.995, 1) and the pointer lets go. */
  settle: 260,
  /**
   * The Done moment, from the instant the last card lands, in order, so the eye can walk from the card to the
   * numbers: the circle fills and ticks; Done's count steps up; the summary's "of" count; then the progress bar
   * grows and its percentage moves on. Each number lands with a 1.06 pulse over `pulse`.
   */
  complete: 0,
  count: 140,
  sum: 380,
  bar: 600,
  pulse: 300,
  /** How long the progress bar and its percentage take to move on. */
  meter: 760,
  /** After the last lands: it folds into Done's list (height and opacity together over `fold`). */
  compact: 900,
  fold: 360,
  /** After the last lands: the pointer leaves. */
  leave: 900,
  /** After the pointer leaves: the board is the reader's (the caption changes and the first card's circle asks). */
  cue: 400,
} as const;

/**
 * A phone: the board scrolls sideways, so the moves would be out of sight. There a card in view is ticked in place:
 * a tap ripple on it first, the tick, the card held, then the toast and Done's pill counting up.
 */
/* Round 3, PR 5: the tap 500ms sooner (from 900), so a phone's one card is finished by about 4s into the film. */
export const PHONE_LIFE = { tap: 400, ripple: 300, hold: 700, toast: 2600 } as const;

/** Where a move's beats fall, from its start. */
export function beats(i: number) {
  const start = LIFE.moves[i];
  const press = start + LIFE.reach[i];
  const fly = press + LIFE.press;
  const land = fly + LIFE.carry[i];
  return { start, press, fly, slot: fly + LIFE.carry[i] * LIFE.slot, land, free: land + LIFE.settle };
}

export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
export const EASE_IO = "cubic-bezier(0.77, 0, 0.175, 1)";
/** The app's curve (--v3-ease). */
export const EASE_APP = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** A box in the window's own pixels: the window may be scaled as a whole (board-life.css). */
export function boxIn(el: Element, host: HTMLElement) {
  const k = host.getBoundingClientRect().width / host.offsetWidth || 1;
  const h = host.getBoundingClientRect();
  const a = el.getBoundingClientRect();
  return { x: (a.left - h.left) / k, y: (a.top - h.top) / k, w: a.width / k, h: a.height / k };
}

/**
 * A copy of `card`, above the board, where the card is, in the window's pixels: what the pointer carries. The
 * caller flies it and removes it.
 */
export function ghostOf(card: HTMLElement, host: HTMLElement) {
  const b = boxIn(card, host);
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.classList.add("bl-ghost");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  for (const el of Array.from(ghost.querySelectorAll("[tabindex], button"))) el.setAttribute("tabindex", "-1");
  Object.assign(ghost.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px` });
  host.appendChild(ghost);
  return { ghost, box: b };
}

/** Resolves when an animation ends, finished or cancelled. */
export const settled = (a: Animation | null | undefined) => (a ? a.finished.then(() => undefined, () => undefined) : Promise.resolve());
