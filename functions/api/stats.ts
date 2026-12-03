import { parseCsv, num } from '../lib/csv';
import { fetchSheetCsv, json, jsonError, GIDS } from '../lib/sheets';
import { StatsSchema } from '../../src/lib/schemas';
import { logger } from '../../src/lib/logger';

interface Env {
  SHEET_CACHE?: KVNamespace;
}

const DC_NAMES = new Set(['aether', 'crystal', 'dynamis', 'primal']);

function isDc(value: string): boolean {
  return DC_NAMES.has(value.trim().toLowerCase());
}

export async function onRequestGet({ env }: { env: Env }): Promise<Response> {
  const csv = await fetchSheetCsv(GIDS.statistics, env);
  if (!csv) {
    logger.warn('Stats sheet unavailable');
    return jsonError('sheet_unavailable');
  }

  const rows = parseCsv(csv);
  let totalRelayers = 0;
  let coveredWorlds = 0;
  let activeDataCenters = 0;
  const byDc: { dc: string; relayers: number; percent: number }[] = [];
  const worlds: {
    dc: string;
    world: string;
    relayers: number;
    percentDc: number;
    percentTotal: number;
  }[] = [];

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
    logger.warn('Stats parse failed', {
      totalRelayers,
      byDcCount: byDc.length,
      worldsCount: worlds.length,
    });
    return jsonError('parse_failed');
  }

  byDc.sort((a, b) => b.relayers - a.relayers);

  const payload = {
    totalRelayers,
    coveredWorlds,
    activeDataCenters,
    byDc,
    worlds,
    updatedAt: new Date().toISOString(),
  };

  // Validate against schema before returning
  const result = StatsSchema.safeParse(payload);
  if (!result.success) {
    logger.error('Stats validation failed', { error: result.error.format() });
    return jsonError('validation_failed', 500);
  }

  logger.info('Stats fetched successfully', {
    totalRelayers,
    byDcCount: byDc.length,
    worldsCount: worlds.length,
  });
  return json(result.data);
}
