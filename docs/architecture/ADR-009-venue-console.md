# ADR-009: Venue console. Organisations, members and plans live in the App, and an authorised venue member may issue

**Status:** accepted. The founder approved Option 1 on 2 December 2026 ("Approve option 1"). The approval covers founder question 1 only. Questions 2 to 9 below are still open, section 5's protocol change is not approved, and nothing here authorises production: the release gate stands.
**Date:** 2026-12-02
**Amends:** ADR-007 (Venue Portal Phase A) on one point only: who may issue and withdraw. ADR-007's privacy boundary, suppression rules and "sponsorship is not content authority" stand unchanged. ADR-008 stands.
**Decisions this rests on:** `venue-portal-phase-a`, `january-venue-fulfilment`, D-020 (its allowance was replaced by 80 plans a year in `contracts/commercial-terms.v2.json` on 21 December 2026), D-022, and `venue-console-2026-12-02`, which the founder confirmed on 2 December 2026 ("Confirm it").
**Verified against:** App `origin/main` 9b14aa34, Studio `origin/main` 13d3dc6f, Studio `origin/release/january-2027` 4ed9be64.
**Build state, 22 December 2026:** the code slice and the design are on App branches `feat/venue-console` and `design/venue-console-directions`, not on `main`. The App has since used migration `0048` for something else, so the console's migration takes the next free number.
**Draft amendments, 3 December 2026: delegated, still open.** Passages marked *Draft, delegated* bring this record into line with the App's build design, `docs/projects/venue-console/DESIGN.md` and its register `docs/projects/venue-console/decisions.md` on App branch `feat/venue-console` at `af09b330`. Each is a delegated decision under the programme's delegation, not a founder approval, and each stays open until the founder confirms or overturns it. None changes what the founder approved above.

## Context

Ethan decided on 2 December 2026 that venue staff give plans to couples themselves, from a signed-in console, and that he stops minting codes by hand. No venue screen exists.

What exists today, all of it reused:

- **Capacity.** The App owns code availability and withdrawal through `POST /api/internal/venue-issuance`. It is HMAC-signed, service to service, and off unless `VENUE_ISSUANCE_ENABLED=true` with an environment set. One transaction (`executeVenueIssuance`) writes one-use `comp_codes` rows and an immutable manifest; a readback returns `available`, `claimed` or `withdrawn` per code and never a code value. Withdrawal refuses a claimed code with `already_claimed`.
- **Grant.** `claimCompEntitlement` is the only grant writer. It is rate-limited, runs in one transaction, binds the grant to the couple's project and applies the wedding template.
- **Separation.** A venue is never a member of a couple's project. `venue-never-a-collaborator.test.ts` pins it. `workspace_sponsorships` holds a consented label and date and confers nothing.
- **Control plane.** Signal HQ, in Studio, over the `signal-entitlements` database (`sponsors`, `license_codes`). On the January release branch a named operator allocates at most 25 codes per request through `scripts/venue-fulfilment.ts`, which signs a manifest and calls the App service.
- **Not present.** No organisation concept in the App. Clerk Organizations are deliberately unused. `signal-entitlements` has no `sponsor_members` table.

The question is where venue organisations, their members and their plans live, and how a signed-in person causes issuance without the service route becoming something a session can reach.

One requirement shapes the model: schools will later give plans to up to 80 teachers. The model is organisation, member, plan. Everything a venue sees is named for venues.

## Options

| | Option | In short |
|---|---|---|
| **1** | **App owns organisations, members and plans. The console issues in process. HQ provisions and reads through signed calls.** | Recommended |
| 2 | Studio owns them in `signal-entitlements`. The App console asks Studio to allocate; Studio signs and calls the App service as it does today. | Keeps "HQ is the only writer" literally |
| 3 | Clerk Organizations hold organisations and members. Plans in the App. | Rejected |
| 4 | The console lives in Studio beside the Account Brief prototype. | Rejected |

### Option 1, recommended

The signed-in session, the `users` table, the codes, the manifests, the redemption transaction, erasure and the email pipeline are all already in the App and its database. Putting organisations beside them means three things that Option 2 cannot offer:

1. **Membership is checked in the same database and the same request as the action it guards.** "Removed staff lose access on their next request" is a row read, not a cache with a staleness window across two services.
2. **The plan, the capacity and the audit entry commit together.** One transaction writes the manifest and code, the plan row and the event. A retry with the same request key finds the same manifest and mints nothing.
3. **One deployment is in the path of a customer action.** Studio is the marketing site and HQ. Under Option 2 an outage or a deploy there stops a coordinator giving a plan.

### Option 2

It preserves the Phase A sentence exactly, and HQ's code registry stays the single list. The costs: Studio would have to authorise App users it has no session for, so it would trust a signed assertion from the App, which makes the App the real authority anyway; every issue becomes App to Studio to App; membership lives in a different database from the sessions that use it; and `sponsor_members` and its authentication do not exist yet. Estimated at two to three weeks more than Option 1 before the first rehearsal.

### Options 3 and 4

Clerk Organizations were set aside deliberately and reviving them is its own decision. They would also be a new paid service, move role truth outside the transaction that guards issuing, and leave review mode with nothing to render from. A console in Studio would sit away from where couples sign in and where plan states are known; the Account Brief there is a founder prototype over fixtures.

## Decision

**Option 1.**

### 1. Where things live

Additive tables in the App database, migration `0048`, named generically and exposed as venue language:

| Table | Holds | Never holds |
|---|---|---|
| `organisations` | id, kind (`venue`), HQ sponsor id (unique), slug, name, standing (`pilot`, `active`, `payment_due`, `cancelled`), allowance (*Draft, delegated, D33:* required, a whole number from 0 to 10,000, never null meaning no limit; this replaces "nullable; shown only when it is a number"), the eligibility window HQ supplies | billing details |
| `organisation_members` | organisation, user, role (`owner`, `coordinator`, `viewer`) | project membership of any kind |
| `organisation_invitations` | organisation, address, role, hashed token, expiry | a plaintext token |
| `organisation_plans` | organisation, issuance id, licence code id, request key, the label and optional wedding date the venue entered, delivery (`email` or `code`), the address the venue typed, send state and times, the calendar day the couple started | the code, its fingerprint, the redeeming user, the project, anything inside a plan |
| `organisation_events` | append-only record: organisation, actor, kind, plan, time, an allowlisted payload | an address, a code, a fingerprint |

A plan's `ready`, `sent` and `send failed` come from its own row. `redeemed` and `withdrawn` come from the existing canonical readback, so the console and the service can never disagree about capacity. The code is read from `comp_codes` only at the moment a coordinator asks to copy or print it, and is never logged. *Draft, delegated, D18 and design decision 14:* it is also read by the send that puts the link and code in the couple's email, through the same one module. Couple email is built and held (D34), so no couple is written to until founder question F18 is answered.

Two invariants are enforced in the member service rather than by a trigger, because account erasure must never be blocked: a venue keeps at least one owner, and the event record is never updated. An erased staff member's entries stay and read "a former member".

### 2. How the App issues without weakening the service route

The route and its handler do not change, and no session code path reaches them. A structural test pins that neither imports anything from authentication, and that the console never imports the request signer, so the App cannot sign a request to itself.

The console calls the same store function the route calls, `executeVenueIssuance`, in process: the same manifest shape and hash, the same one-transaction capacity write, the same readback, the same withdrawal rule. *Draft, delegated, design decision 1:* precisely, the console calls `executeVenueIssuanceOnce`, the single-attempt sibling of `executeVenueIssuance` in the same file, inside the console's own outer transaction, so codes, manifest, plan rows and events commit once. The store's body and the route are unchanged.

This is the honest statement of what changes. The route's guarantee, that no user session can issue through it, stands. The wider guarantee that no user session can cause issuance at all is deliberately replaced. That is what amending Phase A means. In its place, every issue and withdrawal requires all of:

- an active owner or coordinator of the organisation, resolved on the server from the session and never from client input;
- a standing that permits it (the rule for `payment_due` and `cancelled` is a founder question below);
- `VENUE_CONSOLE_ENABLED` on, and the existing `VENUE_ISSUANCE_ENABLED` and environment, which remains the single switch that stops all issuance;
- at most 25 plans per request (the existing protocol limit) and a per-venue rate limit that guards against abuse and is not a commercial cap;
- a request key, so a retry never mints a second plan;
- an audit event in the same transaction.

Redemption does not read the console flag. Turning the console off hides the entry and rejects new writes; it never breaks an issued plan or a redemption.

### 3. How HQ keeps support and stays consistent with `signal-entitlements`

`signal-entitlements` remains the commercial authority: who the sponsor is, what they pay, their standing and their allowance policy. It stops being the only place a plan can be born.

- **Creating a venue stays in HQ.** A new purpose-separated signed service in the App, `venue-directory`, with its own secret and key epoch and off by default, accepts: provision an organisation from an HQ sponsor and invite its first owner; set standing and the eligibility window; read. There is no self-serve venue sign-up.
- **One identity.** Every console-issued manifest carries the HQ sponsor id, as manifests already do. HQ can always attribute a plan to a sponsor without a second copy of the plan.
- **HQ reads, it is not written to.** HQ reads console-issued plans by licence code id and state through the signed read, and reconciles its issued count from that. The console never writes into `signal-entitlements`.
- **Support view.** An operator's read of a venue's console is itself an event, `hq_view`, that the venue's owners can see.
- **Operator fulfilment stays** for exceptions and still flows Studio to App. A plan has exactly one birthplace and the issue path already refuses a colliding code.
- **Unchanged:** HQ is still the only place an entitlement is revoked or a started plan is ended. A venue cannot withdraw a redeemed plan.

### 4. What a venue sees, and why

The default is the approved Phase A boundary plus what the venue itself typed.

**May see:** the label, date and address it entered; each plan's state and the day the couple started; totals under the existing suppression rules (behaviour withheld under 3 couples, rates under 5); a couple's shared timeline only when the couple chooses to share it, which they can undo.

**Never:** tasks, notes, guests, budgets, files, chat, collaborators, the redeeming account's address, last-active times, per-couple activity or rankings.

Phase A said a venue cannot "view a person or couple". Per-plan state does not cross that line, for three reasons. The venue already knows who each plan was for, because it wrote the label. Whether a plan was started is the receipt for the venue's own gift, a single event, not a view into planning. And nothing after that event is per couple: everything about use is a total, withheld when the group is small enough to point at someone. The redeeming account's address is withheld because the couple may have signed up with a different address from the one the venue typed, and that is theirs.

**The suppression rule is applied more strictly than Phase A wrote it.** Phase A withholds a behavioural figure when the group is under three. That was written for a venue that could not tell which couples had started. The console shows that per plan, so a small figure now points at people. The rule is therefore applied to the figure itself: a total describing fewer than three couples is withheld. This never shows more than Phase A allowed.

One gap remains and is the founder's call. A total equal to the whole group discloses every couple just as surely: "5 of 5 active this month" says each of the five named couples was active. The recommendation is to withhold a behavioural total when it, or what is left over, is under three. The cost is that a venue with few couples sees very little about use until it has more. It is not built until decided.

The payload allowlist is tested: a test fails if project content or a raw identifier reaches any venue response or export. Tenant isolation is tested: another venue's ids return not found.

If venues need more per-couple progress, that is a proposal with a couple-consent design. It is not built here.

**Added on the founder's request, 2 December 2026.** Three things join the "may see" list. None is a view into a couple's planning.

- **The allowance.** 80 plans a year, how many are given and how many are left. These are the venue's own figures.
- **How long a started plan runs.** One date for each started plan, computed on the server from two facts the venue already holds: the day the couple started and the wedding date the venue entered. The couple's own wedding date is never an input, because the result would disclose it. The interface says "at least", since a couple's own later date extends the plan without the venue being told.
- **Use by day and by week, for all couples together.** A day is marked as in use only when three or more couples used their plans that day. A weekly count under three is withheld. No figure is ever broken down by couple, and no time of day is shown. This is the existing suppression rule applied to a finer period, not a new rule. *Draft, delegated, D14 and D15, in place of the weekly count:* a week is a yes or no mark, never a count, and use is counted only from three couples on a day and five started plans. The marks are built and tested but shown to no venue: `USE_MARKS_SHOWN` is false in the App's policy module until founder question F10 is answered.

Last-active times, per-couple activity and rankings stay on the "never" list.

### 5. One point the build must make true

All three design directions tell a coordinator that adding the wedding date makes sure the couple's plan lasts until three months after the day. Today that is true only when the couple enters their own date: the manifest fixes the term at 548 days. The term rule already honours a longer minted term (`coupleAccessExpiryMs`, `mintedDurationDays`). To make the sentence true from the venue's side the manifest must be allowed to carry a term of 548 days or more, computed by the existing `coupleAccessDurationDays`. That is a paired protocol change in both repositories. Until it is approved the interface must not make the promise.

## Consequences

- The App database becomes the system of record for venue membership. Schools build on the same three tables later.
- HQ's entitlements view gains a second source and must read it. Until it does, console-issued plans are visible in the App and countable through the signed read only.
- The rule that issuance needs a service secret becomes a rule that issuance needs an authorised member, a standing, two switches and a limit. The audit record is what makes that reviewable.
- Monthly billing means the eligibility window in each manifest follows the paid period. How that window is set depends on the billing mechanism, which is a founder question.

## Switching cost

Moderate and bounded, because the manifest stays the shared protocol. If authority later moves to Studio (Option 2), the codes and manifests are already in the form Studio signs; what moves is three tables of venue-entered fields and the session check, with a dual-run period. Estimate: one to two weeks. Starting with Option 2 and moving to Option 1 would cost about the same, and Option 2 costs more now.

What is hard to undo is not the tables. It is the authority: once venues issue for themselves, taking that back is a product reversal, not a migration.

## Release gate

No venue console route may be reachable in production until: tenant-isolation, payload-allowlist, role and last-owner tests pass; the scripted rehearsal passes on isolated databases; the superseding decision is confirmed (done, 2 December 2026); and production migration, flags, real email and live billing are each separately authorised. This ADR authorises none of them.

*Draft, delegated, still open (3 December 2026).* No real venue may see the console until, in addition:

- migration 0048 has reached `main` as a migration-only candidate under the App's `DEPLOY.md` section 4, and the founder has applied it to production and read it back (F17);
- the console follows the allowance in `contracts/commercial-terms.v2.json`: 80 plans a year, and going over notifies and never blocks. The build design pauses giving at the 81st plan and has to change to match (F21);
- WP-HQ, HQ's signed caller of `venue-directory` with its screen and golden-vector test, is built, and the founder has provisioned `VENUE_DIRECTORY_SECRET` and `VENUE_DIRECTORY_KEY_EPOCH` in both deployments (F26);
- the founder has set `VENUE_STAFF_EMAIL_ENABLED` after checking Resend's click tracking for the sending domain (F22);
- the founder has confirmed that Clerk's sign-up configuration admits invited venue staff (F24);
- the founder-gated signed-in walk on a hosted test environment with invented data has passed (F25).

These are the release order of the App's `docs/projects/venue-console/BUILD-PLAN.md`. None of them is authorised by this record.

## Founder questions this ADR depends on

1. Approve Option 1? **Answered 2 December 2026: approved.**
2. Does Ethan approve each venue before it can issue, or does provisioning in HQ carry that?
3. What may a venue do while `payment_due`, and after `cancelled`? Can unredeemed plans still be started after a venue cancels?
4. Is the 548-day manifest term opened to 548 or more so the venue-entered wedding date protects the couple (section 5)?
5. How long is the address a venue typed kept after the plan is started or withdrawn?
6. Withhold a behavioural total when what is left over is under three, as well as when the total is (section 4)?
7. When does a venue's year of 80 plans start: the day it joined, or the calendar year? The design assumes the day it joined.
8. Does a plan withdrawn before the couple starts go back into the 80? The design assumes it does, and that a started plan always counts.
9. What does the console do at the 81st plan? **Answered 21 December 2026** by the commercial terms: it notifies and never blocks.

The recommendation and the delegated default running now for questions 2 to 9 are in the App register `docs/projects/venue-console/decisions.md`. The HQ decision record's questions 2, 3 and 8 (seats, billing and the shared timeline) are not in this list and are open there.

*Draft, delegated, still open (3 December 2026).* The build design raised these questions. Each runs on the delegated default named, and none is answered.

- **F10.** May real venues ever see use marks (days or weeks when three or more of their couples used Signal)? Recommended: not at launch, and only after a couple-facing notice and a way to opt out exist and have been reviewed. Running now: shown to no venue (D14).
- **F11.** Whom does the couple's email appear to come from? (HQ question 5.) Recommended: Signal Studio, from a Signal-owned address, with the venue named in the subject and the opening line. A venue name as the sender, from a Signal domain, reads as impersonation to mail filters and to couples. Either answer needs a pinned edit to the App's `src/server/email.ts`. Running now: the App's one sender (D22), and couple email is held anyway (D34).
- **F12.** Retired. Codes never reach analytics or any URL but the redeem link, so this is built, not asked (D37).
- **F13.** How long is a plan's label kept? Recommended: for as long as the venue is a customer, removed with the venue, with the Give form asking for a first-name-style label. Running now: kept with the plan.
- **F14.** May HQ end a started plan from the App? Recommended: no, a started plan belongs to the couple. Running now: not built.
- **F15.** For a venue that has a console, does HQ still give plans through the signed issuance route? Recommended: no. Once a venue has a console, HQ gives that venue's plans only through it, so the venue's list, its allowance and HQ's counts agree. Running now: both routes work, and HQ's issuance counts exclude console plans.
- **F16.** May the client JavaScript ceiling be raised for the console? Recommended: no raise up front. Plain forms are the default, and a raise follows only a measured need on CI. Running now: the current ceiling.
- **F17.** When may 0048 reach `main`, and who applies it to production? Recommended: only as part of the release gate, under the App's `DEPLOY.md` section 4: a migration-only candidate reviewed at its exact SHA, production authority recorded, a fresh verified backup, the founder applying it, then received on `main` and read back. Running now: off `main`, and applied only to local isolated databases.
- **F18.** On what lawful basis may Signal write to a couple at an address a venue typed, carrying a bearer link and code? Recommended: decide it before any couple is written to, together with the open items in the programme's data-protection role map (kept in Git history). Until then, venues hand codes over themselves. Running now: couple email is built and held, and every email action answers that email is unavailable (D34).
- **F19.** When a couple starts and then erases their account before the venue's console next loads, what may the venue see: (a) started with no start day and no "started" entry, which tells the venue the couple's grant was erased, or (b) an ordinary start on the day the console first saw it? Recommended: (b). The cost is that the shown day can be later than the real start. Running now: (b) (D35).
- **F20.** What do venues read about their standing (pilot, payment due, cancelled), about more plans, and in the give result? Recommended: neutral words that promise nothing, with no payment process, reply, price, rate or sender line, and "You asked on <day>." for more plans. Running now: the App's delegated sentences, held to its copy bans.
- **F21.** Does the 80 a year replace D-020's "every booked couple, unlimited"? **Answered.** On 3 December 2026 the founder said "Yes, 80 replaces it.", and the commercial terms have said so since 21 December 2026.
- **F22.** May staff invitation email be switched on, by setting `VENUE_STAFF_EMAIL_ENABLED=true` in a deployment, after checking that Resend's click tracking is off for the sending domain? Recommended: check click tracking first, because it would rewrite invitation links, and later redeem links, into tracking URLs; then set the switch on a hosted test environment before production. Running now: unset everywhere (D49).
- **F23.** The App's daily entitlement sweep copies every comp grant, a started console plan's included, into the shared entitlements database with `sourceRef` `comp:<CODE>`, and HQ's entitlements screen shows it. May a spent venue code stay there? Recommended: replace the code in `sourceRef` with a reference that is not a bearer value, in a follow-up outside the console, and decide what HQ's screen shows. Running now: unchanged, except that the sweep's failure line logs only the error's name (D51).
- **F24.** Does Clerk's sign-up configuration admit invited venue staff? The App records that sign-up is Restricted, and no code creates Clerk invitations or allowlist entries. Recommended: confirm it in the Clerk dashboard before any real owner is invited; a release precondition. Running now: not verified.
- **F25.** May a signed-in walk of the console run on a hosted test environment with invented data (Clerk test keys and a hosted database), before release? Recommended: yes, once per release candidate, covering invitation sign-up and acceptance, a signed-out redeem and one with a lapsed session with every hop checked for the code, every action's redirect, and the double-press and lost-answer walks; a release precondition. Running now: not run; the seams are proved by pinned tests (D54).
- **F26.** Will the founder provision `VENUE_DIRECTORY_SECRET` and `VENUE_DIRECTORY_KEY_EPOCH` in both deployments once WP-HQ is built? Recommended: yes, after WP-HQ's golden-vector test passes; a release precondition. Running now: not provisioned, and the directory route answers 503 while `VENUE_DIRECTORY_ENABLED` is unset (D53).
