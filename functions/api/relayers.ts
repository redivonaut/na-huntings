import { parseCsv } from '../lib/csv';
import { fetchSheetCsv, json, jsonError, GIDS } from '../lib/sheets';
import { RelayersResponseSchema } from '../../src/lib/schemas';
import { logger } from '../../src/lib/logger';

interface Env {
  SHEET_CACHE?: KVNamespace;
}

function titleCase(value: string): string {
  const v = value.trim();
  return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
}

export async function onRequestGet({ env }: { env: Env }): Promise<Response> {
  const csv = await fetchSheetCsv(GIDS.relayers, env);
  if (!csv) {
    logger.warn('Relayers sheet unavailable');
    return jsonError('sheet_unavailable');
  }

  const rows = parseCsv(csv);
  const seen = new Set<string>();
  const relayers: { name: string; dc: string; world: string }[] = [];

  // The published relayer sheet arranges rows into five repeating
  // [Name, DC, World] column groups separated by a blank column.
  const GROUP_STARTS = [1, 5, 9, 13, 17];

  for (let i = 2; i < rows.length; i++) {
    const row = rows[i];
    for (const start of GROUP_STARTS) {
      const name = (row[start] || '').trim();
      const dcRaw = (row[start + 1] || '').trim();
      const worldRaw = (row[start + 2] || '').trim();
      if (!name || !dcRaw || !worldRaw) continue;

      const dc = titleCase(dcRaw);
      const world = titleCase(worldRaw);
      const key = `${name.toLowerCase()}|${world.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      relayers.push({ name, dc, world });
    }
  }

  if (!relayers.length) {
    logger.warn('Relayers parse failed - no relayers found');
    return jsonError('parse_failed');
  }

  const payload = {
    total: relayers.length,
    relayers,
    updatedAt: new Date().toISOString(),
  };

  // Validate against schema before returning
  const result = RelayersResponseSchema.safeParse(payload);
  if (!result.success) {
    logger.error('Relayers validation failed', { error: result.error.format() });
    return jsonError('validation_failed', 500);
  }

  logger.info('Relayers fetched successfully', { count: relayers.length });
  return json(result.data);
}
