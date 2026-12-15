import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { createClient, type Client } from "@libsql/client";
import { EMAIL_MAX_LENGTH, isEmailShape, normalizeEmailShape } from "./email-shape";

// ── The shape of an email address (src/lib/email-shape.ts) ────────────────
// Kept in this file because `pnpm test` names its test files one by one and
// this one is already on the list.

describe("email shape", () => {
  test("accepts the addresses people have", () => {
    for (const address of [
      "anna@example.ie",
      "anna.byrne@example.co.uk",
      "anna+venue@example.ie",
      "o'brien@example.ie",
      "a_b-c@sub.example-site.ie",
      "x@a.co",
      "7days@example.ie",
      "seán@example.ie",
      "info@müller.de",
      "info@example.xn--p1ai",
      `${"a".repeat(64)}@example.ie`,
    ]) {
      assert.equal(isEmailShape(address), true, address);
    }
  });

  test("turns away text that is not one address", () => {
    for (const text of [
      "",
      "   ",
      "not-an-email",
      "anna@",
      "@example.ie",
      "anna@example",
      "anna@@example.ie",
      "anna@exa@mple.ie",
      "anna@example..ie",
      "anna@.example.ie",
      "anna@example.ie.",
      "anna@-example.ie",
      "anna@example-.ie",
      "anna@example.i",
      "anna@example.123",
      "anna@example.i-e",
      ".anna@example.ie",
      "anna.@example.ie",
      "an..na@example.ie",
      "an na@example.ie",
      "anna@exam ple.ie",
      "anna@example.ie\nbcc: someone@example.ie",
      "Anna <anna@example.ie>",
      "<anna@example.ie>",
      "anna@example.ie, ben@example.ie",
      "anna@example.ie;ben@example.ie",
      '"anna"@example.ie',
      "anna(comment)@example.ie",
      "anna@[127.0.0.1]",
      `${"a".repeat(65)}@example.ie`,
      `anna@${"a".repeat(64)}.ie`,
      `anna@${"a.".repeat(125)}ie`,
    ]) {
      assert.equal(isEmailShape(text), false, JSON.stringify(text));
    }
    for (const value of [null, undefined, 42, {}, ["anna@example.ie"]]) {
      assert.equal(isEmailShape(value), false, String(value));
    }
  });

  test("trims, lower-cases the domain and leaves the name as typed", () => {
    assert.equal(normalizeEmailShape("  Anna.Byrne@Example.IE  "), "Anna.Byrne@example.ie");
    assert.equal(normalizeEmailShape("anna@example.ie"), "anna@example.ie");
    // A decomposed accent and a composed one are the same address.
    assert.equal(normalizeEmailShape("seán@example.ie"), "seán@example.ie");
  });

  test("holds the 254-character limit", () => {
    // Every part within its own limit, so the total is what is being tested.
    const address = (third: number) => `${"a".repeat(64)}@${"d".repeat(63)}.${"e".repeat(63)}.${"f".repeat(third)}.ie`;
    assert.equal(address(58).length, EMAIL_MAX_LENGTH);
    assert.equal(isEmailShape(address(58)), true);
    assert.equal(isEmailShape(address(59)), false);
  });
});

// ── The waitlist itself, against an isolated SQLite file ──────────────────

describe("waitlist", () => {
  let folder: string;
  let client: Client;
  let appClient: Client | undefined;
  let joinWaitlist: typeof import("./waitlist").joinWaitlist;
  let joinWaitlistAction: typeof import("./waitlist-form/actions").joinWaitlistAction;
  const previousUrl = process.env.STUDIO_DATABASE_URL;
  const previousToken = process.env.STUDIO_AUTH_TOKEN;

  const rows = async () =>
    (await client.execute("SELECT * FROM waitlist_entries ORDER BY created_at, id")).rows.map((row) => ({ ...row }));
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
  };
  const idle = { status: "idle" as const, message: "" };

  before(async () => {
    folder = await mkdtemp(join(tmpdir(), "studio-waitlist-test-"));
    process.env.STUDIO_DATABASE_URL = `file:${join(folder, "waitlist.db")}`;
    delete process.env.STUDIO_AUTH_TOKEN;
    client = createClient({ url: process.env.STUDIO_DATABASE_URL });
    await client.executeMultiple(await readFile(new URL("../../drizzle/0000_init.sql", import.meta.url), "utf8"));
    ({ joinWaitlist } = await import("./waitlist"));
    ({ joinWaitlistAction } = await import("./waitlist-form/actions"));
    appClient = (await import("./db")).db.$client;
  });

  beforeEach(async () => {
    await client.execute("DELETE FROM waitlist_entries");
  });

  after(async () => {
    appClient?.close();
    client.close();
    if (previousUrl === undefined) delete process.env.STUDIO_DATABASE_URL; else process.env.STUDIO_DATABASE_URL = previousUrl;
    if (previousToken === undefined) delete process.env.STUDIO_AUTH_TOKEN; else process.env.STUDIO_AUTH_TOKEN = previousToken;
    await rm(folder, { recursive: true, force: true });
  });

  test("saves and updates one normalized address", async () => {
    const first = await joinWaitlist({ email: "  Test@Example.invalid  ", source: "home_hero", path: "/" });
    assert.equal(first.created, true);
    assert.equal(first.email, "test@example.invalid");
    const repeat = await joinWaitlist({ email: "test@example.invalid", source: "home_close", note: "Test update", path: "/" });
    assert.equal(repeat.created, false);
    assert.equal(repeat.id, first.id);
    // The same person, however they capitalise it.
    const shouted = await joinWaitlist({ email: "TEST@EXAMPLE.INVALID", source: "home_close", path: "/" });
    assert.equal(shouted.id, first.id);
    const saved = await client.execute("SELECT email, source, note, path, status FROM waitlist_entries");
    assert.equal(saved.rows.length, 1);
    assert.deepEqual({ ...saved.rows[0] }, { email: "test@example.invalid", source: "home_close", note: "Test update", path: "/", status: "waiting" });
    await assert.rejects(joinWaitlist({ email: "not-an-email" }), /Enter a real email address/);
    for (const malformed of ["a@b..co", "a@-b.co", "a@b.co.", `${"a".repeat(250)}@example.invalid`]) {
      await assert.rejects(joinWaitlist({ email: malformed }), /Enter a real email address/, malformed);
    }
    assert.equal((await rows()).length, 1);
  });

  test("joining twice keeps what the person said the first time", async () => {
    await joinWaitlist({ email: "venue@example.invalid", useCase: "venues", audience: "venue", name: "Anna", note: "Forty weddings a year", campaign: "pre_access_waitlist", source: "home_close", artifact: "close_form", touch: "site", path: "/" });
    // The hero form asks nothing, so the second entry carries no answer.
    await joinWaitlist({ email: "venue@example.invalid", useCase: "", audience: "", source: "home_hero", artifact: "hero_form", touch: "site", path: "/" });
    const [kept] = await rows();
    assert.deepEqual(
      { useCase: kept.use_case, audience: kept.audience, name: kept.name, note: kept.note, campaign: kept.campaign },
      { useCase: "venues", audience: "venue", name: "Anna", note: "Forty weddings a year", campaign: "pre_access_waitlist" },
    );
    // The form labels always describe the latest submission.
    assert.deepEqual({ source: kept.source, artifact: kept.artifact }, { source: "home_hero", artifact: "hero_form" });
    assert.ok(Number(kept.last_submitted_at) >= Number(kept.created_at));

    // A new answer still replaces the old one.
    await joinWaitlist({ email: "venue@example.invalid", useCase: "schools", audience: "school", source: "home_close" });
    const [changed] = await rows();
    assert.deepEqual(
      { useCase: changed.use_case, audience: changed.audience, name: changed.name, note: changed.note },
      { useCase: "schools", audience: "school", name: "Anna", note: "Forty weddings a year" },
    );
    assert.equal((await rows()).length, 1);
  });

  test("records a school as its own segment and nothing it does not know", async () => {
    await joinWaitlist({ email: "school@example.invalid", useCase: "schools" });
    await joinWaitlist({ email: "other@example.invalid", useCase: "astronauts" });
    const saved = Object.fromEntries((await rows()).map((row) => [row.email, row.use_case]));
    assert.deepEqual(saved, { "school@example.invalid": "schools", "other@example.invalid": null });
  });

  test("stores no user agent and no referrer, and clears them from an earlier entry", async () => {
    await joinWaitlist({ email: "new@example.invalid", source: "home_hero", path: "/" });
    await client.execute({
      sql: "INSERT INTO waitlist_entries (id, email, use_case, referrer, user_agent) VALUES (?, ?, ?, ?, ?)",
      args: ["wl-earlier", "earlier@example.invalid", "trades", "https://signalstudio.ie/", "Mozilla/5.0 (test)"],
    });
    await joinWaitlist({ email: "earlier@example.invalid", source: "home_hero", path: "/" });
    for (const row of await rows()) {
      assert.equal(row.referrer, null, String(row.email));
      assert.equal(row.user_agent, null, String(row.email));
    }
    const earlier = (await rows()).find((row) => row.email === "earlier@example.invalid");
    assert.equal(earlier?.id, "wl-earlier");
    assert.equal(earlier?.use_case, "trades");
  });

  test("keeps a label only when it is short, plain text", async () => {
    await joinWaitlist({
      email: "labels@example.invalid",
      source: "  home_hero  ",
      campaign: "spring-2027:venues",
      audience: "building crew",
      artifact: "<script>alert(1)</script>",
      touch: "site\u0000",
      path: "javascript:alert(1)",
    });
    const [saved] = await rows();
    assert.deepEqual(
      { source: saved.source, campaign: saved.campaign, audience: saved.audience, artifact: saved.artifact, touch: saved.touch, path: saved.path },
      { source: "home_hero", campaign: "spring-2027:venues", audience: "building crew", artifact: null, touch: null, path: null },
    );

    // Longer than the cap is cut to it; a source that is not a label falls back.
    await joinWaitlist({ email: "long@example.invalid", source: "';DROP TABLE", campaign: "c".repeat(300), path: `/${"p".repeat(300)}` });
    const long = (await rows()).find((row) => row.email === "long@example.invalid");
    assert.equal(long?.source, "waitlist");
    assert.equal(String(long?.campaign).length, 120);
    assert.equal(String(long?.path).length, 120);
  });

  test("the public action saves what the landing page sends, and only that", async () => {
    const result = await joinWaitlistAction(idle, form({
      email: " Crew@Example.invalid ",
      source: "home_close",
      campaign: "pre_access_waitlist",
      audience: "building crew",
      useCase: "trades",
      artifact: "close_form",
      touch: "site",
      path: "/",
      company: "",
      // Not fields of the public form: never stored.
      name: "Someone Else",
      note: "A note nobody asked for",
      referrer: "https://example.invalid/",
      userAgent: "Mozilla/5.0 (test)",
    }));
    assert.deepEqual(result, { status: "success", message: "You are on the list. We will write when the next access window opens." });
    const saved = await rows();
    assert.equal(saved.length, 1);
    const { id, created_at, updated_at, last_submitted_at, ...entry } = saved[0];
    assert.match(String(id), /^wl-[0-9a-f]{18}$/);
    assert.ok(created_at && updated_at && last_submitted_at);
    assert.deepEqual(entry, {
      email: "crew@example.invalid",
      name: null,
      use_case: "trades",
      note: null,
      source: "home_close",
      campaign: "pre_access_waitlist",
      audience: "building crew",
      artifact: "close_form",
      touch: "site",
      referrer: null,
      path: "/",
      user_agent: null,
      status: "waiting",
    });
  });

  test("the public action turns away a filled spam trap and oversized fields without saving", async () => {
    assert.deepEqual(
      await joinWaitlistAction(idle, form({ email: "bot@example.invalid", company: "Acme Ltd" })),
      { status: "success", message: "You are on the list." },
    );
    assert.deepEqual(
      await joinWaitlistAction(idle, form({ email: `${"a".repeat(250)}@example.invalid` })),
      { status: "error", message: "Enter a real email address." },
    );
    assert.deepEqual(
      await joinWaitlistAction(idle, form({ email: "" })),
      { status: "error", message: "Enter a real email address." },
    );
    assert.deepEqual(
      await joinWaitlistAction(idle, form({ email: "a@b..co" })),
      { status: "error", message: "Enter a real email address." },
    );
    assert.deepEqual(
      await joinWaitlistAction(idle, form({ email: "real@example.invalid", campaign: "x".repeat(201) })),
      { status: "error", message: "We could not add you just now. Try again in a moment, or write to hello@signalstudio.ie." },
    );
    assert.equal((await rows()).length, 0);
  });

  test("a failed save tells the person what to do and keeps the address out of the log", async (t) => {
    const logged: string[] = [];
    t.mock.method(console, "error", (...args: unknown[]) => { logged.push(args.map(String).join(" ")); });
    await client.execute("ALTER TABLE waitlist_entries RENAME TO waitlist_entries_away");
    try {
      assert.deepEqual(
        await joinWaitlistAction(idle, form({ email: "private@example.invalid", source: "home_hero" })),
        { status: "error", message: "We could not add you just now. Try again in a moment, or write to hello@signalstudio.ie." },
      );
    } finally {
      await client.execute("ALTER TABLE waitlist_entries_away RENAME TO waitlist_entries");
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0], /^\[waitlist\] join failed: /);
    assert.doesNotMatch(logged[0], /private@example\.invalid/);
  });
});
