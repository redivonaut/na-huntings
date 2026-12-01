import type { DcKey } from './site';

// Statistics types, static fallback figures and the shared chart-colour
// helpers. The site renders the fallback immediately and then refreshes from
// the live Google Sheet via /api/stats when JavaScript runs; keep the figures
// in sync with the sheet in case the live endpoint is unavailable.

export interface DcStat {
  dc: string;
  relayers: number;
  percent: number;
}

export interface WorldStat {
  dc: string;
  world: string;
  relayers: number;
  percentDc: number;
  percentTotal: number;
}

export interface Stats {
  totalRelayers: number;
  coveredWorlds: number;
  activeDataCenters: number;
  byDc: DcStat[];
  worlds: WorldStat[];
  updatedAt?: string;
}

export const FALLBACK_STATS: Stats = {
  totalRelayers: 202,
  coveredWorlds: 31,
  activeDataCenters: 4,
  byDc: [
    { dc: 'Dynamis', relayers: 129, percent: 63.9 },
    { dc: 'Aether', relayers: 40, percent: 19.8 },
    { dc: 'Primal', relayers: 19, percent: 9.4 },
    { dc: 'Crystal', relayers: 14, percent: 6.9 },
  ],
  worlds: [
    { dc: 'Aether', world: 'Adamantoise', relayers: 6, percentDc: 15.0, percentTotal: 3.0 },
    { dc: 'Aether', world: 'Cactuar', relayers: 1, percentDc: 2.5, percentTotal: 0.5 },
    { dc: 'Aether', world: 'Faerie', relayers: 9, percentDc: 22.5, percentTotal: 4.5 },
    { dc: 'Aether', world: 'Gilgamesh', relayers: 4, percentDc: 10.0, percentTotal: 2.0 },
    { dc: 'Aether', world: 'Jenova', relayers: 3, percentDc: 7.5, percentTotal: 1.5 },
    { dc: 'Aether', world: 'Midgardsormr', relayers: 9, percentDc: 22.5, percentTotal: 4.5 },
    { dc: 'Aether', world: 'Sargatanas', relayers: 1, percentDc: 2.5, percentTotal: 0.5 },
    { dc: 'Aether', world: 'Siren', relayers: 7, percentDc: 17.5, percentTotal: 3.5 },
    { dc: 'Crystal', world: 'Balmung', relayers: 2, percentDc: 14.3, percentTotal: 1.0 },
    { dc: 'Crystal', world: 'Brynhildr', relayers: 1, percentDc: 7.1, percentTotal: 0.5 },
    { dc: 'Crystal', world: 'Couerl', relayers: 6, percentDc: 42.9, percentTotal: 3.0 },
    { dc: 'Crystal', world: 'Diabolos', relayers: 1, percentDc: 7.1, percentTotal: 0.5 },
    { dc: 'Crystal', world: 'Goblin', relayers: 1, percentDc: 7.1, percentTotal: 0.5 },
    { dc: 'Crystal', world: 'Malboro', relayers: 0, percentDc: 0.0, percentTotal: 0.0 },
    { dc: 'Crystal', world: 'Mateus', relayers: 1, percentDc: 7.1, percentTotal: 0.5 },
    { dc: 'Crystal', world: 'Zalera', relayers: 2, percentDc: 14.3, percentTotal: 1.0 },
    { dc: 'Dynamis', world: 'Cuchuulainn', relayers: 15, percentDc: 11.6, percentTotal: 7.4 },
    { dc: 'Dynamis', world: 'Golem', relayers: 12, percentDc: 9.3, percentTotal: 5.9 },
    { dc: 'Dynamis', world: 'Halicarnassus', relayers: 18, percentDc: 14.0, percentTotal: 8.9 },
    { dc: 'Dynamis', world: 'Kraken', relayers: 17, percentDc: 13.2, percentTotal: 8.4 },
    { dc: 'Dynamis', world: 'Maduin', relayers: 18, percentDc: 14.0, percentTotal: 8.9 },
    { dc: 'Dynamis', world: 'Marilith', relayers: 11, percentDc: 8.5, percentTotal: 5.4 },
    { dc: 'Dynamis', world: 'Rafflesia', relayers: 11, percentDc: 8.5, percentTotal: 5.4 },
    { dc: 'Dynamis', world: 'Seraph', relayers: 27, percentDc: 20.9, percentTotal: 13.4 },
    { dc: 'Primal', world: 'Behemoth', relayers: 1, percentDc: 5.3, percentTotal: 0.5 },
    { dc: 'Primal', world: 'Excalibur', relayers: 1, percentDc: 5.3, percentTotal: 0.5 },
    { dc: 'Primal', world: 'Exodus', relayers: 1, percentDc: 5.3, percentTotal: 0.5 },
    { dc: 'Primal', world: 'Famfrit', relayers: 2, percentDc: 10.5, percentTotal: 1.0 },
    { dc: 'Primal', world: 'Hyperion', relayers: 4, percentDc: 21.1, percentTotal: 2.0 },
    { dc: 'Primal', world: 'Lamia', relayers: 5, percentDc: 26.3, percentTotal: 2.5 },
    { dc: 'Primal', world: 'Leviathan', relayers: 2, percentDc: 10.5, percentTotal: 1.0 },
    { dc: 'Primal', world: 'Ultros', relayers: 3, percentDc: 15.8, percentTotal: 1.5 },
  ],
};

export function dcKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

// Theme-aware chart colour per data center. The tokens resolve through the
// active theme; unknown names fall back to the accent.
const DC_CHART: Record<DcKey, string> = {
  dynamis: 'var(--chart-3)',
  aether: 'var(--chart-2)',
  crystal: 'var(--chart-1)',
  primal: 'var(--chart-4)',
};

export function dcChartColor(name: string): string {
  return DC_CHART[dcKey(name) as DcKey] || 'var(--accent)';
}

// Largest data center first. The donut, its legend and the breakdown cards all
// share this ordering so the server render and the live re-render agree.
export function sortByDc(byDc: DcStat[]): DcStat[] {
  return [...byDc].sort((a, b) => b.relayers - a.relayers);
}

// Conic-gradient stops for the donut, in the legend's order.
export function donutGradient(byDc: DcStat[]): string {
  let cumulative = 0;
  const stops = byDc.map((d) => {
    const start = cumulative;
    cumulative += d.percent;
    return `${dcChartColor(d.dc)} ${start}% ${cumulative}%`;
  });
  return `conic-gradient(${stops.join(', ')})`;
}

const DC_ABBR: Record<DcKey, string> = {
  aether: 'AETH',
  crystal: 'CRYS',
  dynamis: 'DYNA',
  primal: 'PRIM',
};

export function dcAbbr(name: string): string {
  return DC_ABBR[dcKey(name) as DcKey] || name.toUpperCase();
}
