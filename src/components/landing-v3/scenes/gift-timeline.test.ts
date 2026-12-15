import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const scene = read("./gift-timeline.tsx");
const css = read("./gift-timeline.css");
const PUBLIC = new URL("../../../../public", import.meta.url).href;

test("the timeline section frames the live showcase from the one configured address", () => {
  assert.match(scene, /import \{ TIMELINE_DEMO_URL, TIMELINE_SHOWCASE_LIVE, TIMELINE_SHOWCASE_URL \} from "@\/lib\/product-urls";/);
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
  assert.match(scene, /window: \{ width: 1920, height: 1080,/);
  assert.match(scene, /phone: \{ width: 390, height: 770,/);
  assert.match(scene, /PHONE_QUERY = "\(max-width: 1080px\)"/);
  assert.match(css, /\.tl-view \{[^}]*aspect-ratio: 1920 \/ 1080;/);
  assert.match(css, /\.tl-live \{[^}]*width: 1920px; height: 1080px;[^}]*transform: scale\(var\(--tl-s, 1\)\);/);
  const phone = css.slice(css.indexOf("@media (max-width: 1080px)"));
  assert.match(phone, /\.tl-live \{[^}]*width: 390px; height: 770px; \}/);
});

test("to 1080px the frame is the iPhone: its screen 390 x 844, drawn in CSS and hidden from assistive technology", () => {
  const phone = css.slice(css.indexOf("@media (max-width: 1080px)"));
  const u = (n: number) => `calc\\(var\\(--u\\) \\* ${n}\\)`;
  // The old drawing's canvas, 418 x 868, measured in units of the width it is given: no script sizes it.
  assert.match(phone, /\.tl-frame \{ --u: calc\(100cqw \/ 418\);[^}]*container-type: inline-size;[^}]*aspect-ratio: 418 \/ 868;/);
  // The screen: 12 in from the body, its corners concentric with the body's (60 - 12 = 48).
  assert.match(phone, new RegExp(`\\.ph-band \\{[^}]*border-radius: ${u(60)};`));
  assert.match(phone, new RegExp(`\\.tl-view \\{[^}]*top: ${u(12)}; width: ${u(390)}; height: ${u(844)};[^}]*border-radius: ${u(48)};`));
  // The page sits between the status bar (and so the island) and the home indicator: 54 + 770 + 20 = 844.
  assert.match(phone, new RegExp(`\\.tl-live \\{ top: ${u(54)};`));
  assert.match(phone, new RegExp(`\\.tl-poster \\{ inset: ${u(54)} 0 ${u(20)}; \\}`));
  assert.match(phone, new RegExp(`\\.ph-status \\{[^}]*height: ${u(54)};`));
  assert.match(phone, new RegExp(`\\.ph-home \\{[^}]*bottom: ${u(8)};[^}]*height: ${u(5)};`));
  assert.match(phone, new RegExp(`\\.ph-island \\{[^}]*top: ${u(11)};[^}]*height: ${u(37)};[^}]*background: #000;`));
  // None of it shows in the window, and none of it is read aloud: every piece sits under an aria-hidden .tl-ph.
  assert.match(css, /\.ss #timeline \.tl-ph \{ display: none; \}/);
  const pieces = [...scene.matchAll(/className="(ph-[a-z-]+)/g)];
  assert.ok(pieces.length >= 12);
  assert.equal(scene.match(/className="tl-ph[^"]*" aria-hidden="true"/g)?.length, 3);
  assert.equal(scene.match(/className="tl-ph/g)?.length, 3);
  // The still stands exactly where the page will: it is what "well in view" is measured on.
  assert.match(scene, /well\.observe\(page\);/);
});

test("it loads lazily, with a still of the showcase in its place until it is ready and in view", () => {
  assert.match(scene, /rootMargin: "100% 0px 100% 0px"/);
  assert.match(scene, /LIVE_AT = 0\.4/);
  assert.match(scene, /const live = LIVE_FRAME \? loaded && \(seen \|\| calm \|\| taken\) : loaded && seen && !calm;/);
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

test("until the app serves the showcase, the section plays its own film and needs nothing from the app", () => {
  assert.match(scene, /export const LIVE_FRAME = TIMELINE_SHOWCASE_LIVE;/);
  const film = scene.slice(scene.indexOf("<video"), scene.indexOf("/>", scene.indexOf("<video")));
  for (const attr of ["muted", "loop", "playsInline"]) assert.match(film, new RegExp(`\\n\\s+${attr}\\n`));
  assert.doesNotMatch(film, /autoPlay|controls/);
  assert.match(film, /src=\{near && shape \? SHAPES\[shape\]\.film : undefined\}/);
  // It plays only while well in view, and never with reduced motion.
  assert.match(scene, /if \(LIVE_FRAME \|\| calm \|\| !loaded\) return;/);
  assert.match(scene, /else v\.pause\(\);/);
  assert.match(scene, /href=\{TIMELINE_DEMO_URL\}/);
  const films = [...scene.matchAll(/film: "(\/landing\/timeline\/[a-z-]+\.mp4)(?:\?v=[\w-]+)?"/g)];
  assert.equal(films.length, 2);
  for (const [, file] of films) {
    const f = new URL(`${PUBLIC}${file}`);
    assert.ok(existsSync(f), file);
    assert.ok(statSync(f).size < 6_000_000, `${file} is light enough for a landing page`);
  }
});
