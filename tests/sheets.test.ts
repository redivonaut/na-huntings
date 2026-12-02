import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchSheetCsv } from '../functions/lib/sheets';

describe('fetchSheetCsv caching', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns valid sheet data even when cache.put rejects', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('a,b\n1,2\n', { status: 200 })));
    vi.stubGlobal('caches', {
      default: {
        match: vi.fn(async () => null),
        put: vi.fn(async () => { throw new Error('cache unavailable'); }),
      },
    });

    await expect(fetchSheetCsv('0')).resolves.toBe('a,b\n1,2\n');
  });
});
