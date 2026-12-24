---
id: wedding-in-the-path-2026-12-23
title: The wedding's name is in every App address, and a link sent to someone has a card
category: Product
date: 2026-12-23
status: Active
reviewDate: 2027-06-23
relatedObjects: [app PR 404, unified-app-url-and-naming-contract, three-products-home, weddings-wedge]
---

## Decision

The founder decided on 23 December 2026 that links in the App must be short
and say what they open.

- Every signed-in page is at `app.signalstudio.ie/{wedding}/{page}`, such as
  `/aoife-and-conor-3f2b8c/guests`. The first part is the wedding's name as it
  is now and six characters of its ID. It follows a rename.
- Links people already have keep working. Each old address forwards once to
  its new one.
- A page belongs to the wedding in its address, not to the last one opened, so
  two weddings can be open side by side.
- Links sent to people keep their addresses. Each now arrives with a card that
  says what it is. A card never shows an amount, an email address or a guest's
  name.
- Names stay out of analytics and error reports. Google Analytics no longer
  runs on a wedding's pages.

## Reason

An address named the App twice and the wedding twice, the second time as an ID
nobody could read. The short name already stored for a couple's first project
could not be used either: it starts with `personal-`, and a rename never
changes it.

## Alternatives considered

- Leave the six characters out. Two weddings can have the same name.
- Use the short name already stored. It is wrong for every couple who started
  from a venue's gift.
- Move the shared links to one new address each. They are in sent emails and on
  printed cards, so they stay.

## Risks

- A couple's first names are in the address, so in browser history and in any
  picture of it. They were there before too, after the question mark.
- Old links depend on one table in the App. A test reads it on every change.
- Google Analytics no longer counts visits to a wedding's pages.

## Notes

This replaces the signed-in addresses in `unified-app-url-and-naming-contract`
and `three-products-home`. The rules are in the App's
`docs/SUITE_URL_AND_NAMING_CONTRACT.md`, and the short copy for this repository
is `docs/architecture/SUITE_URL_AND_NAMING_CONTRACT.md`.
