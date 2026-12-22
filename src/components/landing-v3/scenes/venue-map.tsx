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
 *    480   The 1,302 row's bar thickens, leading its wave.
 *    600   The island of Ireland lands out from Limerick, 14ms a square; 1,302 counts up from 24 with it.
 *   1480   The 11,150 row's bar thickens.
 *    840   "Ireland" fades in under the island.
 *   1600   The United Kingdom lands, over 1100ms on eased delays (1100 * (i / n) ^ 1.3); 11,150 counts up with it.
 *   2260   "The United Kingdom" fades in under its south-east squares (60% through its wave).
 *   2900   The 1,302 and 11,150 bars ease back to 4px grey (280ms) while Limerick holds its 6px indigo;
 *   3000   Limerick's ring goes out once more; 3400 the Replay control fades in; 3600 rest. The film
 *          ends on the 24, where the headline began.
 *
 * Below 600px the counts sit far above the map, so they show their totals throughout and one live figure
 * in the caption slot ticks with the wave ("Ireland 1,302", then "The United Kingdom 11,150"); that wave
 * runs 1400ms, and the close moves with it.
 *
 * That last picture is the rest picture: what the server sends, what reduced motion and ?rest show,
 * and what a sequence cut short (the visitor scrolls away, or the keyboard arrives) jumps to.
 *
 * The visitor can use it: the field finds their county or postcode area (find-your-square.tsx), a
 * square names itself under the pointer and a press chooses it, and the three rows dim the map to their
 * reach (a press replays that row's wave). The chosen area is area.ts, shared with the waitlist.
 */
import { updateText } from "../motion/update-text";
import { whenNear } from "../motion/when-near";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { readMotion } from "../motion/scene";
import { setSlow } from "../film/slow";
import { answerParts, areaOf, captionOf, setArea, tagOf } from "./area";
import { venueMail } from "./launch-cta";
import { FindSquare, useArea } from "./find-your-square";
import { GRID, HOME, REACH, REACH_TILES } from "./reach-tiles";
import { glideTo } from "./glide";
import { FIRST_BRITAIN, MapKey, mapHandle, TileMap, type Lit } from "./tile-map";
import { countAt, ieDelay, phoneShift, britainDelay, VM_BEAT as BEAT } from "./venue-map-beat";
import "./venue-map.css";

/** How long a choice dims everything outside its reach (it returns over 480ms, venue-map.css). */
const DIM_MS = 2400;
/** Where the counts sit too far above the map to be read while it plays: they keep their totals, and the live figure
 *  counts in the caption slot. */
const NARROW = "(max-width: 599px)";
/** The most venues any one square holds: the key's top end. */
const TOP = Math.max(...REACH_TILES.map((t) => t.v));

const counts = new Intl.NumberFormat("en-IE");
const fmt = (n: number) => counts.format(n);

/** Each stage's land times (ms from the sequence's start) and the venues each square adds. */
function schedule(map: ReturnType<typeof mapHandle>, span: number) {
  const ie: Array<[number, number]> = [];
  const britain: Array<[number, number]> = [];
  const v = new Map(REACH_TILES.map((t) => [t.name, t.v]));
  for (const { o, st, name } of map.tiles) {
    if (st === 1) ie.push([BEAT.ireland + ieDelay(o) + BEAT.count, v.get(name) ?? 0]);
    if (st === 2) britain.push([BEAT.britain + britainDelay(o - FIRST_BRITAIN, span) + BEAT.count, v.get(name) ?? 0]);
  }
  return { ie, britain };
}

const MAP_LABEL =
  "Map of wedding venues in Ireland and the United Kingdom, one square for each county in Ireland or postcode area in the United Kingdom, shaded by how many each holds. Limerick is in colour. Use the arrow keys to move between areas and Enter to choose one.";

/** Hand-placed (eval run 1): Ireland's count includes Limerick's 24, so the rows add up to the headline
 *  (1,302 + 11,150 = 12,452); the Ireland row says so in its note. */
const ROWS: readonly { label: string; n: number; place: string; note?: string }[] = [
  { label: "First", n: REACH.limerick, place: "Limerick" },
  { label: "Next", n: REACH.ireland, place: "Ireland", note: "Limerick included" },
  { label: "After that", n: REACH.britain, place: "the United Kingdom" },
];

export function VenueMap({ onJoin, open = false }: { onJoin?: () => void; open?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const area = useArea();
  const picked = areaOf(area);
  const [hover, setHover] = useState<string | null>(null);
  const [rowReach, setRowReach] = useState<Lit | null>(null);
  const [pickReach, setPickReach] = useState<Lit | null>(null);
  const live = useRef<{ replay: (st: Lit) => void; again: () => void } | null>(null);

  // ---------- the sequence ----------
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    return whenNear(target, function setup() {
      const el = ref.current;
      const mapEl = el?.querySelector<HTMLElement>(".rc-map");
      const home = mapEl?.querySelector<HTMLElement>(".d-mt.is-home");
      if (!el || !mapEl || !home) return;
      const m = readMotion();
      setSlow(el, m.slow);
      const map = mapHandle(mapEl);
      const narrow = () => window.matchMedia(NARROW).matches;
      let sched = schedule(map, BEAT.britainSpan);
      const rows = Array.from(el.querySelectorAll<HTMLElement>(".rc-st"));
      const nIe = rows[1]?.querySelector<HTMLElement>(".rc-n");
      const nBritain = rows[2]?.querySelector<HTMLElement>(".rc-n");
      const liveFig = el.querySelector<HTMLElement>(".rc-live");
      const mark = (s: string) => el.setAttribute("data-scene", s);
      const timers: number[] = [];
      let raf = 0;
      let state: "waiting" | "playing" | "rest" = "rest";
      const PLAY = ["rc-prime", "rc-playing", "rc-closing", "rc-replayable", "rc-ie-in", "rc-uk-in"];

      const count = (ie: number, britain: number) => {
        if (nIe) updateText(nIe, fmt(ie));
        if (nBritain) updateText(nBritain, fmt(britain));
      };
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
        // Eval run 3: the ring's class goes too, or lifting m-still below starts its animation again and Limerick
        // pulses a second time after Replay has come in. One pulse, before Replay.
        mapEl.querySelector(".rc-pulse")?.classList.remove("go");
        count(REACH.ireland, REACH.britain);
        void el.offsetWidth;
        el.classList.remove("m-still");
        state = "rest";
        mark("rest");
      };
      const prime = () => {
        el.classList.add("m-still", "rc-prime");
        map.calm();
        map.lit(0);
        if (!narrow()) count(REACH.limerick, 0);
        void el.offsetWidth;
        el.classList.remove("m-still");
        state = "waiting";
        mark("waiting");
      };
      const play = () => {
        clear();
        const small = narrow();
        const span = small ? BEAT.britainSpanPhone : BEAT.britainSpan;
        const shift = small ? phoneShift() : 0;
        sched = schedule(map, span);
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
        // Each region's name arrives as its squares land: Ireland's once the island's wave is most of the way out,
        // the United Kingdom's as its wave reaches the south-east corner the name sits in (eval run 2).
        at(BEAT.ireland + 240, () => el.classList.add("rc-ie-in"));
        at(BEAT.bar2, () => rows[2]?.classList.add("is-lit"));
        at(BEAT.britain + Math.round(span * 0.6), () => el.classList.add("rc-uk-in"));
        at(BEAT.britain, () => {
          map.wave((o, st) => (st === 2 ? britainDelay(o - FIRST_BRITAIN, span) : st === 1 ? ieDelay(o) - (BEAT.britain - BEAT.ireland) : null));
          map.play(2);
          map.lit(2);
        });
        at(BEAT.close + shift, () => {
          el.classList.add("rc-closing");
          rows.forEach((r) => r.classList.remove("is-lit"));
        });
        at(BEAT.home2 + shift, map.pulse);
        at(BEAT.replay + shift, () => el.classList.add("rc-replayable"));
        at(BEAT.end + shift, settle);
        const t0 = performance.now();
        const tick = () => {
          const ms = (performance.now() - t0) / m.slow;
          const ie = countAt(sched.ie, ms, REACH.limerick, REACH.ireland);
          const britain = countAt(sched.britain, ms, 0, REACH.britain);
          if (!small) count(ie, britain);
          if (liveFig) updateText(liveFig, ms < BEAT.ireland ? `Limerick ${fmt(REACH.limerick)}` : ms < BEAT.britain ? `Ireland ${fmt(ie)}` : `The United Kingdom ${fmt(britain)}`);
          raf = ms < BEAT.close + shift ? requestAnimationFrame(tick) : 0;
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
        } else map.wave((o, s) => (s === st ? (st === 1 ? ieDelay(o) : britainDelay(o - FIRST_BRITAIN, narrow() ? BEAT.britainSpanPhone : BEAT.britainSpan)) : null));
        map.play(st);
        at(st === 2 ? BEAT.britainSpanPhone + 700 : 1000, () => map.calm());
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
    });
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
    // On a phone the map is under the field: bring it into view to show the answer on it.
    if (window.matchMedia("(max-width: 760px)").matches) {
      (document.activeElement as HTMLElement | null)?.blur?.();
      const fig = ref.current?.querySelector<HTMLElement>(".rc-fig");
      if (fig) {
        const r = fig.getBoundingClientRect();
        const y = window.scrollY + r.top - Math.max(72, (window.innerHeight - r.height) / 2);
        glideTo(y, 360 * readMotion().slow, readMotion().reduced);
      }
    }
  };

  const reach = rowReach ?? pickReach;
  const hovered = areaOf(hover);
  const cap = hovered ? captionOf(hovered) : picked ? tagOf(picked) : "Wedding venues by area";
  // Eval run 2: the hovered square's name and count also sit beside it, not only in the title far above. Limerick
  // carries its own tag already; a square in the right half of the map has its label on its left.
  const tipTile = hovered && hover !== HOME.name ? REACH_TILES.find((t) => t.name === hover) : undefined;
  const parts = picked ? answerParts(picked) : null;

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
                    {row.note ? <span className="rc-inc">, {row.note}</span> : null}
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
                  <p className="rc-ans-t">
                    {parts!.name}: <b className="rc-ans-n">{parts!.count}</b>. {parts!.where}
                  </p>
                  {open ? (
                    <a href={venueMail(picked.name)} className="btn btn-solid rc-join">
                      Set up your venue in {picked.name}
                    </a>
                  ) : (
                    <a href="#waitlist" className="btn btn-solid rc-join" onClick={() => onJoin?.()}>
                      Join the waitlist from {picked.name}
                    </a>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <figure className="rc-fig">
            <div className="rc-caprow" aria-hidden="true">
              <p className="rc-cap" key={cap}>
                {cap}
              </p>
              <p className="rc-live">Limerick 24</p>
            </div>
            <div className="rc-mapbox">
              <div className="rc-mapwrap" data-row={rowReach ?? undefined} style={{ "--cols": GRID.cols, "--rows": GRID.rows } as CSSProperties}>
                <TileMap className="rc-map" label={MAP_LABEL} pick={area} reach={reach} homeTag="Limerick · 24" onPick={choose} onHover={setHover} idBase="rc-sq" />
                {tipTile ? (
                  <span
                    className="rc-tip"
                    key={tipTile.name}
                    data-side={tipTile.x - GRID.x0 > GRID.cols / 2 ? "l" : "r"}
                    style={{ "--x": tipTile.x - GRID.x0, "--y": tipTile.y - GRID.y0 } as CSSProperties}
                    aria-hidden="true"
                  >
                    {cap}
                  </span>
                ) : null}
                <span className="rc-brk rc-brk-ie" aria-hidden="true">
                  <i />
                  Ireland
                </span>
                <span className="rc-brk rc-brk-britain" aria-hidden="true">
                  <i />
                  <span className="rc-brk-t">The United Kingdom</span>
                </span>
                <div className="rc-keyrow">
                  <button type="button" className="rc-replay" onClick={() => live.current?.again()} aria-label="Replay the venue map from Limerick">
                    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                      <path d="M3.5 2.2v7.6L9.6 6z" />
                    </svg>
                    Replay
                  </button>
                  <MapKey className="rc-mapkey" from="1" to={fmt(TOP)} />
                </div>
              </div>
            </div>
          </figure>

          <p className="rc-note">One square for each county in Ireland or postcode area in the United Kingdom, shaded by how many wedding venues it holds.</p>
        </div>
      </div>
    </section>
  );
}
