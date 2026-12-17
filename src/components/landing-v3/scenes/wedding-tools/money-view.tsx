/**
 * The Money tool, drawn for the page: the budget, the six costs and the share paid. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/02-wedding-tools.md, s. 4.
 *
 * Markup only, drawn at the film's first picture: dinner priced for 76, nothing paid to the photographer.
 * The film (wedding-tools.tsx) changes it through [data-n], [data-cost], [data-ring] and [data-eighty].
 *
 * Round 3, PR 5b (Ethan, 16 December 2026): the paid ring stands on the view's own ground, no card, in the head
 * beside the headline, 220px across on the 1440 canvas; the cost rows take the full width under it.
 */
import { BUDGET, FINAL, PAYMENT, dinnerFor, euro, money } from "./tools-data";

/** The ring's geometry, in its own 220-unit box: a 14-unit stroke, drawn 220px across on the canvas. */
export const RING = { box: 220, w: 14, r: 103, c: 2 * Math.PI * 103 };

export function MoneyView() {
  const m = money("before", false);
  const d = dinnerFor("before");
  const mid = RING.box / 2;
  return (
    <div className="wt-v wt-mv" data-view="money" data-on="0" aria-hidden="true">
      <div className="wt-head wt-mhead">
        <p className="wt-h">
          <span className="wt-hw">About</span>{" "}
          <span className="wt-n" data-n="under">
            {euro(m.under)}
          </span>{" "}
          {/* On a phone "under" moves down to the budget line, so the figure never leaves it alone on a line (eval run 1). */}
          <span className="wt-hw wt-hw-u">under</span>{" "}
          <span className="wt-of">
            <span className="wt-of-u">under </span>a {euro(BUDGET)} budget
          </span>
        </p>
        <p className="wt-q">
          Planned <span data-n="planned">{euro(m.planned)}</span>
        </p>
        <div className="wt-ringbox">
          <div className="wt-ring" data-ring="">
            <svg viewBox={`0 0 ${RING.box} ${RING.box}`} aria-hidden="true">
              <defs>
                <filter id="wt-ring-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="20" />
                </filter>
              </defs>
              <circle className="wt-ring-t" cx={mid} cy={mid} r={RING.r} />
              {/* The glow behind the part of the arc the payment adds (the "paid" beat): unseen at rest. */}
              <circle className="wt-ring-g" cx={mid} cy={mid} r={RING.r} filter="url(#wt-ring-glow)" style={{ strokeDasharray: `0 ${RING.c}` }} />
              <circle className="wt-ring-f" cx={mid} cy={mid} r={RING.r} style={{ strokeDasharray: RING.c, strokeDashoffset: RING.c * (1 - m.paidPct / 100) }} />
            </svg>
            <span className="wt-ring-n">
              <span className="wt-ring-p">
                <span data-n="pct">{m.paidPct}</span>
                <span className="wt-ring-pc">%</span>
              </span>
              <span className="wt-ring-w">paid</span>
            </span>
          </div>
          <p className="wt-ring-s">
            <span data-n="paid">{euro(m.paid)}</span> of <span data-n="planned2">{euro(m.planned)}</span>
          </p>
        </div>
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
                    {/* A part payment (eval run 1): the button says how much it marks paid, as the result does. */}
                    <span className="wt-pay" data-btn="pay">
                      Mark {euro(PAYMENT.amount)} paid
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
      </div>
    </div>
  );
}

export const moneyWords = () => {
  const m = FINAL.money;
  return `Money: about ${euro(m.under)} under a ${euro(BUDGET)} budget, ${euro(m.planned)} planned. Dinner and drinks for 80, 73 adults and 7 children, is ${euro(m.rows[1].amount)}. ${m.paidPct}% is paid so far, ${euro(m.paid)}.`;
};
