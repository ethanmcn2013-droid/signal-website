import { isPreLaunch } from "@/lib/launch";
import LandingV3 from "./landing-v3";
import { FIRST_SCREEN_BOOT } from "./motion/first-screen";
import { HERO_BOOT } from "./scenes/hero-data";
import { HOME_THEME_COLOR } from "@/components/home/theme-color";

/**
 * The public home page, redesign v3 (Design canvas, October 2026). The page renders its own header,
 * footer and waitlist; the waitlist posts to the real joinWaitlistAction.
 *
 * Theme: the stylesheet follows the device setting before any script runs, so nothing is written to
 * the page before React hydrates it. After hydration `?theme=light|dark` can override the device.
 */

/**
 * The boot script. It runs as the page is parsed, before the app's own script has loaded, and does
 * one job: a visitor who types an address and presses Join before the page is live must not lose it.
 * Without this the browser submits the form itself, the page reloads and the field comes back empty.
 *
 * It notes what is typed in either email field, holds the submit, and marks the form as waiting so
 * the button shows it was pressed. LandingV3 reads `window.__ssBoot` when it mounts, takes the
 * address and sends the form. If the app's script never arrives, the visitor is told after ten seconds.
 */
const BOOT = `(function(){var b=window.__ssBoot={ready:false,email:"",from:""};function own(e){var t=e.target;return t&&t.closest?t.closest("form.hero-form,form.wl-form"):null}document.addEventListener("input",function(e){var t=e.target;if(!b.ready&&t&&(t.id==="hero-email"||t.id==="wl-email"))b.email=t.value},true);document.addEventListener("submit",function(e){var f=own(e);if(b.ready||!f)return;e.preventDefault();e.stopPropagation();if(b.from)return;b.from=f.className.indexOf("hero-form")>-1?"hero":"close";f.setAttribute("data-wait","");setTimeout(function(){if(b.ready)return;var m=document.getElementById(b.from==="hero"?"hero-msg":"wl-msg");if(m)m.textContent="This page has not finished loading. Reload it, or write to hello@signalstudio.ie."},10000)},true)})();`;

/**
 * The document behind the page, for the scrollbar, the overscroll area and native controls. It follows the device,
 * as the page does before any script; `?theme=` writes data-home-theme on <html> with the page's own class
 * (landing-v3.tsx). `html:root` outranks the site stylesheet's plain `html`. It leaves with the page.
 */
const DARK = `background:${HOME_THEME_COLOR.dark};color-scheme:dark`;
const LIGHT = `background:${HOME_THEME_COLOR.light};color-scheme:light`;
const HOME_CANVAS_CSS =
  `html:root{${LIGHT}}html:root body{background:transparent}` +
  `@media (prefers-color-scheme:dark){html:root{${DARK}}}` +
  `html:root[data-home-theme=light]{${LIGHT}}html:root[data-home-theme=dark]{${DARK}}`;

export function LandingPage() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOME_CANVAS_CSS }} />
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      {/* The hero's first frame: the messages' place, not the board (scenes/hero-data.ts). Keep when re-porting. */}
      <script dangerouslySetInnerHTML={{ __html: HERO_BOOT }} />
      {/* The sections under the hero wait their turn, so the first screen shows sooner (motion/first-screen.ts). Keep when re-porting. */}
      <script dangerouslySetInnerHTML={{ __html: FIRST_SCREEN_BOOT }} />
      {/* The launch switch, read once on the server: waitlist until it is open, accounts after (scenes/launch-cta.tsx). */}
      <LandingV3 open={!isPreLaunch()} />
    </>
  );
}
