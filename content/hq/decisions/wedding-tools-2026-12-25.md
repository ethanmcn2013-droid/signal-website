---
id: wedding-tools-2026-12-25
title: Guests, Money and Seating are one set of tools
category: Product
date: 2026-12-25
status: Active
reviewDate: 2027-06-25
relatedObjects: [app PR 429, app PR 426, run-sheet-2026-12-25, home-picture-2026-12-25, app PR 425, app PR 424, app PR 423, one-wedding-date-2026-12-24, couple-places-2026-12-24, couple-names-2026-12-24, one-currency-per-wedding-2026-12-23, wedding-guest-list]
---

## Decision

The founder asked on 24 December 2026 for the wedding demo to be built into the
live app, and gave this build full authority over the screens it replaces.

- Guests, Money and Seating are replaced on computers and phones, in the dark
  and the light look, in one release.
- The three share one wedding: one guest list, one count for dinner, one date
  and one Undo. A guest who can't come leaves their chair and the dinner bill
  in the same press.
- Both partners can work at the same time. What one does turns up at the other
  within 20 seconds, sooner while both are at it, with their name on it. What
  isn't saved yet is kept in the browser until it is.
- Guests and Money are plain. The drawn room is Seating's alone. Since the third
  release Money draws the next cost to be paid, in its lower right only.
- Nothing sends a message by itself. The couple send every invitation from
  their own phone.
- A venue sees one number: how many are coming to dinner.

## Reason

The three were separate screens that counted for themselves. One person's "no"
had to be entered in three places, and a phone and a computer could say two
different numbers.

## Alternatives considered

- Computers first and phones later. An older phone screen and a new computer
  screen on the same wedding undo parts of each other's work.
- Rebuilding the demo's screens in the app's own components. It would have
  taken weeks to end at the same look and feel, so the demo's own code runs
  inside the app.

## Risks

- The older screens stay in the code as the way back. Once a couple has opened
  the new tools, no release older than app PR 424 may serve again.
- When both change the same thing within seconds, or one of them was offline,
  the first release could lose something in a few rare pairs of presses. The
  second one (app PR 426) mended that. A few small cases are left, such as food
  entered without a connection, which counts over a guest's newer answer about
  food. They are in the workspace notes.
- The public walkthrough still shows the older screens. It is switched off
  until launch and has to be made again before then.

## Notes

Live since 25 December 2026, 00:20 (`3d100240`), the second release since 12:30
(`d4fc4720`), the third since 25 December 2026, 22:41 (`ea1ee821`, app PR 429). The founder went
through the tools after the second one and named 28 points; the third answers
each of them. Money has drawings again, in its lower right only. The run sheet
has a decision of its own, `run-sheet-2026-12-25`. What is left is in the
workspace, `later/wedding-tools.md`. The way back without older code is the
setting `NEXT_PUBLIC_WEDDING_TOOLS=off`.
