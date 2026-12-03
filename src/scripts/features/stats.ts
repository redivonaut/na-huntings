/* Live statistics polling and rendering. */
import { fetchStats } from '../../lib/api';
import { FALLBACK_STATS, type DcStat, type Stats, type WorldStat } from '../../data/stats';
import { drawSankey } from '../sankey';
import { applyStatsToDOM } from '../../lib/render-stats';

const POLL_MS = 60_000;

let latestStats: Stats | null = null;
let drawKey = '';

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
  try {
    const data = await fetchStats();
    if (!isStats(data)) throw new Error('bad payload');
    latestStats = data;
    applyStatsToDOM(data);

    const sankeyEl = document.getElementById('coverage-sankey');
    if (sankeyEl) {
      const key = JSON.stringify(data.byDc) + JSON.stringify(data.worlds);
      if (key !== drawKey) {
        drawKey = key;
        drawSankey(sankeyEl, data);
      }
    }
  } catch {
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

/** Initialize stats polling. Returns a cleanup function to stop polling. */
export function initStats(): () => void {
  const sankeyEl = document.getElementById('coverage-sankey');
  if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);

  void loadStats();
  const interval = window.setInterval(() => {
    if (document.visibilityState === 'visible') void loadStats();
  }, POLL_MS);
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') void loadStats();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    window.clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
