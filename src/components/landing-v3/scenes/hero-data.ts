/**
 * The hero's messages: their words, their looks, their places in the pile and the beat's timings, from the what
 * it is deck (slide 4, chats, and the move to slide 5, product), as the deck was updated on 7 and 8 December 2026
 * (collateral, design/what-is-signal-deck, master/src/slides/04-chats). Hand-placed, not from the canvas port.
 * Keep this file, the script in landing-page.tsx and hero-messages.tsx when re-porting.
 *
 * No React and no styles here, so the unit tests can read it.
 */

/**
 * The three places messages really arrive, each with one toned-down cue and no app's name or marks: a phone's own
 * messages ("im": sent in a blue bubble, received in a grey one), a group chat ("wa": a pale green card, the
 * sender's name, a time and two ticks) and email ("mail": a white card, an envelope, the subject in bold and who
 * sent it). A missed call is a white card too ("call").
 */
export type Look = "im" | "wa" | "mail" | "call";

/**
 * One message. bx, by and r place it in the deck's pile (808 by 500); fy is its place in the list it straightens
 * into, on a 64px pitch. `to` is the card on the sample board it becomes: each is one of Mara & Finn's. The five
 * without one arrive last, faster, to show how it piles up, and give way as the pile folds: seven make the list.
 */
export type Message = {
  look: Look;
  out?: boolean;
  text: string;
  /** a group chat's sender */
  who?: string;
  /** a group chat's time, or an email's sender and time */
  meta?: string;
  /** what shows under the last message you sent */
  seen?: string;
  bx: number;
  by: number;
  r: number;
  fy: number;
  to?: string;
};

export const MESSAGES: readonly Message[] = [
  { look: "wa", who: "Aoife", meta: "14:02", text: "Did anyone pay the florist?", bx: 0, by: 0, r: -2.2, fy: 0, to: "c8" },
  { look: "im", out: true, text: "Who’s ringing the band about Saturday?", bx: 380, by: 4, r: 2.2, fy: 64, to: "c9" },
  { look: "wa", who: "Niamh", meta: "14:05", text: "Is the long table for twenty or twenty-two?", bx: 40, by: 94, r: 1.6, fy: 128, to: "c12" },
  { look: "im", text: "What time is the menu tasting?", bx: 530, by: 104, r: -2.4, fy: 192, to: "c5" },
  { look: "im", out: true, text: "Has anyone started Saturday’s run-sheet?", bx: 96, by: 186, r: -1.6, fy: 256, to: "c6" },
  { look: "wa", who: "Dara", meta: "14:07", text: "We are nearly out of tonic", bx: 500, by: 190, r: 3, fy: 320, to: "c4" },
  { look: "mail", meta: "Mara · 09:14", text: "Re: Re: Re: Final final seating plan", bx: 8, by: 274, r: -1.8, fy: 384, to: "c7" },
  { look: "call", text: "Missed call · Florist (2)", bx: 452, by: 274, r: 2, fy: 448 },
  { look: "im", text: "Can the band load in at 4?", bx: 40, by: 356, r: 2.6, fy: 512 },
  { look: "mail", meta: "Hire company · 13:58", text: "Fwd: Fwd: Marquee quote", bx: 388, by: 384, r: -2.8, fy: 576 },
  { look: "wa", who: "Finn", meta: "14:11", text: "Is the deposit due Friday?", bx: 0, by: 440, r: -1.4, fy: 640 },
  { look: "im", out: true, seen: "Delivered", text: "Can someone just make a list?", bx: 470, by: 476, r: 1.8, fy: 704 },
];

/** The pile's box in the deck, the origin of every message's bx and by. */
export const PILE = { w: 808, h: 500 } as const;

/** Someone else's message: the grey bubbles, the group chats and the cards. Only these are ever typed. */
export const fromOthers = (m: Message) => !m.out;

/**
 * The arrival, in ms from the start of the film. The first messages from others are typed (three dots where the
 * message will land, 400ms ahead, a dot every 80ms); after that nobody waits for anybody, and it only gets faster:
 * eleven by 2640ms. Then the hinge: nothing moves for 360ms, and the last message, "Can someone just make a list?",
 * lands alone at 3000ms and holds (HINGE) before the pile answers it. On phones they come one after another, 180ms
 * apart and untyped, as the deck's stacked slide has them, so each can be read.
 */
export const ARRIVE = {
  /* Round 3, PR 5: 400ms sooner than before, so a computer's stage is never empty for over a second at the start. */
  land: [360, 720, 1200, 1460, 1640, 1780, 1900, 2000, 2090, 2170, 2240, 2600],
  typed: 3,
  typeLead: 400,
  dot: 80,
  stack: { first: 120, step: 180 },
  settle: 360,
} as const;

/**
 * How long the last message holds, alone, before the pile folds: a computer, a phone. On a computer the rest of the
 * pile steps back `focus` ms after it lands and the question grows a little (hero-messages.css, .is-hinge), so it
 * reads on its own for about a second (eval run 1: 700ms in a corner was too short to read).
 */
export const HINGE = { desk: 1200, phone: 900, focus: 160 } as const;

/**
 * The fold, in ms from its start (3800ms into the film on a computer). The five extra messages give way (280ms)
 * while the seven straighten into one list (480ms, the page's in-out curve, each a little after the one above), its
 * top kept 16px under the page's header, on one white sheet. The list then holds on its own, straight and readable,
 * with nothing of the board under it. The board comes up from 1000ms, to 85% with a 32px lift over 420ms. Hand-placed
 * (eval run 2): its cards are hidden until their message lands, so no message's words ever cross a card's words, and
 * the cards no message goes to come in as the last one lands. Hand-placed (eval run 4): seven flights follow from
 * 1100ms, 160ms apart, 470ms each on (0.65, 0, 0.35, 1), so never more than three are in the air (470 < 3 x 160). They
 * go farthest column first and down each column, and the list is laid out in that order (hero-messages.tsx), so each
 * leaves from the top of what is left and only crosses columns whose cards have not landed. A bubble keeps 70% of its fill, shrinks toward the card, and its words cross-fade into
 * the card's own title over the last 160ms, fading out at the card's right edge rather than reaching the next column.
 *
 * On a phone the rest fade (240ms) and "Can someone just make a list?" holds alone (eval run 2: about 500ms); then it
 * shrinks into the To do header (420ms) while the board rises 24px into place in the same window, so no frame is empty.
 */
export const FOLD = {
  extras: 280,
  fold: 480,
  lag: 0.02,
  top: 16,
  sheet: { pad: 18, out: 700 },
  show: 1000,
  plate: 420,
  dim: 0.85,
  lift: 32,
  fly: 1100,
  stagger: 160,
  flight: 470,
  keep: 0.7,
  words: 160,
  answer: 640,
  phone: { collapse: 240, wait: 700, rise: 24, plate: 420, shrink: 420 },
} as const;

/** The fold's length with n flights. */
export const foldMs = (n: number) => FOLD.fly + Math.max(0, n - 1) * FOLD.stagger + FOLD.flight;

/** The board film's words, from the plan (board-film.tsx): the line above, the pile's text alternative, the captions. */
export const BOARD_COPY = {
  line: "Every message about a wedding, on one board.",
  /** The messages beat's own line, shown while they pile up (eval run 2: the bar stood empty there). */
  messages: "Messages from everywhere become one list.",
  pile: "Twelve messages about one wedding, from a group chat, email and missed calls, gathered into the tasks on the board below.",
  /* Three cards move on and one of them reaches Done (eval run 1: "get finished" promised three in Done). */
  work: "Watch three cards move on, one into Done.",
  /** A phone shows one column, so one card is ticked there, in place: the caption says so. */
  workPhone: "Watch a card get finished.",
  yours: "Now it is yours. Tick any card.",
} as const;

/** The board film's name (film/film.ts): its sessionStorage key is lv3-film-board. */
export const BOARD_FILM = "board";

/** The style element the boot writes, and the page takes over (or takes away) once it is live. */
export const HERO_STYLE_ID = "hm-boot";

/*
 * Where the messages will play, the board starts out of sight (and out of its own observer, so the
 * page's cue on the late dates waits for it) and the messages' place shows. The caption is never
 * hidden: the messages beat has its own line (eval run 2). Hidden by visibility or opacity while its
 * entrance played, it made Chromium's renderer crash later on (a phone, scrolled back up to the hero,
 * December 2026).
 */
export const RULES =
  ".ss .hero .win-wrap{overflow:clip;overflow-clip-margin:48px}" +
  ".ss .hero .win{visibility:hidden;transform:translateY(200%)}" +
  ".ss .hero .hm{display:block}";

/**
 * The boot. It runs as the page is parsed, before the hero is drawn, and writes one style element into
 * the head, which React leaves alone when it hydrates. Reduced motion and ?rest skip it: the server's
 * board is the picture, and so does a return visit in this browser session (the film kit's sessionStorage key,
 * film/film.ts rule 7), which shows the board at rest with a Play button. If the page's script never takes it over, it takes itself away after 8 seconds.
 */
export const HERO_BOOT = `(function(){try{var r=new URLSearchParams(location.search).get("rest");if(r!==null&&r!=="0"&&r!=="false")return;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;try{if(sessionStorage.getItem("lv3-film-${BOARD_FILM}")==="1")return}catch(e){}var s=document.createElement("style");s.id="${HERO_STYLE_ID}";s.textContent="${RULES}";document.head.appendChild(s);setTimeout(function(){if(!s.hasAttribute("data-own")&&s.parentNode)s.parentNode.removeChild(s)},8000)}catch(e){}})();`;
