// Moderation endpoints for the comment system.
//
//   GET    /api/moderation/pending   - list pending comments for review
//   PATCH  /api/comments/:id/moderate - approve or reject a single comment
//
// Both require authentication via the ADMIN_TOKEN binding (Bearer header or
// ?token= query param). Comments live in the optional COMMENTS KV namespace.
interface Env {
  COMMENTS?: KVNamespace;
  ADMIN_TOKEN?: string;
}

interface ModerateBody {
  action?: unknown;
  moderatedBy?: unknown;
}

interface Comment {
  id: string;
  createdAt: string;
  photoId: string;
  author: string;
  text: string;
  status: 'pending' | 'approved' | 'rejected';
  moderatedAt?: string;
  moderatedBy?: string;
}

function fail(message: string, status = 400): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Read every comment id from an index key (JSON array).
async function readIndex(kv: KVNamespace, key: string): Promise<string[]> {
  const raw = await kv.get(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string')
      : [];
  } catch {
    return [];
  }
}

async function writeIndex(kv: KVNamespace, key: string, ids: string[]): Promise<void> {
  await kv.put(key, JSON.stringify(ids));
}

async function removeIndexId(kv: KVNamespace, key: string, id: string): Promise<void> {
  const ids = await readIndex(kv, key);
  const filtered = ids.filter(existing => existing !== id);
  if (filtered.length !== ids.length) await writeIndex(kv, key, filtered);
}

function requireAuth(request: Request, env: Env): Response | null {
  const token = env.ADMIN_TOKEN;

  let provided: string | null = null;
  const auth = request.headers.get('Authorization');
  if (auth && auth.startsWith('Bearer ')) provided = auth.slice('Bearer '.length).trim();
  if (!provided) {
    provided = new URL(request.url).searchParams.get('token') || null;
  }

  if (!provided || provided !== token) return fail('Invalid or missing admin token.', 403);
  return null;
}

export async function onRequestGet({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const auth = requireAuth(request, env);
  if (auth) return auth;

  const kv = env.COMMENTS;
  if (!kv) {
    return fail('Comments are not configured yet.', 503);
  }

  try {
    const pendingIds = await readIndex(kv, 'pending');
    const pending: Comment[] = [];
    for (const id of pendingIds) {
      const raw = await kv.get(`comment:${id}`);
      if (!raw) continue;
      try {
        const record = JSON.parse(raw) as Comment;
        if (record) pending.push(record);
      } catch {
        // Skip corrupt records.
      }
    }
    pending.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return new Response(JSON.stringify({ ok: true, pending }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch {
    return fail('Could not load pending comments. Please try again later.', 502);
  }
}

export async function onRequestPatch({
  request,
  env,
  params,
}: {
  request: Request;
  env: Env;
  params: Record<string, string | undefined>;
}): Promise<Response> {
  const auth = requireAuth(request, env);
  if (auth) return auth;

  const id = params.id;
  if (!id) return fail('Comment id is required.', 404);

  const kv = env.COMMENTS;
  if (!kv) {
    return fail('Comments are not configured yet.', 503);
  }

  let body: ModerateBody;
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fail('Invalid request.');
    }
    body = parsed as ModerateBody;
  } catch {
    return fail('Invalid request.');
  }

  const action = body.action === 'approve' || body.action === 'reject' ? body.action : null;
  const moderatedBy =
    typeof body.moderatedBy === 'string' ? body.moderatedBy.trim().slice(0, 80) : '';
  if (!action) return fail("action must be 'approve' or 'reject'.");
  if (!moderatedBy) return fail('moderatedBy is required.');

  const raw = await kv.get(`comment:${id}`);
  if (!raw) return fail('Comment not found.', 404);
  let comment: Comment;
  try {
    comment = JSON.parse(raw) as Comment;
  } catch {
    return fail('Comment not found.', 404);
  }

  const moderatedAt = new Date().toISOString();
  const updated: Comment = {
    ...comment,
    status: action === 'approve' ? 'approved' : 'rejected',
    moderatedAt,
    moderatedBy,
  };

  try {
    await kv.put(`comment:${id}`, JSON.stringify(updated));
    // Remove from pending index once moderated.
    await removeIndexId(kv, 'pending', id);
    // comment stays in its photo:<photoId> index regardless of action.
  } catch {
    return fail('Could not update the comment. Please try again later.', 502);
  }

  return new Response(JSON.stringify({ ok: true, id, status: updated.status, moderatedAt }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
