/**
 * The page's two small registries. Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Films (rule 12 of 00-shared-kit.md): only one film plays at a time, the one most in view. Each film
 * (film.ts) registers itself when it mounts; the registry tells each whether it leads. A film that does
 * not lead holds (paused, frame frozen, reason "other") and goes on where it was when it leads again. A
 * film the visitor pressed Play on claims the lead until it ends or leaves the screen.
 *
 * Quiet zones: the parts of the page the phone's sticky "Join the waitlist" bar must not cover. Every film
 * stage registers itself (stage.tsx); use-quiet-sticky.ts watches them, with the pricing cards and the
 * waitlist form, and fades the bar while any is at least 40% in view. A later section registers anything
 * else with `quietZones.add(el)` (keep the returned function, and call it on unmount).
 */

/** One film, as the registry sees it. */
export type Contender = {
  id: string;
  /** Share of the stage in view, 0 to 1. */
  ratio(): number;
  /** Whether it would play if it led: waiting to autoplay, playing, or held only by another film. */
  wants(): boolean;
  /** Told when it gains or loses the lead (only on a change). */
  lead(on: boolean): void;
};

export type FilmRegistry = ReturnType<typeof createRegistry>;

export function createRegistry() {
  const films = new Map<string, Contender>();
  const leads = new Map<string, boolean>();
  let claimed: string | null = null;
  let current: string | null = null;
  let busy = false;
  let again = false;

  /** The film most in view among those that want to play; a claim wins while its film is on screen and wants to. */
  const pick = (): string | null => {
    if (claimed) {
      const c = films.get(claimed);
      if (c && c.wants() && c.ratio() > 0) return claimed;
      claimed = null;
    }
    let best: string | null = null;
    let top = 0;
    for (const c of films.values()) {
      if (!c.wants()) continue;
      const r = c.ratio();
      if (r > top) {
        top = r;
        best = c.id;
      }
    }
    return best;
  };

  const update = () => {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      for (let n = 0; n < 8; n++) {
        again = false;
        current = pick();
        for (const c of films.values()) {
          // A film nobody is ahead of may lead: with no leader at all, every film is free to start once in view.
          const on = current === null || current === c.id;
          if (leads.get(c.id) !== on) {
            leads.set(c.id, on);
            c.lead(on);
          }
        }
        if (!again) break;
      }
    } finally {
      busy = false;
    }
  };

  return {
    register(c: Contender) {
      films.set(c.id, c);
      leads.set(c.id, true);
      update();
    },
    unregister(id: string) {
      films.delete(id);
      leads.delete(id);
      if (claimed === id) claimed = null;
      update();
    },
    /** Someone's in-view share changed: work out the lead again. */
    update,
    /** The visitor pressed Play on this film: it leads while it plays and is on screen. */
    claim(id: string) {
      claimed = id;
      update();
    },
    /** A film ended: it gives up any claim, and the next film may lead. */
    done(id: string) {
      if (claimed === id) claimed = null;
      update();
    },
    /** The id of the film that leads, or null when none wants to play. */
    leader() {
      return current;
    },
  };
}

/** The page's film registry. Tests make their own with createRegistry(). */
export const pageRegistry = createRegistry();

/** Elements the sticky bar keeps clear of (see use-quiet-sticky.ts). */
export function createQuietZones() {
  const zones = new Set<Element>();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    /** Keep the sticky bar clear of el while it is in view. Returns the function that stops it. */
    add(el: Element) {
      zones.add(el);
      emit();
      return () => {
        zones.delete(el);
        emit();
      };
    },
    list(): Element[] {
      return Array.from(zones);
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

export const quietZones = createQuietZones();

/**
 * How much of an element is in view, 0 to 1: its visible height over its own height or the screen's,
 * whichever is shorter, so a section taller than the phone counts as fully in view when it fills it.
 */
export function visibleShare(rect: { top: number; bottom: number }, viewport: number) {
  const h = rect.bottom - rect.top;
  if (!(h > 0) || !(viewport > 0)) return 0;
  const seen = Math.min(rect.bottom, viewport) - Math.max(rect.top, 0);
  return seen <= 0 ? 0 : Math.min(1, seen / Math.min(h, viewport));
}
