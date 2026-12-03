/* Live statistics polling and rendering. */
import { fetchJson } from '../utils/fetch';
import { FALLBACK_STATS, dcAbbr, dcChartColor, donutGradient, sortByDc, type DcStat, type Stats, type WorldStat } from '../../data/stats';
import { drawSankey } from '../sankey';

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
  return typeof w.dc === 'string' && typeof w.world === 'string'
    && isNum(w.relayers) && isNum(w.percentDc) && isNum(w.percentTotal);
}

function isStats(value: unknown): value is Stats {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<Stats>;
  return isNum(v.totalRelayers) && isNum(v.coveredWorlds) && isNum(v.activeDataCenters)
    && Array.isArray(v.byDc) && v.byDc.every(isDcStat)
    && Array.isArray(v.worlds) && v.worlds.every(isWorldStat);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);

function setText(id: string, value: string | number): void {
  const el = document.getElementById(id);
  if (el) el.textContent = String(value);
}

function applyStats(data: Stats): void {
  setText('stat-total', data.totalRelayers);
  setText('stat-worlds', data.coveredWorlds);
  setText('stat-dcs', data.activeDataCenters);
  setText('donut-total', data.totalRelayers);

  const byDc = sortByDc(data.byDc);
  const donut = document.getElementById('donut');
  if (donut) donut.style.background = donutGradient(byDc);

  const legend = document.getElementById('donut-legend');
  if (legend) {
    legend.innerHTML = byDc.map((d) =>
      `<li aria-label="${esc(d.dc)} data center: ${d.relayers} relayers, ${d.percent.toFixed(1)}% of total"><span class="swatch" style="background:${dcChartColor(d.dc)}"></span>${esc(d.dc)} <b>${d.relayers}</b><em>${d.percent.toFixed(1)}%</em></li>`
    ).join('');
  }

  const leaders = [...data.worlds]
    .filter((w) => w.relayers > 0)
    .sort((a, b) => b.relayers - a.relayers)
    .slice(0, 5);
  const leaderList = document.getElementById('leader-list');
  if (leaderList) {
    leaderList.innerHTML = leaders.map((w, i) =>
      `<li><span class="rank">${i + 1}</span><span class="leader-world">${esc(w.world)}</span>` +
      `<span class="leader-dc"><span class="swatch" style="background:${dcChartColor(w.dc)}"></span>${esc(dcAbbr(w.dc))}</span>` +
      `<b>${w.relayers}</b></li>`
    ).join('');
  }

  const cards = document.getElementById('dc-cards');
  if (cards) {
    cards.innerHTML = byDc.map((d) => {
      const rows = data.worlds.filter((w) => w.dc === d.dc).sort((a, b) => b.relayers - a.relayers);
      return `<div class="dc-card" style="--card-color:${dcChartColor(d.dc)}">
        <h4>${esc(d.dc)} <span>${d.relayers} relayers</span></h4>
        <table><caption class="sr-only">Per-world relayer breakdown for ${esc(d.dc)}</caption><thead><tr><th scope="col">World</th><th scope="col">#</th><th scope="col">% DC</th><th scope="col">% total</th></tr></thead><tbody>
        ${rows.map((w) => `<tr><td>${esc(w.world)}</td><td>${w.relayers}</td><td>${w.percentDc.toFixed(1)}%</td><td>${w.percentTotal.toFixed(1)}%</td></tr>`).join('')}
        </tbody></table>
      </div>`;
    }).join('');
  }

  const sankeyEl = document.getElementById('coverage-sankey');
  if (sankeyEl) {
    const key = JSON.stringify(data.byDc) + JSON.stringify(data.worlds);
    if (key !== drawKey) {
      drawKey = key;
      drawSankey(sankeyEl, data);
    }
  }

  const status = document.getElementById('stats-status');
  if (status) {
    const updated = data.updatedAt ? new Date(data.updatedAt) : null;
    const updatedMs = updated ? updated.getTime() : NaN;
    const isFresh = Number.isFinite(updatedMs) && Date.now() - updatedMs < 5 * 60 * 1000;
    const timeString = Number.isFinite(updatedMs) ? updated!.toLocaleTimeString() : 'unknown';
    const badgeClass = isFresh ? 'live' : 'saved';
    const badgeText = isFresh ? 'Live' : 'Saved';
    const nextState = `<span class="stats-badge ${badgeClass}">${badgeText}</span> figures from the relayer directory`;
    const messageEl = status.querySelector<HTMLElement>('#stats-status-message') ?? status;
    if (messageEl.innerHTML !== nextState) messageEl.innerHTML = nextState;
    const syncedEl = status.querySelector<HTMLElement>('#stats-synced');
    if (syncedEl) syncedEl.textContent = `synced ${timeString}`;
    
    // Ensure proper ARIA live region
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
  }
}

async function loadStats(): Promise<void> {
  try {
    const data = await fetchJson('/api/stats');
    if (!isStats(data)) throw new Error('bad payload');
    latestStats = data;
    applyStats(data);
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

export function initStats(): void {
  const statTotal = document.getElementById('stat-total');
  if (!statTotal) return;

  const sankeyEl = document.getElementById('coverage-sankey');
  if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);

  void loadStats();
  const interval = window.setInterval(() => {
    if (document.visibilityState === 'visible') void loadStats();
  }, POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void loadStats();
  });

  // Store interval ID for potential cleanup
  (window as any).__statsInterval = interval;
}