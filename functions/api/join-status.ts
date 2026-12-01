// Reports whether the /join form can deliver submissions, so the form can show
// an honest status instead of a false "sent" confirmation. Only the delivery
// method is exposed — never the webhook URL or any stored submission.
import { json } from '../lib/sheets';

interface Env {
  JOIN_WEBHOOK_URL?: string;
  JOIN_SUBMISSIONS?: KVNamespace;
}

export async function onRequestGet({ env }: { env: Env }): Promise<Response> {
  const method = env.JOIN_WEBHOOK_URL ? 'webhook' : env.JOIN_SUBMISSIONS ? 'kv' : null;
  return json({ configured: method !== null, method }, false);
}
