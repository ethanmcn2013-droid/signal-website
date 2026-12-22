import { expect, test } from "@playwright/test";
import { createClient } from "@libsql/client";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { LANDING_ONLY_PAGES, LANDING_ONLY_SECTIONS } from "../src/lib/landing-only";

test("landing-only routing, desktop/mobile navigation and real waitlist persistence", async ({ page, request }) => {
  test.setTimeout(120_000);
  await rm(resolve(".next/landing-waitlist-test.sqlite"), { force: true });
  const db = createClient({ url: `file:${resolve(".next/landing-waitlist-test.sqlite")}` });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await db.executeMultiple(await readFile("drizzle/0000_init.sql", "utf8"));
    for (const path of ["/about", "/principles", "/press", "/notes", "/tasks", "/timeline", "/brand", "/launcher", "/venues/demo", "/brand/loader.html", "/brand/arbitrary.html", "/arbitrary.html", "/s/test", "/the-wedding", "/app", "/sign-in", "/privacy/old", "/terms/2025"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(302);
      expect(response.headers().location, path).toBe("/");
    }
    for (const [path, destination] of [["/about/", "/"], ["/press/?utm_source=test", "/?utm_source=test"], ["/brand/loader.html/", "/"], ["/unknown/", "/"]]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(302);
      expect(response.headers().location, path).toBe(destination);
    }
    // An old address with a section on the page lands on that section, and a
    // tracking query stays in front of the anchor.
    for (const section of LANDING_ONLY_SECTIONS) {
      for (const [path, destination] of [[`/${section}`, `/#${section}`], [`/${section}/`, `/#${section}`], [`/${section}?utm_source=test`, `/?utm_source=test#${section}`]]) {
        const response = await request.get(path, { maxRedirects: 0 });
        expect(response.status(), path).toBe(302);
        expect(response.headers().location, path).toBe(destination);
      }
    }
    // The privacy notice and the terms are real pages while the boundary is up.
    for (const path of LANDING_ONLY_PAGES) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const slash = await request.get(`${path}/`, { maxRedirects: 0 });
      expect(slash.status(), `${path}/`).toBe(308);
      expect(slash.headers().location, `${path}/`).toBe(path);
    }
    // A probe for a file that is not there is told so, not handed the home page.
    const probe = await request.get("/.well-known/security.txt", { maxRedirects: 0 });
    expect(probe.status()).toBe(404);
    expect(probe.headers().location).toBeUndefined();
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)).toEqual(["/", ...LANDING_ONLY_PAGES]);
    const wwwSlash = await request.get("/about/", { headers: { host: "www.signalstudio.ie" }, maxRedirects: 0 });
    expect(wwwSlash.status()).toBe(302);
    expect(wwwSlash.headers().location).toBe("/");
    expect((await request.get("/?utm_source=test", { maxRedirects: 0 })).status()).toBe(200);
    const hq = await request.get("/hq", { maxRedirects: 0 });
    expect(hq.headers().location).toContain("/hq/access");
    expect((await request.get("/share/signal-studio-card-v4.png")).status()).toBe(200);
    for (const path of ["/icon", "/icon1", "/icon2", "/icon3", "/icon4", "/apple-icon"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toContain("image/png");
      expect(response.headers().location, path).toBeUndefined();
      expect((await response.body()).subarray(0, 8), path).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    }
    expect((await (await request.get("/manifest.webmanifest")).json()).shortcuts).toEqual([]);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/?theme=dark");
      await expect(page.locator(".ss[data-ready]")).toBeAttached({ timeout: 30_000 });
      await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project management for weddings.");
      // The document behind the page takes the page's own floor and colour
      // scheme, so the overscroll area and the scrollbar are not a white edge.
      const canvas = await page.evaluate(() => ({
        html: getComputedStyle(document.documentElement).backgroundColor,
        scheme: getComputedStyle(document.documentElement).colorScheme,
        floor: getComputedStyle(document.querySelector(".ss")!).backgroundColor,
      }));
      expect(canvas.html).toBe(canvas.floor);
      expect(canvas.scheme).toBe("dark");
      // The only pages the landing page may link to are the two it serves.
      const secondary = await page.locator('a[href^="/"]').evaluateAll(links => links.map(link => link.getAttribute("href")).filter(href => href !== "/" && !href?.startsWith("/#")));
      expect(secondary.filter(href => !(LANDING_ONLY_PAGES as readonly (string | null)[]).includes(href))).toEqual([]);
      await expect(page.locator(".hero-form")).toBeVisible();
      // Before launch nothing on the page offers an account (src/lib/launch.ts).
      await expect(page.locator('a[href*="/sign-up"], a[href*="/sign-in"]')).toHaveCount(0);
      // Let the real entrance animation finish; do not disable motion for evidence.
      await page.locator(".hero .rise").evaluateAll(async elements => {
        await document.fonts.ready;
        await Promise.allSettled(elements.flatMap(element => element.getAnimations()).map(animation => animation.finished));
      });
      await expect.poll(() => page.locator(".hero .rise").evaluateAll(elements => elements.every(element => getComputedStyle(element).opacity === "1"))).toBe(true);
      await page.screenshot({ path: `test-results/landing-only/home-${viewport.width}.png`, fullPage: false });
      if (viewport.width < 600) {
        // On a phone the header is the mark and one button; it goes to the waitlist.
        await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Join the waitlist" }).click();
        await expect(page.locator("#waitlist")).toBeInViewport();
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }
    }
    // What a search engine reads is what the page shows: one description,
    // Pro and the venue offer at their sections, and no plan the page lacks.
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toContain("Join the waitlist.");
    expect(await page.locator('meta[property="og:description"]').getAttribute("content")).toBe(description);
    expect((await (await request.get("/manifest.webmanifest")).json()).description).toBe(description);
    const structured = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!) as Array<Record<string, unknown>>;
    const organization = structured.find(item => item["@type"] === "Organization")!;
    expect(organization).not.toHaveProperty("foundingDate");
    expect(organization).not.toHaveProperty("founder");
    const application = structured.find(item => item["@type"] === "SoftwareApplication")!;
    expect(application.description).toBe(description);
    const offers = application.offers as Array<{ name: string; url: string; price?: string }>;
    expect(offers.map(offer => [offer.name, new URL(offer.url).pathname + new URL(offer.url).hash, offer.price])).toEqual([["Pro", "/#pricing", "12"], ["Venue Edition", "/#venues", undefined]]);
    for (const offer of offers) await expect(page.locator(new URL(offer.url).hash)).toBeAttached();
    await expect(page.locator('link[rel="preconnect"], link[rel="dns-prefetch"]')).toHaveCount(0);
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await page.getByRole("contentinfo").evaluate(async element => {
      await document.fonts.ready;
      await Promise.allSettled(element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await page.screenshot({ path: "test-results/landing-only/footer-phone.png" });
    await page.locator("#hero-email").fill("landing-review@example.invalid");
    const submission = page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname === "/");
    await page.locator(".hero-form button[type=submit]").click();
    expect((await submission).status()).toBe(200);
    await expect(page.locator("#hero-done")).toContainText("on the list");
    const saved = await db.execute("SELECT email, source, path, status FROM waitlist_entries");
    expect(saved.rows).toHaveLength(1);
    expect(saved.rows[0]).toMatchObject({ email: "landing-review@example.invalid", source: "home_hero", path: "/", status: "waiting" });
    expect(errors).toEqual([]);
  } finally { db.close(); }
});
