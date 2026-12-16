/**
 * The venue's register, as a small card beside the couple's phone (beat `register`). Hand-placed, not from
 * the canvas port. Keep this file when re-porting. Plan: landing-review/build/round-3/pr3-gift.md, "The
 * register card".
 *
 * On the stage canvas at 150, 300 (380 x 190), on the ink ground; from 1080px down a 56px strip above the
 * phone. Styles in gift-handover.css (.gi-reg). The film flips data-state from "not" to "started" and fills
 * this plan's square; the foot's count follows.
 */
import { REGISTER, VENUE, startedLine } from "./gift-data";

export function GiftRegister() {
  const row = REGISTER[0];
  return (
    <div className="gi-reg" data-reg="" data-state="not" aria-hidden="true">
      <p className="gi-reg-k">{VENUE} · Your register</p>
      <div className="gi-reg-row">
        <span className="gi-reg-who">
          <b>{row.names}</b>
          <span>{row.wedding}</span>
        </span>
        <i className="gi-reg-sq" data-reg-sq="" />
      </div>
      <div className="gi-reg-foot">
        <span className="gi-reg-s">
          <span data-s="not">{row.status}</span>
          <span data-s="started">{row.started}</span>
        </span>
        <span className="gi-reg-n">
          <span data-s="not">{startedLine("given")}</span>
          <span data-s="started">{startedLine("started")}</span>
        </span>
      </div>
    </div>
  );
}
