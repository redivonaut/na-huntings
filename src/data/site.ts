// Central content and configuration for the NA Hunts Relay Network site.
// Facts are sourced from the published Google Sheet (see README).

export const SHEET_ID =
  '2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w';

export const SHEET_GIDS = {
  about: '488891806',
  guidelines: '897422991',
  relayers: '0',
  statistics: '2028220328',
} as const;

export function sheetCsvUrl(gid: string): string {
  return `https://docs.google.com/spreadsheets/d/e/${SHEET_ID}/pub?gid=${gid}&single=true&output=csv`;
}

export function sheetHtmlUrl(gid: string): string {
  return `https://docs.google.com/spreadsheets/d/e/${SHEET_ID}/pubhtml#gid=${gid}`;
}

export const DIRECTORY_URL = sheetHtmlUrl(SHEET_GIDS.relayers);

export interface NavLink {
  href: string;
  label: string;
}

export const NAV: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/guidelines', label: 'Guidelines' },
  { href: '/relayers', label: 'Relayers' },
  { href: '/join', label: 'Join' },
];

export type DcKey = 'aether' | 'crystal' | 'dynamis' | 'primal';

export interface World {
  abbr: string;
  name: string;
  dc: DcKey;
}

// All 32 NA worlds, grouped by data center. Each world shows either its
// abbreviation or its full name in the relay-format tag strip.
export const WORLDS: World[] = [
  { abbr: 'ADAM', name: 'Adamantoise', dc: 'aether' },
  { abbr: 'CACT', name: 'Cactuar', dc: 'aether' },
  { abbr: 'FAER', name: 'Faerie', dc: 'aether' },
  { abbr: 'GILG', name: 'Gilgamesh', dc: 'aether' },
  { abbr: 'JENO', name: 'Jenova', dc: 'aether' },
  { abbr: 'MIDG', name: 'Midgardsormr', dc: 'aether' },
  { abbr: 'SARG', name: 'Sargatanas', dc: 'aether' },
  { abbr: 'SIRN', name: 'Siren', dc: 'aether' },
  { abbr: 'BALM', name: 'Balmung', dc: 'crystal' },
  { abbr: 'BRYN', name: 'Brynhildr', dc: 'crystal' },
  { abbr: 'COUE', name: 'Couerl', dc: 'crystal' },
  { abbr: 'DIAB', name: 'Diabolos', dc: 'crystal' },
  { abbr: 'GOBL', name: 'Goblin', dc: 'crystal' },
  { abbr: 'MALB', name: 'Malboro', dc: 'crystal' },
  { abbr: 'MATE', name: 'Mateus', dc: 'crystal' },
  { abbr: 'ZALE', name: 'Zalera', dc: 'crystal' },
  { abbr: 'CUCH', name: 'Cuchuulainn', dc: 'dynamis' },
  { abbr: 'GOLE', name: 'Golem', dc: 'dynamis' },
  { abbr: 'HALI', name: 'Halicarnassus', dc: 'dynamis' },
  { abbr: 'KRAK', name: 'Kraken', dc: 'dynamis' },
  { abbr: 'MADU', name: 'Maduin', dc: 'dynamis' },
  { abbr: 'MARI', name: 'Marilith', dc: 'dynamis' },
  { abbr: 'RAFF', name: 'Rafflesia', dc: 'dynamis' },
  { abbr: 'SERAPH', name: 'Seraph', dc: 'dynamis' },
  { abbr: 'BEHE', name: 'Behemoth', dc: 'primal' },
  { abbr: 'EXCA', name: 'Excalibur', dc: 'primal' },
  { abbr: 'EXOD', name: 'Exodus', dc: 'primal' },
  { abbr: 'FAMF', name: 'Famfrit', dc: 'primal' },
  { abbr: 'HYPE', name: 'Hyperion', dc: 'primal' },
  { abbr: 'LAMIA', name: 'Lamia', dc: 'primal' },
  { abbr: 'LEVI', name: 'Leviathan', dc: 'primal' },
  { abbr: 'ULTR', name: 'Ultros', dc: 'primal' },
];

export const DC_NAMES: Record<DcKey, string> = {
  aether: 'Aether',
  crystal: 'Crystal',
  dynamis: 'Dynamis',
  primal: 'Primal',
};

export const DC_ABBR: Record<DcKey, string> = {
  aether: 'AETH',
  crystal: 'CRYS',
  dynamis: 'DYNA',
  primal: 'PRIM',
};
