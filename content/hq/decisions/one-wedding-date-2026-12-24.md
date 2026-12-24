---
id: one-wedding-date-2026-12-24
title: A wedding has one date, whichever page it is said on
category: Product
date: 2026-12-24
status: Active
reviewDate: 2027-06-24
relatedObjects: [app PR 413, name-the-wedding-2026-12-23, weddings-wedge]
---

## Decision

The founder asked on 24 December 2026 for Home and the Timeline to share one
wedding date. How they do it was delegated.

- Saying, moving or clearing the date on one page does it on every page, and on
  the page guests see.
- A wedding that already had the date in only one place has that date. Of two
  different days, the one saved as the wedding date wins. A date given only at
  sign-up gives way to the Timeline's, because it could not be changed later.
- Saying the day on the Timeline also dates the steps in the plan and can
  extend a venue gift's access, as the gift's own form already did. It never
  shortens it.
- After a date has been cleared, the next one set on the Timeline is saved
  everywhere or not at all. Undo takes it back everywhere, unless another date
  has been saved since. That one stands.
- Changing a wedding's date takes someone who can manage the wedding.

## Reason

A wedding's day was kept in two places that never told each other. Home could
ask for a date the Timeline was already counting down to, and the form for a
venue's gift said its date was separate from the project's.

## Alternatives considered

- Copy the missing dates across once in the database. That changes customers'
  data to settle something reading can settle, and it cannot say which of two
  different days is right.
- Keep both and explain the difference. A couple has one wedding.
- Ask the couple which day is right when the two differ. The rule picks the
  later word, and either page changes it.

## Risks

- A couple who types a year too late on the Timeline keeps the longer access,
  as they already did on the form.
- An ordinary member could move the Timeline's date before, and now cannot on a
  wedding.
- A date cleared before this change may not be gone, because nothing says which
  page came last. Cleared on the gift's form, it returns to the couple's own
  pages if their Timeline had kept it. Guests are not told it on their reply
  page until the couple save it again. Cleared on the project page, it can stay
  on that wedding's Timeline until a date is next saved.
- If the Timeline can't be reached when a date is cleared, the old day stays
  there until the next save. The App tries twice, then logs it.

## Notes

The rule is in one place in the App, and every page reads the date through it.
