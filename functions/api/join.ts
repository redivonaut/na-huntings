// Handles the /join sign-up & contact form.
//
// Delivery is configured with Cloudflare secrets/bindings (see README):
//   JOIN_WEBHOOK_URL  - optional secret; submissions are POSTed as JSON here
//                       (works with Discord/Slack webhooks, Google Apps Script,
//                       or any email/CRM webhook).
//   JOIN_SUBMISSIONS  - optional KV namespace; submissions are stored with a
//                       generated key if no webhook is configured.
//
// If neither is configured the endpoint returns 503 so visitors get an honest
// message instead of a false "sent" confirmation.

interface Env {
  JOIN_WEBHOOK_URL?: string;
  JOIN_SUBMISSIONS?: KVNamespace;
}

interface Payload {
  name?: unknown;
  world?: unknown;
  contact?: unknown;
  message?: unknown;
  interest?: unknown;
  company?: unknown; // honeypot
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

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  let body: Payload;
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fail('Invalid request.');
    }
    body = parsed as Payload;
  } catch {
    return fail('Invalid request.');
  }

  // Honeypot: bots fill hidden fields; humans never do.
  if (str(body.company)) {
    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const name = str(body.name, 80);
  const world = str(body.world, 80);
  const contact = str(body.contact, 200);
  const message = str(body.message, 2000);
  const interest = str(body.interest, 80);

  if (!name || !world || !contact || !message) {
    return fail('Please complete all required fields.');
  }
  if (message.length < 10) {
    return fail('Please write a slightly longer message.');
  }

  const submission = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name,
    world,
    contact,
    interest,
    message,
  };

  if (env.JOIN_WEBHOOK_URL) {
    try {
      const res = await fetch(env.JOIN_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `New NA Hunts Relay sign-up: ${name} (${world})`,
          ...submission,
        }),
      });
      if (!res.ok) throw new Error(`webhook ${res.status}`);
      return new Response(JSON.stringify({ ok: true, delivered: 'webhook' }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    } catch {
      return fail('Could not deliver your submission. Please try again later.', 502);
    }
  }

  if (env.JOIN_SUBMISSIONS) {
    try {
      await env.JOIN_SUBMISSIONS.put(
        `submission:${submission.id}`,
        JSON.stringify(submission),
      );
      return new Response(JSON.stringify({ ok: true, delivered: 'kv' }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    } catch {
      return fail('Could not save your submission. Please try again later.', 502);
    }
  }

  return fail(
    'Form delivery is not configured yet. Please contact the network directly (see the footer).',
    503,
  );
}
