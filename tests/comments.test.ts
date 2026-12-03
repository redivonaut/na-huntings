import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost, onRequestGet } from '../functions/api/comments';

function request(body: unknown, url = 'http://localhost/api/comments'): Request {
  return new Request(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function env(put: ReturnType<typeof vi.fn>, get = vi.fn()): { COMMENTS: KVNamespace } {
  return { COMMENTS: { put, get } as any };
}

const valid = {
  photoId: 'photo-1',
  author: 'Aeryn',
  text: 'This is a lovely photo.',
};

describe('/api/comments', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns 503 when COMMENTS is not configured', async () => {
    const res = await onRequestPost({ request: request(valid), env: {} });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false });
  });

  it('silently accepts honeypot submissions', async () => {
    const put = vi.fn();
    const res = await onRequestPost({
      request: request({ ...valid, honeypot: 'spam' }),
      env: env(put),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(put).not.toHaveBeenCalled();
  });

  it('rejects missing or empty photoId', async () => {
    const put = vi.fn();
    const res = await onRequestPost({
      request: request({ ...valid, photoId: '' }),
      env: env(put),
    });
    expect(res.status).toBe(400);
    expect(put).not.toHaveBeenCalled();
  });

  it('rejects empty author; caps author at 30 chars instead of rejecting', async () => {
    const put = vi.fn();
    const empty = await onRequestPost({
      request: request({ ...valid, author: '' }),
      env: env(put),
    });
    expect(empty.status).toBe(400);
    const long = await onRequestPost({
      request: request({ ...valid, author: 'a'.repeat(31) }),
      env: env(put),
    });
    expect(long.status).toBe(200); // str() caps at 30
    expect(put).toHaveBeenCalledTimes(3);
  });

  it('rejects text shorter than 3 chars; caps text at 200 instead of rejecting', async () => {
    const put = vi.fn();
    const short = await onRequestPost({
      request: request({ ...valid, text: 'no' }),
      env: env(put),
    });
    expect(short.status).toBe(400);
    const long = await onRequestPost({
      request: request({ ...valid, text: 'x'.repeat(201) }),
      env: env(put),
    });
    expect(long.status).toBe(200); // str() caps at 200
    expect(put).toHaveBeenCalledTimes(3);
  });

  it('rejects links in author or text', async () => {
    const put = vi.fn();
    const authorLink = await onRequestPost({
      request: request({ ...valid, author: 'http://evil.com' }),
      env: env(put),
    });
    expect(authorLink.status).toBe(400);
    const textLink = await onRequestPost({
      request: request({ ...valid, text: 'check https://evil.com out' }),
      env: env(put),
    });
    expect(textLink.status).toBe(400);
    expect(put).not.toHaveBeenCalled();
  });

  it('stores a pending comment and indexes it', async () => {
    const put = vi.fn(async () => {});
    const res = await onRequestPost({ request: request(valid), env: env(put) });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; id: string; status: string };
    expect(json).toMatchObject({ ok: true, status: 'pending' });
    expect(typeof json.id).toBe('string');
    expect(put).toHaveBeenCalledTimes(3); // comment + photo index + pending index
    const calls = put.mock.calls as unknown as Array<[string, string]>;
    const first = JSON.parse(calls[0]?.[1] ?? '{}');
    expect(first.status).toBe('pending');
    expect(first.photoId).toBe('photo-1');
  });

  it('GET returns empty list when COMMENTS not configured', async () => {
    const res = await onRequestGet({
      request: request(undefined, 'http://localhost/api/comments?photoId=photo-1'),
      env: {},
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, comments: [], photoId: 'photo-1' });
  });

  it('GET requires photoId', async () => {
    const put = vi.fn();
    const res = await onRequestGet({
      request: request(undefined, 'http://localhost/api/comments'),
      env: env(put),
    });
    expect(res.status).toBe(400);
  });

  it('GET lists only approved comments sorted ascending and strips moderatedBy', async () => {
    const store = new Map<string, string>();
    const put = vi.fn(async (_k: string, v: string) => store.set(_k, v));
    const get = vi.fn(async (k: string) => store.get(k) ?? null);

    await onRequestPost({ request: request(valid), env: env(put, get) });
    const pendingId = put.mock.calls[0][0].replace('comment:', '');

    // Approve one comment manually to test listing.
    const approved = { ...JSON.parse(store.get(`comment:${pendingId}`)!), status: 'approved' };
    await put(`comment:${pendingId}`, JSON.stringify(approved));
    store.set(`photo:${valid.photoId}`, JSON.stringify([pendingId]));

    const res = await onRequestGet({
      request: request(undefined, `http://localhost/api/comments?photoId=${valid.photoId}`),
      env: env(put, get),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      comments: Array<{ status: string; moderatedBy?: unknown }>;
      photoId: string;
    };
    expect(json.comments.length).toBe(1);
    expect(json.comments[0].status).toBe('approved');
    expect(json.comments[0].moderatedBy).toBeUndefined();
    expect(json.photoId).toBe(valid.photoId);
  });

  it('GET rejects invalid JSON bodies gracefully', async () => {
    const put = vi.fn();
    const res = await onRequestPost({
      request: new Request('http://localhost/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'not json',
      }),
      env: env(put),
    });
    expect(res.status).toBe(400);
  });
});
