import "../globals.css";
import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

/* Rendered per request, as before. Until round 3 of the home page (2026-10-02)
   the root layout read a request header, which made every route dynamic
   without saying so. The layout no longer does, so that only `/` changes,
   this route says it here. Making it static is a separate decision. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms · Signal Studio",
  description:
    "The agreement between you and Signal Studio when you use the Signal Studio app.",
};

const SECTIONS = [
  {
    heading: "Acceptance",
    body: [
      "Using any Signal Studio product means you accept these terms. If you do not accept them, do not use the product. If you are using a Signal Studio product on behalf of an organisation, you confirm that you have the authority to bind that organisation.",
    ],
  },
  {
    heading: "What Signal Studio is",
    body: [
      "Signal Studio is one web application. It stores the work you create and lets you share it with people you invite.",
      "The suite is operated by Signal Studio Limited, a private company limited by shares registered in Ireland under company number 823488, with its registered office at 320 Glantann, Castletroy, Limerick, V94 RTP1.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You are responsible for everything that happens under your account. Keep your sign-in credentials private. If you suspect someone else has accessed your account, contact hello@signalstudio.ie immediately.",
      "You must be at least 16 years old to create an account.",
      "We may suspend or close an account that is being used to harm other people, send spam, scrape data at scale, or otherwise abuse the service. We will say what we observed before we act.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      "Don't use Signal Studio products to host illegal content, share material that infringes someone else's rights, distribute malware, conduct security research without authorisation, or attempt to bypass paid-plan limits.",
      "Don't impersonate another person or organisation in your account profile or in shared workspaces.",
    ],
  },
  {
    heading: "Your content",
    body: [
      "You keep ownership of everything you put into a Signal Studio product. We do not claim a licence to your content beyond what is necessary to operate the service for you (storing it, displaying it back to you, transmitting it to people you share it with, and passing what you confirm to our AI provider when you choose to run an AI action).",
      "We do not use your content to train models, and our AI provider does not use it to train theirs. The privacy policy names that provider and says exactly what leaves the product when you run an action.",
      "Public timelines, shared updates, and other public surfaces are visible to anyone with the link. You choose what to make public. We don't index public surfaces for our own benefit beyond making them work.",
      "If a school, venue, or another organisation sponsors your access, it pays for or administers the entitlement. It does not own your Workspace and does not gain access to your private work or to any plan you have not published. Any optional metadata you share with a sponsor is covered by a separate, revocable consent.",
      "Publishing an item to a public plan creates a separate public version from the fields you select. Later private edits do not become public automatically.",
    ],
  },
  {
    heading: "Paid plans",
    body: [
      "Some Signal Studio products have a paid plan. Pricing is shown at signalstudio.ie/#pricing. Until launch, the prices shown there are planned prices.",
      "Payments are processed by Stripe. We never see your card details. Subscriptions renew automatically until you cancel. Cancelling stops the next renewal but does not refund the current period.",
      "We may change pricing for new subscribers at any time. Existing subscribers will keep their current price for at least the remainder of the term they paid for, and we will give thirty days' notice before increasing it.",
    ],
  },
  {
    heading: "Refunds",
    body: [
      "If a paid plan does not work as described inside the first thirty days, write to hello@signalstudio.ie and we will refund what you paid for that period.",
      "If the service breaks badly and we cannot fix it inside a reasonable time, we will refund the unused portion.",
    ],
  },
  {
    heading: "Service availability",
    body: [
      "We aim for high availability but we don't publish an uptime SLA. If a product is down and you need help, write to hello@signalstudio.ie.",
      "We may take a product offline briefly for upgrades. We try to do this outside Irish business hours.",
    ],
  },
  {
    heading: "Termination",
    body: [
      "You can close your account at any time. Data deletion follows the timeline in our privacy policy.",
      "We can terminate an account that violates these terms. We will tell you why.",
    ],
  },
  {
    heading: "Warranty disclaimer",
    body: [
      "Signal Studio products are provided as-is. We make no guarantees about fitness for a particular purpose, uninterrupted service, or compatibility with every browser and device. We test what we ship; we don't promise it survives every edge case.",
    ],
  },
  {
    heading: "Limitation of liability",
    body: [
      "To the maximum extent permitted by Irish law, Signal Studio's total liability to you for any claim arising from your use of the service is limited to the amount you paid us in the twelve months before the claim. If you did not pay us, our total liability is limited to one hundred euros.",
      "We are not liable for lost profits, lost business opportunities, lost data beyond our backup window, or indirect damages.",
      "Nothing in these terms excludes liability that cannot lawfully be excluded under Irish or EU consumer law.",
    ],
  },
  {
    heading: "Changes to these terms",
    body: [
      "If we change these terms, we will date the change here. Continued use of the service after the date means you accept the change.",
    ],
  },
  {
    heading: "Governing law",
    body: [
      "These terms are governed by Irish law. Disputes are subject to the exclusive jurisdiction of the Irish courts.",
    ],
  },
  {
    heading: "Contact",
    body: [
      "Questions about these terms: hello@signalstudio.ie. Signal Studio is operated by Signal Studio Limited, Limerick, Ireland, company number 823488.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Terms"
      title={<>The agreement between you and Signal Studio.</>}
      intro={
        <>
          Plain language where the law lets us, careful language where it
          doesn&apos;t. Read this once. We have tried to make sure you only need
          to.
        </>
      }
      updated="2026-11-30"
      path="/terms"
      sections={SECTIONS}
    />
  );
}
