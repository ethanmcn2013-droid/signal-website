import { RingDotMark } from "@/components/brand/ring-dot-mark";
import { createAccountCta, isPreLaunch, WAITLIST_CTA_LABEL } from "@/lib/launch";
import { tasksSignUpUrl } from "@/lib/product-urls";

/**
 * The header on the pages a visitor can open beside the landing page while
 * the launch boundary is up (src/lib/landing-only.ts): the privacy notice,
 * the terms, and a page that is not found. The wider estate's nav links to
 * Pricing, About and Waitlist, which only redirect while the boundary is up,
 * so this carries the two links that go somewhere: home, and the waitlist
 * (creating an account, once src/lib/launch.ts says the product is open).
 *
 * Geometry is the header contract's (56px, sticky, the 1240px grid). Sizes
 * are written in pixels: the numeric spacing utilities resolve through the
 * design system's scale in this repo, so `h-11` is not 44px here.
 *
 * Both links are plain anchors. They load the landing page as a document, so
 * it opens the way it does for any first visit and lands on its own section.
 */
export function LandingOnlyHeader() {
  const open = !isPreLaunch();
  return (
    <header
      className="sticky top-0 z-40 w-full"
      style={{
        background: "var(--bg)",
        borderBottom: "1px solid var(--border-soft)",
      }}
    >
      <div className="mx-auto flex h-[56px] w-full max-w-[1240px] items-center justify-between gap-[16px] px-[16px] min-[360px]:px-[24px]">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          aria-label="Signal Studio home"
          className="marketing-nav-action inline-flex min-h-[44px] items-center gap-[9px] rounded-[6px] text-[16px] font-semibold tracking-[-0.015em] text-ink no-underline"
        >
          <span className="inline-flex" style={{ color: "var(--accent)" }}>
            <RingDotMark size={20} />
          </span>
          Signal Studio
        </a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href={open ? tasksSignUpUrl() : "/#waitlist"}
          className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[color:var(--hairline)] px-[16px] text-[14px] font-semibold text-ink no-underline transition-colors hover:border-[color:var(--ink-faint)] sm:min-h-[40px]"
        >
          {open ? createAccountCta().label : WAITLIST_CTA_LABEL}
        </a>
      </div>
    </header>
  );
}
