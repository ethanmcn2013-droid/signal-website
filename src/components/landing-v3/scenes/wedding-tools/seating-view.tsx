/**
 * The Seating tool, drawn for the page: the room at The Orchard, nine tables, and who still needs a seat.
 * Hand-placed, not from the canvas port. Keep this file when re-porting. Plan:
 * landing-review/build/02-wedding-tools.md, section 4.
 *
 * Markup only, drawn at the film's first picture: 76 seated, the Lynches in the tray. The film
 * (wedding-tools.tsx) fills Rowan's four empty seats through [data-seat] and moves [data-carry].
 */
import type { CSSProperties } from "react";
import { FINAL, HOUSEHOLDS, LYNCH, ROUND, TABLES, VENUE, household, seating } from "./tools-data";

function Seats({ n, filled, table }: { n: number; filled: number; table: string }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={`wt-seat${i < filled ? " is-on" : ""}`} data-seat={`${table}-${i}`} style={{ "--i": i, "--n": n } as CSSProperties} />
      ))}
    </>
  );
}

export function SeatingView() {
  const s = seating("after", false);
  const lynch = household(LYNCH);
  const top = TABLES[0];
  const households = HOUSEHOLDS.filter((h) => h.table).length;
  return (
    <div className="wt-v wt-sv" data-view="seating" data-on="0">
      <div className="wt-head" aria-hidden="true">
        <p className="wt-h">
          <span className="wt-n" data-n="seated">
            {s.seated}
          </span>{" "}
          <span className="wt-hw">of</span>{" "}
          <span className="wt-n" data-eighty="seats">
            {s.seats}
          </span>{" "}
          <span className="wt-hw">seated</span>
        </p>
        <p className="wt-q">Nine tables at {VENUE}. Households sit together.</p>
      </div>
      <div className="wt-work">
        <aside className="wt-side wt-done" data-done="" aria-hidden="true">
          <p className="wt-side-k">Seated</p>
          <p className="wt-done-n">{households} households</p>
          <p className="wt-side-s">Each at one table, together</p>
        </aside>
        <aside className="wt-tray" data-tray="" aria-hidden="true">
          <p className="wt-side-k">Still to seat</p>
          <div className="wt-hh" data-carry="">
            <span className="wt-hh-in">
              <span className="wt-hh-n">{lynch.name}</span>
              <span className="wt-hh-c">{lynch.people.length}</span>
            </span>
          </div>
          <p className="wt-tray-s">Drag a household to a table</p>
        </aside>
        {/* The room: aria-hidden while the film plays; once it has ended, paused or rests, each table is a button
            (role, tabindex, aria-label and data-film-live are set by the scene, wedding-tools.tsx setLive). */}
        <div className="wt-room" aria-hidden="true">
          <div className="wt-top" data-t="top" data-name={top.name} data-seats={top.seats}>
            <span className="wt-top-bar">
              <Seats n={top.seats} filled={s.filled.top} table="top" />
            </span>
            <span className="wt-t-n">{top.name}</span>
          </div>
          <div className="wt-tables">
            {ROUND.map((t) => (
              <div key={t.key} className="wt-t" data-t={t.key} data-name={t.name} data-seats={t.seats}>
                <span className="wt-t-o">
                  <Seats n={t.seats} filled={s.filled[t.key]} table={t.key} />
                  <span className="wt-t-c" />
                  <span className="wt-t-n">{t.name}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Hand-placed (round 3, PR 4): one table, opened. A sibling of the working area (so the room can dim under it),
          over the same grid cell; hidden at rest. The scene fills the name, the count and the chips (one per seat,
          from seatOrder, placed round the table by --i and --n) and plays it open and closed. */}
      <div className="wt-open" data-open="" hidden>
        <span className="wt-open-m" data-open-m="" aria-hidden="true" />
        <div className="wt-open-table" data-open-table="">
          <span className="wt-open-disc" data-open-disc="">
            <span className="wt-open-name" data-open-name="" />
            <span className="wt-open-count" data-open-count="" />
          </span>
          <ol className="wt-open-seats" data-open-seats="" />
        </div>
        <p className="wt-open-line" data-open-line="" />
      </div>
    </div>
  );
}

export const seatingWords = () => {
  const s = FINAL.seating;
  return `Seating: ${s.seated} of ${s.seats} seated at ${VENUE}, at a top table of 8 and eight round tables of 9, Hazel, Birch, Rowan, Ash, Alder, Oak, Elm and Yew. Every household sits together. Open a table to see who sits where; guests can be moved from seat to seat.`;
};
