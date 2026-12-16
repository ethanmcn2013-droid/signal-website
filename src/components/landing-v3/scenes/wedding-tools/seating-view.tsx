/**
 * The Seating tool, drawn for the page: the room at The Orchard, nine tables, and the guest list beside it.
 * Hand-placed, not from the canvas port. Keep this file when re-porting. Plan:
 * landing-review/build/02-wedding-tools.md, section 4; the list, landing-review/build/round-3/pr4-table.md and the
 * founder's seating-list request (16 December 2026).
 *
 * Markup only, drawn at the film's first picture: 76 seated, the Lynches not seated (their household at the top of
 * the list, the drag's source), Rowan with five seats taken and four empty. The film (wedding-tools.tsx) fills
 * Rowan's four seats through [data-seat], moves [data-carry], moves the Lynches' rows into Rowan's part of the list
 * and plays Saoirse's move in it.
 */
import type { CSSProperties } from "react";
import { FINAL, HOUSEHOLDS, LYNCH, ROUND, TABLES, VENUE, household, listOf, seating, takenBefore, type TableKey } from "./tools-data";

function Seats({ on, table }: { on: boolean[]; table: string }) {
  const n = on.length;
  return (
    <>
      {on.map((x, i) => (
        <i key={i} className={`wt-seat${x ? " is-on" : ""}`} data-seat={`${table}-${i}`} style={{ "--i": i, "--n": n } as CSSProperties} />
      ))}
    </>
  );
}

/** The list's filters: every guest, the seated, the not seated. Buttons once the film rests (wedding-tools.tsx). */
export const LIST_FILTERS = [
  { key: "all", label: "All" },
  { key: "seated", label: "Seated" },
  { key: "none", label: "Not seated" },
] as const;
export type ListFilter = (typeof LIST_FILTERS)[number]["key"];

/** One guest's row: their first name, a nut allergy's mark, and their seat (or none yet). */
function Row({ name, nut, meta, table, ns }: { name: string; nut: boolean; meta: string; table: TableKey | ""; ns?: boolean }) {
  return (
    <li className={`wt-gl-li${ns ? " is-ns" : ""}`} data-gl-li={`${table || "none"}/${name}`} data-gl-lynch={!ns && table === "rowan" && household(LYNCH).people.some((p) => p.name === name) ? "" : undefined}>
      <span className="wt-gl-r" data-gl-r="" data-gl-table={table || undefined} data-gl-name={name}>
        <span className="wt-gl-n">
          {ns ? <i className="wt-gl-a" aria-hidden="true" /> : null}
          {name}
          {nut ? <i className="wt-gl-d" title="Nut allergy" /> : null}
        </span>
        <span className="wt-gl-s" data-gl-seat="">
          {meta}
        </span>
      </span>
    </li>
  );
}

export function SeatingView() {
  const s = seating("after", false);
  const lynch = household(LYNCH);
  const top = TABLES[0];
  const households = HOUSEHOLDS.filter((h) => h.table).length;
  const taken = (k: TableKey) => takenBefore(k).filter(Boolean).length;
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
        {/* A phone's summary once everyone is seated (the list itself is a desktop part; wedding-tools.css). */}
        <aside className="wt-side wt-done" data-done="" aria-hidden="true">
          <p className="wt-side-k">Seated</p>
          <p className="wt-done-n">{households} households</p>
          <p className="wt-side-s">Each at one table, together</p>
        </aside>
        {/* Hand-placed (round 3, the seating list): every guest, by table, under the headline. aria-hidden while the film
            plays; once it has ended, paused or rests, the filters and rows are buttons (wedding-tools.tsx setLive).
            data-lynch: "out" before the Lynches are seated (their household at the top, Rowan's four rows hidden),
            "in" after; data-f: the visitor's filter. */}
        <aside className="wt-gl" data-gl="" data-lynch="out" data-f="all" aria-hidden="true">
          <div className="wt-gl-f" data-gl-tabs="">
            {LIST_FILTERS.map((f) => (
              <span key={f.key} className={`wt-gl-ft${f.key === "all" ? " is-on" : ""}`} data-gl-f={f.key}>
                {f.label}
                {f.key === "all" ? null : (
                  <span className="wt-gl-fc" data-gl-c={f.key}>
                    {f.key === "seated" ? s.seated : s.seats - s.seated}
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="wt-gl-ns" data-tray="">
            <p className="wt-gl-k">
              <span>Not seated</span>
              <span className="wt-gl-kc">{lynch.people.length}</span>
            </p>
            <div className="wt-gl-card">
              <div className="wt-hh" data-carry="">
                <span className="wt-hh-in">
                  <span className="wt-hh-n">{lynch.name}</span>
                  <span className="wt-hh-c">{lynch.people.length}</span>
                </span>
              </div>
              <ul className="wt-gl-l" data-gl-ns="">
                {lynch.people.map((p) => (
                  <Row key={p.name} name={p.name} nut={p.diet === "nut"} meta="No seat" table="" ns />
                ))}
              </ul>
            </div>
          </div>
          {/* The seated, table by table, each table's name held at the top while its guests scroll under it. */}
          <div className="wt-gl-sc" data-gl-sc="" data-clip="ok">
            {TABLES.map((t) => (
              <section key={t.key} className="wt-gl-t" data-gl-t={t.key}>
                <p className="wt-gl-th">
                  <span className="wt-gl-tn">{t.name}</span>
                  <span className="wt-gl-tc" data-gl-tc={t.key}>
                    {taken(t.key)} of {t.seats}
                  </span>
                </p>
                <ul className="wt-gl-l" data-gl-rows={t.key}>
                  {listOf(t.key, false).map((g) => (
                    <Row key={g.name} name={g.name} nut={g.nut} meta={`Seat ${g.seat}`} table={t.key} />
                  ))}
                </ul>
              </section>
            ))}
            <p className="wt-gl-empty">Everyone has a seat.</p>
          </div>
        </aside>
        {/* The room: aria-hidden while the film plays; once it has ended, paused or rests, each table is a button
            (role, tabindex, aria-label and data-film-live are set by the scene, wedding-tools.tsx setLive). */}
        <div className="wt-room" aria-hidden="true">
          <div className="wt-top" data-t="top" data-name={top.name} data-seats={top.seats}>
            <span className="wt-top-bar">
              <Seats on={takenBefore("top")} table="top" />
            </span>
            <span className="wt-t-n">{top.name}</span>
          </div>
          <div className="wt-tables">
            {ROUND.map((t) => (
              <div key={t.key} className="wt-t" data-t={t.key} data-name={t.name} data-seats={t.seats}>
                <span className="wt-t-o">
                  <Seats on={takenBefore(t.key)} table={t.key} />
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
          from seatOrder, placed round the table by --i and --n) and plays it open and closed. On a desktop it is
          centred over the room, beside the list, which stays at full strength. */}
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
  return `Seating: ${s.seated} of ${s.seats} seated at ${VENUE}, at a top table of 8 and eight round tables of 9, Hazel, Birch, Rowan, Ash, Alder, Oak, Elm and Yew. Every household sits together. Beside the room, a list names every guest, table by table, with their seat. Open a table to see who sits where; guests can be moved from seat to seat.`;
};
