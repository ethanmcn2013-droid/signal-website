/**
 * The wedding tools tour on the home page: where the product serves it from.
 *
 * NEXT_PUBLIC_WEDDING_TOUR_ORIGIN is the app's origin (http://localhost:3218 in development). While it
 * is unset the feature is off: the home page renders no tour section, and the security headers allow
 * no extra frame source. next.config.ts and the section both read this one value.
 */

/** A clean origin, or null. https only, but for a local address in development. */
export function tourOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const u = new URL(value.trim());
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]";
    if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) return null;
    return u.origin;
  } catch {
    return null;
  }
}

export const WEDDING_TOUR_ORIGIN = tourOrigin(process.env.NEXT_PUBLIC_WEDDING_TOUR_ORIGIN);
