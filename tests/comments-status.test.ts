import { describe, expect, it } from 'vitest';
import { onRequestGet } from '../functions/api/comments/status';

describe('/api/comments/status', () => {
  it('returns configured false and method null when COMMENTS missing', async () => {
    const res = await onRequestGet({ env: {} });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, configured: false, method: null });
  });

  it('returns configured true and method kv when COMMENTS present', async () => {
    const res = await onRequestGet({ env: { COMMENTS: {} as any } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, configured: true, method: 'kv' });
  });
});
