/**
 * `?slow=N`, written where it scales everything. Hand-placed, not from the canvas port. Keep this file when
 * re-porting.
 *
 * motion.css computes every duration token on the .ss root (`--m-move: calc(560ms * var(--m-slow))`). A
 * custom property is resolved where it is declared, so a `--m-slow` set on a scene below .ss reached the
 * delays (which multiply `--m-slow` where they are used) but not the durations, which had already been
 * resolved at 1: a card rose later, but no slower, and captures misreported the timing. setSlow writes
 * `--m-slow` on the .ss root, so the tokens are resolved with it and every duration and delay scales.
 */

type Styled = { style: { setProperty(name: string, value: string): void } };
/** The smallest part of an element we need, so it is tested without a DOM. An HTMLElement is one. */
export type SlowHost = Styled & { closest(selector: string): unknown };

/** The element `--m-slow` belongs on: the page's .ss root, or the element itself where there is none. */
export function slowRoot(el: SlowHost): Styled {
  return (el.closest(".ss") as Styled | null) ?? el;
}

/**
 * Set `?slow=N` for the whole page from any element inside it. N is 1 to 20 (motion/clock.ts, readSwitches).
 * motion.css already says 1. Writing it again changes nothing on screen, but every element inherits it, so the
 * browser restyled the whole page as the first film got ready.
 */
export function setSlow(el: SlowHost, slow: number) {
  if (slow !== 1) slowRoot(el).style.setProperty("--m-slow", String(slow));
}
