/**
 * The visitor's own square: the area they found in the venue map (section 6), carried down to the
 * waitlist (section 8). Hand-placed, not from the canvas port. Keep this file when re-porting.
 *
 * Plans: landing-review/build/06-venue-map.md (section 4) and 08-waitlist.md. No React here, so it is
 * tested like board-life.test.ts (area.test.ts). Three parts:
 *
 *   - lookup: the areas in reach-tiles.ts, searchable by name, by postcode area (BT, CT, EH...) and by
 *     the county people say ("Kent" finds Canterbury, Medway, Tunbridge Wells and Dartford);
 *   - words: the answer line, from the data ("Kerry: 56 wedding venues. Ireland comes next.");
 *   - the store: one chosen area for the page, kept in sessionStorage (lv3-area) so a reload keeps it.
 *
 * The area stays on the page. The waitlist endpoint takes no area, and this rebuild does not change it.
 */
import { HOME, REACH, REACH_TILES, stage, type Tile } from "./reach-tiles";

/** sessionStorage key for the chosen area. */
export const AREA_KEY = "lv3-area";

/** The postcode area(s) each tile stands for: Britain's areas, and BT for all of Northern Ireland. London takes the London districts. */
const CODES: Record<string, string[]> = {
  Shetland: ["ZE"], "Orkney and Caithness": ["KW"], "Outer Hebrides": ["HS"], Inverness: ["IV"], Aberdeen: ["AB"],
  Perth: ["PH"], Dundee: ["DD"], Falkirk: ["FK"], Fife: ["KY"], Paisley: ["PA"], Glasgow: ["G"], Lanarkshire: ["ML"],
  Edinburgh: ["EH"], Kilmarnock: ["KA"], "Scottish Borders": ["TD"], Dumfries: ["DG"], Newcastle: ["NE"], Carlisle: ["CA"],
  Durham: ["DH"], Sunderland: ["SR"], Lancaster: ["LA"], Darlington: ["DL"], Teesside: ["TS"], Blackpool: ["FY"],
  Preston: ["PR"], Blackburn: ["BB"], Bradford: ["BD"], Harrogate: ["HG"], York: ["YO"], Liverpool: ["L"], Wigan: ["WN"],
  Bolton: ["BL"], Halifax: ["HX"], Leeds: ["LS"], Hull: ["HU"], Chester: ["CH"], Warrington: ["WA"], Manchester: ["M"],
  Oldham: ["OL"], Huddersfield: ["HD"], Wakefield: ["WF"], Doncaster: ["DN"], "North Wales": ["LL"], Crewe: ["CW"],
  Stockport: ["SK"], Sheffield: ["S"], Lincoln: ["LN"], Shrewsbury: ["SY"], "Stoke-on-Trent": ["ST"], Derby: ["DE"],
  Nottingham: ["NG"], "Mid Wales": ["LD"], Telford: ["TF"], Wolverhampton: ["WV"], Walsall: ["WS"], Leicester: ["LE"],
  Peterborough: ["PE"], Norwich: ["NR"], Dudley: ["DY"], Birmingham: ["B"], Coventry: ["CV"], Northampton: ["NN"],
  Cambridge: ["CB"], Ipswich: ["IP"], Hereford: ["HR"], Worcester: ["WR"], "Milton Keynes": ["MK"], Stevenage: ["SG"],
  Colchester: ["CO"], Swansea: ["SA"], Newport: ["NP"], Gloucester: ["GL"], Oxford: ["OX"], Luton: ["LU"],
  "St Albans": ["AL"], Chelmsford: ["CM"], Cardiff: ["CF"], Bristol: ["BS"], Swindon: ["SN"], "Hemel Hempstead": ["HP"],
  Watford: ["WD"], Enfield: ["EN"], Southend: ["SS"], Bath: ["BA"], Reading: ["RG"], Slough: ["SL"],
  London: ["E", "EC", "N", "NW", "SE", "SW", "W", "WC", "BR", "CR", "HA", "IG", "RM", "SM", "TW", "UB"],
  Dartford: ["DA"], Medway: ["ME"], Taunton: ["TA"], Salisbury: ["SP"], Guildford: ["GU"], Kingston: ["KT"], Redhill: ["RH"],
  "Tunbridge Wells": ["TN"], Canterbury: ["CT"], Exeter: ["EX"], Dorchester: ["DT"], Southampton: ["SO"], Portsmouth: ["PO"],
  Brighton: ["BN"], Plymouth: ["PL"], Torquay: ["TQ"], Bournemouth: ["BH"], Cornwall: ["TR"],
};

/** The county (or region) people would type, for the British areas named after a town. */
const COUNTIES: Record<string, string[]> = {
  Kent: ["Canterbury", "Medway", "Tunbridge Wells", "Dartford"],
  Surrey: ["Guildford", "Kingston", "Redhill"],
  Sussex: ["Brighton", "Redhill"],
  Devon: ["Exeter", "Plymouth", "Torquay"],
  Dorset: ["Dorchester", "Bournemouth"],
  Somerset: ["Taunton", "Bath"],
  Hampshire: ["Southampton", "Portsmouth"],
  Wiltshire: ["Salisbury", "Swindon"],
  Essex: ["Chelmsford", "Colchester", "Southend"],
  Norfolk: ["Norwich"],
  Suffolk: ["Ipswich"],
  Yorkshire: ["York", "Leeds", "Sheffield", "Bradford", "Harrogate", "Hull", "Wakefield", "Huddersfield", "Halifax", "Doncaster"],
  Lancashire: ["Lancaster", "Preston", "Blackpool", "Blackburn"],
  Cumbria: ["Carlisle"],
  Cheshire: ["Chester", "Crewe", "Warrington"],
  Gloucestershire: ["Gloucester"],
  Cotswolds: ["Gloucester"],
  Oxfordshire: ["Oxford"],
  Berkshire: ["Reading", "Slough"],
  Hertfordshire: ["St Albans", "Stevenage", "Watford", "Hemel Hempstead"],
  Cambridgeshire: ["Cambridge", "Peterborough"],
  Northumberland: ["Newcastle"],
  Shropshire: ["Shrewsbury", "Telford"],
  Herefordshire: ["Hereford"],
  Worcestershire: ["Worcester"],
  Warwickshire: ["Coventry"],
  Staffordshire: ["Stoke-on-Trent"],
  Derbyshire: ["Derby"],
  Nottinghamshire: ["Nottingham"],
  Leicestershire: ["Leicester"],
  Lincolnshire: ["Lincoln"],
  Northamptonshire: ["Northampton"],
  Buckinghamshire: ["Milton Keynes", "Hemel Hempstead"],
  Bedfordshire: ["Luton"],
  Highlands: ["Inverness"],
  "Isle of Wight": ["Portsmouth"],
  Derry: ["Londonderry"],
};

export type Group = 0 | 1 | 2;
export type Area = { name: string; v: number; group: Group; codes: string[]; counties: string[]; tile: Tile };

const countiesOf = (name: string) => Object.keys(COUNTIES).filter((c) => COUNTIES[c].includes(name));

export const AREAS: readonly Area[] = REACH_TILES.map((t) => ({
  name: t.name,
  v: t.v,
  group: stage(t),
  codes: t.nation === "NI" ? ["BT"] : CODES[t.name] ?? [],
  counties: countiesOf(t.name),
  tile: t,
}));

const BY_NAME = new Map(AREAS.map((a) => [a.name, a]));

export function areaOf(name: string | null | undefined): Area | null {
  return (name && BY_NAME.get(name)) || null;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** The most options the field shows. */
export const MAX_OPTIONS = 8;

export type Match = { area: Area; via: "name" | "code" | "county"; hint: string };

/** The hint an option shows, at its right: where it is, or why it matched. */
export function hintOf(a: Area, via: Match["via"] = "name", county?: string): string {
  if (a.group !== 2) return a.tile.nation === "NI" ? "BT" : "Ireland";
  if (via === "county" && county) return `${county} · ${a.codes[0]}`;
  if (a.name === "London") return "London";
  return a.codes[0] ?? "The United Kingdom";
}

/**
 * The areas that answer what was typed, best first, at most MAX_OPTIONS. A name that starts with it comes
 * first, then a postcode area it names ("BT", or a whole postcode such as "BT1 2AB"), then a county, then
 * a name with a word that starts with it, then a name that contains it.
 */
export function findAreas(query: string, max = MAX_OPTIONS): Match[] {
  const q = norm(query);
  if (!q) return [];
  const code = /^([a-z]{1,2})(\d|$)/.exec(q.replace(/ /g, ""))?.[1]?.toUpperCase() ?? null;
  const scored: Array<{ m: Match; s: number; i: number }> = [];
  AREAS.forEach((a, i) => {
    const n = norm(a.name);
    let best: { s: number; via: Match["via"]; county?: string } | null = null;
    const take = (s: number, via: Match["via"], county?: string) => {
      if (!best || s < best.s) best = { s, via, county };
    };
    if (n.startsWith(q)) take(0, "name");
    if (code && a.codes.includes(code)) take(q.length <= 2 || /\d/.test(q) ? 1 : 5, "code");
    for (const c of a.counties) if (norm(c).startsWith(q)) take(2, "county", c);
    if (n.split(" ").some((w) => w.startsWith(q))) take(3, "name");
    if (q.length >= 3 && n.includes(q)) take(4, "name");
    if (best) {
      const b = best as { s: number; via: Match["via"]; county?: string };
      scored.push({ m: { area: a, via: b.via, hint: hintOf(a, b.via, b.county) }, s: b.s, i });
    }
  });
  // A short code ("B", "S", "L") names one area exactly; let the names that start with the letter follow it.
  scored.sort((x, y) => x.s - y.s || x.i - y.i);
  return scored.slice(0, max).map((x) => x.m);
}

const fmt = (n: number) => n.toLocaleString("en-IE");

/** "56 wedding venues", or "1 wedding venue". */
export function venuesOf(v: number) {
  return `${fmt(v)} wedding venue${v === 1 ? "" : "s"}`;
}

/**
 * The answer under the field, from the data, in its three parts: the area, its count, and where it is in
 * the order. Limerick is in the first 24; any other county on the island of Ireland, Northern Ireland's
 * included, hears that Ireland comes next; the United Kingdom is the 11,150 after that.
 */
export function answerParts(a: Area): { name: string; count: string; where: string } {
  const where = a.group === 0 ? `You are in the first ${fmt(REACH.limerick)}.` : a.group === 1 ? "Ireland comes next." : `You are in the ${fmt(REACH.britain)} after that.`;
  return { name: a.name, count: venuesOf(a.v), where };
}

/** The answer as one line: "Kerry: 56 wedding venues. Ireland comes next." */
export function answerOf(a: Area): string {
  const p = answerParts(a);
  return `${p.name}: ${p.count}. ${p.where}`;
}

/** The map's label for a chosen square: "Kerry · 56". */
export function tagOf(a: Area): string {
  return `${a.name} · ${fmt(a.v)}`;
}

/** What the map's caption slot says for a square: "Galway · 63 venues". */
export function captionOf(a: Area): string {
  return `${a.name} · ${fmt(a.v)} venue${a.v === 1 ? "" : "s"}`;
}

/** A square's accessible name: "Galway, 63 wedding venues". */
export function labelOf(a: Area): string {
  return `${a.name}, ${venuesOf(a.v)}`;
}

export const HOME_AREA = areaOf(HOME.name) as Area;

/** The square next to `from` in a direction, for the arrow keys: the nearest one that way, keeping to the line. */
export function neighbour(from: Area, dir: "up" | "down" | "left" | "right"): Area {
  const [dx, dy] = dir === "left" ? [-1, 0] : dir === "right" ? [1, 0] : dir === "up" ? [0, -1] : [0, 1];
  let best: Area | null = null;
  let bestScore = Infinity;
  for (const a of AREAS) {
    const ax = a.tile.x - from.tile.x;
    const ay = a.tile.y - from.tile.y;
    const along = ax * dx + ay * dy;
    if (along <= 0) continue;
    const across = Math.abs(ax * dy - ay * dx);
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best ?? from;
}

// ---------- the store ----------

type Listener = (name: string | null) => void;
let current: string | null | undefined;
const listeners = new Set<Listener>();

function read(): string | null {
  try {
    return areaOf(sessionStorage.getItem(AREA_KEY))?.name ?? null;
  } catch {
    return null;
  }
}

/** The chosen area's name, or null. */
export function getArea(): string | null {
  if (current === undefined) current = typeof window === "undefined" ? null : read();
  return current;
}

/** Choose an area (or clear it with null). Every listener hears it, and sessionStorage keeps it. */
export function setArea(name: string | null) {
  const next = areaOf(name)?.name ?? null;
  current = next;
  try {
    if (next) sessionStorage.setItem(AREA_KEY, next);
    else sessionStorage.removeItem(AREA_KEY);
  } catch {}
  for (const l of listeners) l(next);
}

export function subscribeArea(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
