/**
 * The landing page's film kit. Hand-placed, not from the canvas port. Keep this folder when re-porting.
 * Plan and rules: landing-review/build/00-shared-kit.md. Every file's header says how to use it.
 *
 *   film.ts              the state machine (no React): createFilm, FILM rule values, CURVE, chapterProgress
 *   use-film.ts          useFilm: the film bound to the page (view, scroll, tab, pointer, focus, storage)
 *   stage.tsx            FilmStage: the frame (width rule, tap to pause, quiet zone) with the bar under it
 *   canvas.tsx           FilmCanvas, canvasK, boxIn: a scene drawn at a fixed size and scaled whole to its stage
 *   film-bar.tsx         FilmBar: pause/play/replay, caption hand-over, chapter rail, hidden caption list
 *   pointer.tsx          FilmPointer, usePointer, createPointer: the drawn pointer (paths in pointer-path.ts)
 *   registry.ts          pageRegistry (one film plays at a time), quietZones, visibleShare
 *   use-quiet-sticky.ts  useQuietSticky, QuietSticky: the phone's sticky waitlist bar keeps clear
 *   slow.ts              setSlow: ?slow=N written on the .ss root, so durations and delays both scale
 */
export * from "./film";
export * from "./use-film";
export * from "./stage";
export * from "./canvas";
export * from "./film-bar";
export * from "./pointer";
export * from "./pointer-path";
export * from "./registry";
export * from "./use-quiet-sticky";
export * from "./slow";
