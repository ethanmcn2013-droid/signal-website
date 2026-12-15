/** Temporary public launch boundary. Set false to restore the retained estate. */
export const LANDING_ONLY = true;

/**
 * The two secondary pages a visitor can read while the boundary is up. The
 * page collects email addresses, so the privacy notice and the terms have to
 * be reachable from it.
 */
export const LANDING_ONLY_PAGES = ["/privacy", "/terms"] as const;

/**
 * Old addresses whose subject is now a section of the landing page. Each one
 * lands on its section instead of the top of the page.
 */
export const LANDING_ONLY_SECTIONS = ["pricing", "waitlist", "venues"] as const;

/**
 * Only private operations, metadata, supporting media (the venue's gift film,
 * which the landing page frames, among them) and the two pages above escape
 * the public boundary. `/.well-known/*` escapes it too, so a probe for
 * a file that is not there gets a 404 and not the home page.
 */
export const LANDING_ONLY_SOURCE =
  "/:path((?!api(?:/|$)|hq(?:/|$)|_next(?:/|$)|\\.well-known(?:/|$)|(?:privacy|terms)$|brand/business-loan-pack-2026\\.html$|landing/gift/gift-film\\.html$|landing/wedding-tour/live/index\\.html$|(?:robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|icon[1-4]?|apple-icon|opengraph-image|about/opengraph-image|twitter-image)$|.*\\.(?:svg|png|jpe?g|gif|webp|avif|woff2?|ttf|eot|ico|css|js|map|mp4|webm)$).+)";
