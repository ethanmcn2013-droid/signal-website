---
id: venue-portal-phase-a
title: Venue Portal proves access and aggregate use without opening private work.
status: Active
date: 2026-07-25
owner: founder
area: Venue Edition
---

## Decision

Keep Signal HQ Access and Venue Portal separate.

Signal HQ Access remains the only control plane for venue onboarding, payment,
allotments, codes, redemptions, entitlements, reconciliation, revocation, and
audited support. Venue Portal is a read-mostly client account surface over
commercial access metadata and aggregate meaningful use.

Meaningful use comes from committed, allowlisted actions in Signal Notes,
Signal Tasks, Signal Timeline, and Signal. Page visits do not count. Product
content, people, names, raw identifiers, and private workspace context never
enter the portal projection.

Behavioural values are withheld for groups smaller than three. Rates and
cohorts require five. Missing telemetry is partial or unavailable, never zero.
Venues can request more codes but cannot change their own allotment.

## Why

A venue needs proof that the benefit is being taken up. It does not need a
window into how any couple plans. This boundary gives renewal conversations
real access and use evidence without turning Signal Studio into surveillance.

It also keeps the load-bearing architecture intact:
`signal-entitlements` remains the one access authority, sponsorship remains
separate from membership, and the existing forbidden-content policy stays
closed.

## Scope

Phase A contains the product contract, metric dictionary, roles, privacy and
retention rules, venue-facing claims, deterministic wireframes, architecture
decision, and implementation/test plan under `docs/venue-portal/`.

Phase A itself creates no production route or usage instrumentation. Founder
sign-off and the resulting Phase B authority are recorded below.

## Approval

The founder approved all six Phase A statements on 25 July 2026 without
amendment. Phase B instrumentation and projection work is approved to begin.

The authenticated founder review surface is now `/hq/account-review` under the
Signal Studio Account model. `/hq/venue-portal-review` redirects there so
existing review links remain valid. It is not sponsor authentication and is
not a production customer route. Client production exposure remains prohibited
until:

- sponsor membership and tenant isolation are implemented and tested;
- production provider/auth behaviour is verified;
- privacy and suppression tests pass across screen and export formats; and
- one named venue pilot is approved.

On 26 July 2026 the authenticated review surface was expanded to exercise the
full Phase C information architecture with deterministic complete, partial,
and suppressed states. It also demonstrates masked access status, report
preview, venue roles, and a request-more-licences flow that leaves allotment
unchanged pending Signal HQ review. This closes the UI review gap only; it does
not satisfy any production-exposure gate above.

On 26 July 2026 the review surface was renamed into Signal Studio Account and
opened for founder concept selection. Venue Portal Phase A remains historical
evidence for the privacy boundary and metric honesty rules. This does not
satisfy any production-exposure gate above.

On 2 December 2026 the founder decided that venue staff give and withdraw
plans themselves, from a signed-in console in the App. That amends one point
of this record: venues could not mint or revoke codes, and HQ was the only
control plane for them. See `venue-console-2026-12-02`. Everything else here
stands: a venue never sees inside a couple's plan, use is shown as totals
under the same suppression rules, and sponsorship stays separate from
membership. The production-exposure gates above are not satisfied by that
decision.
