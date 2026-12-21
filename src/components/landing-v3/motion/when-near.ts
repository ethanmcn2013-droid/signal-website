/** The HTML and keyboard targets stay in place. Only the expensive measurements wait.
 * Start once, one viewport ahead, or immediately on direct interaction. */
type Setup = () => void | (() => void);

function onceNear(el: Element, setup: Setup, watch: (start: () => void) => () => void) {
  let cleanup: ReturnType<Setup>;
  let waiting = true;
  function cancel() {
    waiting = false;
    stop();
    el.removeEventListener("focusin", start, true);
    el.removeEventListener("pointerdown", start, true);
  }
  function start() {
    if (!waiting) return;
    cancel();
    cleanup = setup();
  }
  const stop = watch(start);
  el.addEventListener("focusin", start, true);
  el.addEventListener("pointerdown", start, true);
  return () => { cancel(); cleanup?.(); };
}

export function whenNear(el: Element, setup: Setup) {
  if (typeof IntersectionObserver === "undefined" || el.contains(document.activeElement)) return setup();
  return onceNear(el, setup, start => {
    const io = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) start();
    }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  });
}

/** The board is already near on desktop. Give the pen the opening, unless the
 * visitor moves on. The actual CSS clock handles slow playback and late hydration. */
export function afterDraw(el: Element, setup: Setup) {
  const hero = el.closest(".hero");
  // Desktop hydration already holds the pen for initial layout. Fit and bind
  // the board in that window instead of forcing layout as the ring closes.
  // Late arrivals keep the existing trace guard and input escape routes.
  if (hero?.querySelector("#hw[data-prep]") && window.matchMedia("(min-width: 1081px) and (min-height: 661px)").matches) return setup();
  const ring = hero?.querySelector("#hw:not([data-hw]) .hw-ring");
  if (!ring || window.scrollY > 0 || el.contains(document.activeElement)) return setup();
  const trace = ring.getAnimations?.().find(a => "animationName" in a && a.animationName === "hw-trace");
  if (!trace) return setup();
  return onceNear(el, setup, start => {
    window.addEventListener("scroll", start, { passive: true });
    trace.finished.then(start, start);
    return () => window.removeEventListener("scroll", start);
  });
}
