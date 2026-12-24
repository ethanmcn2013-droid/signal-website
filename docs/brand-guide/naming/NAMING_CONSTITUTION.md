# Signal Studio naming constitution

Status: ratified  
Effective: 2026-07-25. Signed-in addresses changed on 2026-12-24.  
Scope: public marketing, the unified app, product chrome, documentation, links, and redirects

This file is the naming authority for Signal Studio. The technical URL map is
in `docs/architecture/SUITE_URL_AND_NAMING_CONTRACT.md`.

## Company and application

- The company, umbrella brand, and application are **Signal Studio**.
- There is one web application. Refer to it as **Signal Studio** or **the
  Signal Studio app**, never as the Tasks app or as separate apps.
- The canonical application origin is `https://app.signalstudio.ie`.
- `https://signalstudio.ie` is the canonical company and marketing origin.

## Products

The fixed product order places Signal Tasks before Signal Timeline.

| Product ID | Full marketing name | In-app label | Role |
|---|---|---|---|
| `tasks` | Signal Tasks | Tasks | Execution clarity |
| `timeline` | Signal Timeline | Timeline | Direction clarity |

Rules:

- Use the full marketing name on product pages, comparison copy, press
  material, and the first reference in longer copy.
- Use the short in-app label in the product rail, breadcrumbs, commands, and
  product-local headings.
- Do not use **Plans**, **Roadmap**, **Analytics**, or **Morning Briefing** as
  product names. Those words may describe a feature or an historical artifact
  when that meaning is accurate.
- Do not call the products separate apps. They are products in one app.
- Do not use **Signal** alone as shorthand for the company.

## URL naming

Marketing paths use product IDs, for example:

- `signalstudio.ie/tasks`
- `signalstudio.ie/timeline`

Signed-in addresses start with the wedding's name, then the page:

- Tasks: `app.signalstudio.ie/aoife-and-conor-3f2b8c/tasks`
- Timeline: `app.signalstudio.ie/aoife-and-conor-3f2b8c/timeline`

A link that can't name a wedding uses `app.signalstudio.ie/tasks` or
`app.signalstudio.ie/timeline`. Views inside Tasks sit below it, as
`/tasks/list` and `/tasks/calendar`. The old addresses under `/app/` still
open the right page and must not be used in new links.

Legacy hosts such as `notes.signalstudio.ie` are compatibility entry points,
not canonical marketing names and not separate products or apps.
