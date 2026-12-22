/**
 * The Guests tool, drawn for the page: the reply count and the households it is made of. Hand-placed, not
 * from the canvas port. Keep this file when re-porting. Plan: landing-review/build/02-wedding-tools.md, s. 4.
 *
 * Markup only, drawn at the film's first picture ("before": the Lynches have not replied). The film
 * (wedding-tools.tsx) changes it through the data-* hooks: [data-n], [data-st], [data-reply], [data-seg].
 */
import { FINAL, HOUSEHOLDS, LYNCH, SHOWN, VENUE, VENUE_SEATS, guestCounts, household, names, replyOf, type Reply } from "./tools-data";

/** Households not yet replied before the film's reply, the Lynches first. */
const WAITING = HOUSEHOLDS.filter((h) => h.reply === "none").sort((a, b) => (a.id === LYNCH ? -1 : b.id === LYNCH ? 1 : 0)).map((h) => h.id);

const WORD: Record<Reply, string> = { coming: "Coming", cannot: "Cannot come", none: "No reply yet" };
export const replyWord = (r: Reply) => WORD[r];

export function Status({ r }: { r: Reply }) {
  return (
    <span className="wt-st" data-st={r}>
      <i className="wt-st-d">
        <i className="wt-st-r" />
      </i>
      <span className="wt-st-w" data-st-w="">
        {WORD[r]}
      </span>
    </span>
  );
}

export function GuestsView() {
  const g = guestCounts("before");
  const lynch = household(LYNCH);
  const pct = (n: number) => `${((n / g.invited) * 100).toFixed(3)}%`;
  return (
    <div className="wt-v wt-gv" data-view="guests" data-on="1" aria-hidden="true">
      <div className="wt-head">
        <p className="wt-h">
          <span className="wt-n" data-n="guests" data-eighty="guests">
            {g.coming}
          </span>{" "}
          <span className="wt-hw">coming to dinner</span> <span className="wt-of">of {g.invited} invited</span>
        </p>
        <p className="wt-q">
          Including the two of you. {VENUE} seats {VENUE_SEATS}.
        </p>
      </div>
      <div className="wt-work">
        <ul className="wt-list">
          {SHOWN.map((id, i) => {
            const h = household(id);
            const r = replyOf(id, "before");
            return (
              <li key={id} className={`wt-row${i >= 5 ? " wt-row-x" : ""}`} data-hh={id}>
                <span className="wt-row-t">
                  <span className="wt-row-n">{h.name}</span>
                  <span className="wt-row-p">{names(h)}</span>
                </span>
                <Status r={r} />
              </li>
            );
          })}
        </ul>
        <aside className="wt-side wt-tally">
          <p className="wt-side-k">Replies</p>
          <div className="wt-meter" aria-hidden="true">
            <span className="wt-seg wt-seg-c" data-seg="coming" style={{ width: pct(g.coming) }} />
            <span className="wt-seg wt-seg-x" data-seg="cannot" style={{ width: pct(g.cannot) }} />
            <span className="wt-seg wt-seg-n" data-seg="none" style={{ width: pct(g.none) }} />
            <span className="wt-cap" style={{ left: pct(VENUE_SEATS) }} />
          </div>
          <ul className="wt-legend">
            <li>
              <i className="wt-key wt-key-c" />
              <span>Coming</span>
              <b data-n="coming">{g.coming}</b>
            </li>
            <li>
              <i className="wt-key wt-key-x" />
              <span>Cannot come</span>
              <b data-n="cannot">{g.cannot}</b>
            </li>
            <li>
              <i className="wt-key wt-key-n" />
              <span>No reply yet</span>
              <b data-n="none">{g.none}</b>
            </li>
          </ul>
          <p className="wt-side-s">
            <i className="wt-cap-k" />
            {VENUE} seats {VENUE_SEATS}
          </p>
          <div className="wt-side-rule" />
          <p className="wt-side-k">At dinner</p>
          <p className="wt-side-v" data-n="adults">
            {g.adults} adults and {g.children} children
          </p>
          <p className="wt-side-k">
            Still to reply <span data-n="waiting">{WAITING.length} households</span>
          </p>
          <ul className="wt-wait">
            {WAITING.map((id) => (
              <li key={id} data-wait={id}>
                {household(id).name}
              </li>
            ))}
          </ul>
        </aside>
        {/* The Lynches' own reply, on their link: it rises from their row and folds back into it. */}
        <div className="wt-reply" data-reply="" data-film-cover="">
          <div className="wt-reply-paper">
            <p className="wt-rp-k">Mara &amp; Finn · 18 September 2027</p>
            <p className="wt-rp-t">{lynch.name}</p>
            <p className="wt-rp-s">One reply for all four of you</p>
            <ul className="wt-rp-l">
              {lynch.people.map((x) => (
                <li key={x.name}>
                  <span>{x.name}</span>
                  <span className="wt-rp-c" data-tick="">
                    <i className="wt-rp-box">
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2.5 6.4 5 8.8 9.6 3.6" pathLength={1} />
                      </svg>
                    </i>
                    Coming
                  </span>
                </li>
              ))}
            </ul>
            <span className="wt-rp-b" data-btn="send">
              Send reply
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What the Guests view says, for the visually hidden description of the rest picture. */
export const guestsWords = () => {
  const g = FINAL.guests;
  return `Guests: ${g.coming} coming to dinner of ${g.invited} invited, including the two of you. ${g.cannot} cannot come and ${g.none} have not replied yet. ${VENUE} seats ${VENUE_SEATS}.`;
};
