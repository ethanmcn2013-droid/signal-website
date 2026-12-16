/**
 * The couple's welcome screen: the card's paper, grown into a place of their own. Hand-placed, not from the
 * canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The welcome
 * screen (design brief)".
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-wel). Their names and
 * date, the countdown ring at the centre, two first steps, and one line on privacy. The countdown is the
 * days from booking to the wedding (gift-data.ts COUNTDOWN), never typed. All of it is aria-hidden; the real
 * "See their card" button sits over it on the phone's own layer (gift-phone.tsx).
 */
import { COUNTDOWN, COUPLE, VENUE, WEDDING_LONG } from "./gift-data";
import { OrchardMark } from "./gift-email";

/** The ring: 216 across, a 2pt track. */
export const RING_R = 107;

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

/** The one venue touch: a faint orchard branch, drawn in line, behind their names and off the top right. */
function Branch() {
  return (
    <svg className="gi-branch" viewBox="0 0 200 150" aria-hidden="true" focusable="false">
      <path d="M200 18C168 26 140 40 116 60S74 102 46 120 12 140 2 146" />
      <path d="M150 36c-4-14 2-26 14-32 2 14-4 26-14 32Z" />
      <path d="M130 48c-16-2-26 6-30 18 14 2 24-6 30-18Z" />
      <path d="M112 64c-2-16 6-28 18-32 0 14-6 26-18 32Z" />
      <path d="M90 82c-16 0-26 8-28 20 14 0 24-8 28-20Z" />
      <path d="M72 96c-2-14 4-26 16-30 0 12-6 24-16 30Z" />
      <path d="M176 26c6-12 18-16 28-12-4 12-16 16-28 12Z" />
      <circle cx="104" cy="78" r="7" />
      <path d="M104 71c0-4 2-7 5-9" />
      <circle cx="160" cy="44" r="6" />
    </svg>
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

export function GiftWelcome() {
  return (
    <div className="gi-wel" data-layer="welcome">
      <div className="gi-wel-in" aria-hidden="true">
        <Branch />
        <span className="gi-wel-seal" data-part="">
          <OrchardMark />
        </span>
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
          <svg className="gi-ring-svg" viewBox="0 0 216 216" aria-hidden="true" focusable="false">
            <circle className="gi-ring-track" cx="108" cy="108" r={RING_R} pathLength={1} data-ring="" />
            {/* Today: one filled dot at 12 o'clock, where the 553 days begin. */}
            <circle className="gi-ring-dot" cx="108" cy={108 - RING_R} r="4" data-ring-dot="" />
          </svg>
          <span className="gi-ring-today" data-ring-day="">
            today
          </span>
          <span className="gi-ring-x">
            <b data-count="" data-n={COUNTDOWN}>
              {COUNTDOWN}
            </b>
            <span>days to go</span>
          </span>
        </div>
        <p className="gi-wel-k" data-part="">
          When you&rsquo;re ready
        </p>
        <div className="gi-steps" data-part="">
          <div className="gi-step" data-step="budget">
            <span className="gi-step-ic">
              <BudgetIcon />
            </span>
            <span className="gi-step-x">
              <b>Set your budget</b>
              <span>Start with one number.</span>
            </span>
          </div>
          <div className="gi-step" data-step="timeline">
            <span className="gi-step-ic">
              <TimelineIcon />
            </span>
            <span className="gi-step-x">
              <b>Start your timeline</b>
              <span>Add your first moment.</span>
            </span>
          </div>
        </div>
        <p className="gi-wel-priv" data-part="">
          <span>
            <LockGlyph className="gi-lock-g" />
            Private to you two.
          </span>
          <span>{VENUE} never sees your plans.</span>
        </p>
      </div>
    </div>
  );
}
