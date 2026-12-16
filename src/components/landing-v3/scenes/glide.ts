/**
 * A short scroll to a point, over a set time, on --m-ease's curve. Hand-placed, not from the canvas port.
 * The browser's own smooth scroll has no duration; the venue map's choice on a phone wants 360ms.
 */
import { ease } from "../motion/clock";

let raf = 0;
export function glideTo(y: number, ms: number, instant = false) {
  cancelAnimationFrame(raf);
  const from = window.scrollY;
  const to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
  if (instant || ms <= 0 || Math.abs(to - from) < 2) {
    window.scrollTo({ top: to, behavior: "instant" });
    return;
  }
  const t0 = performance.now();
  const step = (t: number) => {
    const p = Math.min(1, (t - t0) / ms);
    window.scrollTo({ top: from + (to - from) * ease(p), behavior: "instant" });
    if (p < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
