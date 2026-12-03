import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../functions/api/join';

function request(body: unknown): Request {
  return new Request('http://localhost/api/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const valid = {
  name: 'Aeryn',
  world: 'Faerie',
  contact: 'aeryn#1234',
  interest: 'Relaying',
  message: 'I can relay S ranks on Faerie.',
};

describe('/api/join', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects invalid JSON, null, arrays, scalars, and missing required fields', async () => {
    for (const value of [
      'not json',
      null,
      [],
      [{ name: 'Aeryn' }],
      'hello',
      123,
      true,
      false,
      '',
    ]) {
      expect(
        (await onRequestPost({ request: request(value), env: {} })).status,
        String(value)
      ).toBe(400);
    }
    expect(
      (await onRequestPost({ request: request({ ...valid, message: '' }), env: {} })).status
    ).toBe(400);
  });

  it('rejects messages shorter than 10 characters', async () => {
    const res = await onRequestPost({ request: request({ ...valid, message: 'short' }), env: {} });
    expect(res.status).toBe(400);
  });

  it('accepts the honeypot without delivering anything', async () => {
    const put = vi.fn();
    const res = await onRequestPost({
      request: request({ ...valid, company: 'bot' }),
      env: { JOIN_SUBMISSIONS: { put } as any },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(put).not.toHaveBeenCalled();
  });

  it('returns honest 503 when delivery is unconfigured', async () => {
    const res = await onRequestPost({ request: request(valid), env: {} });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false });
  });

  it('stores submissions in KV when no webhook is configured', async () => {
    const put = vi.fn(async (_key: string, _value: string) => {});
    const res = await onRequestPost({
      request: request(valid),
      env: { JOIN_SUBMISSIONS: { put } as any },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, delivered: 'kv' });
    expect(put).toHaveBeenCalledOnce();
    const call = put.mock.calls[0];
    expect(call?.[0]).toMatch(/^submission:/);
    expect(JSON.parse(call?.[1] ?? '{}')).toMatchObject({ name: 'Aeryn', world: 'Faerie' });
  });

  it('delivers to a webhook and does not expose it', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await onRequestPost({
      request: request(valid),
      env: { JOIN_WEBHOOK_URL: 'https://hooks.example.test/secret' },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, delivered: 'webhook' });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
