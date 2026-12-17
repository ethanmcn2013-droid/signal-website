/**
 * Act one of the gift: The Orchard's desk, the whole stage. Hand-placed, not from the canvas port. Keep this
 * file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "Act one: the desk".
 *
 * Markup only, laid out on the stage canvas (1440 x 810) by gift-handover.css (.gi-desk); from 1080px down
 * the same markup takes the compact layout. The film (gift-handover.tsx) writes every state on the data-*
 * hooks. One button whose label changes: Make their plan, Send invite, Invite sent. The card is the desk's
 * own GiftCard, in its slot; the film scales it to the slot (1.35 on the stage) and, sent, into the receipt.
 * Sent, it scales down into the receipt: the same sealed envelope, small, with "Sent to Mara & Finn" under it, so
 * the send has a payoff and the venue chapter's last picture is whole.
 */
import { GiftCard } from "./gift-card";
import { COUPLE_EMAIL, NAMES, PLAN_INDEX, PLAN_NO, VENUE, YEAR, squares, tally } from "./gift-data";

/** An envelope, drawn in two strokes. */
export function EnvelopeGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 16" aria-hidden="true" focusable="false">
      <rect x="1.25" y="1.25" width="17.5" height="13.5" rx="2.25" />
      <path d="M2 2.4 10 8.6l8-6.2" />
    </svg>
  );
}

/** A tick, drawn by its stroke (pathLength 1, so the film can draw it in). */
export function TickGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.2 8.4 6.6 11.6 12.8 4.6" pathLength={1} />
    </svg>
  );
}

export function GiftDesk() {
  const before = squares("before");
  const t = tally("before");
  const left = String(t.left);
  const next = String(t.left - 1);
  return (
    <div className="gi-desk" data-desk="" aria-hidden="true">
      <div className="gi-bar">
        <span className="gi-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="gi-bar-t">{VENUE}</span>
        <span className="gi-clock">
          <span className="gi-clock-k">At the desk</span>
          <b data-clock="">0:00</b>
        </span>
      </div>
      <div className="gi-desk-in">
        <div className="gi-form" data-form="">
          <p className="gi-k">
            Give a plan · Plan {PLAN_NO} of {YEAR.total}
          </p>
          <div className="gi-fields" data-fields="">
            <div className="gi-fl">
              <span className="gi-lab">Who is it for</span>
              <span className="gi-field" data-field="names">
                <span className="gi-val" data-val="" />
                <i className="gi-caret" />
                <span className="gi-ph">Their names</span>
              </span>
            </div>
            <div className="gi-fl">
              <span className="gi-lab">Their wedding date</span>
              <span className="gi-field" data-field="date">
                <span className="gi-val" data-val="" />
                <i className="gi-caret" />
                <span className="gi-ph">Day, month and year</span>
              </span>
            </div>
          </div>
          <div className="gi-to" data-to="">
            <span className="gi-lab">Send it to</span>
            <span className="gi-to-line">
              <EnvelopeGlyph className="gi-env-g" />
              <span>{COUPLE_EMAIL}</span>
            </span>
          </div>
          <span className="gi-btn" data-btn="" data-label="make" data-clip="ok">
            <span className="gi-btn-l" data-l="make">
              Make their plan
            </span>
            <span className="gi-btn-l" data-l="send">
              Send invite
            </span>
            <span className="gi-btn-l" data-l="sent">
              <TickGlyph className="gi-tick" />
              Invite sent
            </span>
          </span>
        </div>
        <div className="gi-slot" data-slot="desk" data-artwork="">
          <i className="gi-pool" />
          <GiftCard className="gi-dcard" />
          <div className="gi-rcpt" data-rcpt="">
            {/* The receipt's envelope box: the desk's own envelope comes to rest in it (eval run 2). */}
            <span className="gi-rcpt-env" data-rcpt-env="" />
            <span className="gi-rcpt-t" data-rcpt-t="">
              <TickGlyph className="gi-rcpt-tick" />
              Sent to {NAMES}
            </span>
            <span className="gi-rcpt-s" data-rcpt-s="">
              From {VENUE}, just now
            </span>
          </div>
        </div>
        <div className="gi-year">
          <div className="gi-year-top">
            <span className="gi-fig">
              <span className="gi-fig-n" data-fig="" data-left={left}>
                <span>{left.slice(0, 1)}</span>
                <span className="gi-roll">
                  <span data-roll="old">{left.slice(1)}</span>
                  <span data-roll="new">{next.slice(1)}</span>
                </span>
              </span>
              <span className="gi-fig-u">Left of {YEAR.total}</span>
            </span>
            <span className="gi-legend">
              Started <b data-n="started">{t.started}</b>
              <i>·</i>
              <span className="gi-lg-b">
                Not started <b data-n="outlined">{t.outlined}</b>
              </span>
            </span>
          </div>
          <div className="gi-squares">
            {before.map((s, i) => (
              <i key={i} className={`gi-sq is-${s}`} data-sq={i === PLAN_INDEX ? "plan" : undefined} data-row={Math.floor(i / 10)}>
                {i === PLAN_INDEX ? <i className="gi-ring" /> : null}
              </i>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
