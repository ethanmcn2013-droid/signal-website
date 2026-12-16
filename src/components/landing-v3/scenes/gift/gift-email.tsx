/**
 * The email the couple open: a wedding invitation's envelope, not a product's notice. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The
 * email", with the first-impression review's fixes (review-first-impression.md, section 2).
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-mail). A mail app's
 * header (The Orchard's own mark, its name, the time, the subject) on the same warm paper as the letter: one
 * sealed envelope, the greeting "Mara & Finn,", three lines, an indigo pill. The Orchard is named once
 * in the header and once in the letter. The envelope's place (data-slot="mail") is where the opening starts.
 */
import { COUPLE, LOCK_TIME, SUBJECT, VENUE } from "./gift-data";
import { Names } from "./gift-welcome";

/** The "&" seal: the card's indigo wax seal, flat. It belongs to the envelope alone. */
export function Seal({ className }: { className?: string }) {
  return (
    <span className={`gi-seal${className ? ` ${className}` : ""}`}>
      <span>&amp;</span>
    </span>
  );
}

/**
 * The Orchard's own mark: an "O" in the card's display face inside a circle, warm ink on cream with a hairline.
 * Invented for the sample venue; no real venue's logo. `tile` is the notification's app icon (a rounded square).
 */
export function OrchardMark({ className, tile }: { className?: string; tile?: boolean }) {
  return (
    <span className={`gi-om${tile ? " is-tile" : ""}${className ? ` ${className}` : ""}`}>
      <span>O</span>
    </span>
  );
}

/** A still envelope, drawn: warm paper tilted a little, its flap, the seal pressed into the flap's point. */
export function MailEnvelope() {
  return (
    <span className="gi-menv">
      <span className="gi-menv-in">
        <i className="gi-menv-flap" />
        <Seal className="gi-menv-seal" />
      </span>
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
          <OrchardMark className="gi-mail-av" />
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
