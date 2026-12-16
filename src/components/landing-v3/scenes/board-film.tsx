"use client";
/**
 * The board's film: the first thing under the hero. Hand-placed, not from the canvas port. Keep this file, and
 * <BoardFilm /> in the hero's .hero-board, when re-porting.
 *
 * Plan: landing-review/build/01-messages-board.md. One film on the shared kit (film/), in three beats:
 *
 *   messages  twelve messages about one wedding pile up; the last asks "Can someone just make a list?" and the
 *             page answers it: the pile becomes a list, the list becomes cards (hero-messages.tsx, hero-data.ts)
 *   work      one hand, from where the last message landed, works three cards across the board to Done, and the
 *             Done moment walks the eye from the card to the numbers (sample-board.tsx, board-life.ts)
 *   yours     the hand leaves and the board is the visitor's: the first open card's circle asks once
 *
 * The kit plays it once (passes: 1) when the board's place is 60% in view, pauses with the bar's button or when
 * scrolled away, yields to the visitor's own pointer, settles for the keyboard, and on a return visit in the same
 * browser session shows the board at rest with a Play button. Reduced motion and ?rest show the same rest picture.
 *
 * The board only ever moves forward when a beat is played again (after a yield, or coming back from away): the
 * kit draws "prime, then every earlier beat settled", and this file turns that into the board's own progress
 * (queue below), so a card the visitor saw land never jumps back. A tick by the visitor while the film plays hands
 * the board over at once: the hand never moves a card again.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Beat, FilmDef } from "../film/film";
import { FilmBar } from "../film/film-bar";
import { useFilm } from "../film/use-film";
import { HeroMessages, type PileHandle } from "./hero-messages";
import { BOARD_COPY, BOARD_FILM } from "./hero-data";
import { SampleBoard, type BoardHandle } from "./sample-board";


export function BoardFilm() {
  const pile = useRef<PileHandle>(null);
  const board = useRef<BoardHandle>(null);
  const root = useRef<HTMLDivElement>(null);

  // What the kit asked to be drawn, gathered over one turn: 0 is the first frame, n the end of beat n.
  const want = useRef<number | null>(null);
  const head = (mode: "enter" | "land" | "shown") => {
    const el = root.current;
    if (!el) return;
    el.classList.toggle("m-entering", mode === "enter");
    el.classList.toggle("m-landing", mode === "land");
  };
  const flush = () => {
    const n = want.current;
    want.current = null;
    if (n === null) return;
    if (n === 0) {
      board.current?.prime();
      pile.current?.prime();
      head("enter");
      return;
    }
    pile.current?.settle();
    board.current?.advance(n);
    head("shown");
  };
  const queue = (n: number) => {
    const first = want.current === null;
    want.current = n === 0 ? 0 : Math.max(want.current ?? 0, n);
    if (first) queueMicrotask(flush);
  };

  // The server draws the computer's words; a phone takes its own before the first paint (the film reads the
  // latest beats before each use, and its first caption hides until the board comes up).
  const [phone, setPhone] = useState(false);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the width is only known in the browser
    setPhone(window.matchMedia("(max-width: 760px)").matches);
  }, []);

  const def = useMemo<FilmDef>(() => {
    const work = phone ? BOARD_COPY.workPhone : BOARD_COPY.work;
    const beats: Beat[] = [
      {
        id: "messages",
        caption: work,
        hold: 2200,
        lead: "none",
        run: (ctx) => {
          head("land");
          pile.current?.run(ctx);
        },
        settle: () => queue(1),
      },
      {
        id: "work",
        caption: work,
        hold: 2200,
        lead: "none",
        run: (ctx) => board.current?.runWork(ctx, pile.current?.lastCard() ?? null),
        settle: () => queue(2),
      },
      {
        id: "yours",
        caption: BOARD_COPY.yours,
        hold: 2200,
        lead: "none",
        run: (ctx) => board.current?.runYours(ctx),
        settle: () => queue(3),
      },
    ];
    return {
      name: BOARD_FILM,
      label: "the board film",
      beats,
      passes: 1,
      prime: () => queue(0),
      rest: () => {
        want.current = null;
        pile.current?.settle();
        board.current?.rest();
        head("shown");
      },
      restCaption: BOARD_COPY.yours,
      onYield: () => board.current?.yieldNow(),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  const film = useFilm(def);
  const { stageRef, film: player } = film;

  const onVisitorTick = () => {
    const s = player.snapshot();
    if (s.state !== "playing" && s.state !== "paused") return;
    board.current?.takeover();
    if (s.beat !== "yours") player.seek("yours");
  };

  return (
    <div ref={root} className="bf">
      <h2 className="bf-line" data-m="">
        {BOARD_COPY.line}
      </h2>
      <div className="win-wrap rise d4" id="sample" ref={stageRef}>
        <p className="sr">{BOARD_COPY.pile}</p>
        <HeroMessages ref={pile} />
        <SampleBoard ref={board} onVisitorTick={onVisitorTick} onInterrupt={() => player.pointerMoved()} />
      </div>
      <FilmBar film={film} className="bf-bar rise d4" />
    </div>
  );
}
