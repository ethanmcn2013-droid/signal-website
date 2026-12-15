"use client";
/**
 * A gift from the venue: what the venue pays, and the page its couples' guests are given.
 * Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * The page is not a copy. It is the live Timeline showcase, a page of the app (TIMELINE_SHOWCASE_URL in
 * lib/product-urls.ts), framed here: the real guest Timeline for Mara & Finn, played by its own script
 * with a drawn pointer, on a loop. A real click or key inside it hands it to the visitor, and the
 * showcase then offers "Replay". Its motion, its pause out of view and its answer to reduced motion
 * are its own; this file adds none. (The script takes focus as it presses the page's controls; this
 * file gives focus back to the reader unless they put it in the frame themselves.)
 *
 *   - One frame, two shapes. On a wide screen it is a browser window: the frame is laid out at
 *     1920 x 1080 (a 16:9 desktop screen) and scaled down to the window, so the page inside always has its desktop layout.
 *     To 1080px it is an iPhone, the one this section has always drawn: the frame is its screen's page,
 *     390 x 770 between the status bar and the home indicator, where the showcase plays its phone script. The device is drawn
 *     in CSS and is decoration: it is hidden from assistive technology, its clock included.
 *     The showcase picks its script once, as it opens, so crossing between the two loads it again.
 *   - Lazy. The frame gets its address only as the section comes within a screen of view. Until the
 *     showcase is loaded and well in view (the same four tenths it waits for before it starts), a
 *     still of its first settled frame stands over it, in a box of the same size: never a blank box,
 *     and nothing moves when one takes the other's place.
 *   - On a touch screen a thumb scrolling the page lands on the frame, which would end the script and
 *     scroll the page inside it. So there the frame sits under a clear button until it is tapped:
 *     the page scrolls past it, and one tap hands the frame over.
 * Sample names throughout: Beech Avenue House, Mara & Finn.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TIMELINE_DEMO_URL, TIMELINE_SHOWCASE_LIVE, TIMELINE_SHOWCASE_URL } from "@/lib/product-urls";
import { readMotion, useScene } from "../motion/scene";
import "./gift-timeline.css";

/** The one address of the showcase: the frame and the link both use it. */
export const SHOWCASE_SRC = TIMELINE_SHOWCASE_URL;
/**
 * Framed live, or filmed. Until the app serves the showcase the section plays a film of it from this
 * site's own files: the same page and the same script, recorded frame by frame. The film is muted,
 * loops, plays only while it is well in view, and with reduced motion it stays on its still.
 */
export const LIVE_FRAME = TIMELINE_SHOWCASE_LIVE;
/** The frame's own layout size in each shape, before it is scaled to its box. */
export const SHAPES = {
  window: { width: 1920, height: 1080, poster: "/landing/timeline/showcase-desktop.webp?v=2026-12-16b", film: "/landing/timeline/showcase-desktop.mp4?v=2026-12-16b" },
  phone: { width: 390, height: 770, poster: "/landing/timeline/showcase-phone.webp", film: "/landing/timeline/showcase-phone.mp4" },
} as const;
type Shape = keyof typeof SHAPES;
/** Where the window gives way to the phone: the page's own stack breakpoint. */
export const PHONE_QUERY = "(max-width: 1080px)";
/** How much of the frame must show before the still gives way: what the showcase waits for to start. */
const LIVE_AT = 0.4;
/** Focus that reaches the frame this soon after Tab was pressed came from the keyboard. */
const TAB_MS = 500;

export function GiftTimeline() {
  const { ref } = useScene<HTMLElement>({});
  const view = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const still = useRef<HTMLElement>(null);
  /** Unknown until the page is live: the server sends the still alone. */
  const [shape, setShape] = useState<Shape | null>(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState(false);
  const [taken, setTaken] = useState(false);

  // Which shape, and the scale that fits the frame's own layout to its box.
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const mq = window.matchMedia(PHONE_QUERY);
    const fit = () => {
      const s: Shape = mq.matches ? "phone" : "window";
      // The box's laid-out width, to the fraction: the phone's screen is rarely a whole number of pixels wide.
      const w = Number.parseFloat(getComputedStyle(el).width);
      if (w > 0) el.style.setProperty("--tl-s", (w / SHAPES[s].width).toFixed(5));
    };
    const pick = () => {
      setShape(mq.matches ? "phone" : "window");
      // A new shape is a new load of the showcase: the still stands in again until it is ready.
      setLoaded(false);
      fit();
    };
    pick();
    mq.addEventListener("change", pick);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      mq.removeEventListener("change", pick);
      ro.disconnect();
    };
  }, []);

  // Lazily: the frame gets its address as it comes within a screen of view. Then, is it well in view:
  // measured on the still, which fills the frame's own place (in the phone that is less than the screen,
  // which has the status bar above it and the home indicator below), so this sees what the showcase sees.
  useEffect(() => {
    const el = view.current;
    const page = still.current;
    if (!el || !page) return;
    const lazy = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        lazy.disconnect();
        setNear(true);
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    const well = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.intersectionRatio >= LIVE_AT)) return;
        well.disconnect();
        setSeen(true);
      },
      { threshold: [LIVE_AT] },
    );
    lazy.observe(el);
    well.observe(page);
    return () => {
      lazy.disconnect();
      well.disconnect();
    };
  }, []);

  // With reduced motion (and ?rest) the showcase is a still page with "Play": it shows as soon as it has loaded.
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const m = readMotion();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync to the reader's motion preference
    if (m.rest || m.reduced) setCalm(true);
  }, []);

  // The showcase's script presses the page's real controls, and they take focus as it does: the frame
  // would pull the keyboard away from wherever the reader is. Focus stays in the frame only when the
  // reader put it there (a click with the pointer over it, Tab, or a tap once it is theirs); otherwise
  // it goes straight back to where it was, without scrolling.
  const takenRef = useRef(false);
  const [keyed, setKeyed] = useState(false);
  useEffect(() => {
    const box = view.current;
    if (!box) return;
    let last: HTMLElement | null = null;
    let over = false;
    let tabAt = -Infinity;
    let pending = 0;
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target !== frame.current) last = e.target;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") tabAt = performance.now();
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") over = true;
    };
    const onLeave = () => {
      over = false;
    };
    const onBack = () => setKeyed(false);
    const onBlur = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        const el = frame.current;
        if (!el || document.activeElement !== el) return;
        const byKey = performance.now() - tabAt < TAB_MS;
        if (over || takenRef.current || byKey) {
          takenRef.current = true;
          setTaken(true);
          // The keyboard is in the frame: the window wears the focus ring until it comes back out.
          if (byKey) setKeyed(true);
          return;
        }
        window.focus();
        if (last && last.isConnected) last.focus({ preventScroll: true });
        else el.blur();
      }, 0);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKey, true);
    box.addEventListener("pointerenter", onEnter);
    box.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKey, true);
      box.removeEventListener("pointerenter", onEnter);
      box.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onBack);
      window.clearTimeout(pending);
    };
  }, []);

  // The film plays while it is well in view and rests when it is not. With reduced motion it never starts.
  useEffect(() => {
    if (LIVE_FRAME || calm || !loaded) return;
    const page = still.current;
    const v = film.current;
    if (!page || !v) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        if (e.intersectionRatio >= LIVE_AT) void v.play().catch(() => {});
        else v.pause();
      },
      { threshold: [0, LIVE_AT] },
    );
    io.observe(page);
    return () => io.disconnect();
  }, [calm, loaded, shape]);

  const live = LIVE_FRAME ? loaded && (seen || calm || taken) : loaded && seen && !calm;

  return (
    <section ref={ref} className="tls m-stations" id="timeline" aria-labelledby="tl-title">
      <div className="m-stage dk g-ink">
        <div className="dk-fit">
          <div className="dk-canvas">
            <p className="d-kicker d-label" data-m="">
              How venues pay
            </p>
            <h2 className="d-head d-headline tl-head" id="tl-title" data-m="" style={{ "--d": "80ms" } as CSSProperties}>
              A gift from the venue.
            </h2>

            <ol className="tl-price" data-m="" style={{ "--d": "160ms" } as CSSProperties}>
              <li className="tl-row tl-row-fig">
                <span className="tl-k">The venue pays</span>
                <span className="tl-figline">
                  <b className="d-figure d-hang-euro tl-fig">€125</b> <span className="d-small tl-unit">a month</span>
                </span>
              </li>
              <li className="tl-row">
                <span className="tl-k">Couples included</span>
                <span className="tl-a">up to 80</span>
              </li>
              <li className="tl-row">
                <span className="tl-k">Couples pay</span>
                <span className="tl-a">nothing</span>
              </li>
            </ol>

            <div
              className="tl-frame"
              data-m="window"
              data-live={live ? "" : undefined}
              data-taken={taken ? "" : undefined}
              data-keyed={keyed ? "" : undefined}
              style={{ "--d": "240ms" } as CSSProperties}
            >
              {/* A window's own title bar, as a Mac draws it: its three controls, and the page's address. */}
              <div className="tl-bar" aria-hidden="true">
                <span className="tl-lights">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="tl-url">
                  <svg viewBox="0 0 12 12">
                    <rect x="2.5" y="5.25" width="7" height="5" rx="1.25" />
                    <path d="M4 5.25V4a2 2 0 0 1 4 0v1.25" />
                  </svg>
                  signalstudio.ie/t/k7Qm2v
                </span>
              </div>
              {/* The iPhone, to 1080px: its keys, its band and its bezel, under the screen. */}
              <span className="tl-ph" aria-hidden="true">
                <span className="ph-key ph-key-a" />
                <span className="ph-key ph-key-b" />
                <span className="ph-key ph-key-c" />
                <span className="ph-key ph-key-d" />
                <span className="ph-band" />
                <span className="ph-bezel" />
              </span>
              <div className="tl-view" ref={view}>
{LIVE_FRAME ? (
                  <iframe
                    key={shape ?? "none"}
                    ref={frame}
                    className="tl-live"
                    title="Timeline demo: Mara & Finn’s shared wedding timeline"
                    src={near && shape ? SHOWCASE_SRC : undefined}
                    width={SHAPES[shape ?? "window"].width}
                    height={SHAPES[shape ?? "window"].height}
                    onLoad={(e) => {
                      if (e.currentTarget.getAttribute("src")) setLoaded(true);
                    }}
                  />
                ) : (
                  <video
                    key={shape ?? "none"}
                    ref={film}
                    className="tl-live tl-film"
                    aria-label="A film of Mara & Finn’s shared wedding timeline being used"
                    src={near && shape ? SHAPES[shape].film : undefined}
                    width={SHAPES[shape ?? "window"].width}
                    height={SHAPES[shape ?? "window"].height}
                    muted
                    loop
                    playsInline
                    preload="auto"
                    disablePictureInPicture
                    onLoadedData={() => setLoaded(true)}
                  />
                )}
                <picture className="tl-poster" ref={still}>
                  <source media={PHONE_QUERY} srcSet={SHAPES.phone.poster} width={SHAPES.phone.width} height={SHAPES.phone.height} />
                  <img src={SHAPES.window.poster} width={SHAPES.window.width} height={SHAPES.window.height} alt="" loading="lazy" decoding="async" />
                </picture>
{LIVE_FRAME ? (
                  <button
                    type="button"
                    className="tl-try"
                    aria-label="Use the Timeline demo yourself"
                    onClick={() => {
                      takenRef.current = true;
                      setTaken(true);
                      frame.current?.focus({ preventScroll: true });
                    }}
                  />
                ) : null}
                {/* What iOS draws on the screen: the status bar, the island and the home indicator. */}
                <span className="tl-ph" aria-hidden="true">
                  <span className="ph-status">
                    <span className="ph-time">9:41</span>
                    <span className="ph-sys">
                      <span className="ph-signal">
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="ph-wifi" />
                      <span className="ph-batt">
                        <i />
                      </span>
                    </span>
                  </span>
                  <span className="ph-island" />
                  <span className="ph-home" />
                </span>
              </div>
              <span className="tl-ph ph-lip" aria-hidden="true" />
            </div>

            <p className="d-small tl-cap" data-m="fade" style={{ "--d": "320ms" } as CSSProperties}>
{LIVE_FRAME ? (
                <>
                  <span className="tl-cap-fine">This is the real page a couple’s guests are given. Click anything in it to use it yourself.</span>
                  <span className="tl-cap-coarse">This is the real page a couple’s guests are given. Tap it to use it yourself.</span>{" "}
                  <a className="tl-open" href={SHOWCASE_SRC}>
                    Open the Timeline demo
                  </a>
                </>
              ) : (
                <>
                  This is the real page a couple’s guests are given.{" "}
                  <a className="tl-open" href={TIMELINE_DEMO_URL}>
                    Open the Timeline demo
                  </a>
                </>
              )}
            </p>

            <p className="d-foot d-small" data-m="fade" style={{ "--d": "320ms" } as CSSProperties}>
              Beech Avenue House and Mara &amp; Finn are the product’s own sample, not customers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
