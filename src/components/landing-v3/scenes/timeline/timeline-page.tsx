"use client";
/**
 * The guest Timeline page, drawn for the landing page at the size it is shown. Hand-placed, not from the
 * canvas port. Keep this file when re-porting.
 *
 * Plan: landing-review/build/05-timeline.md, section 3. One page in three states, all in this markup and
 * switched by guest-timeline.tsx (the film) through data attributes and a few inline styles:
 * - counting down: the names, the big counter (429 days until the wedding day), the wedding day and the
 *   seven moments, the fourth marked Next;
 * - today: the counter reads Today and the button reads Get directions;
 * - married: the names large, Married at The Orchard, the date, and the wedding photo at the right.
 * The header carries "Given by The Orchard" in every state: the venue's name on every guest's phone.
 *
 * It is laid out twice in guest-timeline.css: in a browser window from 1081px (the page in --pu, a point of a
 * 1680 x 478 page, never under 12px), and on a CSS-drawn iPhone to 1080px (--pu is a point of the 390-wide
 * screen, never under 13px). Its frame (the title strip, or the phone's band, bezel, status bar and home
 * strip) is drawn here too, so the film can darken the phone's status bar with the photo.
 *
 * The seven dots are real buttons (the visitor's to press, during the film and after it). Everything else
 * is a picture, hidden from assistive tech; the film bar's caption list is its text alternative.
 */
import type { CSSProperties } from "react";
import { ADDRESS, CAPTION, CEREMONY, MOMENTS, NAMES, NEXT_INDEX, PHOTO_LARGE, PLACE, VENUE, WEDDING_LONG, WEDDING_WEEKDAY, longDate, photoSmall, shortDate } from "./timeline-data";

function Mark() {
  return (
    <svg className="tg-mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="10" cy="10" r="3.4" fill="currentColor" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M2.4 1.3v7.4a.5.5 0 0 0 .76.43l5.9-3.7a.5.5 0 0 0 0-.86L3.16.87a.5.5 0 0 0-.76.43z" />
    </svg>
  );
}

function ShareGlyph() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 1.2v6.3M3.6 3.5 6 1.2l2.4 2.3M2.4 6.2v3.6c0 .5.4.9.9.9h5.4c.5 0 .9-.4.9-.9V6.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CalGlyph() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect x="1.6" y="2.4" width="8.8" height="8" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M1.6 5h8.8M4 1.2v2.2M8 1.2v2.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function PinGlyph() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 11s3.6-3.3 3.6-6.2a3.6 3.6 0 0 0-7.2 0C2.4 7.7 6 11 6 11z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="6" cy="4.8" r="1.3" fill="currentColor" />
    </svg>
  );
}

export type TimelinePageProps = {
  /** The moment the visitor has opened with its dot, or null. */
  pick: number | null;
  /** The picked card is the one the film already had open: it takes over without moving. */
  pickInstant: boolean;
  onPick: (i: number) => void;
};

export function TimelinePage({ pick, pickInstant, onPick }: TimelinePageProps) {
  return (
    <div className="tg-win" data-pick={pick === null ? undefined : String(pick)}>
      {/* The browser window's title strip (from 1081px): its three controls and the caption, the address, the film's progress. */}
      <div className="tg-bar">
        <span className="tg-bar-l">
          <span className="tg-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="tg-bar-cap">{CAPTION}</span>
        </span>
        <span className="tg-url" aria-hidden="true">
          <svg viewBox="0 0 12 12">
            <rect x="2.5" y="5.25" width="7" height="5" rx="1.25" />
            <path d="M4 5.25V4a2 2 0 0 1 4 0v1.25" />
          </svg>
          {ADDRESS}
        </span>
        <span className="tg-prog" aria-hidden="true">
          <i data-prog="" />
        </span>
      </div>
      {/* The iPhone (to 1080px): its keys, band and bezel, under the screen. */}
      <span className="tg-ph" aria-hidden="true">
        <span className="tg-key tg-key-a" />
        <span className="tg-key tg-key-b" />
        <span className="tg-key tg-key-c" />
        <span className="tg-key tg-key-d" />
        <span className="tg-band" />
        <span className="tg-bezel" />
      </span>

      <div className="tg-screen">
        {/* What iOS draws on the screen (to 1080px): the status bar and the island. */}
        <div className="tg-status" aria-hidden="true">
          <span className="tg-time">9:41</span>
          <span className="tg-sys">
            <span className="tg-signal">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="tg-wifi" />
            <span className="tg-batt">
              <i />
            </span>
          </span>
          <span className="tg-island" />
        </div>

        <div className="tg-page">
          <header className="tg-head" aria-hidden="true">
            <span className="tg-brand">
              <Mark />
              Timeline
            </span>
            <span className="tg-given" data-given="">
              <span className="tg-given-ring" data-ring="" />
              <span className="tg-given-by">Given by</span> <b data-venue="">{VENUE}</b>
            </span>
          </header>

          <div className="tg-hero">
            {/* Counting down, and today. */}
            <div className="tg-count" data-layer="count" aria-hidden="true">
              <div className="tg-left">
                <p className="tg-k">A shared wedding timeline</p>
                <p className="tg-names">{NAMES}</p>
                <div className="tg-acts">
                  <span className="tg-btn" data-btn="play">
                    <PlayGlyph />
                    Play all 7 moments
                  </span>
                  <span className="tg-btn tg-btn-share">
                    <ShareGlyph />
                    Share
                  </span>
                </div>
              </div>
              <div className="tg-counter">
                  <span className="tg-fig" data-fig="">
                    <span data-roll="a">429</span>
                    <span data-roll="b" />
                  </span>
                  <span className="tg-fig-l" data-figl="">
                    <span>days until</span> <span>the wedding day</span>
                  </span>
              </div>
              <div className="tg-right">
                <p className="tg-k">
                  The wedding day · {WEDDING_WEEKDAY}
                </p>
                <p className="tg-date">{WEDDING_LONG}</p>
                <p className="tg-cer">{CEREMONY}</p>
                <p className="tg-where">
                  {VENUE} · {PLACE}
                </p>
                <span className="tg-cal" data-cal="">
                  <span data-c="cal">
                    <CalGlyph />
                    Add to my calendar
                  </span>
                  <span data-c="dir">
                    <PinGlyph />
                    Get directions
                  </span>
                </span>
              </div>
            </div>

            {/* Married. */}
            <div className="tg-wed" data-layer="married" aria-hidden="true">
              <div className="tg-wed-l">
                <p className="tg-k" data-rise="">
                  A shared wedding timeline
                </p>
                <p className="tg-wed-names" data-rise="">
                  {NAMES}
                </p>
                <p className="tg-wed-at" data-rise="">
                  Married at {VENUE}
                </p>
                <p className="tg-wed-date" data-rise="">
                  {WEDDING_WEEKDAY} {WEDDING_LONG}
                </p>
                <span className="tg-btn tg-wed-btn" data-rise="">
                  <PlayGlyph />
                  Play all 7 moments
                </span>
              </div>
              <div className="tg-slot" data-slot="">
                {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain image at the slot's own size */}
                <img src={PHOTO_LARGE} alt="" width={1536} height={1024} loading="lazy" decoding="async" />
              </div>
            </div>
          </div>

          {/* The seven moments: a dot each (a real button), its title and its date; its card lifts off the line. */}
          <div className="tg-line">
            <span className="tg-rule" aria-hidden="true">
              <i />
            </span>
            <ol className="tg-ms" aria-label={`${NAMES}'s seven moments`}>
              {MOMENTS.map((m, i) => (
                <li key={m.id} className={`tg-m${i === NEXT_INDEX ? " is-next" : ""}${i === MOMENTS.length - 1 ? " is-day" : ""}`} data-m={i} style={{ "--k": i } as CSSProperties}>
                  <button
                    type="button"
                    className="tg-dot"
                    data-dot={i}
                    data-film-live=""
                    aria-label={`${m.title}, ${longDate(m.date)}: show the photo`}
                    aria-pressed={pick === i}
                    onClick={() => onPick(i)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain thumbnail */}
                    <img src={photoSmall(m)} alt="" width={480} height={320} loading="lazy" decoding="async" />
                  </button>
                  <span className="tg-mt" aria-hidden="true">
                    <span className="tg-next">Next</span>
                    <b>{m.title}</b>
                    <span className="tg-md">{shortDate(m.date)}</span>
                  </span>
                  <span className="tg-card" data-card={i} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain photo */}
                    <img data-photo="" src={photoSmall(m)} alt="" width={480} height={320} loading="lazy" decoding="async" />
                  </span>
                  <span className={`tg-card tg-pcard${pick === i ? " is-on" : ""}${pick === i && pickInstant ? " is-instant" : ""}`} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain photo */}
                    <img src={photoSmall(m)} alt="" width={480} height={320} loading="lazy" decoding="async" />
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* The photo viewer: a dark ground, the photo as big as the screen, and the photo in flight. */}
          <div className="tg-dark" data-dark-ground="" aria-hidden="true" />
          <div className="tg-full" data-full="" aria-hidden="true">
            <span className="tg-full-box" data-full-box="">
              {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: the photo at the viewer's size */}
              <img src={PHOTO_LARGE} alt="" width={1536} height={1024} loading="lazy" decoding="async" />
            </span>
          </div>
          <div className="tg-fly" data-fly="" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: the photo in flight */}
            <img src={PHOTO_LARGE} alt="" width={1536} height={1024} loading="lazy" decoding="async" />
          </div>
        </div>
        <span className="tg-home" aria-hidden="true">
          <i />
        </span>
      </div>
    </div>
  );
}
