# Signal Studio URL and naming contract

Status: in force from 24 December 2026. It replaces the July 2026 version.  
Owners: Signal Studio marketing and unified-app maintainers

The App's own `docs/SUITE_URL_AND_NAMING_CONTRACT.md` is the full contract for
signed-in addresses, for every old address and where it goes, and for links
sent to people. This copy holds what the marketing site and the company
records need. If the two differ, the App's is right.

## Two origins

1. `https://signalstudio.ie` for the company, shared commercial pages, and the
   product marketing pages.
2. `https://app.signalstudio.ie` for the one signed-in application.

There is **one app that holds the products**, not separate apps and not
separate marketing sites. Tasks comes before Timeline in links, navigation,
account pages, review fixtures and documents.

## Signed-in addresses

`https://app.signalstudio.ie/{wedding}/{page}`

`{wedding}` is the wedding's name as it is now, then a hyphen, then the last
six characters of its project ID: `aoife-and-conor-3f2b8c`. It is worked out
each time and never stored. The six characters find the wedding among the
reader's own projects. They are an address, not a permission.

| Page | Address | From somewhere that can't name a wedding |
|---|---|---|
| Home | `/{wedding}` | `/app` |
| Tasks: board, list, calendar | `/{wedding}/tasks`, `/{wedding}/tasks/list`, `/{wedding}/tasks/calendar` | `/tasks` |
| Timeline | `/{wedding}/timeline` | `/timeline` |
| Guests, Money, Seating | `/{wedding}/guests`, `/{wedding}/money`, `/{wedding}/seating` | `/guests`, `/money`, `/seating` |

The marketing site doesn't know which wedding someone has open, so it links to
the last column. Those open the last wedding the person chose.

## Products

| Product | Marketing | App entry | Public and service origin |
|---|---|---|---|
| Signal Tasks | `https://signalstudio.ie/tasks` | `https://app.signalstudio.ie/tasks` | `https://tasks.signalstudio.ie` for templates, embeds, invites, webhooks, and operational API compatibility |
| Signal Timeline | `https://signalstudio.ie/timeline` | `https://app.signalstudio.ie/timeline` | `https://timeline.signalstudio.ie` for `/s/*` shared timelines and `/the-wedding` |

## Link classification

Every cross-product URL must be classified before it is changed:

- **Marketing:** a product explanation or exploration link. Use the matching
  `signalstudio.ie/<product>` page and keep navigation in the same tab.
- **App:** a signed-in launcher or an "open" action. Use the App entry above.
- **Sent to a person:** a shared timeline or board, an invitation, a guest's
  reply page, a gift, an invoice. Its path and code never change, because it is
  already in an email, a chat or on paper. Each one has a preview card, which
  never shows an amount, an email address or a guest's name.
- **Service:** templates, embeds, webhooks, or internal APIs. Use the
  documented service origin; do not derive it from a marketing constant.
- **Legacy:** an old hostname or bookmark. Redirect permanently to the matching
  address and keep what is safe to keep after the question mark.

Ambiguous exports such as a single `TASKS_URL` must not be introduced in new
code. Use explicit marketing, app, public, or service names.

## Redirect and proxy policy

- Retired marketing roots redirect to their matching product page, never to
  the umbrella root.
- Every address the App used under `/app/` forwards once to its new one. They
  are accepted for good and must not be written in new links.
- `timeline.signalstudio.ie/s/*` stays as it is and is proxied to the App, so
  the codes in those links do not appear under a new public hostname.
- `timeline.signalstudio.ie/the-wedding` remains the canonical venue example.
- Tasks service URLs are not mechanically redirected because some clients,
  including webhook senders, may not follow redirects safely.

## Deployment ownership

Current Vercel ownership:

- Studio project: `signalstudio.ie`, `www`, and the retired Notes, Timeline,
  Signal, Roadmap, and Analytics hosts.
- Tasks project: `app.signalstudio.ie` and `tasks.signalstudio.ie`.
- The former Notes, Timeline, and Signal applications are consolidated into the
  Tasks codebase. Their former projects are not production authorities.

## Source files

- The full contract: `docs/SUITE_URL_AND_NAMING_CONTRACT.md` in the App
  repository, and the decision behind it, `docs/adr/0002-wedding-in-the-path.md`
- Names: `docs/brand-guide/naming/NAMING_CONSTITUTION.md`
- Product architecture and protected contracts: `docs/SUITE.md`
- Product quality and release evidence:
  `docs/experience/SUITE_95_PRODUCT_RELEASE_GATE.md`
- Machine-readable contract: `contracts/suite-contracts.v1.json`, the same as
  the App's `src/lib/suite-contracts.v1.json`
- Studio link helpers: `src/lib/product-urls.ts`
- App link helpers: `src/lib/product-urls.ts` and
  `src/lib/projects/wedding-address.ts` in the App repository
- Legacy host rules: `next.config.ts`

When a domain or route changes, update these sources in the same release.
