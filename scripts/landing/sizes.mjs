// The landing checks' sizes and scenes (overlap-check, fit-check, legible-check). Hand-placed, not from the canvas port.
// Plan: landing-review/build/round-3/pr2-canvas.md, section 7.
export const SIZES = [
  [1920, 1080], [1680, 1050], [1536, 864], [1440, 900], [1366, 768],
  [1280, 800], [1280, 720], [1100, 800], [1024, 768], [834, 1112], [390, 844],
];
export const SCENES = ["sample", "tools", "venues", "timeline", "reach", "pricing", "waitlist"];
/** Scenes with no film: sampled three times over five seconds. */
export const STILL = new Set(["pricing", "waitlist", "reach"]);
