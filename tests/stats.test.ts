import { beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet } from '../functions/api/stats';
import { fetchSheetCsv } from '../functions/lib/sheets';
import { FALLBACK_STATS, donutGradient } from '../src/data/stats';

vi.mock('../functions/lib/sheets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../functions/lib/sheets')>();
  return { ...actual, fetchSheetCsv: vi.fn() };
});

const statsCsv = `,Total Relayers
,2,,1,,4
,aether,1,100,
,aether,Faerie,1,100%,100%,`;

describe('/api/stats', () => {
  beforeEach(() => vi.mocked(fetchSheetCsv).mockReset());

  it('parses totals, data-center summaries, and per-world rows', async () => {
    vi.mocked(fetchSheetCsv).mockResolvedValue(statsCsv);
    const res = await onRequestGet({ env: {} });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    expect(res.headers.get('Cache-Control')).toContain('max-age=300');
    expect(await res.json()).toMatchObject({
      totalRelayers: 2,
      coveredWorlds: 1,
      activeDataCenters: 4,
      byDc: [{ dc: 'Aether', relayers: 1, percent: 100 }],
      worlds: [{ dc: 'Aether', world: 'Faerie', relayers: 1, percentDc: 100, percentTotal: 100 }],
    });
  });

  it('returns non-2xx when the sheet is unavailable or cannot be parsed', async () => {
    vi.mocked(fetchSheetCsv).mockResolvedValue(null);
    expect((await onRequestGet({ env: {} })).status).toBe(502);

    vi.mocked(fetchSheetCsv).mockResolvedValue('nothing useful');
    expect((await onRequestGet({ env: {} })).status).toBe(502);
  });
});

describe('statistics helpers', () => {
  it('keeps fallback data valid and builds conic gradients', () => {
    expect(FALLBACK_STATS.worlds.length).toBeGreaterThan(0);
    expect(donutGradient(FALLBACK_STATS.byDc)).toContain('conic-gradient(');
  });
});