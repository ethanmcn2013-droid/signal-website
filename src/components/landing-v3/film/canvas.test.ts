/**
 * FilmCanvas's measuring helpers (canvas.tsx), on fake elements. Hand-placed, not from the canvas port.
 * Plan: landing-review/build/round-3/pr2-canvas.md, section 1.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boxIn, canvasK } from "./canvas";

type Rect = { left: number; top: number; width: number; height: number };
function fake(rect: Rect, opts: { offsetWidth?: number; inner?: Element | null } = {}): Element {
  return {
    offsetWidth: opts.offsetWidth ?? rect.width,
    getBoundingClientRect: () => ({ ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top }),
    closest: (sel: string) => (sel === ".fc-in" ? (opts.inner ?? null) : null),
  } as unknown as Element;
}

describe("canvasK", () => {
  it("is 1 outside a canvas", () => {
    assert.equal(canvasK(fake({ left: 0, top: 0, width: 100, height: 10 })), 1);
  });
  it("is the drawn width over the layout width of the canvas", () => {
    const inner = fake({ left: 200, top: 100, width: 960, height: 600 }, { offsetWidth: 1440 });
    const el = fake({ left: 0, top: 0, width: 10, height: 10 }, { inner });
    assert.equal(canvasK(el), 960 / 1440);
  });
  it("is 1 for a canvas with no layout width (display none)", () => {
    const inner = fake({ left: 0, top: 0, width: 0, height: 0 }, { offsetWidth: 0 });
    assert.equal(canvasK(fake({ left: 0, top: 0, width: 1, height: 1 }, { inner })), 1);
  });
});

describe("boxIn", () => {
  it("returns canvas pixels inside a scaled canvas", () => {
    const inner = fake({ left: 200, top: 100, width: 960, height: 600 }, { offsetWidth: 1440 });
    const host = fake({ left: 200, top: 100, width: 960, height: 600 }, { inner });
    const el = fake({ left: 280, top: 140, width: 40, height: 20 }, { inner });
    const b = boxIn(el, host);
    assert.deepEqual(b, { x: 120, y: 60, w: 60, h: 30 });
  });
  it("is screen pixels where there is no canvas", () => {
    const host = fake({ left: 10, top: 10, width: 500, height: 300 });
    const el = fake({ left: 30, top: 50, width: 40, height: 20 });
    assert.deepEqual(boxIn(el, host), { x: 20, y: 40, w: 40, h: 20 });
  });
});
