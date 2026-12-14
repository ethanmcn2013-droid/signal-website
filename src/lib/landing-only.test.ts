import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { NextRequest } from "next/server";
import { unstable_getResponseFromNextConfig, getRedirectUrl, getRewrittenUrl } from "next/experimental/testing/server";
import config from "../../next.config";
import { LANDING_ONLY, LANDING_ONLY_PAGES, LANDING_ONLY_SECTIONS } from "./landing-only";
import { proxy } from "../proxy";
import { createHqAccessToken, HQ_ACCESS_COOKIE } from "./hq/auth";
import sitemap from "../app/sitemap";
import manifest from "../app/manifest";
import { COMPANY_META } from "./hq/company";
import { SITE_DESCRIPTION } from "./site-description";

const origin = "https://signalstudio.ie";
async function route(path: string, host = "signalstudio.ie") {
  return unstable_getResponseFromNextConfig({ url: `https://${host}${path}`, headers: { host }, nextConfig: config });
}

if (LANDING_ONLY) {
test("secondary and retired marketing URLs temporarily return exactly 302 to home", async () => {
  for (const path of ["/about", "/press", "/principles", "/brand", "/design", "/launcher", "/notes", "/tasks", "/timeline", "/work", "/contact", "/venues/demo", "/dispatch/old", "/students.html", "/changelog.rss", "/not-a-public-page", "/brand/loader.html", "/brand/arbitrary.html", "/arbitrary.html", "/brand/guidelines.pdf", "/s/test", "/the-wedding", "/app", "/sign-in", "/redeem/example", "/auth/callback", "/privacy/old", "/privacy-policy", "/terms/2025", "/pricing/plans", "/waitlist/thanks", "/well-known/security.txt"]) {
    const response = await route(path);
    assert.equal(response.status, 302, path);
    assert.equal(getRedirectUrl(response), `${origin}/`, path);
  }
});

test("the privacy notice and the terms are served, and a slash variant is the same page", async () => {
  assert.deepEqual([...LANDING_ONLY_PAGES], ["/privacy", "/terms"]);
  for (const path of LANDING_ONLY_PAGES) {
    for (const served of [path, `${path}?utm_source=test`]) {
      const response = await route(served);
      assert.equal(response.status, 200, served);
      assert.equal(getRedirectUrl(response), null, served);
    }
    const slash = await route(`${path}/`);
    assert.equal(slash.status, 308, `${path}/`);
    assert.equal(getRedirectUrl(slash), origin + path, `${path}/`);
    const www = await route(path, "www.signalstudio.ie");
    assert.equal(www.status, 308, `www ${path}`);
    assert.equal(getRedirectUrl(www), origin + path, `www ${path}`);
  }
});

test("an old address with a section on the landing page lands on that section", async () => {
  assert.deepEqual([...LANDING_ONLY_SECTIONS], ["pricing", "waitlist", "venues"]);
  const rules = await config.redirects!();
  for (const section of LANDING_ONLY_SECTIONS) {
    for (const source of [`/${section}`, `/${section}/`]) {
      // The rule itself: a temporary redirect to the section's anchor.
      const rule = rules.find((candidate) => candidate.source === source);
      assert.equal(rule?.destination, `/#${section}`, source);
      assert.equal("statusCode" in rule! ? rule.statusCode : null, 302, source);
      // And it is the rule a request for that address meets first. The config
      // tester escapes the "#" it is handed, so compare without the escape;
      // tests/landing-only.spec.ts reads the real Location header.
      const response = await route(source);
      assert.equal(response.status, 302, source);
      assert.equal(getRedirectUrl(response)?.replace("\\#", "#"), `${origin}/#${section}`, source);
    }
  }
});

test("a probe under /.well-known is not answered with the home page", async () => {
  for (const path of ["/.well-known/security.txt", "/.well-known/change-password", "/.well-known/apple-app-site-association", "/.well-known"]) {
    const response = await route(path);
    assert.equal(response.status, 200, path);
    assert.equal(getRedirectUrl(response), null, path);
  }
});

test("slash variants go directly home with tracking queries retained", async () => {
  assert.equal(config.skipTrailingSlashRedirect, true);
  for (const [path, destination] of [["/about/", "/"], ["/press/?utm_source=test", "/?utm_source=test"], ["/brand/loader.html/", "/"], ["/unknown/", "/"]]) {
    const response = await route(path);
    assert.equal(response.status, 302, path);
    assert.equal(getRedirectUrl(response), origin + destination, path);
  }
  const www = await route("/about/", "www.signalstudio.ie");
  assert.equal(www.status, 302);
  assert.equal(getRedirectUrl(www), "https://www.signalstudio.ie/");
});

test("root, private operations and required assets escape isolation", async () => {
  for (const path of ["/", "/privacy", "/terms", "/api/csp-report", "/hq", "/hq/access", "/_next/static/test.js", "/landing/captures/test.webp", "/share/signal-studio-card-v4.png", "/brand/business-loan-pack-2026.html", "/landing/gift/gift-film.html", "/favicon.ico", "/icon", "/icon1", "/icon2", "/icon3", "/icon4", "/apple-icon", "/robots.txt", "/sitemap.xml"]) {
    assert.notEqual((await route(path)).status, 302, path);
  }
  assert.equal((await route("/about", "www.signalstudio.ie")).status, 302);
  assert.equal(getRedirectUrl(await route("/opengraph-image")), `${origin}/share/signal-studio-card-v4.png`);
});

test("only the gift film may be framed, and only by the site itself", async () => {
  const all = await config.headers!();
  const last = (path: string, key: string) => {
    let value: string | undefined;
    for (const rule of all) {
      const re = new RegExp(`^${rule.source.replace("(.*)", ".*").replace("/:path*", "(?:/.*)?")}$`);
      if (!re.test(path)) continue;
      for (const h of rule.headers) if (h.key === key) value = h.value;
    }
    return value;
  };
  const film = "/landing/gift/gift-film.html";
  assert.equal(last(film, "X-Frame-Options"), "SAMEORIGIN");
  assert.match(last(film, "Content-Security-Policy-Report-Only")!, /frame-ancestors 'self'/);
  assert.doesNotMatch(last(film, "Content-Security-Policy-Report-Only")!, /frame-ancestors 'none'/);
  // The film is part of the home page, not a page of its own: kept out of every index.
  assert.equal(last(film, "X-Robots-Tag"), "noindex, nofollow, noarchive");
  assert.equal(last("/", "X-Robots-Tag"), undefined);
  for (const path of ["/", "/privacy", "/landing/timeline/showcase-desktop.webp", "/landing/other.html"]) {
    assert.equal(last(path, "X-Frame-Options"), "DENY", path);
    assert.match(last(path, "Content-Security-Policy-Report-Only")!, /frame-ancestors 'none'/, path);
  }
  // The page may frame the live Timeline showcase, a page of the app, and no other site.
  const frames = /frame-src ([^;]+)/.exec(last("/", "Content-Security-Policy-Report-Only")!)![1].split(" ");
  assert.deepEqual(frames, ["'self'", "https://challenges.cloudflare.com", "https://app.signalstudio.ie"]);
  // A sibling page under /landing is not let through the boundary with it.
  assert.equal((await route("/landing/other.html")).status, 302);
  assert.equal((await route("/landing/gift/other.html")).status, 302);
});

test("retired product domains and public artifact rewrites retain their destinations", async () => {
  assert.equal(getRedirectUrl(await route("/app/old", "notes.signalstudio.ie")), "https://app.signalstudio.ie/app/notes");
  assert.equal(getRedirectUrl(await route("/pricing", "notes.signalstudio.ie")), origin + "/");
  assert.equal(getRewrittenUrl(await route("/s/example", "timeline.signalstudio.ie")), "https://app.signalstudio.ie/s/example");
});

test("authenticated and marker-bearing home visits and root POST stay on public landing", async () => {
  const visits: NonNullable<ConstructorParameters<typeof NextRequest>[1]>[] = [{ headers: { cookie: "__session=example" } }, { headers: { "x-signal-authed": "1" } }, { method: "POST", headers: { "next-action": "example" } }];
  for (const options of visits) {
    const response = await proxy(new NextRequest(origin, options));
    assert.equal(response.headers.get("x-middleware-next"), "1");
    assert.equal(getRedirectUrl(response), null);
    assert.equal(getRewrittenUrl(response), null);
  }
});

test("HQ and confidential brand assets still require their password cookie", async () => {
  const previous = process.env.SIGNAL_HQ_PASSWORD;
  process.env.SIGNAL_HQ_PASSWORD = "isolated-test-password";
  try {
    // Every gated tree is also named in the matcher: the last matcher skips
    // static files, so a prefix the gate knows but the matcher does not would
    // never reach the gate.
    const matchers = (await import("../proxy")).config.matcher;
    for (const tree of ["press", "collateral", "assets/deck-v2", "assets/transactions", "assets/merchants", "assets/ads"]) {
      assert.ok(matchers.includes(`/brand/${tree}/:path*`), tree);
    }
    for (const path of ["/hq", "/brand/business-loan-pack-2026.html", "/brand/pitch-deck-2026.html", "/brand/press/press-release-preview.png", "/brand/collateral/venue/demo-script-preview.png", "/brand/assets/transactions/transactions.js", "/brand/assets/ads/w/ad-001.webp", "/brand/assets/ads/f/ad-001.webp", "/brand/assets/ethan-headshot.jpg"]) {
      assert.equal(new URL(getRedirectUrl(await proxy(new NextRequest(origin + path)))!).pathname, "/hq/access", path);
      const token = await createHqAccessToken();
      assert.equal((await proxy(new NextRequest(origin + path, { headers: { cookie: `${HQ_ACCESS_COOKIE}=${token}` } }))).headers.get("x-middleware-next"), "1");
    }
  } finally {
    if (previous === undefined) delete process.env.SIGNAL_HQ_PASSWORD; else process.env.SIGNAL_HQ_PASSWORD = previous;
  }
});

test("a signed-in HQ page hands the browser a /brand copy of the session, and signing out ends it", async () => {
  // The HQ cookie is scoped to /hq, so the browser sends nothing with a
  // request under /brand unless the proxy issues a copy scoped there.
  const previous = process.env.SIGNAL_HQ_PASSWORD;
  process.env.SIGNAL_HQ_PASSWORD = "isolated-test-password";
  try {
    const token = await createHqAccessToken();
    const signedIn = await proxy(new NextRequest(`${origin}/hq/poster`, { headers: { cookie: `${HQ_ACCESS_COOKIE}=${token}` } }));
    assert.equal(signedIn.headers.get("x-middleware-next"), "1");
    const copy = signedIn.cookies.get(HQ_ACCESS_COOKIE);
    assert.equal(copy?.value, token);
    assert.equal(copy?.path, "/brand");
    assert.equal(copy?.httpOnly, true);
    assert.equal(copy?.sameSite, "strict");
    assert.ok((copy?.maxAge ?? 0) > 0);

    // Nobody else is handed one.
    for (const [path, cookie] of [["/hq/poster", ""], ["/hq/poster", `${HQ_ACCESS_COOKIE}=wrong`], ["/hq/access", ""], ["/", ""], ["/brand/press/press-release-preview.png", ""]]) {
      const response = await proxy(new NextRequest(origin + path, cookie ? { headers: { cookie } } : undefined));
      assert.equal(response.cookies.get(HQ_ACCESS_COOKIE), undefined, `${path} ${cookie}`);
    }

    const signedOut = await proxy(new NextRequest(`${origin}/hq/logout`, { method: "POST", headers: { cookie: `${HQ_ACCESS_COOKIE}=${token}` } }));
    assert.equal(signedOut.headers.get("x-middleware-next"), "1");
    assert.equal(signedOut.cookies.get(HQ_ACCESS_COOKIE)?.value, "");
    assert.equal(signedOut.cookies.get(HQ_ACCESS_COOKIE)?.path, "/brand");
    assert.equal(signedOut.cookies.get(HQ_ACCESS_COOKIE)?.maxAge, 0);
  } finally {
    if (previous === undefined) delete process.env.SIGNAL_HQ_PASSWORD; else process.env.SIGNAL_HQ_PASSWORD = previous;
  }
});

test("the public brand kit is not caught by the confidential brand gate", async () => {
  for (const path of ["/brand/kit/png/app-icon/indigo-512.png", "/brand/logos/signal-studio.svg", "/brand/assets/fonts/geist.woff2", "/brand/guidelines/applications/studio-home.webp"]) {
    const response = await proxy(new NextRequest(origin + path));
    assert.equal(getRedirectUrl(response), null, path);
    assert.equal(response.headers.get("x-middleware-next"), "1", path);
  }
});

test("sitemap advertises only the pages a visitor can open", async () => {
  const listed = sitemap().map(({ url }) => url);
  assert.deepEqual(listed, [origin, `${origin}/privacy`, `${origin}/terms`]);
  // Rule 1 in sitemap.ts: nothing listed may redirect.
  for (const url of listed) {
    const response = await route(new URL(url).pathname);
    assert.equal(getRedirectUrl(response), null, url);
  }
});

test("installed landing page advertises no secondary-page shortcuts", () => {
  assert.deepEqual(manifest().shortcuts, []);
  assert.equal(manifest().description, SITE_DESCRIPTION);
});

test("the short footer states the company particulars as the company record holds them", () => {
  // The footer writes the name and the CRO number out so it never imports the
  // company record, which also holds the cap table. This is what keeps the
  // two the same.
  const footer = readFileSync(new URL("../components/legal/landing-only-footer.tsx", import.meta.url), "utf8");
  assert.ok(footer.includes(`const LEGAL_NAME = "${COMPANY_META.legalName}";`));
  assert.ok(footer.includes(`const CRO_NUMBER = "${COMPANY_META.croNumber}";`));
  assert.doesNotMatch(footer, /hq\/company/);
  assert.doesNotMatch(readFileSync(new URL("../components/legal/landing-only-header.tsx", import.meta.url), "utf8"), /hq\/company/);
});

} else {
  test("the retained public estate resumes its normal marketing routes", async () => {
    assert.equal(config.skipTrailingSlashRedirect, false);
    for (const path of ["/about", "/pricing", "/privacy", "/terms", "/waitlist", "/principles", "/press"]) {
      const response = await route(path);
      assert.equal(response.status, 200, path);
      assert.equal(getRedirectUrl(response), null, path);
    }
    assert.equal((await route("/brand")).status, 308);
    assert.equal(getRedirectUrl(await route("/brand")), `${origin}/principles`);
  });

  test("signed-in home visits resume the launcher and public preview escape hatch", async () => {
    for (const headers of [new Headers({ cookie: "__session=example" }), new Headers({ "x-signal-authed": "1" })]) {
      const response = await proxy(new NextRequest(origin, { headers }));
      assert.equal(getRewrittenUrl(response), `${origin}/launcher`);
      assert.equal(response.headers.get("x-signal-authed"), "1");
    }
    const preview = await proxy(new NextRequest(origin, { headers: { cookie: "__session=example; signal_preview_public=1" } }));
    assert.equal(getRewrittenUrl(preview), null);
    assert.equal(preview.headers.get("x-middleware-next"), "1");
    const about = await proxy(new NextRequest(`${origin}/about`, { headers: { cookie: "__session=example" } }));
    assert.equal(about.status, 307);
    assert.equal(getRedirectUrl(about), `${origin}/`);
  });

  test("the retained sitemap and installed shortcuts return with the public pages", () => {
    assert.deepEqual(sitemap().map(({ url }) => url), ["", "/waitlist", "/pricing", "/about", "/principles", "/press", "/privacy", "/terms"].map(path => origin + path));
    assert.deepEqual(manifest().shortcuts?.map(({ url }) => url), ["/pricing", "/waitlist", "/about"]);
  });
}
