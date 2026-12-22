---
id: venue-console-2026-12-02
title: Venue staff give and withdraw plans themselves, from a signed-in console
category: Product
date: 2026-12-02
status: Active
reviewDate: 2027-03-01
relatedObjects: [venue-portal-phase-a, january-venue-fulfilment, venue-edition-founding-25-2026-08-03, january-2027-launch, docs/architecture/ADR-009-venue-console.md, docs/architecture/ADR-007-venue-portal-phase-a.md, docs/venue-portal/ROLES_AND_PERMISSIONS.md, docs/account/README.md, Venue Edition, Access]
---

## Decision

Recorded from the founder's build brief of 2 December 2026, and confirmed by
him the same day. Asked "Confirm the Phase A amendment: venue staff give and
withdraw plans themselves?", he answered "Confirm it". The confirmation is of
this decision and nothing wider: every gate listed at the end of this record
stays closed.

A wedding venue's staff give a private plan to each couple they book, and
withdraw a plan that has not been started, from a signed-in console in the
App. The founder stops minting codes by hand.

- The founder creates each venue in HQ and invites its owner. There is no
  self-serve venue sign-up.
- Three roles. An owner manages staff and billing and can do everything. A
  coordinator gives, resends and withdraws plans. A viewer sees totals only.
  A venue always keeps one owner.
- A venue can withdraw a plan only until the couple starts it. After that the
  plan is the couple's, and only HQ can end it.
- A venue is never a member of a couple's project. That rule does not change.
- The model is organisation, member, plan, so that schools can later give
  plans to their teachers. Everything is designed and named for venues now.

## What this amends

`venue-portal-phase-a`, on one point. Phase A said venues cannot mint or
revoke codes and that HQ is the only control plane for them. Venue staff may
now issue and withdraw. HQ remains the only place a venue is created, its
standing is set, and a started plan is ended.

Everything else in Phase A stands, unchanged:

- A venue never sees inside a couple's plan: no tasks, notes, guests, budgets,
  files, chat or collaborators.
- Use is shown as totals. Behaviour is withheld under three couples and rates
  under five. Missing figures are shown as missing, never as zero.
- Sponsorship is separate from membership.

What a venue may now see per plan is limited to what it entered itself (a
label, an optional wedding date, the address it typed), the plan's state, and
the day the couple started. It never sees the address of the account that
started the plan, when a couple was last active, or anything per couple after
that first day. A couple's shared timeline appears only if the couple chooses
to share it, and they can undo that.

The architecture is in ADR-009. The founder approved its Option 1 on
2 December 2026: venues, their staff and their plans live in the App, and the
console issues in process. He confirmed this record's amendment of Phase A
separately, later the same day.

## What this does not decide

The founder's brief of 2 December 2026 also covered price, launch date and the
allowance. This record changes none of them.

- **Price** and **launch date** are recorded elsewhere. Until the console's
  price is recorded, the console shows no price, including for extra plans.
- **Allowance:** 80 plans a year for each venue, and a venue can go over. This
  replaced the older "every booked couple, unlimited" terms (D-020), and has
  been in force in `contracts/commercial-terms.v2.json` since 21 December 2026.
  Going over notifies and never blocks.

The founder asked for the allowance on screen ("they need to know that they
have 80 ... and they've used 20 of them ... and they have so many left"), so
the console design shows 80 a year, how many are given and how many are left.

## Design direction

On 2 December 2026 the founder picked a hybrid of two of the three directions
shown: Register (every plan on one ruled sheet) and Compliments (giving a plan
as handing over a card with the venue's name on it). The third, Season, was
not chosen. The pick, with the founder's words, is in the App repository at
`docs/design/labs/venue-console-2026-12/lock.md` on the branch
`design/venue-console-directions`. Later on 2 December he found the first
build underwhelming, and until 3 December that file said the look was
reopened; the pick itself stood.

The look is now locked. On 3 December 2026 the founder picked Ink, in his
words: "Also, we are going to go with ink, the recommendation. So let's make
sure that's locked in, and any more kind of work gets done to that one.
That's my chosen one." The venue console is dark throughout; the rest of the
App stays light. Every further piece of console work is on Ink. Recorded in
the App design lab's `docs/design/labs/venue-console-2026-12/lock.md`
(quote 14) by commit c44f4918 on `design/venue-console-directions`, which
also switched the lab's measured gate to Ink's lock.

The founder asked for four things the first directions did not have. Each is
drawn inside the visibility boundary above, not beyond it.

- **The allowance on screen:** 80 a year, given and left.
- **How long each couple has left.** A date and a measure of time on each
  started plan. It is worked out only from the day the couple started and the
  wedding date the venue itself entered, so it says "at least". A couple who
  enters a later date of their own gets longer, and the console is not told.
- **Whether couples are using their plans, by day and by week.** For all the
  venue's couples together, never for one. A day is marked only when three or
  more couples used their plans that day, so each mark is a figure the
  existing rule already allows. Weekly counts under three are withheld.
  *Draft, delegated, D14 and D15, in place of the weekly count (3 December
  2026, still open):* a week is a yes or no mark, never a count. The marks
  are built and tested but shown to no venue until founder question F10 is
  answered: `USE_MARKS_SHOWN` is false in the App's policy module.
- **Owners can share their access.** An owner can invite another owner, a
  coordinator or a viewer. A venue always keeps one owner.

## Open questions for the founder

1. Answered in part: 80 a year, with extra plans charged and never blocked
   (`contracts/commercial-terms.v2.json`, 21 December 2026). Still open: when
   a venue's year starts (the design assumes the day it joined), and whether a
   plan withdrawn before the couple starts goes back into the 80 (the design
   assumes it does). The build design pauses giving at the 81st plan, which
   no longer matches the terms and has to change.
2. How many staff seats a venue gets.
3. Card subscription or monthly invoice, any free first month, and what
   becomes of Founding 25.
4. Whether unredeemed plans can still be started after a venue cancels.
5. Whether Signal Studio sends the couple's email in the venue's name.
6. Whether the founder approves each venue before it can issue.
7. How long a couple's address is kept after a plan is started or withdrawn.
8. Whether the shared timeline is on in production for 1 March.

The recommendation and the delegated default running now for each of these
are in the App register `docs/projects/venue-console/decisions.md` on App
branch `feat/venue-console`.

*Draft, delegated, still open (3 December 2026).* The build design raised
these questions. Each runs on the delegated default named, and none is
answered.

- **F10.** May real venues ever see use marks (days or weeks when three or
  more of their couples used Signal)? Recommended: not at launch, and only
  after a couple-facing notice and a way to opt out exist and have been
  reviewed. Running now: shown to no venue (D14).
- **F11.** Whom does the couple's email appear to come from? (Question 5
  above.) Recommended: Signal Studio, from a Signal-owned address, with the
  venue named in the subject and the opening line. A venue name as the
  sender, from a Signal domain, reads as impersonation to mail filters and
  to couples. Running now: the App's one sender (D22), and couple email is
  held anyway (D34).
- **F12.** Retired. Codes never reach analytics or any URL but the redeem
  link, so this is built, not asked (D37).
- **F13.** How long is a plan's label kept? Recommended: for as long as the
  venue is a customer, removed with the venue, with the Give form asking
  for a first-name-style label. Running now: kept with the plan.
- **F14.** May HQ end a started plan from the App? Recommended: no, a
  started plan belongs to the couple. Running now: not built.
- **F15.** For a venue that has a console, does HQ still give plans through
  the signed issuance route? Recommended: no. Once a venue has a console,
  HQ gives that venue's plans only through it, so the venue's list, its
  allowance and HQ's counts agree. Running now: both routes work, and HQ's
  issuance counts exclude console plans.
- **F16.** May the client JavaScript ceiling be raised for the console?
  Recommended: no raise up front; a raise follows only a measured need on
  CI. Running now: the current ceiling.
- **F17.** When may 0048 reach `main`, and who applies it to production?
  Recommended: only as part of the release gate, as a migration-only
  candidate reviewed at its exact SHA, with production authority recorded,
  a fresh verified backup, the founder applying it, then received on `main`
  and read back. Running now: off `main`, and applied only to local
  isolated databases.
- **F18.** On what lawful basis may Signal write to a couple at an address
  a venue typed, carrying a bearer link and code? Recommended: decide it
  before any couple is written to, together with the open items in the
  programme's data-protection role map (kept in Git history).
  Until then, venues hand codes over themselves. Running now: couple email
  is built and held (D34).
- **F19.** When a couple starts and then erases their account before the
  venue's console next loads, what may the venue see: (a) started with no
  start day and no "started" entry, which tells the venue the couple's
  grant was erased, or (b) an ordinary start on the day the console first
  saw it? Recommended: (b); the shown day can be later than the real start.
  Running now: (b) (D35).
- **F20.** What do venues read about their standing (pilot, payment due,
  cancelled), about more plans, and in the give result? Recommended:
  neutral words that promise nothing, with no payment process, reply,
  price, rate or sender line. Running now: the App's delegated sentences,
  held to its copy bans.
- **F21.** Does the 80 a year replace D-020's "every booked couple,
  unlimited"? **Answered.** On 3 December 2026 the founder said "Yes, 80
  replaces it.", and the commercial terms have said so since 21 December 2026.
- **F22.** May staff invitation email be switched on, by setting
  `VENUE_STAFF_EMAIL_ENABLED=true` in a deployment, after checking that
  Resend's click tracking is off for the sending domain? Recommended: check
  click tracking first, because it would rewrite invitation and redeem
  links into tracking URLs; then set the switch on a hosted test
  environment before production. Running now: unset everywhere (D49).
- **F23.** The App's daily entitlement sweep copies every comp grant, a
  started console plan's included, into the shared entitlements database
  with `sourceRef` `comp:<CODE>`, and HQ's entitlements screen shows it.
  May a spent venue code stay there? Recommended: replace the code in
  `sourceRef` with a reference that is not a bearer value, in a follow-up
  outside the console, and decide what HQ's screen shows. Running now:
  unchanged, except that the sweep's failure line logs only the error's
  name (D51).
- **F24.** Does Clerk's sign-up configuration admit invited venue staff?
  Sign-up is Restricted, and no code creates Clerk invitations or allowlist
  entries. Recommended: confirm it in the Clerk dashboard before any real
  owner is invited; a release precondition. Running now: not verified.
- **F25.** May a signed-in walk of the console run on a hosted test
  environment with invented data, before release? Recommended: yes, once
  per release candidate; a release precondition. Running now: not run; the
  seams are proved by pinned tests (D54).
- **F26.** Will the founder provision `VENUE_DIRECTORY_SECRET` and
  `VENUE_DIRECTORY_KEY_EPOCH` in both deployments once HQ's signed caller
  (WP-HQ) is built? Recommended: yes, after its golden-vector test passes;
  a release precondition. Running now: not provisioned (D53).

## Gates that stay closed

This record does not open production. It does not authorise a migration, a
production flag, real email, a live charge or contact with any venue. Each is
authorised separately.
