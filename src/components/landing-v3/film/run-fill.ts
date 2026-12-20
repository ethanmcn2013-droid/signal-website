/** Progress is linear within a beat. Restart from the film clock on any
 * pause, resume or chapter change. The final value holds during long beats. */
export function runFill(bar: HTMLElement, from: number, to: number, ms: number) {
  const transform = (p: number) => "scaleX(" + p + ")";
  bar.style.transform = transform(from);
  if (ms <= 0 || from === to) return;
  const fill = bar.animate([{ transform: transform(from) }, { transform: transform(to) }], {
    duration: ms, easing: "linear", fill: "forwards",
  });
  // An expensive first paint can delay the browser's default start. Use
  // the same time origin as the film so the next beat never has to catch up.
  fill.startTime = performance.now();
  return fill;
}
