---
id: home-front-door
title: Home — the picture of a wedding's day, and the week for every other project
product: Signal Studio (suite-wide)
category: Core
status: Built
priority: High
effort: Large
impact: High
owner: Ethan
principleAlignment: 94
relatedCampaign: Founder LinkedIn Build-in-Public
relatedMetric: Weekly active workspaces
---

## What it is

Home is the signed-in front door, at the address that ends with the wedding's name (`/aoife-and-conor-3f2b8c`). There are two of it.

**A wedding's Home is the picture of its day**, live since 25 December 2026, 22:23 (app pull request 431). The number of days stands large at the top. Under it, on one line, stands everything this wedding is made of: the dress, the flowers, the cake, the band. What is settled is drawn in ink, what is open is dashed, and what is next glows. Beside the number stands the one thing that is next, with its button: a task, a payment, or a choice between offers. Undo stands beside everything. Four figures at the foot lead into Guests, Seating, Money and Tasks. It has a page of its own for the first evening, the last week, the day itself and the time after. The decision and its reasons: `home-picture-2026-12-25`.

**Every other project's Home** has four sections in a fixed order:

1. **Next big day.** The soonest Project target date counts down, with a burn-up chart against a straight plan line, the gap when behind, stages on the baseline, one status, a next step (catch up, or what is due this week) and a link to the timeline. A pager moves through up to five dated Projects. A second Project behind plan is named in a "Needs a look" footnote.
2. **Done this week.** This week's finished tasks, day by day, beside the same days last week, with the comparison spelled out to the same weekday.
3. **Activity.** A year of finished work as a heatmap, switchable to weekly totals or to weekday by hour over the last eight weeks, with a weeks-in-a-row streak.
4. **Start cards.** Tasks, Projects, Files and Chat, each split into a count that opens the area and an action that starts something new. Without Chat, Notes takes its place.

## Rules it keeps

- Every figure comes from one model, so no two sections can disagree.
- Reads are scoped to the Projects the reader can open; review and demo mode never touch the database.
- A figure that could not be read shows a dash and says so; nothing is guessed.
- A wedding's Home shows only what its couple wrote down, never that something is missing, and never whose task is late.
- Its four figures come from the rules of Guests, Seating, Money and the board themselves.
- The dates and photos of a Timeline are shown to its owner only, who is one of the two.
- Done this week and Activity count work finished across the reader's Projects, not personal attribution.
- The Full Briefing is retired (founder decision, 2026-10-20). `/app/home/briefing` and legacy `/app/signal` links redirect to `/app/home`, and the daily briefing email is retired with it.

## Status

Both are live. The one with four sections is what a project without a wedding opens on, and what every project falls back to with `NEXT_PUBLIC_WEDDING_TOOLS=off`.
