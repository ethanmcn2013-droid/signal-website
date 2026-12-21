"use client";
/**
 * The film bar: one row under every stage, the same everywhere. Hand-placed, not from the canvas port.
 * Keep this file when re-porting.
 *
 *   [ pause ]  Caption text, the narration            Chapter one ──── Chapter two ──── Chapter three
 *
 * Plan: landing-review/build/00-shared-kit.md, section 4. Styles in stage.css (.fb).
 *
 *   <FilmBar film={useFilm(def)} />          // stage.tsx renders it for you under the frame
 *
 * - The button pauses, plays and replays; its aria-label says what it will do and to which film, from
 *   FilmDef.label ("Pause the gift film"). 44px hit area, 32px ring, 10px glyph.
 * - The caption is the narration. The outgoing one leaves over 120ms (--m-caption-out, --m-ease-in); the
 *   incoming one arrives 80ms later, over 220ms (--m-caption-in), rising 4px. They never overlap. Two lines
 *   of height are kept so nothing below moves. The caption is drawn by the DOM directly (not re-rendered by
 *   React), so the hand-over is exact.
 * - The chapter rail: one button per chapter (FilmDef.chapters, or the beats' chapter keys), seeking to its
 *   first beat. Its 3px track fills with real time in the beat (film.progress()), and eases to its new
 *   place over 280ms on --m-reach after a seek.
 * - A visually hidden ordered list gives every caption, in order, as the stage's text alternative.
 * - A beat may carry a link after its caption (Beat.link): drawn as a real link in the caption row, so the
 *   closing line can lead on to the next section.
 */
import { useEffect, useRef, useState } from "react";
import { updateText } from "../motion/update-text";
import { runFill } from "./run-fill";
import { chapterProgress, holdOf, type Chapter, type FilmSnapshot } from "./film";
import type { UseFilm } from "./use-film";
import "./stage.css";

/** The step of the caption hand-over, in ms at pace 1: out, gap, in. */
export const CAPTION = { out: 120, gap: 80, in: 220 } as const;

function Glyph({ state }: { state: FilmSnapshot["state"] }) {
  if (state === "playing")
    return (
      <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
        <rect x="1.5" y="1" width="2.4" height="8" rx="0.6" />
        <rect x="6.1" y="1" width="2.4" height="8" rx="0.6" />
      </svg>
    );
  if (state === "ended")
    return (
      <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
        <path d="M2 5.2A4.3 4.3 0 1 0 6.6 2.35" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M7.6 0v4.7L4.3 2.35z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M2.2 1.1v7.8a.5.5 0 0 0 .76.43l6.3-3.9a.5.5 0 0 0 0-.86L2.96.67a.5.5 0 0 0-.76.43z" />
    </svg>
  );
}

/** What the button will do. */
export function verbOf(state: FilmSnapshot["state"]) {
  return state === "playing" ? "Pause" : state === "ended" ? "Replay" : "Play";
}

export function FilmBar({ film: f, className }: { film: Pick<UseFilm, "film" | "snapshot">; className?: string }) {
  const { film, snapshot: s } = f;
  const def = film.def;
  const chapters: Chapter[] = film.chapters();
  const label = `${verbOf(s.state)} ${def.label}`;
  const capRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [first] = useState(s.caption);

  // The caption hand-over: out, a gap, in. Never two captions at once. A caption with a link (Beat.link)
  // gets a real link after it, and while it shows, the caption is read where it is (not aria-hidden).
  const link = s.link;
  const key = link ? `${s.caption}\u0000${link.text}\u0000${link.href}` : s.caption;
  useEffect(() => {
    const cap = capRef.current;
    const box = cap?.parentElement;
    if (!cap || !box) return;
    const was = cap.dataset.key ?? cap.textContent ?? "";
    if (was === key) return;
    const write = () => {
      cap.dataset.key = key;
      updateText(cap, s.caption);
      if (link) {
        const a = document.createElement("a");
        a.className = "fb-cap-a";
        a.href = link.href;
        a.textContent = link.text;
        cap.append(" ", a);
        box.removeAttribute("aria-hidden");
      } else box.setAttribute("aria-hidden", "true");
    };
    const k = film.slow;
    if (!cap.textContent || (!cap.dataset.key && cap.textContent === s.caption)) {
      write();
      return;
    }
    box.classList.remove("is-in");
    box.classList.add("is-out");
    const t = window.setTimeout(() => {
      write();
      box.classList.remove("is-out");
      box.classList.add("is-in");
    }, (CAPTION.out + CAPTION.gap) * k);
    return () => window.clearTimeout(t);
  }, [key, s.caption, link, film]);

  // Update once per beat. During a seek let the existing CSS transition
  // reach the new chapter before continuing from the live film clock.
  const lastSeek = useRef(0);
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const tracks = Array.from(rail.querySelectorAll<HTMLElement>("[data-chapter]"));
    const beats = film.def.beats;
    const beat = beats[s.index];
    const hold = beat ? holdOf(beat) : 0;
    const to = chapterProgress(beats, s.index, hold, s.state);
    const fills: Animation[] = [];
    const draw = (seeking: boolean) => {
      const elapsed = film.elapsed();
      const from = chapterProgress(beats, s.index, elapsed, s.state);
      const ms = !seeking && s.state === "playing" ? (hold - elapsed) * film.slow : 0;
      for (const track of tracks) {
        const key = track.dataset.chapter!;
        const fill = runFill(track.querySelector<HTMLElement>(".fb-fill")!, from[key] ?? 0, to[key] ?? 0, ms);
        if (fill) fills.push(fill);
      }
    };
    const seeking = lastSeek.current !== s.seekCount;
    lastSeek.current = s.seekCount;
    rail.classList.toggle("is-seeking", seeking);
    draw(seeking);
    const timer = seeking ? window.setTimeout(() => {
      rail.classList.remove("is-seeking");
      draw(false);
    }, 280 * film.slow) : undefined;
    return () => {
      window.clearTimeout(timer);
      for (const fill of fills) fill.cancel();
    };
  }, [film, s.state, s.index, s.seekCount]);

  const firstBeat = (key: string) => def.beats.find((b) => b.chapter === key)?.id;
  const doneUpTo = (key: string) => {
    if (s.state === "ended") return true;
    if (s.index < 0) return false;
    const last = def.beats.reduce((n, b, i) => (b.chapter === key ? i : n), -1);
    return last < s.index;
  };

  return (
    <div className={className ? `fb ${className}` : "fb"} data-film={s.state}>
      <button type="button" className="fb-btn" aria-label={label} title={label} onClick={() => (s.state === "ended" ? film.replay() : film.toggle())}>
        <span className="fb-ring">
          <Glyph state={s.state} />
        </span>
      </button>
      <p className="fb-cap" aria-hidden="true">
        <span className="fb-cap-t" ref={capRef}>
          {first}
        </span>
      </p>
      {chapters.length ? (
        <div className="fb-rail" ref={railRef}>
          {chapters.map((c) => {
            const id = firstBeat(c.key);
            const on = s.chapter === c.key && s.state !== "ended";
            return (
              <button
                key={c.key}
                type="button"
                className={`fb-ch${on ? " is-on" : ""}${doneUpTo(c.key) ? " is-done" : ""}`}
                data-chapter={c.key}
                aria-current={on ? "step" : undefined}
                onClick={() => id && film.seek(id)}
              >
                <span className="fb-ch-l">{c.label}</span>
                <span className="fb-track" aria-hidden="true">
                  <span className="fb-fill" />
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      <ol className="fb-sr">
        {def.beats.map((b) => (
          <li key={b.id}>{b.link ? `${b.caption} ${b.link.text}` : b.caption}</li>
        ))}
      </ol>
    </div>
  );
}
