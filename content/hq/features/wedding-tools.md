---
id: wedding-tools
title: Guests, Money and Seating
product: tasks
status: Built
lastVerified: 2026-12-25
---

# Guests, Money and Seating

Three tools in every wedding, under "Wedding hub" in the sidebar. They share one wedding: one guest list, one count for dinner, one date and one Undo. They work on a computer and on a phone, in the dark and the light look.

**Guests** says how many are coming to dinner, who hasn't replied, and what to send the venue. Guests are typed or pasted as a list. Each family gets its own link and answers on its own phone, without an account. The couple send every message themselves.

**Money** says what is left over: the budget, less what everything costs. Costs are typed or pasted, a price can be a guess, a price for each guest follows the guest list, and each cost can have several payments with their dates. One page to print for each person who helps to pay says what they gave and what it paid for, and nothing about anybody else's money.

**Seating** suggests a table for the next guests and says why. The room is drawn: tables are pulled to their place, turned, named and filled. It prints the seating sign, a card for every table, the plan for the venue and the list for the kitchen. The venue's own room arrives in it when the venue sends one, and the couple can send the venue one number: how many are coming to dinner, themselves included.

What one of the couple does turns up at the other within 20 seconds, sooner while both are at it, with their name on it. A press counts at once, also without a connection, and is kept in the browser until it is saved.

## Source and evidence

App pull request 425, live since 25 December 2026, 00:20 (`3d100240`). Afterwards all three were used in the live app like a couple would: 74 guests pasted in one go, replies from two guests' own pages, a budget with 13 costs, 61 people seated at 11 tables, two windows on one wedding at the same moment, both looks.

The second release followed the same day: app pull request 426, live since 12:30 (`d4fc4720`). It mended what judges, readers and test users had found in the first. When both change the same thing at the same moment, no guest and no payment gets lost any more; a few rare cases about food, a price or an Undo are left. Whoever hasn't said what they eat can be asked in one round. The founder decided that there is no third release: everything found after it is in the workspace notes.

The demo it was built from is kept, with its scorecards: Guests 8.7, Money 8.7, Seating 8.5, all three together 8.7.

## Not done yet

- The public walkthrough still plays the older screens. It is switched off until launch.
- It was never tried on a real iPhone, only in the same engine on a PC.
- Everything smaller is in the workspace, `later/wedding-tools.md`.
