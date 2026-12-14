# Signal Studio · Known Limitations (marketing brief)

**Purpose.** A short, honest list of what is not yet working as intended in production. Marketing copy must not claim any of the flows below as fully live until the resolution line moves.

**Source.** Compiled from `audit/ISSUES.md` and the operator deferral list in `studio/docs/shipped-state.md`. Current as of 2026-06-05.

**Read first.** Anything not listed here is safe to claim as live per `studio/docs/shipped-state.md`. When in doubt, default to silence rather than fabrication.

---

## 1 · Timeline write paths are paused

**What.** Signal Timeline's production environment has no Upstash credentials, so the rate-limiter fails closed on every write request.

**Current behaviour.** Read paths (the public viewer, the three-view switcher, shared workspace URLs) work. Workspace creation, project edits, and any other write surface return a paused-write banner instead of writing.

**Resolves.** Operator-pending. Upstash provisioning on Vercel, then a redeploy. Marketing may describe Timeline as live for the public viewer only. Do not invite a reader to create or edit a timeline until this clears.

**Reference.** `audit/ISSUES.md` Timeline write-path row. `studio/docs/shipped-state.md` lines 23 and 47–51.

---

## 2 · Tasks `/app` walkthrough is not operator-verified end-to-end

**What.** Signal Tasks is live and the marketing surface is reliable. The signed-in `/app` walkthrough through Clerk and Turnstile has not been verified end-to-end against production by the operator.

**Current behaviour.** Sign-in works. The workspace renders. Edge cases in the live walkthrough (specifically the Turnstile and Clerk handshake under production envs) have not been ticked through by hand.

**Resolves.** Operator-pending. Ethan signs in to production Tasks, walks the full flow, and reports back. Until then, demos should default to the homepage cinematic demo at `tasks.signalstudio.ie` rather than improvising inside `/app` live.

**Reference.** `studio/docs/shipped-state.md` lines 43–45.

---

## 3 · DKIM is still pending on signalstudio.ie

**What.** DKIM signing for `hello@signalstudio.ie` is not yet completed in Google Workspace Admin.

**Current behaviour.** Outbound mail from `hello@signalstudio.ie` sends, but without DKIM the deliverability profile is weaker than it should be. Some receivers may quarantine or downgrade the message.

**Resolves.** Operator-pending. Complete DKIM in Google Workspace Admin and verify against a mail-tester run.

**Reference.** `audit/ISSUES.md` Deferred-to-operator list.

---

## What to do with this list

- Hand it to anyone writing copy that touches a production claim.
- Cross-check it against `studio/docs/shipped-state.md` — that file is the positive list (what is safe to say); this file is the negative list (what is not yet honest to say).
- When an item resolves, the operator updates `shipped-state.md` and the row here gets cut.
