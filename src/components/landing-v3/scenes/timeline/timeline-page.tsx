"use client";
/**
 * The guest Timeline page, drawn for the landing page at the size it is shown. Hand-placed, not from the
 * canvas port. Keep this file when re-porting.
 *
 * Plans: landing-review/build/05-timeline.md, and the full-size brief of 16 December 2026 (Ethan: "the full-sized
 * timeline artifact... a selling point and a marketing asset and an asset for the couple all in one").
 *
 * The page is the app's own shared Timeline (app repo: modules/timeline/app/audience/shared-timeline-artifact.tsx
 * and components/m4/), region for region at its real proportions: the header with the mark, Play all and Share;
 * the names; the big counter and the day; the moments rail with photos and its month axis; Coming up and Follow
 * along; and the foot, "A gift from The Orchard". The header also carries "Given by The Orchard": the venue's
 * name on every guest's phone. Reference: landing-review/v2/05-timeline-full/reference-real-page-1920.png.
 *
 * One page in four states, switched by guest-timeline.tsx (the film) through data attributes and a few inline
 * styles: counting down (429 days), today (Today, Get directions), married (the names large, the wedding photo),
 * and shared (the page's share sheet over it, then the shared moment).
 *
 * Laid out twice in guest-timeline.css: in a 16:9 browser window from 1081px (the page in --pu, a point of the
 * real 1920 x 1080 page, type never under 12px), and on a CSS-drawn iPhone to 1080px (--pu a point of the
 * 390-wide screen, type never under 13px).
 *
 * The seven dots, and the share sheet's close button once the film has ended, are real buttons. Everything else
 * is a picture, hidden from assistive tech; the film bar's caption list is its text alternative.
 */
import type { CSSProperties } from "react";
import {
  ADDRESS,
  AXIS,
  CAPTION,
  CAPTION_SHARE,
  CEREMONY,
  COMING_ALL,
  GUESTS,
  GUEST_FACES,
  MOMENTS,
  NAMES,
  NEXT_INDEX,
  PHOTO_LARGE,
  PHOTO_MID,
  PLACE,
  SHARE_LINK,
  VENUE,
  WEDDING_LONG,
  WEDDING_WEEKDAY,
  comingAt,
  dayMonth,
  longDate,
  photoSmall,
  rowCount,
} from "./timeline-data";

/** Coming up on the page's own today: what the server draws (the film redraws it as its count falls). */
const COMING_OWN = comingAt(-1);

/** What the window is: the guests' page, or (while the couple share it) the couple's view of it. Both hold the space. */
export function CaptionSwap() {
  return (
    <>
      <span data-cap="guest">{CAPTION}</span>
      <span data-cap="share" aria-hidden="true">
        {CAPTION_SHARE}
      </span>
    </>
  );
}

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

function Chevron() {
  return (
    <svg className="tg-chev" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M2.5 4l2.5 2.5L7.5 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The share button's finished state: a ring that strokes in, and a tick that draws after it. */
function Done() {
  return (
    <svg className="tg-done" viewBox="0 0 52 52" aria-hidden="true" focusable="false" data-done="">
      <circle cx="26" cy="26" r="24" pathLength="1" data-done-ring="" />
      <path d="M16.5 26.8l6.2 6.2 13-13.6" pathLength="1" data-done-tick="" />
    </svg>
  );
}


/** Give all 36 pieces their colours up front, before the flight starts. */
const BITS = ["--m-indigo", "--dk-acc", "--lv3-c-e2b677", "--lv3-c-f2b552", "--lv3-c-ec9eb4", "--lv3-c-ff8a7a"];
const CONFETTI = Array.from({ length: 36 }, (_, i) => i);

function TickGlyph() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M2.6 6.3l2.2 2.2 4.6-4.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The Share button, and what it says once the page is shared. Both labels hold the space, so nothing moves. */
function ShareLabels({ long }: { long: boolean }) {
  return (
    <span className="tg-sh">
      <span className="tg-sh-a">
        <ShareGlyph />
        {long ? "Share this timeline" : "Share"}
      </span>
      <span className="tg-sh-b">
        <TickGlyph />
        {long ? `Shared with ${GUESTS} guests` : "Shared"}
      </span>
    </span>
  );
}

export type TimelinePageProps = {
  /** The moment the visitor has opened with its dot, or null. */
  pick: number | null;
  /** The picked card is the one the film already had open: it takes over without moving. */
  pickInstant: boolean;
  onPick: (i: number) => void;
};

/**
 * The wedding photo: the 1536px file in the window, the 960px one on a phone's or tablet's 390-wide screen.
 * Hand-placed (round 3, PR 2): phones no longer load 172KB for a photo drawn 390px wide.
 */
function Photo() {
  return (
    <picture>
      <source media="(max-width: 1080px)" srcSet={PHOTO_MID} width={960} height={640} />
      <img data-full-photo="" src={PHOTO_LARGE} alt="" width={1536} height={1024} loading="eager" decoding="async" />
    </picture>
  );
}

export function TimelinePage({ pick, pickInstant, onPick }: TimelinePageProps) {
  return (
    <div className="tg-win" data-pick={pick === null ? undefined : String(pick)}>
      {/* The browser window's title strip (from 1081px): its controls and the caption, the address, the film's progress. */}
      <div className="tg-bar">
        <span className="tg-bar-l">
          <span className="tg-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="tg-bar-cap">
            <CaptionSwap />
          </span>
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
            <span className="tg-head-r">
              <span className="tg-given" data-given="">
                <span className="tg-given-ring" data-ring="" />
                <span className="tg-given-by">Given by</span> <b data-venue="">{VENUE}</b>
              </span>
              <span className="tg-btn tg-head-btn" data-btn="play">
                <PlayGlyph />
                Play all 7 moments
              </span>
              <span className="tg-btn tg-head-btn tg-btn-share" data-btn="share">
                <ShareLabels long />
              </span>
            </span>
          </header>

          <div className="tg-hero">
            {/* Counting down, and today. */}
            <div className="tg-count" data-layer="count" aria-hidden="true">
              <div className="tg-left">
                <p className="tg-k">A shared wedding timeline</p>
                <p className="tg-names">{NAMES}</p>
                {/* On a phone the header has no room for its buttons: they sit under the names, as the app's phone page has them. */}
                <div className="tg-acts">
                  <span className="tg-btn" data-btn="play">
                    <PlayGlyph />
                    Play all 7 moments
                  </span>
                  <span className="tg-btn tg-btn-share" data-btn="share">
                    <ShareLabels long={false} />
                  </span>
                </div>
                <div className="tg-counter">
                  <span className="tg-fig" data-fig="" data-clip="ok">
                    <span data-roll="a">429</span>
                    <span data-roll="b" />
                  </span>
                  <span className="tg-fig-l" data-figl="">
                    <span>days until</span> <span>the wedding day</span>
                  </span>
                </div>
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
                    <Chevron />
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
                {/* On a phone, the married page keeps its buttons under the names, as the app's phone page does. */}
                <div className="tg-acts tg-wed-acts" data-rise="">
                  <span className="tg-btn" data-btn="play">
                    <PlayGlyph />
                    Play all 7 moments
                  </span>
                  <span className="tg-btn tg-btn-share" data-btn="share">
                    <ShareLabels long={false} />
                  </span>
                </div>
              </div>
              <div className="tg-slot" data-slot="">
                {/* The photo at the slot's own size. */}
                <Photo />
                {/* On a phone the toast sits on the photo, clear of the names. */}
                <span className="tg-toast tg-toast-ph" data-toast="" aria-hidden="true">
                  <TickGlyph />
                  Shared with all {GUESTS} guests
                </span>
              </div>
            </div>
          </div>

          {/* The seven moments: a dot each (a real button), its title and its date; its card opens under it. */}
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
                    <img src={photoSmall(m)} alt="" width={480} height={320} loading="eager" decoding="async" />
                  </button>
                  <span className="tg-mt" aria-hidden="true">
                    <span className="tg-next">Next</span>
                    <b>{m.title}</b>
                    <span className="tg-md">{dayMonth(m.date)}</span>
                  </span>
                  <span className="tg-card" data-card={i} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain photo */}
                    <img data-photo="" src={photoSmall(m)} alt="" width={480} height={320} loading="eager" decoding="async" />
                    <span className="tg-card-t">{m.title}</span>
                  </span>
                  <span className={`tg-card tg-pcard${pick === i ? " is-on" : ""}${pick === i && pickInstant ? " is-instant" : ""}`} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain photo */}
                    <img src={photoSmall(m)} alt="" width={480} height={320} loading="eager" decoding="async" />
                    <span className="tg-card-t">{m.title}</span>
                  </span>
                </li>
              ))}
            </ol>
            {/* The month axis, as the page draws it under the rail. */}
            <span className="tg-axis" aria-hidden="true">
              <span className="tg-axis-rule" />
              {AXIS.map((a, i) => (
                <span key={a} className="tg-axis-m" style={{ "--k": i } as CSSProperties}>
                  {a}
                </span>
              ))}
              {/* A break where months are skipped (every gap but May to June). */}
              {[0, 1, 2, 4].map((k) => (
                <span key={k} className="tg-axis-x" style={{ "--k": k + 0.5 } as CSSProperties}>
                  {"//"}
                </span>
              ))}
            </span>
          </div>

          {/* Coming up and Follow along; on the married page, the seven moments' photos in place of Coming up. */}
          <div className="tg-low" aria-hidden="true">
            <div className="tg-low-l">
              <div className="tg-coming" data-layer="coming">
                <p className="tg-k">Coming up</p>
                <ul className="tg-rows">
                  {COMING_ALL.map((m) => {
                    const row = COMING_OWN.find((r) => r.id === m.id);
                    const c = rowCount(row?.days ?? 1);
                    return (
                    <li key={m.id} className={`tg-row${row?.next ? " is-next" : ""}`} data-row={m.id} hidden={!row}>
                      <span className="tg-row-n">
                        <b data-rn="">{c.n}</b> <span data-ru="">{c.unit}</span>
                      </span>
                      <span className="tg-row-t">
                        <span className="tg-row-title">
                          {m.title}
                          <span className="tg-chip">Next</span>
                        </span>
                        <span className="tg-row-note">{m.note}</span>
                      </span>
                      <span className="tg-row-when">{m.when}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain thumbnail */}
                      <img className="tg-row-img" src={photoSmall(m)} alt="" width={480} height={320} loading="eager" decoding="async" />
                    </li>
                    );
                  })}
                </ul>
              </div>
              <div className="tg-all" data-layer="all">
                <p className="tg-k">All 7 moments</p>
                <span className="tg-all-row">
                  {MOMENTS.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element -- a drawn page: a plain thumbnail
                    <img key={m.id} src={photoSmall(m)} alt="" width={480} height={320} loading="eager" decoding="async" />
                  ))}
                </span>
              </div>
            </div>
            <div className="tg-follow">
              <p className="tg-k">Follow along</p>
              {/* Eval run 3: after the wedding there is nothing to remind anyone of; the line follows the page (data-wed). */}
              <p className="tg-follow-t tg-sw-in">
                <span className="tg-sw" data-when="before">Get reminders before the day, and any news from {NAMES}.</span>
                <span className="tg-sw" data-when="wed">Get any news from {NAMES}.</span>
              </p>
              <span className="tg-email">
                <span>you@example.com</span>
                <span className="tg-email-btn">Email me updates</span>
              </span>
              <p className="tg-follow-s">Unsubscribe in one click.</p>
            </div>
          </div>

          <footer className="tg-pfoot" aria-hidden="true">
            <span>
              A gift from <b>{VENUE}</b>
            </span>
            <span className="tg-foot-r">
              <span className="tg-foot-u tg-sw-in">
                <span className="tg-sw" data-when="before">Updated 15 July</span>
                <span className="tg-sw" data-when="wed">Updated 19 September</span>
              </span>
              <span className="tg-brand tg-foot-b">
                <Mark />
                Signal Studio
              </span>
            </span>
          </footer>

          {/* The photo viewer: a dark ground, the photo as big as the window, and the photo in flight. */}
          <div className="tg-dark" data-dark-ground="" aria-hidden="true" />
          <div className="tg-full" data-full="" aria-hidden="true">
            <span className="tg-full-box" data-full-box="">
              {/* The photo at the viewer's size. */}
              <Photo />
            </span>
          </div>
          <div className="tg-fly" data-fly="" aria-hidden="true">
            {/* The photo in flight. */}
            <Photo />
          </div>

          {/* The page's share sheet (app: components/share/share-sheet.tsx): a dialog on a laptop, from the bottom on a phone. */}
          <div className="tg-shade" data-shade="" data-film-cover="" aria-hidden="true" />
          <div className="tg-sheet" data-sheet="">
            <div className="tg-sheet-in" aria-hidden="true">
              <div className="tg-sheet-head">
                <p className="tg-sheet-t">Share this timeline</p>
                <span className="tg-x-ghost" />
              </div>
              <div className="tg-sheet-lead">
                <p className="tg-lead" data-say="before">
                  Share view access with all your guests
                </p>
                <p className="tg-lead" data-say="after">
                  Shared with all <span data-count="">{GUESTS}</span> guests
                </p>
              </div>
              <div className="tg-sheet-under">
                <p className="tg-under" data-say="before">
                  Anyone with the link can open the page. No sign-in.
                </p>
                <p className="tg-under" data-say="after">
                  Guests see changes as soon as you save.
                </p>
              </div>
              <div className="tg-guests">
                <span className="tg-faces" data-faces="">
                  {GUEST_FACES.map((f, i) => (
                    <span key={f} className="tg-face" data-face={i} style={{ "--f": i } as CSSProperties}>
                      {f}
                    </span>
                  ))}
                  <span className="tg-more" data-more="">
                    +{GUESTS - GUEST_FACES.length}
                  </span>
                </span>
                <span className="tg-guests-t" data-guests="">
                  <b>{GUESTS} guests</b>
                  <span>From your guest list</span>
                </span>
              </div>
              <span className="tg-link">
                <span className="tg-link-url">{SHARE_LINK}</span>
                <span className="tg-link-copy">Copy link</span>
              </span>
              <span className="tg-go-wrap">
                <span className="tg-ripple" data-ripple="" />
                <span className="tg-ripple" data-ripple="" />
                <span className="tg-go" data-go="">
                  <span className="tg-go-t" data-clip="ok" data-go-t="">
                    Share with guests
                  </span>
                  <Done />
                </span>
              </span>
            </div>
          </div>

          {/* The reward, over the whole window: the confetti, and the toast that stays. */}
          <span className="tg-confetti" data-confetti="" aria-hidden="true">
            {CONFETTI.map((i) => (
              <i key={i} data-bit={i} style={{ background: "var(" + BITS[i % BITS.length] + ")" }} />
            ))}
          </span>
          <span className="tg-toast" data-toast="" aria-hidden="true">
            <TickGlyph />
            Shared with all {GUESTS} guests
          </span>
        </div>
        <span className="tg-home" aria-hidden="true">
          <i />
        </span>
      </div>
    </div>
  );
}
