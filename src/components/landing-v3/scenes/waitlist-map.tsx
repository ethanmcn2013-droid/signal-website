"use client";
/**
 * Opening March 1, 2027: the waitlist's map, and the section's motion. Hand-placed, not from the canvas
 * port. Keep this file, and its element in the #waitlist grid, when re-porting.
 *
 * Plan: landing-review/build/08-waitlist.md. The form is the page's (landing-v3.tsx); this is the map,
 * the form column's entrance, and the confirmation's wave. The map is the reward, not a rival to the ask:
 *
 *   At rest       Limerick and the island of Ireland lit, Britain in outline. The visitor's own area
 *                 (area.ts), if they found it, is lit in indigo with a ring, wherever it is.
 *   Arriving      The form column rises in (heading, line, field, question, button: 0, 40, 100, 160,
 *                 220ms). Once the map is 60% in view and scrolling has stopped for 120ms: Limerick's ring
 *                 goes out (0), Ireland glows in from it, 14ms a square (300ms), and the Join button's
 *                 border brightens once (1200ms). The last thing to move is the ask.
 *   Joining       The confirmation is Britain's wave: from 300ms Britain glows in over about 700ms, rippling
 *                 out from the visitor's own square where one is known (from Limerick otherwise); their
 *                 square rings once more as the wave leaves it.
 *
 * Reduced motion and ?rest: the rest picture, and on joining Britain simply lit. On a phone the map is a
 * short strip after the form, already lit, so there is never a tail of outlines after the ask.
 */
import { whenNear } from "../motion/when-near";
import { useEffect, useRef } from "react";
import { readMotion } from "../motion/scene";
import { setSlow } from "../film/slow";
import { areaOf } from "./area";
import { useArea } from "./find-your-square";
import { REACH_TILES, stage } from "./reach-tiles";
import { FIRST_BRITAIN, mapHandle, TileMap } from "./tile-map";
import "./waitlist.css";

export const WL_BEAT = { ring: 0, ireland: 300, step: 14, cue: 1200, britainFrom: 300, britainSpan: 700 } as const;
const N_BRITAIN = REACH_TILES.filter((t) => stage(t) === 2).length;
const PHONE = "(max-width: 760px)";

function labelFor(joined: boolean, area: string | null) {
  const lit = joined
    ? "Limerick, the rest of Ireland and the United Kingdom are all lit."
    : "Limerick and the rest of Ireland are lit; the United Kingdom is not lit yet.";
  return `Map of Ireland and the United Kingdom, one square for each county or postcode area. ${lit}${area ? ` Your area, ${area}, is in colour.` : ""}`;
}

export function WaitlistMap({ joined, open = false }: { joined: boolean; open?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const area = useArea();
  const handle = useRef<ReturnType<typeof mapHandle> | null>(null);
  const motion = useRef({ ok: false, slow: 1 });
  const wasJoined = useRef(joined);

  // ---------- arriving ----------
  useEffect(() => {
    const target = ref.current?.closest('#waitlist') ?? null;
    if (!target) return;
    return whenNear(target, function setup() {
      const side = ref.current;
      const sec = side?.closest<HTMLElement>("#waitlist");
      const mapEl = side?.querySelector<HTMLElement>(".rc-tiles");
      const form = sec?.querySelector<HTMLElement>(".cl-form");
      if (!side || !sec || !mapEl || !form) return;
      const m = readMotion();
      setSlow(sec, m.slow);
      const map = mapHandle(mapEl);
      handle.current = map;
      motion.current = { ok: !m.rest && !m.reduced, slow: m.slow };
      map.lit(wasJoined.current ? 2 : 1);
      const r = sec.getBoundingClientRect();
      const onScreen = r.top < window.innerHeight && r.bottom > 0;
      if (!motion.current.ok || onScreen) return;

      const timers: number[] = [];
      const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * m.slow));
      const phone = window.matchMedia(PHONE).matches;

      // The form column: primed while out of view, landed as the section arrives (motion.css [data-m]).
      form.classList.add("m-still", "m-entering");
      void form.offsetWidth;
      form.classList.remove("m-still");
      const formIo = new IntersectionObserver(
        (es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          formIo.disconnect();
          form.classList.add("m-landing");
          void form.offsetWidth;
          form.classList.remove("m-entering");
          at(900, () => form.classList.remove("m-landing"));
        },
        { rootMargin: "0px 0px -20% 0px" },
      );
      formIo.observe(form);
      // The keyboard never waits for an entrance.
      const onFocus = () => {
        formIo.disconnect();
        form.classList.remove("m-entering", "m-landing");
      };
      form.addEventListener("focusin", onFocus);

      // The map: on a phone it is already lit; elsewhere Limerick waits alone until the map is well in view.
      let still = 0;
      let waiting = !phone && !wasJoined.current;
      const ready = () => {
        const b = mapEl.getBoundingClientRect();
        const vis = Math.max(0, Math.min(b.bottom, window.innerHeight) - Math.max(b.top, 0));
        return b.height > 0 && vis / b.height >= 0.6;
      };
      const go = () => {
        waiting = false;
        if (wasJoined.current) return;
        at(WL_BEAT.ring, map.pulse);
        at(WL_BEAT.ireland, () => {
          map.wave((o, st) => (st === 1 ? (o - 1) * WL_BEAT.step : null));
          map.play(1);
          map.lit(1);
        });
        at(WL_BEAT.cue, () => sec.querySelector(".wl-submit")?.classList.add("wl-cue"));
        at(WL_BEAT.ireland + 32 * WL_BEAT.step + 600, () => map.calm());
        at(WL_BEAT.cue + 700, () => sec.querySelector(".wl-submit")?.classList.remove("wl-cue"));
      };
      const onScroll = () => {
        if (!waiting) return;
        window.clearTimeout(still);
        still = window.setTimeout(() => waiting && ready() && go(), 120 * m.slow);
      };
      if (waiting) {
        mapEl.classList.add("m-still");
        map.lit(0);
        void mapEl.offsetWidth;
        mapEl.classList.remove("m-still");
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
      return () => {
        timers.forEach((t) => window.clearTimeout(t));
        window.clearTimeout(still);
        window.removeEventListener("scroll", onScroll);
        formIo.disconnect();
        form.removeEventListener("focusin", onFocus);
        form.classList.remove("m-entering", "m-landing");
        map.calm();
        map.lit(wasJoined.current ? 2 : 1);
      };
    });
  }, []);

  // ---------- joining: Britain's wave ----------
  useEffect(() => {
    if (joined === wasJoined.current) return;
    wasJoined.current = joined;
    const map = handle.current;
    if (!map) return;
    if (!joined) {
      map.calm();
      map.lit(1);
      return;
    }
    const b = map.el.getBoundingClientRect();
    const seen = b.bottom > 0 && b.top < window.innerHeight;
    if (!motion.current.ok || !seen) {
      map.calm();
      map.lit(2);
      return;
    }
    const pick = areaOf(area);
    // From the visitor's square, by distance, where it is known; from Limerick, in ripple order, otherwise.
    const at = new Map(REACH_TILES.map((t) => [t.name, t]));
    const from = pick?.tile;
    const far = from ? Math.max(...REACH_TILES.filter((t) => stage(t) === 2).map((t) => Math.hypot(t.x - from.x, t.y - from.y))) || 1 : 1;
    const delay = (o: number, name: string) => {
      const t = at.get(name);
      if (from && t) return WL_BEAT.britainFrom + WL_BEAT.britainSpan * (Math.hypot(t.x - from.x, t.y - from.y) / far);
      return WL_BEAT.britainFrom + WL_BEAT.britainSpan * ((o - FIRST_BRITAIN) / Math.max(1, N_BRITAIN - 1));
    };
    map.wave((o, st, name) => (st === 2 ? delay(o, name) : pick && name === pick.name ? WL_BEAT.britainFrom : null));
    map.play(2);
    map.lit(2);
    const t = window.setTimeout(() => map.calm(), (WL_BEAT.britainFrom + WL_BEAT.britainSpan + 700) * motion.current.slow);
    return () => window.clearTimeout(t);
    // the area is read when the wave starts; a later choice needs no new wave
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined]);

  return (
    <div ref={ref} className="wl-side dk g-ink">
      <TileMap className="wl-map rc-soft" label={labelFor(joined, area)} lit={joined ? 2 : 1} pick={area} homeTag="Limerick" />
      {/* Once the page is open there is nothing to join (launch-cta.tsx). */}
      {open ? null : (
        <p className="wl-wait" data-on={joined ? undefined : ""} aria-hidden={joined ? "true" : undefined}>
          Join and the map lights across to the United Kingdom.
        </p>
      )}
      <p className="wl-cap">Made in Limerick. Opening across Ireland first, then the United Kingdom.</p>
    </div>
  );
}
