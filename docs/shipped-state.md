# Shipped state — the reality anchor

> **Amended 2026-08-03.** Commercial figures updated to the Founding 25: €1,500 standard,
> €1,000 for the first 25 founding agreements, both VAT-inclusive. Source:
> `content/hq/decisions/venue-edition-founding-25-2026-08-03.md`.

This file is the source for current public product, access and commercial claims. A reachable deployment is not the same as general availability. A merged implementation is not the same as a provider-verified production journey.

## State vocabulary

- Deployed: the production URL responds.
- Private preview: authenticated or code-based access exists, but the complete user journey is not certified for broad use.
- Staged access: selected people receive access in controlled batches.
- Generally available: broad conversion, billing, support and recovery gates have passed.

Never shorten deployed or private preview to Live when the claim could imply general availability.

**Last verified:** 2026-07-27.

Evidence used in this verification:

- remote-main source and clean isolated installs for all five deployables;
- type checks, existing core tests, design-system checks and production builds;
- current public pages at signalstudio.ie, the unified app routes, and branded
  Timeline public paths;
- July suite architecture review and operator-gate records;
- docs/content-truth-audit.md;
- Timeline PR #28, Tasks PRs #46 and #51, and Studio PRs #90, #91 and #97;
- the authenticated Account review walkthrough on 2026-07-27, covering the
  complete, suppressed and unavailable reporting states and the legacy
  Venue Portal redirect.

Authenticated provider journeys, production checkout amounts, restore recency and all operator gates were not re-certified. Broad external launch remains no-go.

## Current suite state

| Product | Production URL | Deployment | Access claim that is safe now |
| --- | --- | --- | --- |
| Signal Studio | `signalstudio.ie` | Deployed | Public marketing, pricing, waitlist, and private Signal HQ. |
| Signal Tasks | `app.signalstudio.ie/app/tasks` | Deployed | Execution core in the unified app. Do not claim broad availability or certified checkout. |
| Signal Timeline | `app.signalstudio.ie/app/timeline` | Deployed | Owner module and Option D link-only artifact are shipped. `timeline.signalstudio.ie` remains the branded public artifact origin. |

Public conversion is waitlist-first. There is no authorized broad launch date. Dates used as internal targets do not become launch state automatically.

## Product-quality release boundary

The 2026-07-26 product-quality programme does not change the shipped claims
above merely by existing. A product may be described
as passing the new 9.5 gate only after every required state-by-viewport cell
has current evidence and reaches at least `50/52`, with no dimension below `3`
and no hard veto. Products and cells are never averaged together.

The complete contract is
`docs/experience/SUITE_95_PRODUCT_RELEASE_GATE.md`. Until its executable
50/52 enforcement and complete current-route council ledger exist, a green
build or the general Studio-grade 3.5 audit is necessary evidence, not
promotion proof.

## Capability boundaries

### Tasks

- Tasks is the current runtime authority for Workspace and Membership.
- Existing multi-workspace and active-workspace behavior exists.
- Planning Periods, contextual onboarding and lifecycle work are under a feature-gated implementation branch until migration and production proof complete.
- Tier and checkout source exists, but production Price amounts and complete purchase journeys require operator verification.

### Timeline

- Option D is the selected public artifact and is shipped through the unified
  app.
- The publication uses a frozen safe projection, hashed share lifecycle,
  strict DTO, immediate rotation/revocation, and a privacy-minimised qualified
  view receipt.
- Legacy public-by-slug pages remain a separate historical publication model.
- Do not claim that a private Task is shared merely because a Timeline
  page hides fields in the UI.
- Owner-workspace redesigns may change curation flow, but must preserve the
  selected artifact and publication boundary.

## Verified commercial facts

The machine-readable current contract is contracts/commercial-terms.v2.json, which supersedes v1 and carries the 2026-08-03 Founding 25 figures. Only verified values below may be used as current numbers.

| Offer | Verified fact | Important unresolved point |
| --- | --- | --- |
| Free | €0; does not expire; one Workspace; three editing guests beyond the owner. | Editing guests and link-only audience viewers must remain separate concepts. |
| Student | €9.99 per year; three Workspaces; three editing guests; verified student status with annual re-verification. | Joining the waitlist does not verify, activate or charge an account. |
| Pro | €12 per month or €120 per year; unlimited Workspaces; internal entitlement key remains workspace. | Editing-member terms must be shown separately from link-only viewers before purchase. |
| Event | €89 one-time; one event Workspace; 12-month active window, then read-only. | Refunds revoke access; the full term must be repeated before purchase. |
| Venue Edition | €1,500 per venue per year, prepaid, VAT-inclusive. The Founding 25 (first 25 founding agreements) pay €1,000 per venue per year on the same terms, holding for as long as the agreement renews continuously without lapse. Each sponsored couple's access runs to the later of 18 months (548 days) from redemption or 3 months (90 days) past the wedding date; 548 days is the floor, not the ceiling. Entitlement is every couple with a signed booking, unlimited, with no seat count in the commercial terms. | Re-ratified 2026-08-03 (`content/hq/decisions/venue-edition-founding-25-2026-08-03.md`); activation allowance and calendar-month semantics are now resolved per `contracts/commercial-terms.v2.json`. This row was not independently re-verified against production surfaces (the public `/venues` page, the Access onboarding writer) as part of this pass; the file's last production verification predates this decision (2026-07-27). |

Committee Workspace at €49 is not an authorized offer. No school price or seat limit exists. Do not invent either for the design-partner pilot.

## Sponsorship and privacy

A school or venue entitlement does not create Workspace Membership or private-content access.

A sponsor may administer invitation, entitlement and activation state plus a sponsor-local reference. Workspace label, primary date or ceremony information needs a separate versioned field-level consent receipt. Notes, Tasks, private Timeline material, comments, attachments and collaborators are never sponsor-visible through the sponsor relation.

A venue activation register may group sponsor-owned activation references. It must not claim to show every couple’s plan, infer On track, or expose names/dates by default.

### Signal Studio Account review

The Account review at `/hq/account-review` is deployed as a private Signal HQ
surface only. It is not a sponsor route, not a customer login, and not staged
access. `/hq/venue-portal-review` redirects to it, and no public Account or
Venue Portal route exists.

It reads deterministic fixtures across the Venue, Education and Organisation
proofs, and can project live Venue access from `signal-entitlements` under HQ
authentication with masked codes. Requests for more access record an intent;
they never mutate allotment. Behavioural values are withheld below three
eligible sponsored workspaces, and incomplete reporting renders as unavailable
rather than zero.

Sponsored-use instrumentation has not been built. Account Usage carries no
production telemetry, so it may not be described as showing real venue use.

## Programmes

- Venue Edition: paid annual patronage. The venue sponsors access; the couple owns the private Workspace.
- Review access: a named, time-bounded operator grant.
- Compliments: founder-issued access only; not the venue model.
- School design-partner pilot: entitlement-backed, time-bounded and feature-gated. No public price, permanent free account or school content access is implied.

## Planning Period release state

The Planning Period contract and implementation work do not become shipped by appearing in a branch. Public claims require:

1. additive migration and realistic backfill proof;
2. current Membership authorization tests;
3. production provider identity verification;
4. public DTO leak tests and immediate share revocation;
5. keyboard, accessibility, mobile and reduced-motion proof;
6. legal/privacy review for the school pilot;
7. deployment and post-deploy smoke receipts.

Until those receipts exist, describe Planning Periods and Audience Timeline as staged pilot work, not generally available functionality.
