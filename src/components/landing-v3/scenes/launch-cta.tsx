/**
 * What the page asks for once Signal Studio is open: an account, not a place on the waitlist. Hand-placed, not
 * from the canvas port. Keep this file, and the `open` branches in landing-v3.tsx, when re-porting.
 *
 * `open` comes from src/lib/launch.ts, read once on the server in landing-page.tsx and passed down. Until
 * NEXT_PUBLIC_SIGNAL_LAUNCH_STATE is "open" none of this is rendered and the page is the waitlist page, unchanged.
 *
 * Anyone can make an account by themselves. A venue's plan is set up by us, so a venue's button writes to us.
 */
import type { ReactNode } from "react";
import { PRODUCT_APP_URLS, tasksSignUpUrl } from "@/lib/product-urls";
import "./launch-cta.css";

/** The app's own sign-up and sign-in pages. The label matches createAccountCta() in src/lib/launch.ts. */
export const SIGN_UP_URL = tasksSignUpUrl();
export const SIGN_IN_URL = new URL("/sign-in", PRODUCT_APP_URLS.tasks).href;
export const SIGN_UP_LABEL = "Create an account";
export const VENUE_LABEL = "Set up your venue";

export function venueMail(place?: string | null) {
  return `mailto:hello@signalstudio.ie?subject=${encodeURIComponent(place ? `Set up our venue in ${place}` : "Set up our venue")}`;
}

function Arrow({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" />
    </svg>
  );
}

/** The header's pill. A phone has room for two words. */
export function HeaderSignUp() {
  return (
    <a href={SIGN_UP_URL} className="btn btn-line btn-sm nav-join">
      <span className="lc-wide">{SIGN_UP_LABEL}</span>
      <span className="lc-narrow">Sign up</span>
      <Arrow className="nav-join-a" />
    </a>
  );
}

/** The hero's one action, where the email form was. */
export function HeroSignUp() {
  return (
    <div className="lc-hero rise d3">
      <a href={SIGN_UP_URL} className="btn lc-go">
        {SIGN_UP_LABEL}
        <Arrow className="lc-a" />
      </a>
      <p className="lc-note">No card needed.</p>
      <p className="lc-note">Running a venue? <a href={venueMail()}>Write to us</a> and we will set it up with you.</p>
    </div>
  );
}

/** The close: the same action, once more, beside the map. The section keeps its id, so old links still land. */
export function CloseSignUp({ facts }: { facts: ReactNode }) {
  return (
    <>
      <h2 className="h2" id="wl-title" data-m="">Open now.</h2>
      <p className="sub" data-m="" style={{ "--d": "40ms" } as React.CSSProperties}>
        Create your account and put your first wedding on the board today.
      </p>
      <div className="wl-go lc-close" data-m="" style={{ "--d": "100ms" } as React.CSSProperties}>
        <a href={SIGN_UP_URL} className="btn btn-solid wl-submit">{SIGN_UP_LABEL}</a>
        <a href={venueMail()} className="btn btn-line lc-second">{VENUE_LABEL}</a>
      </div>
      {facts}
    </>
  );
}
