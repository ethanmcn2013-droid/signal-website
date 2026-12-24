/**
 * The first screen first. Hand-placed, not from the canvas port. Keep this file, and its script in landing-page.tsx,
 * when re-porting.
 *
 * A phone used to style and lay out the whole page before it could show the top of it. This script runs as the page is
 * parsed: it lets the browser pass over the sections under the hero, and once the page has arrived it takes them back
 * one at a time, nearest first, each in an idle moment. The squares of the two maps, some 280 each, wait until the
 * opening is over or the visitor starts to scroll. If someone gets anywhere first, the browser draws what they can see,
 * as it always would. Nothing of this is left on the page afterwards.
 *
 * It stands aside where the browser is about to put the page somewhere itself (a link to a section, a reload, the back
 * button), and lets go of everything at once when a link on the page is pressed, so a jump always measures real heights.
 */

/** What is under the hero, in order, and about how tall each is inside its padding: up to 1080px wide, and wider. They
 *  hold the page's length, so the scrollbar is right from the start. */
const BELOW = [
  ["#tools", 810, 1000],
  ["#venues", 1380, 1440],
  ["#timeline", 1390, 1390],
  ["#reach", 1110, 790],
  ["#pricing", 1230, 670],
  ["#waitlist", 1010, 620],
  [".foot4", 590, 320],
] as const;

/** Each has a size of its own. The margin leaves its city tag and rings free to reach outside it. */
const MAPS = ["#reach .rc-tiles", "#waitlist .rc-tiles"] as const;
/** As motion/prepare.ts: the drawing and the board's entrance are over by now, even on a slow machine. */
const OPENING_MS = 6500;

/** One rule a part, first to last, so taking the first one away gives the next part back. The wide heights come last. */
const RULES =
  BELOW.map(([part, narrow]) => `.ss ${part}{content-visibility:auto;contain-intrinsic-height:auto ${narrow}px}`).join("") +
  MAPS.map((part) => `.ss ${part}{content-visibility:auto;overflow-clip-margin:240px}`).join("") +
  `@media (min-width:1081px){${BELOW.map(([part, , wide]) => `.ss ${part}{contain-intrinsic-height:auto ${wide}px}`).join("")}}`;

export const FIRST_SCREEN_BOOT = `(function(){try{
var at=performance.getEntriesByType("navigation")[0],idle=window.requestIdleCallback;
if(!idle||!CSS.supports("content-visibility","auto")||at.type!=="navigate"||at.name.indexOf("#")>-1)return;
var parts=${JSON.stringify([...BELOW.map(([part]) => part), ...MAPS])},s=document.createElement("style");
s.textContent="${RULES}";document.head.appendChild(s);
function soon(){idle(next,{timeout:1000})}
function opened(){var t=setTimeout(go,Math.max(0,${OPENING_MS}-performance.now()));function go(){clearTimeout(t);removeEventListener("scroll",go);soon()}addEventListener("scroll",go,{passive:true})}
function next(){var part=parts.shift(),el=part&&s.sheet&&document.querySelector(".ss "+part);if(!el)return s.remove();s.sheet.deleteRule(0);void el.offsetHeight;if(parts.length===${MAPS.length})opened();else soon()}
document.addEventListener("DOMContentLoaded",soon);
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest('a[href^="#"]'))s.remove()},true);
}catch(e){}})();`;
