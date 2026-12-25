---
id: home-picture-2026-12-25
title: A wedding's Home is the picture of its day
category: Product
date: 2026-12-25
status: Active
reviewDate: 2027-06-25
relatedObjects: [app PR 431, wedding-tools-2026-12-25, home-front-door]
---

## Decision

On 25 December 2026 the founder asked for Home to be thought through from zero:
it had grown with the app and no longer fitted what the app is, project
management for weddings. Four mockups were made. The founder chose "The picture
of your day" within a minute and asked for it to go live the same night. The
other three are dropped.

- A wedding's Home is one drawing. Under the number of days stand the things
  this wedding is made of: drawn in ink when they are settled, dashed while they
  are open. A thing stands there only when the couple wrote it down, as a cost or
  a task. The app never suggests that something is missing.
- One thing is next, for whoever is looking, with its button beside it. What
  belongs to the other one of the two is never shown as late, and there is no
  count beside a name.
- Four figures lead into Guests, Seating, Money and Tasks. They are worked out
  by those pages' own rules, so Home can't say another number.
- It has a first evening (it asks for the day), a last week, the day itself and
  the time after.
- Projects, Files and Analytics lost their row of tabs on this page. They are
  three quiet links in the top bar, and under Home in the menu on a phone.
- A project that isn't a wedding keeps the Home it had.

## Reason

Home is what a couple sees each time they open the app. The old one counted
finished work across projects, which says nothing about a wedding. A picture that
fills in says the same at a glance, and is worth coming back to.

## Alternatives considered

- "The next right thing", "The road to the day" and "The page of the two of you":
  three more mockups with the same wedding in them. They stay in the
  `home-redesign` folder of the founder's PC.
- Keeping the row of tabs over the picture. It said "analytics" above a wedding.

## Risks

- The picture has to stand well for any wedding, with 2 things in it or with 11.
  It was looked at with 12 invented weddings, in both looks and on a phone.
- It knows things by their words. A cost with an unusual name has no drawing of
  its own, and isn't in the picture, only in Money.
- The couple's Timeline belongs to one of the two. Only that one sees its dates
  and photos on Home.

## Notes

Live since 25 December 2026, 22:23 (`6411bf26`). No change to the database. The way back without
older code is the setting `NEXT_PUBLIC_WEDDING_TOOLS=off`, which brings back the
older Home together with the older screens for guests, money and seating.
