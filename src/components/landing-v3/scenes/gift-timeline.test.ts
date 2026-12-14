import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const scene = read("./gift-timeline.tsx");
const css = read("./gift-timeline.css");
const PUBLIC = new URL("../../../../public", import.meta.url).href;

test("the timeline section frames the live showcase from the one configured address", () => {
  assert.match(scene, /import \{ TIMELINE_SHOWCASE_URL \} from "@\/lib\/product-urls";/);
  assert.match(scene, /SHOWCASE_SRC = TIMELINE_SHOWCASE_URL;/);
  // No address of the showcase is written here: the frame and the link both read the one value.
  assert.doesNotMatch(scene, /https?:\/\//);
  assert.match(scene, /src=\{near && shape \? SHOWCASE_SRC : undefined\}/);
  assert.match(scene, /href=\{SHOWCASE_SRC\}/);
  assert.match(scene, />\s*Open the Timeline demo\s*</);
  // The old hand-built sample is gone.
  assert.doesNotMatch(scene, /timeline-embed|mountTimeline|SignalTimeline/);
  assert.ok(!existsSync(new URL("./timeline-embed.ts", import.meta.url)));
  assert.ok(!existsSync(new URL(`${PUBLIC}/landing/timeline/timeline.js`)));
});

test("the frame keeps its own layout and is scaled to its box", () => {
  assert.match(scene, /window: \{ width: 1440, height: 900,/);
  assert.match(scene, /phone: \{ width: 390, height: 720,/);
  assert.match(scene, /PHONE_QUERY = "\(max-width: 1080px\)"/);
  assert.match(css, /\.tl-view \{[^}]*aspect-ratio: 1440 \/ 900;/);
  assert.match(css, /\.tl-live \{[^}]*width: 1440px; height: 900px;[^}]*transform: scale\(var\(--tl-s, 1\)\);/);
  const phone = css.slice(css.indexOf("@media (max-width: 1080px)"));
  assert.match(phone, /\.tl-view \{[^}]*aspect-ratio: 390 \/ 720;/);
  assert.match(phone, /\.tl-live \{ width: 390px; height: 720px; \}/);
});

test("it loads lazily, with a still of the showcase in its place until it is ready and in view", () => {
  assert.match(scene, /rootMargin: "100% 0px 100% 0px"/);
  assert.match(scene, /LIVE_AT = 0\.4/);
  assert.match(scene, /const live = loaded && \(seen \|\| calm \|\| taken\);/);
  for (const [, file] of scene.matchAll(/poster: "(\/landing\/timeline\/[a-z-]+\.webp)"/g)) {
    const still = new URL(`${PUBLIC}${file}`);
    assert.ok(existsSync(still), file);
    assert.ok(statSync(still).size < 250_000, `${file} is a light still`);
  }
  assert.match(css, /\.tl-frame\[data-live\] \.tl-poster \{ opacity: 0; pointer-events: none; \}/);
});

test("the frame can be reached and used, and never takes the keyboard by itself", () => {
  const frame = scene.slice(scene.indexOf("<iframe"), scene.indexOf("/>", scene.indexOf("<iframe")));
  assert.match(frame, /title="Timeline demo: /);
  assert.doesNotMatch(frame, /tabIndex=\{-1\}|aria-hidden|inert/);
  assert.doesNotMatch(css, /\.tl-live \{[^}]*pointer-events: none/);
  // Focus the script takes is handed back unless the reader put it there.
  assert.match(scene, /if \(over \|\| takenRef\.current \|\| byKey\)/);
  assert.match(scene, /last\.focus\(\{ preventScroll: true \}\)/);
  // On a touch screen the page scrolls past the frame until it is tapped.
  assert.match(css, /@media \(hover: none\) and \(pointer: coarse\) \{\s*\.ss #timeline \.tl-frame:not\(\[data-taken\]\) \.tl-try \{ display: block; \}/);
  // The poster's fade is the only transition here, and reduced motion takes it away.
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.ss #timeline \.tl-poster, \.ss #timeline \.tl-open \{ transition: none; \}/);
});
