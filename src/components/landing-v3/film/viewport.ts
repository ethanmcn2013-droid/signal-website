import type { Film } from "./film";
import { visibleShare } from "./registry";

// One scroll clock for the whole page. Read every visible stage before the
// registry can change playback (and therefore layout) on any of them.
const stages = new Map<HTMLElement, Film>();
const visible = new Set<HTMLElement>();
const decoded = new WeakSet<HTMLImageElement>();
// Decode just the next film's photograph, even when its hidden layer has
// not reached the browser's lazy loading threshold. Never block playback.
export function prepareNext(stage: HTMLElement) {
  if (!window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)").matches) return;
  const next = stage.closest("section")?.id;
  const selector = next === "tools" ? "#venues .gi-lock-wall" : next === "venues" ? "#timeline [data-full-photo]" : null;
  if (!selector) return;
  const photo = document.querySelector<HTMLImageElement>(selector);
  if (!photo || decoded.has(photo)) return;
  decoded.add(photo);
  photo.loading = "eager";
  void photo.decode?.().catch(() => decoded.delete(photo));
}
let frame = 0;
let observer: IntersectionObserver | undefined;
function measure() {
  frame = 0;
  const height = window.innerHeight;
  const shares = Array.from(visible, el => [el, visibleShare(el.getBoundingClientRect(), height)] as const);
  for (const [el, share] of shares) stages.get(el)?.view(share);
}
function ask() {
  if (!frame) frame = requestAnimationFrame(measure);
}
function scroll() {
  for (const el of visible) stages.get(el)?.scrolled();
  ask();
}

export function followStage(el: HTMLElement, film: Film) {
  if (!stages.size) {
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", ask);
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const stage = entry.target as HTMLElement;
          const player = stages.get(stage);
          if (!player) continue;
          if (entry.isIntersecting) {
            if (!visible.has(stage)) player.scrolled();
            visible.add(stage);
          } else {
            visible.delete(stage);
            player.view(0);
          }
        }
        ask();
      }, { threshold: [0, 0.3, 0.6, 1] });
    }
  }
  stages.set(el, film);
  visible.add(el);
  observer?.observe(el);
  ask();
  return () => {
    observer?.unobserve(el);
    visible.delete(el);
    stages.delete(el);
    if (!stages.size) {
      observer?.disconnect();
      observer = undefined;
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}
