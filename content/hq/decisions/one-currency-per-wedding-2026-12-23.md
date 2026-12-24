---
id: one-currency-per-wedding-2026-12-23
title: One currency per wedding, euro or pound, chosen in Settings and shown as a sign
category: Product
date: 2026-12-23
status: Active
reviewDate: 2027-06-23
relatedObjects: [app PR 402, sidebar-and-home-tabs-2026-12-23, weddings-wedge]
---

## Decision

The founder decided on 23 December 2026 that a wedding has one currency.

- The couple choose euro or pound in Settings. Tasks and the wedding tools
  both use it.
- Amounts carry a sign, € or £, never a code.
- Nothing converts. Changing the currency changes the sign beside an amount,
  not the amount.
- Money says which currency it is in, with a link to the choice.
- This is about the couple's own numbers. What Signal charges is separate and
  has not changed.

## Reason

The App kept two currencies for the same wedding, one for Tasks and one for
the wedding tools, and only the first could be changed. A couple who chose
pounds saw a code in Tasks and euro everywhere else, and nothing on the Money
page said where to look.

## Alternatives considered

- Convert the amounts. A quote from a florist is in the currency it was given
  in, so a converted figure would be wrong.
- Offer every currency. The weddings are in Ireland and the UK. A wedding that
  already had another currency keeps it, and can change it.
- Merge the two stored values into one. It needs a database change for no
  visible gain. Both are now written together and read in one place.

## Risks

- A couple may expect the numbers to change with the sign. Settings says they
  don't, beside the choice.
- A venue cannot set a starting currency. New weddings start in euro.

## Notes

Shared, printed, published and embedded pages show no amounts. That has not
changed.
