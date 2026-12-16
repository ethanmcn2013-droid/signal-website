"use client";
/**
 * The phone's sticky "Join the waitlist" bar keeps clear of what the visitor is reading. Hand-placed, not
 * from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/00-shared-kit.md, section 6, fix 2. While any quiet zone is at least 40% in
 * view (registry.ts visibleShare: of itself, or of the screen where it is taller), the bar is quiet: it
 * fades out over 140ms (quiet-sticky.css, .sticky-cta.is-quiet) and leaves the tab order; it comes back
 * when none is. Quiet zones are every film stage (stage.tsx registers itself), anything a section adds
 * with `quietZones.add(el)`, and whatever `selector` matches (the page passes the pricing cards and the
 * waitlist form).
 *
 *   const quiet = useQuietSticky("#pricing .plan, #waitlist .wl-form");
 *   <QuietSticky selector="..." onChange={(q) => ...} />   // for the page's class component (landing-v3.tsx)
 *
 * Any section that still sits behind the bar gets padding-bottom: 96px on phones.
 */
import { useEffect, useState } from "react";
import { quietZones, visibleShare } from "./registry";
import "./quiet-sticky.css";

/** In-view share at which a zone quiets the bar. */
export const QUIET_SHARE = 0.4;

export function useQuietSticky(selector = ""): boolean {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const vh = window.innerHeight;
      const els: Element[] = quietZones.list();
      if (selector) els.push(...Array.from(document.querySelectorAll(selector)));
      setQuiet(els.some((el) => visibleShare(el.getBoundingClientRect(), vh) >= QUIET_SHARE));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    const unsub = quietZones.subscribe(ask);
    ask();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      unsub();
    };
  }, [selector]);
  return quiet;
}

/** The hook as an element, for a class component: calls onChange whenever the bar should go quiet or come back. */
export function QuietSticky({ selector, onChange }: { selector?: string; onChange: (quiet: boolean) => void }) {
  const quiet = useQuietSticky(selector);
  useEffect(() => {
    onChange(quiet);
  }, [quiet, onChange]);
  return null;
}
