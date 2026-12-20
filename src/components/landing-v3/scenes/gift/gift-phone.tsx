/**
 * Act two of the gift: the couple's phone. Hand-placed, not from the canvas port. Keep this file when
 * re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "Act two: the phone".
 *
 * The device is drawn in its own points (421 x 880: a 393 x 852 screen in a 14pt band), in the style of the
 * Timeline's phone, and scaled whole to the height its box gives it (gift-handover.css, .gi-dev): 760 canvas
 * pixels on the stage, the frame's height from 1080px down. So the screen is a second fixed canvas: every
 * size on it is an iPhone point, and nothing on it is set under 19pt.
 *
 * The screens, bottom to top: the lock screen on their own photo, with Signal Studio's notification (here), the email (gift-email.tsx), the
 * paper the card grows into, the card's own layer (the couple's GiftCard: small in the email, then opened in
 * the middle), the welcome screen (gift-welcome.tsx), and the status bar over all of them.
 */
import type { CSSProperties } from "react";
import { GiftCard } from "./gift-card";
import { GiftEmail, Seal, StudioMark } from "./gift-email";
import { GiftWelcome } from "./gift-welcome";
import { LOCK_DATE, LOCK_TIME, NOTE_BODY, NOTE_TITLE, STUDIO, WALLPAPER, WALLPAPER_SET } from "./gift-data";

/** The device's own canvas, in points. It carries the kit's .fc-in so canvasK (and the legibility check)
 *  measure text on the screen at the size it is drawn. */
const DEV = { "--fc-w": "421px", "--fc-h": "880px" } as CSSProperties;

function Status() {
  return (
    <div className="gi-status" data-status="">
      <span className="gi-st-time">{LOCK_TIME}</span>
      <span className="gi-st-sys">
        <span className="gi-st-sig">
          <i />
          <i />
          <i />
          <i />
        </span>
        <svg className="gi-st-wifi" viewBox="0 0 17 12" aria-hidden="true">
          <circle cx="8.5" cy="12" r="2.95" fill="currentColor" />
          <circle cx="8.5" cy="12" r="6.5" stroke="currentColor" strokeWidth="2.7" fill="none" />
          <circle cx="8.5" cy="12" r="11.025" stroke="currentColor" strokeWidth="2.35" fill="none" />
        </svg>
        <span className="gi-st-batt">
          <i />
        </span>
      </span>
    </div>
  );
}

/** The notification's thumbnail: the corner of the sealed envelope, with the same "&" seal as the email's. */
function EnvelopeThumb() {
  return (
    <span className="gi-nt-thumb">
      <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <path d="M0 6 20 22 40 6" />
      </svg>
      <Seal className="gi-nt-seal" />
    </span>
  );
}

/**
 * The notification, as iOS 18 sets one on the lock screen: the app's icon at the leading edge, the app's name
 * and "now" on the first line, then the title and the body; the attachment's thumbnail at the trailing edge.
 * Signal Studio sends the email, so the notification is Signal Studio's. Every size is iOS's in proportion,
 * scaled with the film's larger type (gift-handover.css, .gi-notif).
 */
export function GiftNotification() {
  return (
    <div className="gi-notif" data-notif="">
      <StudioMark tile className="gi-nt-ic" />
      <span className="gi-nt-x">
        <span className="gi-nt-row">
          <span className="gi-nt-app">{STUDIO}</span>
          <span className="gi-nt-now">now</span>
        </span>
        <span className="gi-nt-t">{NOTE_TITLE}</span>
        <span className="gi-nt-body">
          <span className="gi-nt-b">{NOTE_BODY}</span>
          <EnvelopeThumb />
        </span>
      </span>
    </div>
  );
}

function LockScreen() {
  return (
    <div className="gi-lock" data-layer="lock">
      <picture>
        <source media="(min-width: 1081px) and (prefers-reduced-motion: no-preference)" srcSet="/landing/gift/lock-desktop.webp" />
        <img className="gi-lock-wall" src={WALLPAPER} srcSet={WALLPAPER_SET} sizes="(max-width: 760px) 340px, 393px" alt="" decoding="async" loading="lazy" draggable={false} />
      </picture>
      <i className="gi-lock-shade" />
      <div className="gi-lock-clock" data-lock-clock="">
        <span className="gi-lock-d">{LOCK_DATE}</span>
        <span className="gi-lock-t">{LOCK_TIME}</span>
      </div>
      <span className="gi-lock-btn is-l">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M9 3h6l-1 5h-4zM10 8h4v12a2 2 0 0 1-4 0z" />
        </svg>
      </span>
      <span className="gi-lock-btn is-r">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="13" r="3.4" />
        </svg>
      </span>
      <GiftNotification />
    </div>
  );
}

/** The device and its screens. The visitor's "See Mara & Finn's card" button sits under the film bar (gift-handover.tsx). */
export function GiftPhone() {
  return (
    <div className="gi-phone" data-phone="">
      <div className="gi-dev fc-in" style={DEV}>
        <i className="gi-key is-a" aria-hidden="true" />
        <i className="gi-key is-b" aria-hidden="true" />
        <i className="gi-key is-c" aria-hidden="true" />
        <i className="gi-key is-d" aria-hidden="true" />
        <i className="gi-band" aria-hidden="true" />
        <i className="gi-bezel" aria-hidden="true" />
        <div className="gi-scr" data-screen="lock">
          <div className="gi-scr-art" aria-hidden="true">
            <LockScreen />
            <i className="gi-ground" data-layer="ground" />
            <GiftEmail />
            <i className="gi-sheet" data-layer="sheet" />
            <div className="gi-pcard" data-layer="pcard" data-artwork="">
              <GiftCard />
            </div>
          </div>
          <GiftWelcome />
          <div className="gi-scrim" data-layer="scrim" aria-hidden="true" />
          <div aria-hidden="true" data-artwork="">
            <Status />
          </div>
        </div>
        <i className="gi-island" aria-hidden="true" />
        <i className="gi-home" aria-hidden="true" />
      </div>
    </div>
  );
}
