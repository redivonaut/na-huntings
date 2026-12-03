import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet, onRequestPatch } from '../functions/api/moderation';

const ADMIN_TOKEN = 'secret-token';

function authenticated(token = ADMIN_TOKEN): Request {
  return new Request('http://localhost/api/moderation/pending', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

function patch(id: string, body: unknown, token = ADMIN_TOKEN): Request {
  return new Request(`http://localhost/api/comments/${id}/moderate`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
}

function kvStore(): { COMMENTS: KVNamespace } {
  const store = new Map<string, string>();
  return {
    COMMENTS: {
      put: vi.fn(async (_k: string, v: string) => store.set(_k, v)),
      get: vi.fn(async (k: string) => store.get(k) ?? null),
    } as any,
  };
}

describe('/api/moderation/pending', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns 403 without a token', async () => {
    const res = await onRequestGet({
      request: new Request('http://localhost/api/moderation/pending'),
      env: {},
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ok: false });
  });

  it('returns 403 when the provided token does not match ADMIN_TOKEN', async () => {
    const res = await onRequestGet({
      request: authenticated('wrong-token'),
      env: { ADMIN_TOKEN },
    });
    expect(res.status).toBe(403);
  });

  it('returns 503 when COMMENTS not configured', async () => {
    const res = await onRequestGet({ request: authenticated(), env: { ADMIN_TOKEN } });
    expect(res.status).toBe(503);
  });

  it('returns pending comments sorted by createdAt including moderatedBy', async () => {
    const store = new Map<string, string>();
    const put = vi.fn(async (_k: string, v: string) => store.set(_k, v));
    const get = vi.fn(async (k: string) => store.get(k) ?? null);

    // Seed two pending comments, second created earlier.
    const older = {
      id: 'older',
      createdAt: '2026-01-01T00:00:00.000Z',
      photoId: 'p',
      author: 'A',
      text: 'old',
      status: 'pending',
    };
    const newer = {
      id: 'newer',
      createdAt: '2026-01-02T00:00:00.000Z',
      photoId: 'p',
      author: 'B',
      text: 'new',
      status: 'pending',
    };
    await put('comment:older', JSON.stringify(older));
    await put('comment:newer', JSON.stringify(newer));
    await put('pending', JSON.stringify(['newer', 'older']));
    await put('photo:p', JSON.stringify(['older', 'newer']));

    const res = await onRequestGet({
      request: authenticated(),
      env: { COMMENTS: { put, get } as any, ADMIN_TOKEN },
    });
    expect(res.status).toBe(200);
    const pending = (await res.json()) as {
      ok: boolean;
      pending: Array<{ id: string; moderatedBy?: unknown }>;
    };
    expect(pending.pending.map(c => c.id)).toEqual(['older', 'newer']);
    expect(pending.pending[0].moderatedBy).toBeUndefined();
  });
});

describe('/api/comments/:id/moderate', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns 403 without a token', async () => {
    const res = await onRequestPatch({
      request: patch('c1', { action: 'approve', moderatedBy: 'mod' }),
      env: {},
      params: { id: 'c1' },
    });
    expect(res.status).toBe(403);
  });

  it('returns 503 when COMMENTS not configured', async () => {
    const res = await onRequestPatch({
      request: patch('c1', { action: 'approve', moderatedBy: 'mod' }),
      env: { ADMIN_TOKEN },
      params: { id: 'c1' },
    });
    expect(res.status).toBe(503);
  });

  it('returns 404 for missing comment', async () => {
    const store = new Map<string, string>();
    const res = await onRequestPatch({
      request: patch('c1', { action: 'approve', moderatedBy: 'mod' }),
      env: { COMMENTS: { get: vi.fn(async () => null) } as any, ADMIN_TOKEN },
      params: { id: 'c1' },
    });
    expect(res.status).toBe(404);
  });

  it('approves a comment, sets moderated fields, removes from pending', async () => {
    const store = new Map<string, string>();
    const put = vi.fn(async (_k: string, v: string) => store.set(_k, v));
    const get = vi.fn(async (k: string) => {
      if (k === 'pending') return JSON.stringify(['c1']);
      return store.get(k) ?? null;
    });
    const comment = {
      id: 'c1',
      createdAt: '2026-01-01T00:00:00.000Z',
      photoId: 'p',
      author: 'A',
      text: 'hi there',
      status: 'pending',
    };
    await put(`comment:${comment.id}`, JSON.stringify(comment));

    const res = await onRequestPatch({
      request: patch('c1', { action: 'approve', moderatedBy: 'mod' }),
      env: { COMMENTS: { put, get } as any, ADMIN_TOKEN },
      params: { id: 'c1' },
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      id: string;
      status: string;
      moderatedAt: string;
    };
    expect(json).toMatchObject({ ok: true, id: 'c1', status: 'approved' });
    expect(typeof json.moderatedAt).toBe('string');
    const saved = JSON.parse(store.get(`comment:c1`)!) as {
      status: string;
      moderatedBy: string;
      moderatedAt: string;
    };
    expect(saved.status).toBe('approved');
    expect(saved.moderatedBy).toBe('mod');
    expect(saved.moderatedAt).toBeDefined();
    // The comment should no longer be in the pending index.
    const pendingAfter = JSON.parse(store.get('pending') ?? '[]');
    expect(pendingAfter).not.toContain('c1');
  });

  it('rejects invalid action', async () => {
    const store = new Map<string, string>();
    const put = vi.fn(async (_k: string, v: string) => store.set(_k, v));
    const get = vi.fn(async (k: string) => store.get(k) ?? null);
    const comment = {
      id: 'c1',
      createdAt: '2026-01-01T00:00:00.000Z',
      photoId: 'p',
      author: 'A',
      text: 'hi there',
      status: 'pending',
    };
    await put(`comment:${comment.id}`, JSON.stringify(comment));

    const res = await onRequestPatch({
      request: patch('c1', { action: 'delete', moderatedBy: 'mod' }),
      env: { COMMENTS: { put, get } as any, ADMIN_TOKEN },
      params: { id: 'c1' },
    });
    expect(res.status).toBe(400);
  });

  it('rejects missing moderatedBy', async () => {
    const store = new Map<string, string>();
    const put = vi.fn(async (_k: string, v: string) => store.set(_k, v));
    const get = vi.fn(async (k: string) => store.get(k) ?? null);
    const comment = {
      id: 'c1',
      createdAt: '2026-01-01T00:00:00.000Z',
      photoId: 'p',
      author: 'A',
      text: 'hi there',
      status: 'pending',
    };
    await put(`comment:${comment.id}`, JSON.stringify(comment));

    const res = await onRequestPatch({
      request: patch('c1', { action: 'approve', moderatedBy: '' }),
      env: { COMMENTS: { put, get } as any, ADMIN_TOKEN },
      params: { id: 'c1' },
    });
    expect(res.status).toBe(400);
  });
});
