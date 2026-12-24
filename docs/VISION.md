# Signal Studio · Vision

What this document is: the **strategic context** any agent needs to make sound judgment calls on this suite. BRAND.md handles voice, naming, visual register. VISION.md handles intent — where we're going, why, and what we're explicitly *not* building.

Read this after BRAND.md, before touching code or copy.

---

## 1 · What Signal Studio is

Signal Studio is a suite for the 80% of working people who don't work in tech and have been failed by every productivity tool ever made for them. Wedding planners. Tradespeople. Freelance designers. Students. Small-business operators. Teachers. People whose work is real, deadline-bound, money-attached, and not described in the vocabulary of software product managers.

The operating category is **operational clarity**. The current homepage tests "Project Management for the 80% who don't work in tech" as market-facing shorthand, but the product should still avoid productivity-platform framing, PM jargon, and signal-as-dashboard theatre. Each product surfaces a different kind of clarity, for example:

- **Signal Tasks** — execution clarity. Run the work.
- **Signal Timeline** — direction clarity. Explain the work.

Each product solves one slice. The suite is the system. The umbrella site (this repo) is the brand surface that makes the relationship between the products legible without forcing a "platform" story.

## 2 · The thesis (one paragraph)

Most software gives you more. Signal Studio gives you less. Less vocabulary to learn. Less configuration to do. Less surface to get lost in. Less project-manager voice talking down to you. The position is: software for the person *the work routes through* in a category that does not call itself an industry — and the experience is built so that the first paint is usable, the language is plain, and nothing on the screen requires you to become a project manager to operate the tool.

## 3 · The moat — discipline, not feature

A reasonable critique: any incumbent could ship a "plain English mode." That critique is right if the moat is features. It isn't.

The moat is **disciplined refusal sustained across a suite of products over time.** Voice discipline (every page, every empty state, every email passes through one register). Refusal discipline (each product publishes locked refusals — Notion can't refuse to be a wiki, Asana can't refuse to surface metrics, Signal Studio's refusals compound). Visual restraint (one accent across the suite, one per-product gesture, no category-colour fragmentation, no mascots). Audience-first scoping (every cycle asks "would a wedding planner / freelance designer / tradesperson use this?" first, and "would it look good in a comparison table" never).

Discipline moats are slower than feature moats. There will be cycles where Signal Studio looks "behind" because an incumbent shipped a feature we refused. **That is the moat working, not failing.** The metric to watch is *unprompted user language* — when users say back to us "this doesn't talk like Jira," the moat is paying out. When users start describing Signal Studio in incumbents' vocabulary, the moat has been breached.

## 4 · Current state (as of 2026-07-25)

Signal Studio is one application that holds its products. Marketing lives on the
umbrella; signed-in work lives on `app.signalstudio.ie`.

| Surface | Marketing | App entry | Status |
|---|---|---|---|
| Signal Studio | `signalstudio.ie` | `app.signalstudio.ie` | Umbrella marketing, shared commercial pages, and one unified app. |
| Signal Tasks | `signalstudio.ie/tasks` | `app.signalstudio.ie/tasks` | Consolidated module and execution core. |
| Signal Timeline | `signalstudio.ie/timeline` | `app.signalstudio.ie/timeline` | Consolidated owner module; bearer artifacts retain the branded Timeline public origin. |

The route and compatibility rules are locked in
`docs/architecture/SUITE_URL_AND_NAMING_CONTRACT.md`.

**Signal HQ:** `/hq` is the private operating dashboard for building and launching Signal Studio. It is password-gated, `noindex`, absent from public navigation, and local-first in v1.

**Signal Growth Studio:** `signal-growth/` holds growth memory, review rules, campaign notes, demo planning, template strategy, and learning that should outlive a single chat session.

**Email:** `hello@signalstudio.ie` via Google Workspace (DKIM completion pending in Admin Console).

**Defensive:** `signalhq.ie` reserved, will 301 to signalstudio.ie post-cutover.

## 5 · Where we're heading (next 2–4 cycles)

- **Signal HQ operating cadence.** Keep product, launch, growth, decisions, risks, and next actions current inside `/hq` as the suite changes. HQ is now the internal source of truth for meaningful strategic movement.
- **Unified-product chrome.** Keep the product rail labels and order stable.
  Remove old cross-domain switchers that imply separate apps.
- ~~**Audience archetype completion.**~~ Closed 2026-06-06. All 5 of 5 BRAND.md §2.1 archetypes carry dedicated Tasks landing pages: `/for/freelancers`, `/for/trades`, `/for/students`, `/for/small-business` (operators — restaurants, shops, clinics, studios; operational teal accent), `/for/community` (public-facing coordinators — teachers, coaches, parish coordinators, community organisers; community-violet accent). Sitemap and footer Resources column carry all five; the two newly-surfaced pages had shipped to the repo 2026-06-03 but were never wired to nav/sitemap until T·83.
- **Performance pass with a real browser.** Plan 4 closed pragmatically without Lighthouse access. Owed: Core Web Vitals run against each deployed product, surface Largest Contentful Paint / Cumulative Layout Shift outliers, fix.
- **CSP enforce-mode promotion.** Suite-wide Content-Security-Policy currently in Report-Only mode. Promote to enforce after browser verification confirms no false-positive blocks.

## 6 · What we are explicitly NOT building

These are locked refusals. Not "maybe later" — refusals.

- **No "AI-powered" anything.** Ambient AI is fine inside the engine; if it ever uses an LLM, it stays unmarketed. Never named in copy. Never themed in marketing.
- **No "team tier" on Timeline.** v1 lock. Solo + Pro only.
- **No private workspaces on Timeline.** Public-by-default is the position.
- **No comment threading on Timeline.** Refused.
- **No public directory of Timeline workspaces.** Refused in v1.
- **No "all-in-one productivity platform" framing.** Anywhere. Ever.
- **No three-adjective hero grids** ("Calm. Clear. Confident."). Anywhere.
- **No purple gradients.** The historical Tasks accent was purple-leaning; that was purged. Don't reintroduce.
- **No demo-vs-reality gap.** The marketing site reflects what's actually shipped. If we describe a feature, that feature works in production *today*. If a feature is planned, it's marked planned.
- **No mascots, no robot iconography, no AI-generic aesthetics** (gradient blooms, glassmorphism, generic grid heroes). The visual register is specific. BRAND.md §5 is the contract.

## 7 · Operating constraints

- **No fixed go-live dates.** Show HN was dropped 2026-05-08 and is no longer scope. Each product, page, and feature ships when it's right — not when a calendar says.
- **Build until it's right.** Polish is the work, not the cleanup.
- **Voice rules apply at every layer.** Body copy, alt text, OG cards, error messages, empty states, sign-in flows, email forwarders, terminal output that ships to users.
- **Brand-handbook drift is a bug.** When BRAND.md is wrong, fix it there first, then fix the code. When AGENTS.md or VISION.md drifts from BRAND.md, fix them here.
- **Sole designer-operator context.** Signal Studio is built by one person (Ethan). Scope decisions favour discipline + restraint over breadth. Anything that broadens the surface area without sharpening the moat is a refusal candidate.

## 8 · Voice signals you should look for

When you read existing code or copy and want to know if something is on-brand, listen for these:

**On-brand sounds like:**
- "Project Management for the 80% who don't work in tech."
- "A briefing, not a dashboard."
- "Show your work, not your Jira."
- "Built for everyone else."
- "Most software gives you more. Signal Studio gives you less."

**Off-brand sounds like:**
- "Modern, simple, beautiful." (any 3-adjective trio)
- "Seamlessly integrate your workflow."
- "AI-powered briefings."
- "Empower your team." / "Supercharge your productivity."
- "Built for engineering teams."

If a line you're about to write sounds like it could appear on Asana's homepage, delete it.

## 9 · Reference

- **`docs/BRAND.md`** — voice, naming, banned words, visual register, audience archetypes, page conventions. Source of truth for the suite's identity.
- **`AGENTS.md`** — locked rules + workflow contract for any agent working in this repo.
- **`CHANGELOG.md`** — narrative log of suite-level launches and decisions. Read for tonal reference.

When this document is wrong, fix it here first, then fix the code or the AGENTS.md.
