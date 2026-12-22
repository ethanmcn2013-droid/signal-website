---
id: venue-console
title: Venue console
product: tasks
category: Foundation
status: In Progress
priority: High
effort: Large
impact: High
owner: Ethan
lastVerified: 2026-12-22
---

## Started · 2 December 2026

A signed-in place in the App where a wedding venue's staff give a private plan
to each couple they book, then see and manage those plans. Today no venue
screen exists and the founder mints codes by hand.

Scope for the first version: venue and staff with three roles; give a plan by
email or as a code and link, one at a time or several at once; see each plan's
state, send again, copy the link, withdraw a plan that has not been started;
standing and usage; totals of use within the privacy boundary; a record of who
did what.

Out of scope: phone apps, venue self-sign-up, marketing pages, live payments,
real email, production migrations or flags, the reporting engine, the
couple-side redesign, schools.

## Where it stands

Nothing is built against a database yet. The three founder gates this work
started behind were all passed on 2 December 2026:

- the architecture: Option 1 of `docs/architecture/ADR-009-venue-console.md`,
  approved;
- the decision that amends Phase A,
  `content/hq/decisions/venue-console-2026-12-02.md`, confirmed;
- the design direction: a hybrid of Register and Compliments, with the look
  locked to Ink on 3 December 2026 (dark throughout the console), on the App
  branch `design/venue-console-directions`.

Nothing is on the App's `main` yet. The switch that keeps the console off in
production, the rules for roles, plan states and what a venue may see, and
the review fixtures are on the App branch `feat/venue-console`.

Next, on isolated local databases and invented data only: the additive
migration and the server work behind that switch, and the picked design taken
to the 9.5 bar. Still the founder's: the open questions in the decision record
and ADR-009, and every production gate.

Everything in the build uses invented venues and couples. No real venue is
named and no venue is contacted.
