/**
 * The browser bar colour on the public home page, and the document behind
 * it: the page's floor, in each theme. The home page is landing v3
 * (components/landing-v3), whose root is `.ss` and whose floor is `--bg` in
 * landing-v3.css (by day, the white set in landing-weddings.css). These repeat it because the address bar and the document
 * sit outside the page root and cannot read its variables. Measured on the
 * rendered page in both themes, 2026-11-30.
 */
export const HOME_THEME_COLOR = {
  dark: "rgb(11, 11, 14)", // ds-allow: the dark floor, --bg on .ss.dark
  light: "rgb(255, 255, 255)", // ds-allow: the light floor, --bg on .ss (white, December 2026)
} as const;

export type HomeTheme = keyof typeof HOME_THEME_COLOR;

/** Where the visitor's own choice of theme is kept, on their device, for this page only. */
export const THEME_KEY = "signal-home-theme";

/**
 * How close a capture's frame comes to the screen before its picture is let
 * into the frame and fetched. One number for the inline boot script and the
 * runtime.
 */
export const NEAR_MARGIN = "1200px 0px";
