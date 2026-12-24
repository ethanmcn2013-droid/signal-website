---
id: venue-console-live-2026-12-24
title: The venue console goes into the App and live, for venues the founder sets up
category: Product
date: 2026-12-24
status: Active
reviewDate: 2027-03-01
relatedObjects: [venue-console-2026-12-02, venue-console, venue-console-issuance-authority, app PR 416, app PR 417, app PR 421, docs/architecture/ADR-009-venue-console.md]
---

## Decision

On 24 December 2026 the founder asked for the console demo to be finished,
saved, then built for real and put live in production. This opens the
production gate that the 2 December record kept closed, for the console only.

- A venue exists only when the founder sets it up. There is no venue sign-up.
- A venue gives couples their plan by link. The App sends no email for it.
- A venue lays out its rooms and publishes them. The couple chooses one, and
  it becomes their own table plan, which they can change.
- The venue sees the names, date and notes it typed, whether the plan has been
  opened, which published room the couple chose, and one final guest number
  when the couple sends it. It sees no guest, no meal, no money and no table
  plan.
- The console's look is the December demo, which replaces Ink.
- A wet-weather room is not part of it.

## Reason

The demo settled what the console is for: giving the plan, laying out the
room, and hearing the final number. Building it on real accounts, with one
invented venue first, is the only way to learn whether it holds up.

## Alternatives considered

- Keep perfecting the demo. Its remaining faults only show on real data.
- Open it to real venues at once. New staff accounts stay closed until launch,
  and no venue is contacted before then without the founder's word.

## Risks

- A venue's staff can now create a paid plan. See
  `venue-console-issuance-authority`.
- Totals of how couples use their plans stay off until the founder settles
  what couples are told about them.
- Drawing a seal with Claude stays off until the founder sets its key, because
  each drawing costs money.
