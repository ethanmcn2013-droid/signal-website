"use client";
/**
 * The venues we are for: 12,452 wedding venues, and where the visitor's own venue is among them.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/06-venue-map.md. Drawn for the page (no scaled slide): the words and the
 * three counts on the left, the map on the right; on a phone one column, the map after the field.
 *
 * The sequence, about 3.6 seconds, plays once, when Limerick's own square is wholly in view with room
 * under it (18% of the screen, 120px on a phone, clear of the waitlist bar) and scrolling has stopped
 * for 120ms. Every time is multiplied by ?slow.
 *
 *      0   Limerick's square lands (0.6 to 1, 360ms). Its row's bar is already indigo and wide.
 *    120   Its ring goes out once.
 *    480   The 919 row's bar thickens, leading its wave.
 *    600   Ireland lands out from Limerick, 14ms a square; 919 counts up from 24 with it.
 *   1480   The 11,533 row's bar thickens.
 *   1600   The UK lands, over 1100ms on eased delays (1100 * (i / n) ^ 1.3); 11,533 counts up with it.
 *   2900   All three bars ease to 4px grey; at 3260 Limerick's goes back to 6px indigo and its ring
 *          goes out once more. The film ends on the 24, where the headline began.
 *
 * That last picture is the rest picture: what the server sends, what reduced motion and ?rest show,
 * and what a sequence cut short (the visitor scrolls away, or the keyboard arrives) jumps to.
 *
 * The visitor can use it: the field finds their county or postcode area (find-your-square.tsx), a
 * square names itself under the pointer and a press chooses it, and the three rows dim the map to their
 * reach (a press replays that row's wave). The chosen area is area.ts, shared with the waitlist.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { readMotion } from "../motion/scene";
import { setSlow } from "../film/slow";
import { answerOf, areaOf, captionOf, setArea } from "./area";
import { FindSquare, useArea } from "./find-your-square";
import { REACH, REACH_TILES } from "./reach-tiles";
import { FIRST_UK, MapKey, mapHandle, TileMap, type Lit } from "./tile-map";
import { countAt, ieDelay, ukDelay, VM_BEAT as BEAT } from "./venue-map-beat";
import "./venue-map.css";

/** How long a choice dims everything outside its reach. */
const DIM_MS = 1200;

const fmt = (n: number) => n.toLocaleString("en-IE");

/** Each stage's land times (ms from the sequence's start) and the venues each square adds. */
function schedule(map: ReturnType<typeof mapHandle>) {
  const ie: Array<[number, number]> = [];
  const uk: Array<[number, number]> = [];
  const v = new Map(REACH_TILES.map((t) => [t.name, t.v]));
  for (const { o, st, name } of map.tiles) {
    if (st === 1) ie.push([BEAT.ireland + ieDelay(o) + BEAT.count, v.get(name) ?? 0]);
    if (st === 2) uk.push([BEAT.uk + ukDelay(o - FIRST_UK) + BEAT.count, v.get(name) ?? 0]);
  }
  return { ie, uk };
}

const MAP_LABEL =
  "Map of wedding venues in Ireland and the UK, one square for each Irish county or UK postcode area, shaded by how many each holds. Limerick is in colour. Use the arrow keys to move between areas and Enter to choose one.";

const ROWS = [
  { label: "First", n: REACH.limerick, place: "Limerick" },
  { label: "Next", n: REACH.ireland, place: "Republic of Ireland" },
  { label: "After that", n: REACH.uk, place: "The UK" },
] as const;

export function VenueMap({ onJoin }: { onJoin?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const area = useArea();
  const picked = areaOf(area);
  const [hover, setHover] = useState<string | null>(null);
  const [rowReach, setRowReach] = useState<Lit | null>(null);
  const [pickReach, setPickReach] = useState<Lit | null>(null);
  const live = useRef<{ replay: (st: Lit) => void; again: () => void } | null>(null);

  // ---------- the sequence ----------
  useEffect(() => {
    const el = ref.current;
    const mapEl = el?.querySelector<HTMLElement>(".rc-map");
    const home = mapEl?.querySelector<HTMLElement>(".d-mt.is-home");
    if (!el || !mapEl || !home) return;
    const m = readMotion();
    setSlow(el, m.slow);
    const map = mapHandle(mapEl);
    const { ie, uk } = schedule(map);
    const rows = Array.from(el.querySelectorAll<HTMLElement>(".rc-st"));
    const nIe = rows[1]?.querySelector<HTMLElement>(".rc-n");
    const nUk = rows[2]?.querySelector<HTMLElement>(".rc-n");
    const mark = (s: string) => el.setAttribute("data-scene", s);
    const timers: number[] = [];
    let raf = 0;
    let state: "waiting" | "playing" | "rest" = "rest";
    const PLAY = ["rc-prime", "rc-playing", "rc-closing"];

    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.length = 0;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * m.slow));
    const settle = () => {
      clear();
      el.classList.add("m-still");
      el.classList.remove(...PLAY);
      rows.forEach((r) => r.classList.remove("is-lit"));
      map.calm();
      map.lit(2);
      if (nIe) nIe.textContent = fmt(REACH.ireland);
      if (nUk) nUk.textContent = fmt(REACH.uk);
      void el.offsetWidth;
      el.classList.remove("m-still");
      state = "rest";
      mark("rest");
    };
    const prime = () => {
      el.classList.add("m-still", "rc-prime");
      map.calm();
      map.lit(0);
      if (nIe) nIe.textContent = fmt(REACH.limerick);
      if (nUk) nUk.textContent = "0";
      void el.offsetWidth;
      el.classList.remove("m-still");
      state = "waiting";
      mark("waiting");
    };
    const play = () => {
      clear();
      state = "playing";
      mark("playing");
      el.classList.add("rc-playing");
      el.classList.remove("rc-prime");
      map.wave((o, st) => (st === 0 ? 0 : null));
      map.play(0);
      at(BEAT.ring, map.pulse);
      at(BEAT.bar1, () => rows[1]?.classList.add("is-lit"));
      at(BEAT.ireland, () => {
        map.wave((o, st) => (st === 1 ? ieDelay(o) : null));
        map.play(1);
        map.lit(1);
      });
      at(BEAT.bar2, () => rows[2]?.classList.add("is-lit"));
      at(BEAT.uk, () => {
        map.wave((o, st) => (st === 2 ? ukDelay(o - FIRST_UK) : st === 1 ? ieDelay(o) - (BEAT.uk - BEAT.ireland) : null));
        map.play(2);
        map.lit(2);
      });
      at(BEAT.close, () => {
        el.classList.add("rc-closing");
        rows.forEach((r) => r.classList.remove("is-lit"));
      });
      at(BEAT.home2, () => {
        el.classList.remove("rc-closing");
        map.pulse();
      });
      at(BEAT.end, settle);
      const t0 = performance.now();
      const tick = () => {
        const ms = (performance.now() - t0) / m.slow;
        if (nIe) nIe.textContent = fmt(countAt(ie, ms, REACH.limerick, REACH.ireland));
        if (nUk) nUk.textContent = fmt(countAt(uk, ms, 0, REACH.uk));
        raf = ms < BEAT.close ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    };
    /** A row pressed at rest: its wave lands again. Played even under reduced motion: the visitor asked. */
    const replay = (st: Lit) => {
      if (state !== "rest") return;
      clear();
      if (st === 0) {
        map.wave((o, s) => (s === 0 ? 0 : null));
        map.pulse();
      } else map.wave((o, s) => (s === st ? (st === 1 ? ieDelay(o) : ukDelay(o - FIRST_UK)) : null));
      map.play(st);
      at(st === 2 ? BEAT.ukSpan + 700 : 1000, () => map.calm());
    };
    /** The whole sequence again, from Limerick alone: the Play button. Plays under reduced motion too: the visitor asked. */
    const again = () => {
      if (state === "playing") return;
      prime();
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(play)));
    };
    live.current = { replay, again };

    const r = el.getBoundingClientRect();
    if (m.rest || m.reduced || (r.top < window.innerHeight && r.bottom > 0)) {
      settle();
      return () => {
        clear();
        live.current = null;
      };
    }
    prime();

    // Start when Limerick is wholly in view with room under it, and scrolling has stopped for 120ms.
    let still = 0;
    const header = el.closest(".ss")?.querySelector<HTMLElement>(":scope > header");
    const ready = () => {
      const b = home.getBoundingClientRect();
      const vh = window.innerHeight;
      const room = window.innerWidth <= 760 ? 120 : vh * 0.18;
      const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      return b.top >= top && b.bottom <= vh - room;
    };
    const check = () => {
      if (state === "waiting" && ready() && !document.hidden) play();
    };
    const onScroll = () => {
      window.clearTimeout(still);
      still = window.setTimeout(check, 120 * m.slow);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", onScroll);
    onScroll();
    // Leaving mid-sequence, or the keyboard arriving, shows the rest picture at once.
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (!e.isIntersecting && state === "playing") settle();
    });
    io.observe(el);
    const onFocus = () => state !== "rest" && settle();
    el.addEventListener("focusin", onFocus);
    return () => {
      clear();
      window.clearTimeout(still);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onScroll);
      io.disconnect();
      el.removeEventListener("focusin", onFocus);
      live.current = null;
    };
  }, []);

  // ---------- the phone's sticky waitlist bar keeps off the section ----------
  useEffect(() => {
    const el = ref.current;
    const page = el?.closest<HTMLElement>(".ss");
    if (!el || !page || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) page.toggleAttribute("data-rc-quiet", e.isIntersecting);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      page.removeAttribute("data-rc-quiet");
    };
  }, []);

  // ---------- a choice ----------
  const dimTimer = useRef(0);
  const choose = useCallback((name: string) => {
    const a = areaOf(name);
    if (!a) return;
    setArea(a.name);
    window.clearTimeout(dimTimer.current);
    setPickReach(a.group);
    dimTimer.current = window.setTimeout(() => setPickReach(null), DIM_MS * readMotion().slow);
  }, []);
  useEffect(() => () => window.clearTimeout(dimTimer.current), []);
  const chooseFromField = (name: string) => {
    setHover(null);
    choose(name);
  };

  const reach = rowReach ?? pickReach;
  const hovered = areaOf(hover);
  const cap = hovered ? captionOf(hovered) : "Wedding venues by area";

  return (
    <section ref={ref} className="rc" id="reach" aria-labelledby="reach-title" data-scene="rest">
      <div className="dk g-white rc-ground">
        <div className="rc-grid">
          <p className="eyebrow rc-eye">The venues we are for</p>
          <h2 className="h2 rc-head" id="reach-title">
            <span className="rc-hl">12,452 wedding venues.</span> <span className="rc-hl">We start with Limerick’s 24.</span>
          </h2>
          <ol className="rc-steps">
            {ROWS.map((row, i) => (
              <li className="rc-st" key={row.place}>
                <button
                  type="button"
                  className="rc-row"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setRowReach(i as Lit)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setRowReach(null)}
                  onFocus={() => setRowReach(i as Lit)}
                  onBlur={() => setRowReach(null)}
                  onClick={() => {
                    setRowReach(i as Lit);
                    live.current?.replay(i as Lit);
                  }}
                >
                  <span className="rc-lab">{row.label}</span>
                  <span className="rc-line">
                    <b className="rc-n">{fmt(row.n)}</b> <span className="rc-place">{row.place}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="rc-why">We are based in Limerick, so we are building with the venues nearest us first.</p>

          <div className="rc-find">
            <FindSquare id="rc-find" label="Find your venue’s county or postcode area" value={area} onChoose={chooseFromField} />
            <div className="rc-answer" aria-live="polite">
              {picked ? (
                <div className="rc-ans" key={picked.name}>
                  <p className="rc-ans-t">{answerOf(picked)}</p>
                  <a href="#waitlist" className="btn btn-solid rc-join" onClick={() => onJoin?.()}>
                    Join the waitlist from {picked.name}
                  </a>
                </div>
              ) : null}
            </div>
          </div>

          <figure className="rc-fig">
            <div className="rc-caprow">
              <p className="rc-cap" aria-hidden="true">
                {cap}
              </p>
              <button type="button" className="rc-play" onClick={() => live.current?.again()} aria-label="Play the venue map from Limerick">
                <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                  <path d="M3.5 2.2v7.6L9.6 6z" />
                </svg>
                Play
              </button>
            </div>
            <div className="rc-mapbox">
              <TileMap className="rc-map" label={MAP_LABEL} pick={area} reach={reach} homeTag="Limerick · 24" onPick={choose} onHover={setHover} idBase="rc-sq" />
              <MapKey className="rc-mapkey" />
            </div>
          </figure>

          <p className="rc-note">One square for each Irish county or UK postcode area, shaded by how many wedding venues it holds. Northern Ireland counts with the UK.</p>
        </div>
      </div>
    </section>
  );
}
