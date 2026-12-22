import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  APP_ORIGIN,
  PRODUCT_APP_PATHS,
  PRODUCT_APP_URLS,
  PRODUCT_MARKETING_URLS,
  STUDIO_ORIGIN,
  TASKS_PUBLIC_ORIGIN,
  TIMELINE_PUBLIC_ORIGIN,
  TIMELINE_SHOWCASE_URL,
} from "./product-urls";

describe("product URL contract", () => {
  it("frames the Timeline showcase from the app unless told otherwise", () => {
    assert.equal(TIMELINE_SHOWCASE_URL, "https://app.signalstudio.ie/showcase/timeline");
    const source = readFileSync(new URL("./product-urls.ts", import.meta.url), "utf8");
    assert.match(source, /process\.env\.NEXT_PUBLIC_TIMELINE_SHOWCASE_URL \?\?/);
    // The frame is used only when that address is set; otherwise the page plays its own film.
    assert.match(source, /TIMELINE_SHOWCASE_LIVE = Boolean\(process\.env\.NEXT_PUBLIC_TIMELINE_SHOWCASE_URL\);/);
  });

  it("keeps marketing links on the umbrella and app links on the consolidated app", () => {
    assert.equal(STUDIO_ORIGIN, "https://signalstudio.ie");
    assert.equal(APP_ORIGIN, "https://app.signalstudio.ie");

    for (const [product, url] of Object.entries(PRODUCT_MARKETING_URLS)) {
      assert.equal(url, `https://signalstudio.ie/${product}`);
      assert.doesNotMatch(url, /\/app(?:\/|$)/);
      assert.doesNotMatch(url, /#/);
    }

    for (const [product, url] of Object.entries(PRODUCT_APP_URLS)) {
      assert.equal(url, `https://app.signalstudio.ie${PRODUCT_APP_PATHS[product as keyof typeof PRODUCT_APP_PATHS]}`);
      assert.doesNotMatch(url, /(?:tasks|timeline|signal|notes)\.signalstudio\.ie/);
    }
  });

  it("keeps public and service origins separate from marketing and app destinations", () => {
    assert.equal(TASKS_PUBLIC_ORIGIN, "https://tasks.signalstudio.ie");
    assert.equal(TIMELINE_PUBLIC_ORIGIN, "https://timeline.signalstudio.ie");
    assert.notEqual(TASKS_PUBLIC_ORIGIN, PRODUCT_MARKETING_URLS.tasks);
    assert.notEqual(TIMELINE_PUBLIC_ORIGIN, PRODUCT_APP_URLS.timeline);
  });

  it("keeps the exact public wedding path ahead of wildcard proxying", () => {
    const nextConfig = readFileSync(
      new URL("../../next.config.ts", import.meta.url),
      "utf8",
    );
    const exactSource = 'source: "/the-wedding"';
    const wildcardSource = 'source: "/the-wedding/:path*"';

    assert.equal(nextConfig.split(exactSource).length - 1, 2);
    assert.equal(nextConfig.split(wildcardSource).length - 1, 2);
    assert.ok(
      nextConfig.indexOf(exactSource) < nextConfig.indexOf(wildcardSource),
      "the exact path must avoid an empty wildcard that adds a trailing slash",
    );
  });

  it("keeps every homepage link same-tab and bound to the page or the umbrella", () => {
    // Home page v3 (2026-10-02). The product pages are archived until launch
    // (public-estate-cut-2026-09-11), so the home page shows the product in
    // sections of its own and its product links are anchors to them. The
    // old rule, "no bare #tasks, link the marketing page", went with the
    // relay component it guarded. What still holds: nothing opens a new tab,
    // nothing links into the app, every anchor has a section to land on and
    // every other link stays on signalstudio.ie.
    // Landing v3 (2026-10-26): the route renders one LandingPage, generated
    // from the Design canvas into components/landing-v3. The rules below are
    // unchanged; only the sources they read moved.
    // Weddings (2026-12): the deck scenes are hand-placed files in
    // landing-v3/scenes, and their links and anchors count as the page's own.
    const scenes = readdirSync(new URL("../components/landing-v3/scenes/", import.meta.url), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => `scenes/${file.replaceAll("\\", "/")}`);
    const homeSources = ["landing-page.tsx", "landing-v3.tsx", ...scenes]
      .map((file) =>
        readFileSync(new URL(`../components/landing-v3/${file}`, import.meta.url), "utf8"),
      )
      .join("\n");
    const homepage = readFileSync(
      new URL("../app/page.tsx", import.meta.url),
      "utf8",
    );

    assert.match(homepage, /<LandingPage \/>/);
    assert.doesNotMatch(homepage, /RevealProducts/);
    const hrefs = [...homeSources.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    assert.ok(hrefs.length > 0, "the home page has links to check");
    for (const href of hrefs) {
      if (href.startsWith("#")) {
        assert.ok(
          homeSources.includes(`id="${href.slice(1)}"`),
          `${href} has a section to land on`,
        );
      } else {
        // Round 2 (2026-10-02): the form's note links Privacy, and venues and
        // questions go to the one company address by email.
        assert.match(
          href,
          /^(?:\/(?:pricing|about|privacy|terms)|mailto:hello@signalstudio\.ie(?:\?subject=[A-Za-z0-9%]+)?)$/,
          `${href} stays on the umbrella`,
        );
      }
    }
    // Nothing opens a new tab, and no link leaves the umbrella: the Timeline section's sample link went when the
    // app's demo page was switched off in production (it said "This link has reached its end.").
    assert.doesNotMatch(homeSources, /target=["']_blank["']/);
    // Launch day: the one way into the app is an account, and only once src/lib/launch.ts says the product is
    // open. Every such link is behind `open` (scenes/launch-cta.tsx). That the page built before launch holds none
    // is checked on the page itself, in tests/landing-only.spec.ts.
    const gated = homeSources
      .replace(/open \? (?:<li>)?<a href=\{SIGN_(?:IN|UP)_URL\}/g, "")
      .replace(readFileSync(new URL("../components/landing-v3/scenes/launch-cta.tsx", import.meta.url), "utf8"), "");
    assert.deepEqual(
      [...gated.matchAll(/href=\{([^}]+)\}/g)].map((match) => match[1]).filter((value) => /URL|SRC|ORIGIN/.test(value)),
      [],
    );
    for (const [use] of gated.matchAll(/.{0,9}<(?:HeaderSignUp|HeroSignUp|CloseSignUp)\b/g)) {
      assert.match(use, /\{open \? </, `${use} is behind the launch switch`);
    }
    assert.doesNotMatch(homeSources, /app\.signalstudio\.ie/);
    assert.doesNotMatch(
      homeSources,
      /href=\{(?:NOTES_URL|TASKS_URL|TIMELINE_URL|SIGNAL_URL)\}/,
    );
  });
});
