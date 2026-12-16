/**
 * The couple's welcome screen: the card's paper, grown into a place of their own. Hand-placed, not from the
 * canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The welcome
 * screen (design brief)".
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-wel). Their names and
 * date, the countdown ring at the centre, two first steps, and one line on privacy. The countdown is the
 * days from booking to the wedding (gift-data.ts COUNTDOWN), never typed. Every part is aria-hidden except
 * `live`: the real "See their card" button the section passes in once the film has ended.
 */
import type { ReactNode } from "react";
import { COUNTDOWN, COUPLE, VENUE, WEDDING_LONG } from "./gift-data";

/** The ring's circumference at r = 97 (196 across, a 2pt stroke inside). */
export const RING_R = 97;

function BudgetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4.5 8.5h13a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9a2.5 2.5 0 0 1 2.5-2.5h10.5" />
      <path d="M16 14.25h1.5" />
    </svg>
  );
}

function TimelineIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="6" cy="6.5" r="2.25" />
      <path d="M6 8.75v6.5" />
      <circle cx="6" cy="17.5" r="2.25" />
      <path d="M11 6.5h9M11 17.5h6" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="gi-step-go" viewBox="0 0 8 14" aria-hidden="true" focusable="false">
      <path d="M1.5 1.5 6.5 7l-5 5.5" />
    </svg>
  );
}

/** The couple's names with the card's indigo ampersand. */
export function Names({ text = COUPLE }: { text?: string }) {
  const [a, b] = text.split(/\s*&\s*/);
  return (
    <>
      {a}
      <span className="gi-amp"> &amp; </span>
      {b}
    </>
  );
}

export function LockGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 14 16" aria-hidden="true" focusable="false">
      <rect x="1.75" y="7" width="10.5" height="7.5" rx="2" />
      <path d="M4.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
    </svg>
  );
}

export function GiftWelcome({ live }: { live?: ReactNode }) {
  return (
    <div className="gi-wel" data-layer="welcome">
      <div className="gi-wel-in" aria-hidden="true">
        <p className="gi-wel-gift" data-part="">
          A gift from {VENUE}
        </p>
        <p className="gi-wel-n" data-part="">
          <Names />
        </p>
        <p className="gi-wel-d" data-part="">
          {WEDDING_LONG}
        </p>
        <div className="gi-ring" data-part="">
          <svg className="gi-ring-svg" viewBox="0 0 196 196" aria-hidden="true" focusable="false">
            <circle className="gi-ring-track" cx="98" cy="98" r={RING_R} />
            <circle className="gi-ring-arc" cx="98" cy="98" r={RING_R} pathLength={1} data-ring="" />
            <circle className="gi-ring-dot" cx={98 + RING_R} cy="98" r="4.5" data-ring-dot="" />
          </svg>
          <span className="gi-ring-x">
            <b data-count="" data-n={COUNTDOWN}>
              {COUNTDOWN}
            </b>
            <span>days to go</span>
          </span>
        </div>
        <div className="gi-steps">
          <div className="gi-step" data-part="" data-step="budget">
            <span className="gi-step-ic">
              <BudgetIcon />
            </span>
            <span className="gi-step-x">
              <b>Set your budget</b>
              <span>Start with one number.</span>
            </span>
            <Chevron />
          </div>
          <div className="gi-step" data-part="" data-step="timeline">
            <span className="gi-step-ic">
              <TimelineIcon />
            </span>
            <span className="gi-step-x">
              <b>Start your timeline</b>
              <span>Add your first moment.</span>
            </span>
            <Chevron />
          </div>
        </div>
        <p className="gi-wel-priv" data-part="">
          <LockGlyph className="gi-lock-g" />
          <span>
            {VENUE} sees that you started.
            <br />
            Never what you plan.
          </span>
        </p>
      </div>
      <div className="gi-wel-live">{live}</div>
    </div>
  );
}
