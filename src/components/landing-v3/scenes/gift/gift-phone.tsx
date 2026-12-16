/**
 * The couple's phone in the gift hand-over: the lock screen and its notification, the page the plan
 * arrives on, and their first plan screen. Hand-placed, not from the canvas port. Keep this file when
 * re-porting.
 *
 * Markup only. The film (gift-handover.tsx) writes every state on the data-* hooks; styles are in
 * gift-handover.css (.gh-phone), drawn in the same CSS style as the Timeline section's phone. The screen
 * is laid out at phone size, in --pu (one point of a 418-wide phone), with type never under 13px.
 */
import { DATE, NAMES, NOTIFICATION, PAGE_HEAD, TODOS, VENUE, daysToGo } from "./gift-data";

function Status() {
  return (
    <div className="gh-status" aria-hidden="true">
      <span className="gh-st-time">18:40</span>
      <span className="gh-st-sys">
        <span className="gh-st-sig">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="gh-st-batt">
          <i />
        </span>
      </span>
    </div>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M2.4 6.3 4.9 8.7 9.6 3.6" />
    </svg>
  );
}

export function GiftPhone() {
  return (
    <div className="gh-phone" data-phone="">
      <i className="gh-ph-band" />
      <i className="gh-ph-bezel" />
      <div className="gh-screen" data-screen="">
        {/* asleep, then woken by the notification */}
        <div className="gh-lock" data-layer="lock">
          <i className="gh-lock-glow" />
          <div className="gh-lock-clock">
            <span className="gh-lock-d">Thursday 15 April</span>
            <span className="gh-lock-t">18:40</span>
          </div>
        </div>
        <div className="gh-notif" data-notif="">
          <i className="gh-notif-ic" />
          <span className="gh-notif-x">
            <span className="gh-notif-k">
              Signal Studio <span>now</span>
            </span>
            <span className="gh-notif-t">{NOTIFICATION}</span>
          </span>
        </div>
        {/* the couple's page: the plan arrives sealed */}
        <div className="gh-page" data-layer="page">
          <div className="gh-page-head">
            <span className="gh-page-k">For {NAMES}</span>
            <p className="gh-page-h">{PAGE_HEAD}</p>
          </div>
          <div className="gh-pslot" data-slot="phone">
            <i className="gh-pool" data-pool="phone" />
          </div>
          <div className="gh-page-foot">
            <span className="gh-hint" data-hint="">
              <i />
              Open it
            </span>
            <span className="gh-acts" data-acts="">
              <span className="gh-pbtn" data-btn="turn">
                Turn it over
              </span>
              <span className="gh-pbtn is-solid" data-btn="start">
                Start your plan
              </span>
            </span>
          </div>
        </div>
        {/* the card's paper, grown to the screen */}
        <i className="gh-sheet" data-sheet="" />
        {/* their first plan screen */}
        <div className="gh-plan" data-layer="plan">
          <div className="gh-plan-in" data-plan-in="">
            <span className="gh-plan-k">Your wedding plan</span>
            <p className="gh-plan-n">{NAMES}</p>
            <span className="gh-plan-d">{DATE}</span>
            <p className="gh-plan-c">
              <b>{daysToGo()}</b> days to go
            </p>
            <span className="gh-plan-k">First things</span>
            <ul className="gh-todo">
              {TODOS.map((t) => (
                <li key={t.label} className={t.done ? "is-done" : undefined}>
                  <i className="gh-todo-b">{t.done ? <Tick /> : null}</i>
                  <span>{t.label}</span>
                </li>
              ))}
            </ul>
            <div className="gh-keep">
              <div className="gh-mslot" data-slot="mini" />
              <div className="gh-keep-x">
                <span className="gh-keep-t">Your card</span>
                <span className="gh-keep-s">From {VENUE}</span>
                <span className="gh-pbtn is-sm" data-btn="mini-turn">
                  Turn it over
                </span>
              </div>
            </div>
          </div>
          <span className="gh-frame-line" data-frame="">
            <svg className="gh-frame-svg" aria-hidden="true" focusable="false">
              <rect x="0.5" y="0.5" width="100%" height="100%" rx="10" pathLength={1} data-frame-rect="" />
            </svg>
            <svg className="gh-lock-g" viewBox="0 0 12 14" aria-hidden="true" focusable="false">
              <rect x="1.5" y="6" width="9" height="7" rx="1.6" />
              <path d="M3.6 6V4.2a2.4 2.4 0 0 1 4.8 0V6" />
            </svg>
          </span>
        </div>
        <Status />
      </div>
      <i className="gh-ph-island" />
      <i className="gh-ph-home" />
    </div>
  );
}
