import "../globals.css";
import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

/* Rendered per request, as before. Until round 3 of the home page (2026-10-02)
   the root layout read a request header, which made every route dynamic
   without saying so. The layout no longer does, so that only `/` changes,
   this route says it here. Making it static is a separate decision. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy · Signal Studio",
  description:
    "What Signal Studio collects, what it doesn't, where data lives, and how to request a copy or deletion.",
};

const SECTIONS = [
  {
    /* What src/lib/waitlist.ts writes and nothing more. If the form or the
       action starts keeping anything else, this section changes in the same
       commit. */
    heading: "The waitlist",
    body: [
      "Joining the waitlist on signalstudio.ie does not create an account. It stores your email address and, if you chose one, your answer to “What do you run?”. With them we keep the date you joined, a short label for the form you used and the page it is on, and a campaign label when the form or the link that brought you to it carries one.",
      "We use your email address to tell you when your access is ready, and your answer to invite you at the right time. The basis is your own request to join.",
      "Only Signal Studio can read the list. It is held in our application database, with the provider named under Subprocessors below.",
      "We keep your entry until you ask us to remove it. To be removed, write to hello@signalstudio.ie and we delete your entry.",
      "Entries made before 30 November 2026 may also hold the details a browser sends about itself (its user agent) and the address of the page the form was on. The form stopped recording both on that date.",
    ],
  },
  {
    heading: "What we collect",
    body: [
      "Signing in to a Signal Studio product creates an account through Clerk, our authentication provider. Clerk stores your email, name (if you provide one), and an opaque user identifier. We never see your password.",
      "Inside each product, we store the work you create: tasks, notes, timeline items, and any briefing preferences you set before the daily briefing was retired. We store who made what, who shared what with whom, and when. We do not store anything you didn't enter yourself.",
      "Planning Period and Workspace context stores the label, context type, calendar dates, timezone and archive/order state you choose. Context changes the language and grouping; it is not a permanent account role.",
      "Where a school or venue sponsors access, we keep entitlement, invitation and activation records. Sponsorship does not give the sponsor access to your private work or to any plan you have not published. Optional Workspace metadata is shared with a sponsor only through a separate, field-level consent you can revoke.",
      "The school design-partner experience does not require or store pupil accounts, pupil names, pupil emails, grades, attendance or pupil identifiers.",
      "If you reach out to hello@signalstudio.ie, we keep the message in a standard email inbox.",
    ],
  },
  {
    heading: "AI actions",
    body: [
      "A few places in the products offer an AI action you can choose to run: drafting a reply, summarising a thread, separating a dictated note into its parts, reading text out of a photo you attached. Nothing runs on its own. Nothing runs in the background.",
      "When you run one, the specific text or resized image shown in the review step is sent to Anthropic to answer that single request, and nothing is sent before you confirm it. If you never run an AI action, nothing you write ever reaches a model.",
      "Voice dictation uses the speech recognition service built into your browser or device, not one of ours. That service may process the microphone audio outside Signal Studio, under its provider's terms rather than ours. Signal Studio receives the transcribed text and never receives or retains the audio.",
    ],
  },
  {
    heading: "What we don't collect",
    body: [
      "No third-party advertising trackers. No fingerprinting. No session replay. No marketing pixels. No behavioural profiling.",
      "Nothing you write is used to train a model, ours or anyone else's. Your notes, tasks, plans and dictated text are not training data. The AI actions above run against Anthropic's commercial API, which does not use API inputs or outputs to train models.",
      "We use Vercel Analytics for anonymous traffic counts (which pages got visited, from which country, on which device class). It does not set cookies and it does not see your account.",
      "Product-learning events use counts, enums and booleans. We do not send anything you write, class/module/couple names, pasted values, pupil data or public-link tokens. Public plan pages do not carry third-party behavioural tracking.",
    ],
  },
  {
    heading: "Where data lives",
    body: [
      "Account records: Clerk (United States). Workspace and product data: Turso (managed libSQL, primarily Frankfurt). Error reports: Sentry (United States, with personal data scrubbed before send). Static hosting and serverless functions: Vercel (United States and edge regions).",
      "Product-event counts: PostHog EU cloud (European Union). AI actions: Anthropic (United States), per request, for that request only.",
      "Outbound mail (account and access emails, task digests and notifications, and operator notifications) is sent through Resend.",
      "Our subprocessors are listed below. We will update this list before adding a new one.",
    ],
  },
  {
    heading: "Subprocessors",
    body: [
      "Clerk, authentication.",
      "Turso, application database.",
      "Vercel, hosting, edge functions, anonymous analytics.",
      "PostHog (EU cloud), product analytics. Events are sent from our servers and keyed to your account identifier. No PostHog script runs in your browser and no PostHog cookie is set.",
      "Anthropic, the model behind the AI actions. It receives only what you confirmed for that action, only when you run one.",
      "Sentry, error monitoring (PII scrubbed at the SDK before transmission).",
      "Resend, outbound email delivery.",
      "Stripe, payments for paid plans, when applicable. Stripe stores card details; we never see them.",
      "Google Workspace, operator email at hello@signalstudio.ie.",
    ],
  },
  {
    heading: "Cookies",
    body: [
      "We set cookies for sign-in sessions and first-party product preferences such as the active Workspace. No marketing cookies. No third-party trackers that need consent banners.",
      "Analytics run server-side, so they set no cookie at all. There is no analytics tag on any page of this site.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      "If you are in the EU, EEA, or UK, the GDPR gives you the right to access, correct, export, restrict, or delete the personal data we hold about you. Send a request to hello@signalstudio.ie from the address on the account. We respond inside thirty days, usually faster.",
      "If you are in California, the CCPA gives you parallel rights. Same address, same response time.",
      "You can also close your account at any time and your data will be deleted within sixty days, except records we are required to retain (billing, fraud prevention).",
    ],
  },
  {
    heading: "Data retention",
    body: [
      "We keep your data while your account is active. When you close the account, we delete it within sixty days. Backups age out inside ninety days.",
      "Billing records and tax records are retained for as long as Irish tax law requires.",
      "AI actions keep nothing on our side beyond the result you asked for and the record that a request was made.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "If we change this policy, we will date the change here. Material changes will be announced by email to active accounts.",
    ],
  },
  {
    heading: "Contact",
    body: [
      "Questions, complaints, data requests: hello@signalstudio.ie. The address is read by a person.",
      "The data controller is Signal Studio Limited, company number 823488, registered office 320 Glantann, Castletroy, Limerick, V94 RTP1, Ireland.",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Privacy"
      title={<>What we collect, what we don&apos;t, where it lives.</>}
      intro={
        <>
          Our data discipline matches our brand discipline: less, named,
          accountable. This page tells you what we hold, who else touches it,
          and how to take it back.
        </>
      }
      updated="2026-11-30"
      path="/privacy"
      sections={SECTIONS}
      footnote={
        <>
          No dark patterns, no buried clauses. If something here is unclear,
          that&rsquo;s a bug, write to{" "}
          <a
            href="mailto:hello@signalstudio.ie"
            className="text-ink-soft underline decoration-1 underline-offset-[3px]"
          >
            hello@signalstudio.ie
          </a>{" "}
          and we&rsquo;ll fix the wording or the system.
        </>
      }
    />
  );
}
