/**
 * The email the couple open: a wedding invitation's envelope, not a product's notice. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The
 * email", with the first-impression review's fixes (review-first-impression.md, section 2).
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-mail). A mail app's
 * header (the venue's seal, its name, the time, the subject), then warm paper to the screen's edges: one
 * envelope addressed to Mara & Finn, the salutation, three lines, an indigo pill. The Orchard is named once
 * in the header and once in the letter. The envelope's place (data-slot="mail") is where the opening starts.
 */
import { COUPLE, LOCK_TIME, SUBJECT, VENUE } from "./gift-data";
import { Names } from "./gift-welcome";

/** The "&" seal: the card's indigo seal, flat, as an avatar and on the envelope. */
export function Seal({ className }: { className?: string }) {
  return (
    <span className={`gi-seal${className ? ` ${className}` : ""}`}>
      <span>&amp;</span>
    </span>
  );
}

/** A still envelope, drawn: warm paper, its flap, the seal at the point, their names. `small` has no words. */
export function MailEnvelope({ small }: { small?: boolean }) {
  return (
    <span className={`gi-menv${small ? " is-sm" : ""}`}>
      <i className="gi-menv-flap" />
      {small ? <i className="gi-menv-dot" /> : <Seal className="gi-menv-seal" />}
      {small ? null : (
        <span className="gi-menv-n">
          <Names />
        </span>
      )}
    </span>
  );
}

export function GiftEmail() {
  return (
    <div className="gi-mail" data-layer="mail">
      <div className="gi-mail-head">
        <div className="gi-mail-bar">
          <svg className="gi-mail-back" viewBox="0 0 12 20" aria-hidden="true" focusable="false">
            <path d="M10 2 2 10l8 8" />
          </svg>
        </div>
        <div className="gi-mail-from">
          <Seal className="gi-mail-av" />
          <b>{VENUE}</b>
          <span>{LOCK_TIME}</span>
        </div>
        <p className="gi-mail-s">{SUBJECT}</p>
      </div>
      <div className="gi-mail-body">
        <div className="gi-mail-env" data-slot="mail">
          <MailEnvelope />
        </div>
        <p className="gi-mail-n">
          <Names text={COUPLE} />,
        </p>
        <p className="gi-mail-p">
          Congratulations from all of us at {VENUE}. We&rsquo;ve made you a private place to plan your wedding, together.
        </p>
        <span className="gi-mail-btn" data-btn="open">
          Open your plan
        </span>
        <p className="gi-mail-f">Made with Signal Studio</p>
      </div>
    </div>
  );
}
