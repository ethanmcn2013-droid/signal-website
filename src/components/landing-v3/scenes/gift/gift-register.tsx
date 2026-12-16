/**
 * The venue's register, as a card beside the couple's phone through act two. Hand-placed, not from the
 * canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The register
 * card", with the page review's fixes (review-page-visual.md, item 4).
 *
 * On the stage canvas left of the phone, on the ink ground; from 1080px down a full-width row under the
 * phone. Styles in gift-handover.css (.gi-reg). From the arrive beat it waits at 60%, "Not started"; at the
 * end it comes to full strength and the film flips data-state to "started": the state goes first and large,
 * an indigo pill, a drawn hairline, this plan's square filled indigo, and the count.
 */
import { REGISTER, VENUE, startedLine } from "./gift-data";

export function GiftRegister() {
  const row = REGISTER[0];
  return (
    <div className="gi-reg" data-reg="" data-state="not" aria-hidden="true">
      <p className="gi-reg-k">{VENUE} · Your register</p>
      <div className="gi-reg-state">
        <span className="gi-reg-s" data-s="not">
          {row.status}
        </span>
        <span className="gi-reg-s is-on" data-s="started">
          <span className="gi-reg-pill">Started</span>
          just now
        </span>
        <i className="gi-reg-line" data-reg-line="" />
      </div>
      <div className="gi-reg-row">
        <span className="gi-reg-who">
          <b>{row.names}</b>
          <span>{row.wedding}</span>
        </span>
        <span className="gi-reg-end">
          <i className="gi-reg-sq" data-reg-sq="" />
          <span className="gi-reg-n">
            <span data-s="not">{startedLine("given")}</span>
            <span data-s="started">{startedLine("started")}</span>
          </span>
        </span>
      </div>
    </div>
  );
}
