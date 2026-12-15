import fs from "node:fs";
import path from "node:path";

const studio = process.cwd();
const parent = path.resolve(studio, "..");
const aliases = {
  tasks: fs.existsSync(path.join(parent, "tasks")) ? "tasks" : null,
  signal: fs.existsSync(path.join(parent, "analytics")) ? "analytics" : "signal",
};
const contract = JSON.parse(
  fs.readFileSync(path.join(studio, "contracts", "commercial-terms.v2.json"), "utf8"),
);
const failures = [];

/**
 * Reads a tracked source, following it into the archive if it has been
 * pulled out of the route tree.
 *
 * The 2026-09-11 estate cut moved src/app/students (and eleven siblings) to
 * archive/marketing-pages/ ahead of launch. This gate exists to stop a price
 * or a claim drifting away from contracts/commercial-terms.v2.json, and a
 * page parked for months is precisely where that drift would go unnoticed —
 * so it follows the move rather than reading the file as empty.
 *
 * A file this repo genuinely does not have still reads as "", which is what
 * the sibling-repo lookups above rely on.
 */
function source(root, relative) {
  const file = path.join(root, relative);
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");

  if (relative.startsWith("src/app/")) {
    const archived = path.join(
      root,
      "archive/marketing-pages",
      relative.slice("src/app/".length),
    );
    if (fs.existsSync(archived)) return fs.readFileSync(archived, "utf8");
  }
  return "";
}

function forbid(file, text, reason) {
  const value = source(studio, file);
  if (value.includes(text)) failures.push(file + ": " + reason);
}

function requireText(file, text, reason) {
  const value = source(studio, file);
  if (!value.includes(text)) failures.push(file + ": " + reason);
}

requireText(
  "src/lib/commercial-terms.ts",
  "event.amountCents",
  "the pricing adapter must derive the Event amount from the canonical contract",
);
forbid(
  "src/app/weddings/page.tsx",
  "twelve months",
  "Venue-sponsored access is eighteen months",
);
for (const file of [
  "src/components/home/home-hero.tsx",
  "src/components/home/home-closing.tsx",
]) {
  forbid(file, "1 September 2026", "broad launch date is unresolved");
  forbid(file, "from 1 September", "staged access must not be clock-authorized");
}
for (const file of [
  "public/brand/business-loan-pack-2026.html",
  "public/brand/market-entry-deck-2026.html",
  "public/brand/pitch-deck-2026.html",
  "public/brand/press/index.html",
  "signal-growth/pricing-wireframe.html",
]) {
  requireText(file, 'name="robots" content="noindex', "stale artifact must not be indexed");
}
requireText(
  "public/brand/students.html",
  'http-equiv="refresh" content="0; url=/students"',
  "retired static Student page must route to the canonical surface",
);

const weekdays = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
};
const months = {
  JANUARY: 0,
  FEBRUARY: 1,
  MARCH: 2,
  APRIL: 3,
  MAY: 4,
  JUNE: 5,
  JULY: 6,
  AUGUST: 7,
  SEPTEMBER: 8,
  OCTOBER: 9,
  NOVEMBER: 10,
  DECEMBER: 11,
};
const signalRoot = path.join(parent, aliases.signal);
const dateline = source(signalRoot, "src/components/landing/the-brief-hero.tsx");
for (const match of dateline.matchAll(/\b(SUNDAY|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY)\s*[·|,]\s*(\d{1,2})\s+(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+(20\d{2})\b/g)) {
  const [, weekday, day, month, year] = match;
  const actual = new Date(Date.UTC(Number(year), months[month], Number(day))).getUTCDay();
  if (actual !== weekdays[weekday]) {
    failures.push(
      "signal/src/components/landing/the-brief-hero.tsx: weekday/date mismatch for " +
        match[0],
    );
  }
}

if (contract.broadLaunchDate !== null) {
  failures.push("commercial contract must not invent a broad launch date");
}
if (contract.plans.pro.annualAmountCents !== 12000) {
  failures.push("commercial contract must keep the ratified Pro annual price at EUR 120");
}
if (contract.unresolved.length !== 0) {
  failures.push("commercial contract must not retain choices ratified on 2026-08-08");
}

if (failures.length) {
  console.error("[content-truth] failed");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("[content-truth] ok");
