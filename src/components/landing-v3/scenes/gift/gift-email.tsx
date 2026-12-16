/**
 * The email the couple open: a wedding invitation's envelope, not a product's notice. Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The
 * email", with the first-impression reviews' fixes (v3/pr3-polish-2/review-first-impression-4.md).
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-mail). A mail app's
 * header (Signal Studio's mark, "The Orchard via Signal Studio", who it is to and the time, the subject) on
 * the same warm paper as the letter: one sealed envelope, the greeting, three lines, an indigo pill. Signal
 * Studio sends the email for the venue, so the avatar and the sender line agree. The envelope's place
 * (data-slot="mail") is where the opening starts.
 */
import { COUPLE, LOCK_TIME, STUDIO, SUBJECT, VENUE, VENUE_NB, WEDDING_LONG } from "./gift-data";
import { Names } from "./gift-welcome";

/**
 * The "&" seal: the card's own seal (gift-card.css .seal-face) at any size: a rounded indigo square lit from the
 * top left, a pressed inner square and a centred "&". Every size is a fraction of --gs, so it is the same seal
 * on the email's envelope (42pt) and in the notification's thumbnail (18pt) as on the card (56px).
 */
export function Seal({ className }: { className?: string }) {
  return (
    <span className={`gi-seal${className ? ` ${className}` : ""}`}>
      <span>&amp;</span>
    </span>
  );
}

/**
 * Signal Studio's mark: the ring and dot, drawn as the brand kit draws its app icon (public/brand/kit/svg/mark/
 * dot-ring-indigo.svg: a ring of radius 33.65 and stroke 4.7, a dot of radius 18, on white, in a 100 box).
 * `tile` is the notification's app icon (iOS's rounded square); otherwise a circle, the email's avatar.
 */
export function StudioMark({ className, tile }: { className?: string; tile?: boolean }) {
  return (
    <span className={`gi-sm${tile ? " is-tile" : ""}${className ? ` ${className}` : ""}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle className="gi-sm-ring" cx="50" cy="50" r="33.65" />
        <circle className="gi-sm-dot" cx="50" cy="50" r="18" />
      </svg>
    </span>
  );
}

/** A still envelope, drawn level: warm paper with a soft shadow, the flap's edges in 1pt lines, the "&" seal. */
export function MailEnvelope() {
  return (
    <span className="gi-menv">
      <span className="gi-menv-in">
        <i className="gi-menv-flap" />
        <svg className="gi-menv-lines" viewBox="0 0 240 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M1 1 120 93 239 1" />
        </svg>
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
          <StudioMark className="gi-mail-av" />
          <span className="gi-mail-who">
            <span className="gi-mail-name">
              <b>{VENUE}</b> via {STUDIO}
            </span>
            <span className="gi-mail-to">
              <span>To: {COUPLE}</span>
              <span>{LOCK_TIME}</span>
            </span>
          </span>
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
        <p className="gi-mail-d">{WEDDING_LONG}</p>
        <p className="gi-mail-p">
          Congratulations from all of us at {VENUE_NB}. We&rsquo;ve made you a private place to plan your wedding, together.
        </p>
        <span className="gi-mail-btn" data-btn="open">
          Open your plan
        </span>
        <p className="gi-mail-f">Made with Signal Studio</p>
      </div>
    </div>
  );
}
