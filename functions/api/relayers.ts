import { parseCsv } from '../lib/csv';
import { fetchSheetCsv, json, GIDS } from '../lib/sheets';

interface Relayer {
  name: string;
  dc: string;
  world: string;
}

// The published relayer sheet arranges rows into five repeating
// [Name, DC, World] column groups separated by a blank column.
const GROUP_STARTS = [1, 5, 9, 13, 17];

function titleCase(value: string): string {
  const v = value.trim();
  return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
}

function alias(index: number): string {
  // Stable, anonymized label: Relayer 001, Relayer 002, ...
  return 'Relayer ' + String(index + 1).padStart(3, '0');
}

export async function onRequestGet(): Promise<Response> {
  const csv = await fetchSheetCsv(GIDS.relayers);
  if (!csv) return json({ error: 'sheet_unavailable' }, false);

  const rows = parseCsv(csv);
  const seen = new Set<string>();
  const relayers: Relayer[] = [];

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

      relayers.push({ name: alias(relayers.length), dc, world });
    }
  }

  if (!relayers.length) return json({ error: 'parse_failed' }, false);

  return json({
    total: relayers.length,
    relayers,
    updatedAt: new Date().toISOString(),
  });
}
