/**
 * The one sample wedding: its sums, its weekdays, and a guard that the old sample names never come back.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BOOKED, DAYS_FROM_BOOKING, WEDDING } from "./sample-wedding";

const HERE = dirname(fileURLToPath(import.meta.url));

test("553 days from booking the venue to the wedding", () => {
  assert.equal(DAYS_FROM_BOOKING, 553);
});

test("the wedding and the booking both fall on a Saturday", () => {
  assert.equal(new Date(Date.UTC(2027, 8, 18)).getUTCDay(), 6);
  assert.equal(new Date(Date.UTC(2026, 2, 14)).getUTCDay(), 6);
  assert.equal(new Date(Date.UTC(WEDDING.y, WEDDING.m - 1, WEDDING.d)).getUTCDay(), 6);
  assert.equal(new Date(Date.UTC(BOOKED.y, BOOKED.m - 1, BOOKED.d)).getUTCDay(), 6);
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test("no landing file outside the gift uses the old sample names", () => {
  // PR 3 removes the scenes/gift/ exception.
  const OLD = [/Glenmara/, /Beech Avenue/, /Dara Flynn/, /Orla (&|&amp;) Conor/];
  const files = walk(HERE).filter((f) => /\.(ts|tsx|css)$/.test(f) && !relative(HERE, f).split(sep).join("/").startsWith("scenes/gift/") && !f.endsWith("sample-wedding.test.ts"));
  assert.ok(files.length > 20, "found the landing files");
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const re of OLD) assert.ok(!re.test(text), `${relative(HERE, f)} contains ${re}`);
  }
});
