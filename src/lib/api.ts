/* Type-safe API client with Zod validation. */
import { fetchJson } from '../scripts/utils/fetch';
import {
  StatsSchema,
  RelayersResponseSchema,
  JoinStatusSchema,
  type Stats,
  type RelayersResponse,
  type JoinStatus,
} from './schemas';

const BASE = '/api';

/** Fetch and validate live statistics. */
export async function fetchStats(): Promise<Stats> {
  const data = await fetchJson(`${BASE}/stats`);
  const result = StatsSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Stats validation failed: ${result.error.message}`);
  }
  return result.data;
}

/** Fetch and validate live relayer directory. */
export async function fetchRelayers(): Promise<RelayersResponse> {
  const data = await fetchJson(`${BASE}/relayers`);
  const result = RelayersResponseSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Relayers validation failed: ${result.error.message}`);
  }
  return result.data;
}

/** Fetch join form delivery status. */
export async function fetchJoinStatus(): Promise<JoinStatus> {
  const data = await fetchJson(`${BASE}/join-status`);
  const result = JoinStatusSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Join status validation failed: ${result.error.message}`);
  }
  return result.data;
}

/** Health check endpoint. */
export async function fetchHealth(): Promise<{ ok: boolean; timestamp: string; version: string }> {
  const data = await fetchJson(`${BASE}/health`);
  return data as { ok: boolean; timestamp: string; version: string };
}

/** Submit join form. */
export async function submitJoinForm(
  data: Record<string, string>
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`${BASE}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = (await res.json().catch(() => ({ ok: false, error: 'Invalid response' }))) as {
    ok?: boolean;
    error?: string;
  };
  if (!res.ok || !result.ok) {
    throw new Error(result.error || 'Submission failed');
  }
  return { ok: true, error: result.error };
}
