/**
 * The venues we are for, by area: the market entry deck’s own tile map data (pack/reach.json, map built
 * 23 October 2026), one tile per Irish county or British postcode area. Hand-placed, not from the canvas port.
 * Keep this file when re-porting.
 *
 * Copied as it is, with the venues book only (v: wedding venues placed in that area). The tiles place
 * 10,738 of the 12,452 venues counted; the page’s figures are the full counts in REACH. reach-tiles.test.ts
 * holds both, so neither drifts silently.
 */

export type Nation = "IE" | "NI" | "GB";
export type Tile = { name: string; x: number; y: number; nation: Nation; v: number };

/**
 * The full counts the page shows: Limerick, the island of Ireland (Limerick included), Britain, all.
 * The island is the Republic's 919 plus Northern Ireland's 383; Britain is 11,533 less those 383.
 */
export const REACH = { limerick: 24, ireland: 1302, britain: 11150, all: 12452 } as const;

export const REACH_TILES: readonly Tile[] = [
  { name: "Donegal", x: 2, y: 8, nation: "IE", v: 51 },
  { name: "Londonderry", x: 3, y: 8, nation: "NI", v: 42 },
  { name: "Antrim", x: 4, y: 8, nation: "NI", v: 84 },
  { name: "Fermanagh", x: 2, y: 9, nation: "NI", v: 34 },
  { name: "Tyrone", x: 3, y: 9, nation: "NI", v: 7 },
  { name: "Armagh", x: 4, y: 9, nation: "NI", v: 23 },
  { name: "Down", x: 5, y: 9, nation: "NI", v: 62 },
  { name: "Sligo", x: 1, y: 10, nation: "IE", v: 25 },
  { name: "Leitrim", x: 2, y: 10, nation: "IE", v: 8 },
  { name: "Cavan", x: 3, y: 10, nation: "IE", v: 24 },
  { name: "Monaghan", x: 4, y: 10, nation: "IE", v: 14 },
  { name: "Mayo", x: 0, y: 11, nation: "IE", v: 39 },
  { name: "Roscommon", x: 1, y: 11, nation: "IE", v: 10 },
  { name: "Longford", x: 2, y: 11, nation: "IE", v: 4 },
  { name: "Westmeath", x: 3, y: 11, nation: "IE", v: 25 },
  { name: "Meath", x: 4, y: 11, nation: "IE", v: 49 },
  { name: "Louth", x: 5, y: 11, nation: "IE", v: 26 },
  { name: "Galway", x: 1, y: 12, nation: "IE", v: 63 },
  { name: "Offaly", x: 2, y: 12, nation: "IE", v: 10 },
  { name: "Kildare", x: 4, y: 12, nation: "IE", v: 34 },
  { name: "Dublin", x: 5, y: 12, nation: "IE", v: 123 },
  { name: "Clare", x: 1, y: 13, nation: "IE", v: 31 },
  { name: "Tipperary", x: 2, y: 13, nation: "IE", v: 29 },
  { name: "Laois", x: 3, y: 13, nation: "IE", v: 15 },
  { name: "Carlow", x: 4, y: 13, nation: "IE", v: 18 },
  { name: "Wicklow", x: 5, y: 13, nation: "IE", v: 29 },
  { name: "Limerick", x: 1, y: 14, nation: "IE", v: 24 },
  { name: "Kilkenny", x: 3, y: 14, nation: "IE", v: 18 },
  { name: "Wexford", x: 4, y: 14, nation: "IE", v: 30 },
  { name: "Kerry", x: 0, y: 15, nation: "IE", v: 56 },
  { name: "Cork", x: 1, y: 15, nation: "IE", v: 86 },
  { name: "Waterford", x: 3, y: 15, nation: "IE", v: 28 },
  { name: "Shetland", x: 13, y: 0, nation: "GB", v: 0 },
  { name: "Orkney and Caithness", x: 11, y: 1, nation: "GB", v: 0 },
  { name: "Outer Hebrides", x: 8, y: 2, nation: "GB", v: 0 },
  { name: "Inverness", x: 10, y: 2, nation: "GB", v: 34 },
  { name: "Aberdeen", x: 12, y: 3, nation: "GB", v: 27 },
  { name: "Perth", x: 10, y: 4, nation: "GB", v: 23 },
  { name: "Dundee", x: 11, y: 4, nation: "GB", v: 23 },
  { name: "Falkirk", x: 10, y: 5, nation: "GB", v: 22 },
  { name: "Fife", x: 11, y: 5, nation: "GB", v: 30 },
  { name: "Paisley", x: 8, y: 6, nation: "GB", v: 35 },
  { name: "Glasgow", x: 9, y: 6, nation: "GB", v: 42 },
  { name: "Lanarkshire", x: 10, y: 6, nation: "GB", v: 18 },
  { name: "Edinburgh", x: 11, y: 6, nation: "GB", v: 51 },
  { name: "Kilmarnock", x: 9, y: 7, nation: "GB", v: 26 },
  { name: "Scottish Borders", x: 11, y: 7, nation: "GB", v: 36 },
  { name: "Dumfries", x: 9, y: 8, nation: "GB", v: 24 },
  { name: "Newcastle", x: 12, y: 8, nation: "GB", v: 170 },
  { name: "Carlisle", x: 10, y: 9, nation: "GB", v: 88 },
  { name: "Durham", x: 12, y: 9, nation: "GB", v: 41 },
  { name: "Sunderland", x: 13, y: 9, nation: "GB", v: 21 },
  { name: "Lancaster", x: 10, y: 10, nation: "GB", v: 114 },
  { name: "Darlington", x: 12, y: 10, nation: "GB", v: 88 },
  { name: "Teesside", x: 13, y: 10, nation: "GB", v: 73 },
  { name: "Blackpool", x: 9, y: 11, nation: "GB", v: 44 },
  { name: "Preston", x: 10, y: 11, nation: "GB", v: 62 },
  { name: "Blackburn", x: 11, y: 11, nation: "GB", v: 62 },
  { name: "Bradford", x: 12, y: 11, nation: "GB", v: 73 },
  { name: "Harrogate", x: 13, y: 11, nation: "GB", v: 40 },
  { name: "York", x: 14, y: 11, nation: "GB", v: 162 },
  { name: "Liverpool", x: 9, y: 12, nation: "GB", v: 89 },
  { name: "Wigan", x: 10, y: 12, nation: "GB", v: 32 },
  { name: "Bolton", x: 11, y: 12, nation: "GB", v: 29 },
  { name: "Halifax", x: 12, y: 12, nation: "GB", v: 18 },
  { name: "Leeds", x: 13, y: 12, nation: "GB", v: 84 },
  { name: "Hull", x: 15, y: 12, nation: "GB", v: 60 },
  { name: "Chester", x: 9, y: 13, nation: "GB", v: 127 },
  { name: "Warrington", x: 10, y: 13, nation: "GB", v: 81 },
  { name: "Manchester", x: 11, y: 13, nation: "GB", v: 150 },
  { name: "Oldham", x: 12, y: 13, nation: "GB", v: 44 },
  { name: "Huddersfield", x: 13, y: 13, nation: "GB", v: 30 },
  { name: "Wakefield", x: 14, y: 13, nation: "GB", v: 37 },
  { name: "Doncaster", x: 15, y: 13, nation: "GB", v: 94 },
  { name: "North Wales", x: 8, y: 14, nation: "GB", v: 197 },
  { name: "Crewe", x: 10, y: 14, nation: "GB", v: 87 },
  { name: "Stockport", x: 11, y: 14, nation: "GB", v: 87 },
  { name: "Sheffield", x: 13, y: 14, nation: "GB", v: 125 },
  { name: "Lincoln", x: 15, y: 14, nation: "GB", v: 54 },
  { name: "Shrewsbury", x: 9, y: 15, nation: "GB", v: 107 },
  { name: "Stoke-on-Trent", x: 10, y: 15, nation: "GB", v: 75 },
  { name: "Derby", x: 12, y: 15, nation: "GB", v: 133 },
  { name: "Nottingham", x: 13, y: 15, nation: "GB", v: 131 },
  { name: "Mid Wales", x: 8, y: 16, nation: "GB", v: 39 },
  { name: "Telford", x: 9, y: 16, nation: "GB", v: 32 },
  { name: "Wolverhampton", x: 10, y: 16, nation: "GB", v: 32 },
  { name: "Walsall", x: 11, y: 16, nation: "GB", v: 27 },
  { name: "Leicester", x: 13, y: 16, nation: "GB", v: 102 },
  { name: "Peterborough", x: 14, y: 16, nation: "GB", v: 168 },
  { name: "Norwich", x: 16, y: 16, nation: "GB", v: 215 },
  { name: "Dudley", x: 10, y: 17, nation: "GB", v: 35 },
  { name: "Birmingham", x: 11, y: 17, nation: "GB", v: 128 },
  { name: "Coventry", x: 12, y: 17, nation: "GB", v: 100 },
  { name: "Northampton", x: 13, y: 17, nation: "GB", v: 87 },
  { name: "Cambridge", x: 15, y: 17, nation: "GB", v: 81 },
  { name: "Ipswich", x: 16, y: 17, nation: "GB", v: 160 },
  { name: "Hereford", x: 9, y: 18, nation: "GB", v: 69 },
  { name: "Worcester", x: 10, y: 18, nation: "GB", v: 56 },
  { name: "Milton Keynes", x: 13, y: 18, nation: "GB", v: 76 },
  { name: "Stevenage", x: 14, y: 18, nation: "GB", v: 84 },
  { name: "Colchester", x: 16, y: 18, nation: "GB", v: 61 },
  { name: "Swansea", x: 7, y: 19, nation: "GB", v: 186 },
  { name: "Newport", x: 9, y: 19, nation: "GB", v: 98 },
  { name: "Gloucester", x: 10, y: 19, nation: "GB", v: 146 },
  { name: "Oxford", x: 12, y: 19, nation: "GB", v: 126 },
  { name: "Luton", x: 13, y: 19, nation: "GB", v: 33 },
  { name: "St Albans", x: 14, y: 19, nation: "GB", v: 35 },
  { name: "Chelmsford", x: 15, y: 19, nation: "GB", v: 98 },
  { name: "Cardiff", x: 8, y: 20, nation: "GB", v: 167 },
  { name: "Bristol", x: 9, y: 20, nation: "GB", v: 157 },
  { name: "Swindon", x: 11, y: 20, nation: "GB", v: 66 },
  { name: "Hemel Hempstead", x: 12, y: 20, nation: "GB", v: 47 },
  { name: "Watford", x: 13, y: 20, nation: "GB", v: 33 },
  { name: "Enfield", x: 14, y: 20, nation: "GB", v: 20 },
  { name: "Southend", x: 16, y: 20, nation: "GB", v: 34 },
  { name: "Bath", x: 10, y: 21, nation: "GB", v: 114 },
  { name: "Reading", x: 12, y: 21, nation: "GB", v: 152 },
  { name: "Slough", x: 13, y: 21, nation: "GB", v: 102 },
  { name: "London", x: 14, y: 21, nation: "GB", v: 931 },
  { name: "Dartford", x: 15, y: 21, nation: "GB", v: 28 },
  { name: "Medway", x: 16, y: 21, nation: "GB", v: 90 },
  { name: "Taunton", x: 9, y: 22, nation: "GB", v: 64 },
  { name: "Salisbury", x: 11, y: 22, nation: "GB", v: 58 },
  { name: "Guildford", x: 12, y: 22, nation: "GB", v: 115 },
  { name: "Kingston", x: 13, y: 22, nation: "GB", v: 59 },
  { name: "Redhill", x: 14, y: 22, nation: "GB", v: 99 },
  { name: "Tunbridge Wells", x: 15, y: 22, nation: "GB", v: 188 },
  { name: "Canterbury", x: 16, y: 22, nation: "GB", v: 110 },
  { name: "Exeter", x: 8, y: 23, nation: "GB", v: 306 },
  { name: "Dorchester", x: 10, y: 23, nation: "GB", v: 97 },
  { name: "Southampton", x: 11, y: 23, nation: "GB", v: 124 },
  { name: "Portsmouth", x: 12, y: 23, nation: "GB", v: 137 },
  { name: "Brighton", x: 14, y: 23, nation: "GB", v: 161 },
  { name: "Plymouth", x: 7, y: 24, nation: "GB", v: 190 },
  { name: "Torquay", x: 8, y: 24, nation: "GB", v: 119 },
  { name: "Bournemouth", x: 10, y: 24, nation: "GB", v: 146 },
  { name: "Cornwall", x: 6, y: 25, nation: "GB", v: 129 },
];

/** The shading ramp: five steps by rank among the areas that hold any venue (the deck’s RAMP). */
export const RAMP = [0, 0.12, 0.26, 0.44, 0.66, 1] as const;

export const HOME = REACH_TILES.find((t) => t.name === "Limerick") as Tile;

const placed = REACH_TILES.map((t) => t.v)
  .filter((v) => v > 0)
  .sort((a, b) => a - b);
const CUTS = [0.2, 0.4, 0.6, 0.8].map((q) => (placed.length ? placed[Math.min(placed.length - 1, Math.floor(q * placed.length))] : 0));

/** 0 for an area with no venue, else 1 to 5, darker (or, on ink, lighter) where there are more. */
export function shade(v: number): number {
  if (!v) return 0;
  let s = 1;
  for (const c of CUTS) if (v > c) s++;
  return s;
}

/** 0 Limerick, 1 the rest of the island of Ireland, 2 Britain. */
export function stage(t: Tile): 0 | 1 | 2 {
  return t === HOME ? 0 : t.nation === "GB" ? 2 : 1;
}

const dist = (t: Tile) => Math.hypot(t.x - HOME.x, t.y - HOME.y);
const RANKED = REACH_TILES.slice().sort((a, b) => stage(a) - stage(b) || dist(a) - dist(b));

/** The ripple order: Limerick, then the island of Ireland by distance from it, then Britain by distance. */
export function order(t: Tile): number {
  return RANKED.indexOf(t);
}

/** The grid the tiles sit on, in tiles. */
export const GRID = {
  cols: Math.max(...REACH_TILES.map((t) => t.x)) - Math.min(...REACH_TILES.map((t) => t.x)) + 1,
  rows: Math.max(...REACH_TILES.map((t) => t.y)) - Math.min(...REACH_TILES.map((t) => t.y)) + 1,
  x0: Math.min(...REACH_TILES.map((t) => t.x)),
  y0: Math.min(...REACH_TILES.map((t) => t.y)),
};
