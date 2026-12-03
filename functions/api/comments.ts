// Handles comment submission (POST /api/comments) and listing approved
// comments for a photo (GET /api/comments?photoId=...).
//
// Delivery is configured via Cloudflare secrets/bindings (see README):
//   COMMENTS  - optional KV namespace; comments are stored here.
//
// If COMMENTS is not configured, submission returns 503 and listing returns
// an empty list, so visitors get an honest message instead of a failure.

interface Env {
  COMMENTS?: KVNamespace;
}

interface CommentSubmit {
  photoId?: unknown;
  author?: unknown;
  text?: unknown;
  honeypot?: unknown;
}

interface Comment {
  id: string;
  photoId: string;
  author: string;
  text: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  moderatedAt?: string;
  moderatedBy?: string;
}

function str(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function fail(message: string, status = 400): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function containsUrl(s: string): boolean {
  return /https?:\/\//i.test(s);
}

async function getIndex(COMMENTS: KVNamespace, key: string): Promise<string[]> {
  const raw = await COMMENTS.get(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {}
  return [];
}

async function putIndex(COMMENTS: KVNamespace, key: string, ids: string[]): Promise<void> {
  await COMMENTS.put(key, JSON.stringify(ids));
}

export async function onRequestPost({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> {
  if (!env.COMMENTS) {
    return fail('Comments are not configured yet.', 503);
  }

  let body: CommentSubmit;
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fail('Invalid request.');
    }
    body = parsed as CommentSubmit;
  } catch {
    return fail('Invalid request.');
  }

  // Honeypot: bots fill hidden fields; humans never do.
  if (str(body.honeypot)) {
    return json({ ok: true });
  }

  const photoId = str(body.photoId, 100);
  const author = str(body.author, 30);
  const text = str(body.text, 200);

  if (!photoId) return fail('Missing photo id.');
  if (!author) return fail('Please enter your name.');
  if (!text) return fail('Please write a comment.');
  if (text.length < 3) return fail('Please write a slightly longer comment.');
  if (containsUrl(author) || containsUrl(text)) {
    return fail('Links are not allowed in comments.');
  }

  const comment: Comment = {
    id: crypto.randomUUID(),
    photoId,
    author,
    text,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  try {
    await env.COMMENTS.put(`comment:${comment.id}`, JSON.stringify(comment));

    // Maintain photo index
    const photoIndex = await getIndex(env.COMMENTS, `photo:${photoId}`);
    photoIndex.push(comment.id);
    await putIndex(env.COMMENTS, `photo:${photoId}`, photoIndex);

    // Maintain pending index
    const pendingIndex = await getIndex(env.COMMENTS, 'pending');
    pendingIndex.push(comment.id);
    await putIndex(env.COMMENTS, 'pending', pendingIndex);
  } catch {
    return fail('Could not save your comment. Please try again later.', 502);
  }

  return json({ ok: true, id: comment.id, status: comment.status });
}

export async function onRequestGet({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const url = new URL(request.url);
  const photoId = url.searchParams.get('photoId');

  if (!photoId) return fail('Missing photoId query parameter.');

  if (!env.COMMENTS) {
    return json({ ok: true, comments: [], photoId });
  }

  try {
    const index = await getIndex(env.COMMENTS, `photo:${photoId}`);
    const comments: Comment[] = [];

    for (const id of index) {
      const raw = await env.COMMENTS.get(`comment:${id}`);
      if (!raw) continue;
      try {
        const c = JSON.parse(raw) as Comment;
        if (c.status === 'approved') {
          // Strip moderator-internal fields before sending to the public
          comments.push({
            id: c.id,
            photoId: c.photoId,
            author: c.author,
            text: c.text,
            status: c.status,
            createdAt: c.createdAt,
          });
        }
      } catch {}
    }

    comments.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));

    return json({ ok: true, comments, photoId });
  } catch {
    return fail('Could not load comments. Please try again later.', 502);
  }
}
