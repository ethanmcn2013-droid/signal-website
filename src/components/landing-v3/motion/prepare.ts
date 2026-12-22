/**
 * What the page gets ready once the opening is over. Hand-placed, not from the canvas port.
 *
 * The photographs below the first screen are lazy in the markup, so they never compete with the type and the
 * styles for a phone's connection. The stages away from the screen are skipped by the browser (film/stage.css).
 * When the wordmark has finished, or the visitor starts to scroll, this asks for the photographs and lays the
 * skipped stages out, one per idle moment, so neither is left to the frame that first shows them.
 */
const PHOTOS = "#venues img[loading=lazy], #timeline img[loading=lazy]";
const STAGES = ".fs.has-ar .fs-scene, #venues .gi-sc, #timeline .tg-screen";
/** The drawing and the board's entrance are over by now, even on a slow machine. */
const OPENING_MS = 6500;

export function loadPhotos(within: ParentNode) {
  for (const img of within.querySelectorAll<HTMLImageElement>("img[loading=lazy]")) img.loading = "eager";
}

export function prepareWhenIdle(root: HTMLElement): () => void {
  const idle = typeof requestIdleCallback === "function"
    ? (fn: () => void) => requestIdleCallback(fn, { timeout: 2000 })
    : (fn: () => void) => window.setTimeout(fn, 120);
  let stopped = false;
  let started = false;
  const start = () => {
    if (started || stopped) return;
    started = true;
    window.clearTimeout(timer);
    window.removeEventListener("scroll", start);
    const jobs: Array<() => void> = [
      () => root.querySelectorAll<HTMLImageElement>(PHOTOS).forEach((img) => (img.loading = "eager")),
      ...Array.from(root.querySelectorAll<HTMLElement>(STAGES), (stage) => () => {
        // Style and layout only: read once while it is shown, and hand it back before anything is painted.
        stage.style.contentVisibility = "visible";
        void stage.offsetHeight;
        void (stage.firstElementChild as HTMLElement | null)?.offsetHeight;
        stage.style.contentVisibility = "";
      }),
    ];
    const next = () => {
      const job = jobs.shift();
      if (!job || stopped) return;
      job();
      idle(next);
    };
    idle(next);
  };
  const timer = window.setTimeout(start, OPENING_MS);
  window.addEventListener("scroll", start, { passive: true });
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.removeEventListener("scroll", start);
  };
}
