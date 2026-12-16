/**
 * The email the couple open: an envelope for a wedding invitation, not a product's notice. Hand-placed, not
 * from the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md,
 * "The email (design brief)".
 *
 * On the phone's screen canvas (393 x 852 points), styles in gift-handover.css (.gi-mail). A mail app's bare
 * frame: a back chevron, the sender, and one card of warm paper. The sealed envelope in the card is a place
 * (data-slot="mail"): the couple's own GiftCard, on the layer above, sits exactly there, so when the email
 * slides away the same envelope stays and opens.
 */
import { COUPLE, VENUE } from "./gift-data";
import { Names } from "./gift-welcome";

export function GiftEmail() {
  return (
    <div className="gi-mail" data-layer="mail">
      <div className="gi-mail-bar">
        <svg className="gi-mail-back" viewBox="0 0 12 20" aria-hidden="true" focusable="false">
          <path d="M10 2 2 10l8 8" />
        </svg>
      </div>
      <div className="gi-mail-from">
        <span className="gi-mail-who">
          <b>{VENUE}</b>
          <span>to {COUPLE}</span>
        </span>
      </div>
      <div className="gi-mail-card" data-mail-card="">
        <p className="gi-mail-k">{VENUE}</p>
        <div className="gi-mail-env" data-slot="mail" data-artwork="" />
        <p className="gi-mail-n">
          <Names />,
        </p>
        <p className="gi-mail-p">Congratulations from all of us at {VENUE}. We&rsquo;ve made you a private place to plan your wedding, together.</p>
        <span className="gi-mail-btn" data-btn="open">
          Open your plan
        </span>
        <p className="gi-mail-f">
          A gift from {VENUE}.<br />
          Made with Signal Studio.
        </p>
      </div>
    </div>
  );
}
