/**
 * The Money tool, drawn for the page: the budget, the six costs and the share paid. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/02-wedding-tools.md, s. 4.
 *
 * Markup only, drawn at the film's first picture: dinner priced for 76, nothing paid to the photographer.
 * The film (wedding-tools.tsx) changes it through [data-n], [data-cost], [data-ring] and [data-eighty].
 */
import { BUDGET, FINAL, PAYMENT, dinnerFor, euro, money } from "./tools-data";

/** The ring's geometry, in its own 96-unit box: a 10-unit stroke. */
export const RING = { r: 43, c: 2 * Math.PI * 43 };

export function MoneyView() {
  const m = money("before", false);
  const d = dinnerFor("before");
  return (
    <div className="wt-v wt-mv" data-view="money" data-on="0" aria-hidden="true">
      <div className="wt-head">
        <p className="wt-h">
          <span className="wt-hw">About</span>{" "}
          <span className="wt-n" data-n="under">
            {euro(m.under)}
          </span>{" "}
          <span className="wt-hw">under</span> <span className="wt-of">a {euro(BUDGET)} budget</span>
        </p>
        <p className="wt-q">
          Planned <span data-n="planned">{euro(m.planned)}</span>
        </p>
      </div>
      <div className="wt-work">
        <ul className="wt-list wt-costs">
          {m.rows.map((r) => (
            <li key={r.key} className="wt-row wt-cost" data-cost={r.key}>
              <span className="wt-row-t">
                <span className="wt-row-n">{r.name}</span>
                {r.key === "dinner" ? (
                  <span className="wt-row-p">
                    <span className="wt-80" data-eighty="dinner">
                      <span data-n="dinner-n">{d.people}</span> for dinner
                    </span>
                    , <span data-n="dinner-d">{r.detail}</span>
                  </span>
                ) : (
                  <span className="wt-row-p">{r.detail}</span>
                )}
              </span>
              <span className="wt-cost-s">
                {r.key === "photo" ? (
                  <>
                    <span className="wt-pay" data-btn="pay">
                      Mark as paid
                    </span>
                    <span className="wt-paid" data-paid="">
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2.5 6.4 5 8.8 9.6 3.6" pathLength={1} />
                      </svg>
                      {euro(PAYMENT.amount)} paid
                    </span>
                  </>
                ) : r.paid >= r.amount ? (
                  <span className="wt-paid is-on">
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 6.4 5 8.8 9.6 3.6" pathLength={1} />
                    </svg>
                    Paid
                  </span>
                ) : r.paid > 0 ? (
                  <span className="wt-part">{euro(r.paid)} paid</span>
                ) : null}
              </span>
              <span className="wt-amt" data-n={r.key === "dinner" ? "dinner-amt" : undefined}>
                {euro(r.amount)}
              </span>
            </li>
          ))}
        </ul>
        <aside className="wt-side wt-paidbox">
          <p className="wt-side-k">Paid so far</p>
          <div className="wt-ring" data-ring="">
            <svg viewBox="0 0 96 96" aria-hidden="true">
              <circle className="wt-ring-t" cx="48" cy="48" r={RING.r} />
              <circle className="wt-ring-f" cx="48" cy="48" r={RING.r} style={{ strokeDasharray: RING.c, strokeDashoffset: RING.c * (1 - m.paidPct / 100) }} />
            </svg>
            <span className="wt-ring-n">
              <span>
                <span data-n="pct">{m.paidPct}</span>%
              </span>
            </span>
          </div>
          <p className="wt-side-s">
            <span data-n="paid">{euro(m.paid)}</span> of <span data-n="planned2">{euro(m.planned)}</span>
          </p>
        </aside>
      </div>
    </div>
  );
}

export const moneyWords = () => {
  const m = FINAL.money;
  return `Money: about ${euro(m.under)} under a ${euro(BUDGET)} budget, ${euro(m.planned)} planned. Dinner and drinks for 80, 73 adults and 7 children, is ${euro(m.rows[1].amount)}. ${m.paidPct}% is paid so far, ${euro(m.paid)}.`;
};
