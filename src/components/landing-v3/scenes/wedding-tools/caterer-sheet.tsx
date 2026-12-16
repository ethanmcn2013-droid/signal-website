/**
 * The caterer's sheet: what the venue's kitchen is given, read from the same list. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/02-wedding-tools.md, s. 4.
 *
 * It slides up over the Seating view; the view behind dims with a plain colour layer (wt-dim), never a
 * blur or a backdrop filter.
 */
import { COUPLE, DATE_LONG, DIETS, FINAL, VENUE } from "./tools-data";

export function CatererSheet() {
  const c = FINAL.caterer;
  return (
    <>
      <div className="wt-dim" data-dim="" data-film-cover="" aria-hidden="true" />
      <div className="wt-sheet" data-sheet="" aria-hidden="true">
        <p className="wt-sh-k">For the caterer</p>
        <p className="wt-sh-m">
          {COUPLE} · {DATE_LONG} · {VENUE}
        </p>
        <p className="wt-sh-big" data-eighty="sheet">
          <span data-n="sheet">{c.dinner}</span> for dinner
        </p>
        <p className="wt-sh-s">
          {c.adults} adults, {c.children} children
        </p>
        <ul className="wt-sh-l">
          {DIETS.map((d) => (
            <li key={d.key}>
              <span>{d.label}</span>
              <b>{c.diets[d.key]}</b>
            </li>
          ))}
        </ul>
        <p className="wt-sh-f">Read from their guest list, so it changes when a reply does.</p>
      </div>
    </>
  );
}
