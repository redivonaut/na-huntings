import { parseCsv, num } from '../lib/csv';
import { fetchSheetCsv, json, GIDS } from '../lib/sheets';

interface DcStat {
  dc: string;
  relayers: number;
  percent: number;
}
interface WorldStat {
  dc: string;
  world: string;
  relayers: number;
  percentDc: number;
  percentTotal: number;
}

const DC_NAMES = new Set(['aether', 'crystal', 'dynamis', 'primal']);

function isDc(value: string): boolean {
  return DC_NAMES.has(value.trim().toLowerCase());
}

export async function onRequestGet(): Promise<Response> {
  const csv = await fetchSheetCsv(GIDS.statistics);
  if (!csv) return json({ error: 'sheet_unavailable' }, false);

  const rows = parseCsv(csv);
  let totalRelayers = 0;
  let coveredWorlds = 0;
  let activeDataCenters = 0;
  const byDc: DcStat[] = [];
  const worlds: WorldStat[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const c1 = (r[1] || '').trim();

    if (c1 === 'Total Relayers') {
      const next = rows[i + 1] || [];
      totalRelayers = num(next[1]);
      coveredWorlds = num(next[3]);
      activeDataCenters = num(next[5]);
      continue;
    }

    // Data-center summary rows: DC in col 1, count in col 2, percent in col 3,
    // and col 4 empty (the per-world table uses col 4 for % of DC).
    if (isDc(c1) && !(r[4] || '').trim() && num(r[2]) > 0) {
      byDc.push({
        dc: c1.charAt(0).toUpperCase() + c1.slice(1).toLowerCase(),
        relayers: num(r[2]),
        percent: num(r[3]),
      });
      continue;
    }

    // Per-world rows: DC in col 1, world name in col 2, counts in col 3-5.
    if (isDc(c1) && (r[2] || '').trim() && (r[4] || '').includes('%')) {
      worlds.push({
        dc: c1.charAt(0).toUpperCase() + c1.slice(1).toLowerCase(),
        world: r[2].trim(),
        relayers: num(r[3]),
        percentDc: num(r[4]),
        percentTotal: num(r[5]),
      });
    }
  }

  if (!totalRelayers || !byDc.length || !worlds.length) {
    return json({ error: 'parse_failed' }, false);
  }

  byDc.sort((a, b) => b.relayers - a.relayers);

  return json({
    totalRelayers,
    coveredWorlds,
    activeDataCenters,
    byDc,
    worlds,
    updatedAt: new Date().toISOString(),
  });
}
