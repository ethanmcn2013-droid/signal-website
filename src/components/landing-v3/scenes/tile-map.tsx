"use client";
/**
 * The market entry deck's tile map (December 2026), for the weddings page: one square per Irish county
 * or British postcode area, from reach-tiles.ts. Hand-placed, not from the canvas port. Keep this file when
 * re-porting.
 *
 * Shared by the venue map (section 6, a chart the visitor can use) and the waitlist (section 8, the
 * reward). Plans: landing-review/build/06-venue-map.md and 08-waitlist.md.
 *
 * A square is <i class="d-mt"><b /></i>: the <i> is the outline, the <b> the ink, its opacity the
 * shade. Limerick is the home square, in indigo, with a ring that stays and a mono tag attached to it.
 * data-lit on the map says how far it is lit: 0 Limerick alone, 1 the island of Ireland, 2 Britain as
 * well. The rest stay outlines. Scenes light it with mapHandle: a delay per square (--w), then a wave
 * class (w1, w2) that lands each square in turn (tile-map.css), then the new data-lit.
 *
 * `pick` is the visitor's own square (area.ts): indigo, with a ring, wherever it is. `reach` dims every
 * square outside one reach (0 Limerick, 1 the island of Ireland, 2 Britain). An interactive map is one tab stop:
 * a listbox whose options are the squares, arrow keys moving between them, Enter choosing.
 */
import { memo, useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { areaOf, labelOf, neighbour, HOME_AREA } from "./area";
import { GRID, HOME, order, RAMP, REACH_TILES, shade, stage } from "./reach-tiles";
import "./tile-map.css";

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
const TILES = REACH_TILES.map((t) => ({ t, s: shade(t.v), st: stage(t), o: order(t), id: slug(t.name) }));

/** The ripple order of the first British square: everything before it is the island of Ireland. */
export const FIRST_BRITAIN = REACH_TILES.filter((t) => stage(t) < 2).length;

export type Lit = 0 | 1 | 2;

type MapProps = {
  className?: string;
  /** What the map shows, for a screen reader. */
  label: string;
  lit?: Lit;
  /** The visitor's own square, by area name. */
  pick?: string | null;
  /** Dim every square outside this reach. */
  reach?: Lit | null;
  /** The tag on Limerick's square ("Limerick · 24"). */
  homeTag?: string;
  /** An interactive map: hover names a square, a press or Enter chooses it. */
  onPick?: (name: string) => void;
  onHover?: (name: string | null) => void;
  /** Id prefix for the squares, where the map is interactive. */
  idBase?: string;
};

const Squares = memo(function Squares({ pick, active, idBase, interactive, homeTag }: { pick: string | null; active: string | null; idBase: string; interactive: boolean; homeTag?: string }) {
  return (
    <>
      {TILES.map(({ t, s, st, o, id }) => {
        const home = t === HOME;
        const cls = `d-mt${home ? " is-home" : ""}${s === 0 ? " is-z" : ""}${pick === t.name ? " is-pick" : ""}${active === t.name ? " is-active" : ""}`;
        // --o2 is two steps up the ramp: the leading edge's peak (tile-map.css), never more than that.
        const style = { "--x": t.x - GRID.x0, "--y": t.y - GRID.y0, "--o": RAMP[s], "--o2": RAMP[Math.min(s + 2, RAMP.length - 1)] } as CSSProperties;
        const a = interactive ? areaOf(t.name) : null;
        return (
          <i
            key={t.name}
            className={cls}
            data-s={st}
            data-o={o}
            data-name={t.name}
            style={style}
            {...(interactive && a ? { id: `${idBase}-${id}`, role: "option", "aria-label": labelOf(a), "aria-selected": pick === t.name } : {})}
          >
            <b />
            {home ? (
              <>
                <span className="rc-pulse" aria-hidden="true" />
                {homeTag ? (
                  <span className="rc-tag" aria-hidden="true">
                    {homeTag}
                  </span>
                ) : null}
              </>
            ) : null}
          </i>
        );
      })}
    </>
  );
});

export function TileMap({ className = "", label, lit = 2, pick = null, reach = null, homeTag, onPick, onHover, idBase = "rc-sq" }: MapProps) {
  const interactive = !!onPick;
  const [active, setActive] = useState<string | null>(null);
  const nameAt = (el: EventTarget | null) => ((el as HTMLElement | null)?.closest?.(".d-mt") as HTMLElement | null)?.dataset.name ?? null;

  // A pointer names the square under it; a touch has no hover, so a tap names the square it chose.
  const touch = useRef(false);
  const onOver = useCallback(
    (e: PointerEvent) => {
      touch.current = e.pointerType === "touch";
      if (!touch.current) onHover?.(nameAt(e.target));
    },
    [onHover],
  );
  const onLeave = useCallback(() => !touch.current && onHover?.(null), [onHover]);
  const onClick = useCallback(
    (e: MouseEvent) => {
      const n = nameAt(e.target);
      if (!n || !onPick) return;
      if (touch.current) onHover?.(n);
      onPick(n);
    },
    [onPick, onHover],
  );
  const move = (name: string) => {
    setActive(name);
    onHover?.(name);
  };
  const onKey = (e: KeyboardEvent) => {
    const dir = ({ ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" } as Record<string, "up" | "down" | "left" | "right">)[e.key];
    if (dir) {
      e.preventDefault();
      const from = areaOf(active) ?? areaOf(pick) ?? HOME_AREA;
      move(active ? neighbour(from, dir).name : from.name);
    } else if ((e.key === "Enter" || e.key === " ") && active) {
      e.preventDefault();
      onPick?.(active);
    } else if (e.key === "Home") {
      e.preventDefault();
      move(HOME_AREA.name);
    }
  };

  return (
    <div
      className={`rc-tiles${interactive ? " is-live" : ""} ${className}`}
      data-away={pick && pick !== HOME.name && TILES.some(({ t }) => t.name === pick) ? "" : undefined}
      data-lit={lit}
      data-reach={reach ?? undefined}
      style={{ "--cols": GRID.cols, "--rows": GRID.rows } as CSSProperties}
      {...(interactive
        ? {
            role: "listbox",
            tabIndex: 0,
            "aria-label": label,
            "aria-activedescendant": active ? `${idBase}-${slug(active)}` : undefined,
            onPointerOver: onOver,
            onPointerLeave: onLeave,
            onClick,
            onKeyDown: onKey,
            onFocus: (e: React.FocusEvent<HTMLDivElement>) => {
              // a press focuses the map too: only the keyboard gets the roving square
              if (!active && e.currentTarget.matches(":focus-visible")) move(pick ?? HOME_AREA.name);
            },
            onBlur: () => {
              setActive(null);
              onHover?.(null);
            },
          }
        : { role: "img", "aria-label": label })}
    >
      <Squares pick={pick} active={active} idBase={idBase} interactive={interactive} homeTag={homeTag} />
    </div>
  );
}

/** The shading key: its two ends (Fewer and More, or the real counts), and the five steps between. */
export function MapKey({ className = "", from = "Fewer", to = "More" }: { className?: string; from?: string; to?: string }) {
  return (
    <div className={`rc-key ${className}`} aria-hidden="true">
      <span className="d-label">{from}</span>
      {RAMP.slice(1).map((o) => (
        <i key={o}>
          <b style={{ "--o": o } as CSSProperties} />
        </i>
      ))}
      <span className="d-label">{to}</span>
    </div>
  );
}

/** A built map, for script: give each square a delay in ripple order, then light it further. */
export function mapHandle(map: HTMLElement) {
  const tiles = Array.from(map.querySelectorAll<HTMLElement>(".d-mt")).map((el) => ({ el, o: Number(el.dataset.o), st: Number(el.dataset.s), name: el.dataset.name ?? "" }));
  /** Every square's delay before its next change: ms(order, stage, name) in ms, or none (null). */
  const wave = (ms: (o: number, st: number, name: string) => number | null) => {
    for (const { el, o, st, name } of tiles) {
      const w = ms(o, st, name);
      if (w === null) el.style.removeProperty("--w");
      else el.style.setProperty("--w", `${Math.max(0, Math.round(w))}ms`);
    }
  };
  const WAVES = ["w0", "w1", "w2"];
  return {
    el: map,
    tiles,
    wave,
    /** Land the squares of one stage, each after its --w (re-adding the class restarts the landing). */
    play: (st: Lit) => {
      // Only a replay of an existing wave needs a synchronous style flush.
      if (map.classList.contains(WAVES[st])) {
        map.classList.remove(WAVES[st]);
        void map.offsetWidth;
      }
      map.classList.add(WAVES[st]);
    },
    /** Every landing done: no wave classes, no delays. */
    calm: () => {
      map.classList.remove(...WAVES);
      wave(() => null);
    },
    lit: (n: Lit) => map.setAttribute("data-lit", String(n)),
    /** Limerick's ring goes out once. */
    pulse: () => {
      const p = map.querySelector<HTMLElement>(".rc-pulse");
      if (!p) return;
      if (p.classList.contains("go")) {
        p.classList.remove("go");
        void p.offsetWidth;
      }
      p.classList.add("go");
    },
  };
}
