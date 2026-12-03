/* Live statistics polling and rendering. */
import { fetchStats } from '../../lib/api';
import { FALLBACK_STATS, type DcStat, type Stats, type WorldStat } from '../../data/stats';
import { drawSankey } from '../sankey';
import { applyStatsToDOM } from '../../lib/render-stats';

const DEFAULT_POLL_MS = 60_000;
const STALE_MS = 5 * 60 * 1000; // 5 minutes
const POLL_KEY = 'nahunts-poll-interval';

let pollMs = DEFAULT_POLL_MS;
let latestStats: Stats | null = null;
let drawKey = '';
let lastSuccessfulFetch = 0;
let fetchAbortController: AbortController | null = null;

function isNum(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

function isDcStat(value: unknown): value is DcStat {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<DcStat>;
  return typeof d.dc === 'string' && isNum(d.relayers) && isNum(d.percent);
}

function isWorldStat(value: unknown): value is WorldStat {
  if (!value || typeof value !== 'object') return false;
  const w = value as Partial<WorldStat>;
  return (
    typeof w.dc === 'string' &&
    typeof w.world === 'string' &&
    isNum(w.relayers) &&
    isNum(w.percentDc) &&
    isNum(w.percentTotal)
  );
}

function isStats(value: unknown): value is Stats {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<Stats>;
  return (
    isNum(v.totalRelayers) &&
    isNum(v.coveredWorlds) &&
    isNum(v.activeDataCenters) &&
    Array.isArray(v.byDc) &&
    v.byDc.every(isDcStat) &&
    Array.isArray(v.worlds) &&
    v.worlds.every(isWorldStat)
  );
}

async function loadStats(): Promise<void> {
  // Abort any in-flight request
  if (fetchAbortController) fetchAbortController.abort();
  fetchAbortController = new AbortController();

  try {
    const data = await fetchStats();
    if (!isStats(data)) throw new Error('bad payload');
    latestStats = data;
    lastSuccessfulFetch = Date.now();
    applyStatsToDOM(data);
    updateLiveBadge();

    const sankeyEl = document.getElementById('coverage-sankey');
    if (sankeyEl) {
      const key = JSON.stringify(data.byDc) + JSON.stringify(data.worlds);
      if (key !== drawKey) {
        drawKey = key;
        // Debug: log DC names and colors for donut/Sankey
        if (import.meta.env.DEV) {
          console.debug(
            '[stats] DC data for charts:',
            data.byDc.map(d => ({ dc: d.dc, color: d.dc.toLowerCase().replace(/[^a-z]/g, '') }))
          );
        }
        drawSankey(sankeyEl, data);
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    const statusEl = document.getElementById('stats-status');
    const messageEl = statusEl?.querySelector<HTMLElement>('#stats-status-message') ?? statusEl;
    if (messageEl) {
      const nextMessage = !latestStats
        ? '<span>Showing the latest saved figures; live sheet data is temporarily unavailable.</span>'
        : '<span class="stats-badge stale">Reconnecting</span> Showing the last figures · retrying automatically';
      if (messageEl.innerHTML !== nextMessage) messageEl.innerHTML = nextMessage;
    }
  }
}

function updateLiveBadge(): void {
  const syncedEl = document.getElementById('stats-synced');
  if (!syncedEl) return;
  const age = Date.now() - lastSuccessfulFetch;
  if (age < STALE_MS) {
    syncedEl.textContent = 'live';
    syncedEl.className = 'stats-badge live';
  } else {
    syncedEl.textContent = 'stale';
    syncedEl.className = 'stats-badge stale';
  }
}

function startPolling(): () => void {
  const interval = window.setInterval(() => {
    if (document.visibilityState === 'visible') void loadStats();
    updateLiveBadge();
  }, pollMs);
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') void loadStats();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    window.clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/** Update polling interval (30-60 seconds). Persists to localStorage. */
export function setPollInterval(ms: number): void {
  const clamped = Math.max(30_000, Math.min(60_000, ms));
  pollMs = clamped;
  localStorage.setItem(POLL_KEY, String(clamped));
}

export function getPollInterval(): number {
  const stored = localStorage.getItem(POLL_KEY);
  if (stored) {
    const parsed = Number(stored);
    if (Number.isFinite(parsed) && parsed >= 30_000 && parsed <= 60_000) {
      pollMs = parsed;
      return parsed;
    }
  }
  return DEFAULT_POLL_MS;
}

export function getLatestStats(): Stats | null {
  return latestStats;
}

export function getLastFetchTime(): number {
  return lastSuccessfulFetch;
}

/** Initialize stats polling. Returns a cleanup function to stop polling. */
export function initStats(): () => void {
  const sankeyEl = document.getElementById('coverage-sankey');
  if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);

  getPollInterval(); // Load from localStorage
  void loadStats();
  return startPolling();
}
