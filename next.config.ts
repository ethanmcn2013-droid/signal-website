import type { NextConfig } from "next";
import { LANDING_ONLY, LANDING_ONLY_SECTIONS, LANDING_ONLY_SOURCE } from "./src/lib/landing-only";
import { TIMELINE_SHOWCASE_URL } from "./src/lib/product-urls";

/**
 * ── Security headers (Plan 4.1) ────────────────────────────────────
 * Suite-wide security baseline. Two policy sets:
 *   1. Standard headers (HSTS, X-Content-Type-Options, etc.) shipped
 *      in enforce mode — these don't break anything.
 *   2. Content-Security-Policy shipped in Report-Only mode — logs
 *      violations to console without enforcing. Promote to enforce
 *      mode (`Content-Security-Policy` instead of -Report-Only) once
 *      we've verified no real flows trigger violations.
 *
 * Most restrictive of the four — Studio is the umbrella marketing
 * site with no auth, no payments, no errors-to-Sentry. Only Vercel
 * Analytics adds a third-party host.
 */

const isDev = process.env.NODE_ENV === "development";

// CSP allowlists mirrored from notes/next.config.ts (suite-locked enforce model). Report-Only until cross-suite verification — see audit/ISSUES.md suite-01.
// Clerk's prod Frontend API is a CNAME under our own domain, so the
// wildcard `https://*.signalstudio.ie` covers whatever label Clerk
// uses without a deploy-time guess. Dev instances live on
// *.clerk.accounts.dev; Clerk infra/telemetry on *.clerk.com +
// clerk-telemetry.com; Turnstile bot-protection on Cloudflare.
const clerkHosts =
  "https://*.signalstudio.ie https://*.clerk.accounts.dev https://*.clerk.com https://clerk-telemetry.com";
const turnstile = "https://challenges.cloudflare.com";
// No Google Analytics hosts here. GA4 was removed on 2026-08-12 under
// decision D2, and the CSP allowlist went with it: an allowlist that
// outlives its script is a re-entry point, not documentation. See
// docs/ANALYTICS.md for the decision and what measurement remains.

// The landing page frames the live Timeline showcase, a page of the app (src/lib/product-urls.ts:
// TIMELINE_SHOWCASE_URL). The app's origin is always allowed; wherever the showcase is configured to
// be served from is allowed with it, which in development is the app's local server and nothing else.
const showcaseFrames = [...new Set(["https://app.signalstudio.ie", new URL(TIMELINE_SHOWCASE_URL).origin])].join(" ");

const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com ${clerkHosts} ${turnstile}`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: https:`,
  `font-src 'self' data:`,
  `connect-src 'self' https://va.vercel-scripts.com ${clerkHosts}`,
  `frame-src 'self' ${turnstile} ${showcaseFrames}`,
  `worker-src 'self' blob:`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
  // CSP violation reporting — collected at /api/csp-report so we can verify
  // the policy is clean before promoting Report-Only → enforce.
  `report-uri /api/csp-report`,
  `report-to csp`,
  // upgrade-insecure-requests removed — the directive is ignored in
  // report-only policies and was spamming the console on every page.
  // Add it back when CSP is promoted to enforce mode.
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy-Report-Only", value: csp },
  { key: "Reporting-Endpoints", value: 'csp="/api/csp-report"' },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

/**
 * Files in public/ and the generated icon routes went out with
 * `max-age=0, must-revalidate`, so every view of the home page re-asked for
 * each capture (round 2, Q12). The capture filenames are not content-hashed
 * (`projects-desk-light-2x.webp`), so they cannot be marked immutable: a
 * day fresh, then a week served stale while the new file is fetched. If the
 * landing build starts hashing its filenames, /landing can go to a year.
 */
const dayThenRevalidate = [
  { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
];
/** The share card carries its version in its filename. */
/**
 * The live film pages and their bundle change with each release but keep their names, so a browser
 * holding a day-fresh copy kept showing the old walkthrough after a release (16 Dec 2026). These
 * are always checked: an unchanged file is a cheap 304.
 */
const alwaysRevalidate = [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }];
const yearImmutable = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];

/** The retired product hosts keep their own rules; the launch boundary skips them. */
const RETIRED_PRODUCT_HOSTS = [
  { type: "host" as const, value: "(?:notes|timeline|signal|roadmap|analytics)\\.signalstudio\\.ie" },
];

const nextConfig: NextConfig = {
  // Do not advertise the framework in every response (round 2, Q27).
  poweredByHeader: false,
  // Let the temporary 302 boundary receive slash variants before Next normalizes them.
  skipTrailingSlashRedirect: LANDING_ONLY,
  async redirects() {
    return [
      // Temporary launch boundary. 302 is deliberate; permanent:false is 307.
      // Retired product hosts retain their existing deep-link/share rules below.
      ...(LANDING_ONLY ? [
        // The privacy notice and the terms are served. Their slash variants
        // are the same page, as they are whenever the boundary is down.
        { source: "/:page(privacy|terms)/", destination: "/:page", permanent: true, missing: RETIRED_PRODUCT_HOSTS },
        // An old address with a section on the landing page lands on it.
        ...LANDING_ONLY_SECTIONS.flatMap((section) => [`/${section}`, `/${section}/`].map((source) => ({
          source,
          destination: `/#${section}`,
          statusCode: 302 as const,
          missing: RETIRED_PRODUCT_HOSTS,
        }))),
        // Everything else goes to the top of the page.
        {
          source: LANDING_ONLY_SOURCE,
          destination: "/",
          statusCode: 302 as const,
          missing: RETIRED_PRODUCT_HOSTS,
        },
      ] : []),
      {
        // One host. www served the whole site as a duplicate with no
        // redirect; the apex is the canonical origin (round 2, Q19).
        source: "/:path*",
        has: [{ type: "host", value: "www.signalstudio.ie" }],
        destination: "https://signalstudio.ie/:path*",
        permanent: true,
      },
      // The share card was a route before it was a file. Old links to the
      // route, and the Twitter variant crawlers guess at, land on the file.
      { source: "/opengraph-image", destination: "/share/signal-studio-card-v4.png", permanent: true },
      { source: "/about/opengraph-image", destination: "/share/signal-studio-card-v4.png", permanent: true },
      { source: "/twitter-image", destination: "/share/signal-studio-card-v4.png", permanent: true },
      {
        // The brand page retired 2026-07-06 and the marketing pages were
        // deleted 2026-12-16: both land on the home page. Exact-path match
        // only, so /brand/* static assets keep serving from public/brand/.
        source: "/brand",
        destination: "/",
        permanent: true,
      },
      {
        // The design page was deleted with the marketing pages (2026-12-16).
        source: "/design",
        destination: "/",
        permanent: false,
      },
      {
        // The legacy public review hub is retired; the quality room it
        // pointed to was removed with the experience suite (9 Dec 2026).
        source: "/review",
        destination: "/hq",
        permanent: false,
      },
      // ── Retired product domains (2026-07-22) ──────────────────────────
      // notes/timeline/signal.signalstudio.ie point at THIS project after
      // their own Vercel deployments were deleted. Host-scoped so they are
      // inert for signalstudio.ie itself. Per host: /app/* deep links go to
      // the matching module in the unified app; retired marketing paths go
      // to the matching canonical product page on the umbrella.
      {
        source: "/app/:path*",
        has: [{ type: "host", value: "notes.signalstudio.ie" }],
        destination: "https://app.signalstudio.ie/app/notes",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "notes.signalstudio.ie" }],
        destination: "https://signalstudio.ie",
        permanent: true,
      },
      {
        source: "/app/:path*",
        has: [{ type: "host", value: "timeline.signalstudio.ie" }],
        destination: "https://app.signalstudio.ie/app/timeline",
        permanent: true,
      },
      {
        // /s/* and /the-wedding are preserved by beforeFiles rewrites below.
        // _next assets must follow those proxied artifacts to the app build.
        source:
          "/:path((?!s(?:/|$)|the-wedding(?:/|$)|_next(?:/|$)).*)",
        has: [{ type: "host", value: "timeline.signalstudio.ie" }],
        destination: "https://signalstudio.ie",
        permanent: true,
      },
      {
        source: "/app/:path*",
        has: [{ type: "host", value: "signal.signalstudio.ie" }],
        destination: "https://app.signalstudio.ie/app/home",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "signal.signalstudio.ie" }],
        destination: "https://signalstudio.ie",
        permanent: true,
      },
      // Legacy pre-rename domains (roadmap→timeline, analytics→signal). Same
      // treatment so old bookmarks keep resolving after their projects are gone.
      {
        source: "/app/:path*",
        has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
        destination: "https://app.signalstudio.ie/app/timeline",
        permanent: true,
      },
      {
        source:
          "/:path((?!s(?:/|$)|the-wedding(?:/|$)|_next(?:/|$)).*)",
        has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
        destination: "https://signalstudio.ie",
        permanent: true,
      },
      {
        source: "/app/:path*",
        has: [{ type: "host", value: "analytics.signalstudio.ie" }],
        destination: "https://app.signalstudio.ie/app/home",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "analytics.signalstudio.ie" }],
        destination: "https://signalstudio.ie",
        permanent: true,
      },
      // ── Estate consolidation (2026-08-12) ─────────────────────────────
      // The public estate collapses to one domain and eighteen indexed
      // pages. These rules MUST stay below the retired-domain block above:
      // redirects are first-match-wins, so an unscoped rule placed earlier
      // would catch notes/timeline/signal hosts and chain through them.
      // Every source below is an exact path.
      //
      // ── the 2026-09-11 estate cut ──────────────────────────────────
      // Twelve route directories moved to archive/marketing-pages/ so the
      // public estate is the eight pages in sitemap.ts and nothing else.
      // Two kinds of rule come out of that, and the status code is the
      // difference that matters:
      //
      //   307 — the page is coming back. A 308 tells a crawler the URL is
      //         permanently gone, and re-launching at the same path after
      //         that is an uphill fight. Everything held back for launch
      //         is temporary, deliberately.
      //   308 — the page is genuinely retired and the URL is not returning.
      //
      // 2026-10-02 (round 2, Q21): the home page became one product story
      // with a section for each of these, so the three product pages, the
      // feature pages and the changelog stub are retired, not parked. They
      // are permanent now and each lands on its nearest section.
      // /venues stays temporary: the venue page is archived for launch, the
      // Venue Edition contract still tracks its copy, and a permanent
      // redirect on the one path venue outreach will use is hard to undo.
      { source: "/notes", destination: "/", permanent: true },
      { source: "/tasks", destination: "/#tasks", permanent: true },
      { source: "/timeline", destination: "/#timeline", permanent: true },
      { source: "/venues", destination: "/", permanent: false },
      { source: "/venues/:path*", destination: "/", permanent: false },
      { source: "/students", destination: "/", permanent: false },
      { source: "/dispatch", destination: "/", permanent: false },
      { source: "/dispatch/:path*", destination: "/", permanent: false },
      { source: "/changelog.rss", destination: "/", permanent: false },
      { source: "/features/:path*", destination: "/", permanent: true },
      { source: "/security", destination: "/", permanent: false },
      { source: "/accessibility", destination: "/", permanent: false },

      // These two were redirect stubs inside src/app rather than rules.
      // Their destinations are archived now, so they land at the root and
      // the machinery lives in one file instead of two.
      { source: "/changelog", destination: "/", permanent: true },
      { source: "/signal", destination: "/", permanent: false },

      // ── older retired paths ────────────────────────────────────────
      // Re-pointed in the same pass: each of these used to land on a page
      // that is now archived, and a redirect into a redirect is a dead
      // link with extra steps.
      { source: "/proof", destination: "/", permanent: true },
      { source: "/work", destination: "/", permanent: true },
      { source: "/ios", destination: "/", permanent: true },
      { source: "/teachers", destination: "/", permanent: true },
      // D5. Contact is now an anchored section on /about, machinery intact.
      { source: "/contact", destination: "/about#contact", permanent: true },
      { source: "/weddings", destination: "/", permanent: true },
      { source: "/venues/demo", destination: "/", permanent: true },
      { source: "/templates", destination: "/", permanent: true },
      { source: "/students.html", destination: "/", permanent: true },
      { source: "/compare/:path*", destination: "/", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // AD-009 compatibility: keep opaque Timeline bearer links and the
        // venue example on the stable branded host while the unified app
        // serves the actual artifact. Assets are proxied from the same build
        // so the browser never needs to learn the app deployment hostname.
        {
          source: "/s/:path*",
          has: [{ type: "host", value: "timeline.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/s/:path*",
        },
        {
          source: "/the-wedding",
          has: [{ type: "host", value: "timeline.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/the-wedding",
        },
        {
          source: "/the-wedding/:path*",
          has: [{ type: "host", value: "timeline.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/the-wedding/:path*",
        },
        {
          source: "/_next/:path*",
          has: [{ type: "host", value: "timeline.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/_next/:path*",
        },
        // Pre-rename Timeline host receives the same compatibility treatment.
        {
          source: "/s/:path*",
          has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/s/:path*",
        },
        {
          source: "/the-wedding",
          has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/the-wedding",
        },
        {
          source: "/the-wedding/:path*",
          has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/the-wedding/:path*",
        },
        {
          source: "/_next/:path*",
          has: [{ type: "host", value: "roadmap.signalstudio.ie" }],
          destination: "https://app.signalstudio.ie/_next/:path*",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  experimental: {
    // Tree-shake heavy barrel imports — motion is used across reveal
    // hero, manifesto, products, closing; the full barrel ships ~5× what
    // we call. The other four products carry the same shape (Phase 6.2).
    optimizePackageImports: ["motion"],
  },
  // Bundle the per-entry dispatch files into the /dispatch + RSS server
  // functions. Without this, readDispatchEntries() in src/lib/changelog.ts
  // hits ENOENT on Vercel (content/dispatch/*.md sits outside the
  // .next/standalone tracing window) and Next falls through to 404.
  outputFileTracingIncludes: {
    "/dispatch": ["./content/dispatch/*.md"],
    "/changelog.rss": ["./content/dispatch/*.md"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      { source: "/landing/:path*", headers: dayThenRevalidate },
      { source: "/landing/gift/gift-film.html", headers: alwaysRevalidate },
      { source: "/landing/wedding-tour/live/:file(index\\.html|tour\\.js|tour\\.css)", headers: alwaysRevalidate },
      { source: "/favicon.ico", headers: dayThenRevalidate },
      { source: "/icon.svg", headers: dayThenRevalidate },
      { source: "/icon", headers: dayThenRevalidate },
      { source: "/icon1", headers: dayThenRevalidate },
      { source: "/icon2", headers: dayThenRevalidate },
      { source: "/icon3", headers: dayThenRevalidate },
      { source: "/icon4", headers: dayThenRevalidate },
      { source: "/apple-icon", headers: dayThenRevalidate },
      { source: "/share/:path*", headers: yearImmutable },
      {
        // Brand films are internal review material for Signal HQ until launch:
        // reachable by the HQ room, kept out of every index.
        source: "/brand/films/:path*",
        headers: [...dayThenRevalidate, { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        // The /brand page iframes loader.html same-origin. Site-wide
        // X-Frame-Options: DENY blocks that and renders a broken-doc icon
        // in the phone frame. Allow same-origin framing for this asset only.
        source: "/brand/loader.html",
        headers: securityHeaders.map((h) =>
          h.key === "X-Frame-Options" ? { ...h, value: "SAMEORIGIN" } : h,
        ),
      },
      {
        // The home page frames the live wedding tools tour, same-origin (scenes/wedding-tour.tsx).
        source: "/landing/wedding-tour/live/index.html",
        headers: securityHeaders.map((h) =>
          h.key === "X-Frame-Options"
            ? { ...h, value: "SAMEORIGIN" }
            : h.key.startsWith("Content-Security-Policy")
              ? { ...h, value: h.value.replace("frame-ancestors 'none'", "frame-ancestors 'self'") }
              : h,
        ),
      },
      {
        source: "/brand/business-loan-pack-2026.html",
        headers: securityHeaders.map((h) =>
          h.key === "X-Frame-Options" ? { ...h, value: "SAMEORIGIN" } : h,
        ),
      },
      {
        source: "/brand/pitch-deck-2026.html",
        headers: securityHeaders.map((h) =>
          h.key === "X-Frame-Options" ? { ...h, value: "SAMEORIGIN" } : h,
        ),
      },
      {
        // The venue's gift, played through (public/landing/gift/gift-film.html): the landing page
        // frames it same-origin in its venues section. Same-origin framing for this one tree only;
        // every other path keeps DENY and frame-ancestors 'none'. The film is self-contained (inline
        // script and style, data: fonts), which the site-wide policy already allows. It is a part of
        // the home page, not a page of its own, so it is kept out of every index.
        source: "/landing/gift/:path*",
        headers: [
          ...securityHeaders.map((h) =>
            h.key === "X-Frame-Options"
              ? { ...h, value: "SAMEORIGIN" }
              : h.key === "Content-Security-Policy-Report-Only"
                ? { ...h, value: h.value.replace("frame-ancestors 'none'", "frame-ancestors 'self'") }
                : h,
          ),
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        // The Email Lab (/hq/email-lab) previews rendered emails in
        // same-origin iframes. The route sits behind the HQ cookie and
        // serves static email HTML with no scripts.
        source: "/hq/email-lab/render",
        headers: securityHeaders.map((h) =>
          h.key === "X-Frame-Options" ? { ...h, value: "SAMEORIGIN" } : h,
        ),
      },
    ];
  },
};

export default nextConfig;
