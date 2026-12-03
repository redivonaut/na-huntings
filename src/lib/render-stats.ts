/* Shared render functions for statistics — used by both Astro (build-time) and client (live). */
import {
  dcAbbr,
  dcChartColor,
  donutGradient,
  sortByDc,
  type DcStat,
  type WorldStat,
} from '../data/stats';

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c
  );

/** Render donut chart legend */
export function renderDonutLegend(byDc: DcStat[]): string {
  const sorted = sortByDc(byDc);
  return sorted
    .map(
      d =>
        `<li aria-label="${esc(d.dc)} data center: ${d.relayers} relayers, ${d.percent.toFixed(1)}% of total">` +
        `<span class="swatch" style="background:${dcChartColor(d.dc)}"></span>` +
        `${esc(d.dc)} <b>${d.relayers}</b><em>${d.percent.toFixed(1)}%</em></li>`
    )
    .join('');
}

/** Render top-5 world leaderboard */
export function renderLeaderboard(worlds: WorldStat[]): string {
  const leaders = [...worlds]
    .filter(w => w.relayers > 0)
    .sort((a, b) => b.relayers - a.relayers)
    .slice(0, 5);
  return leaders
    .map(
      (w, i) =>
        `<li><span class="rank">${i + 1}</span><span class="leader-world">${esc(w.world)}</span>` +
        `<span class="leader-dc"><span class="swatch" style="background:${dcChartColor(w.dc)}"></span>${esc(dcAbbr(w.dc))}</span>` +
        `<b>${w.relayers}</b></li>`
    )
    .join('');
}

/** Render per-DC world breakdown cards */
export function renderDcCards(byDc: DcStat[], worlds: WorldStat[]): string {
  const sorted = sortByDc(byDc);
  return sorted
    .map(d => {
      const rows = worlds.filter(w => w.dc === d.dc).sort((a, b) => b.relayers - a.relayers);
      return (
        `<div class="dc-card" style="--card-color:${dcChartColor(d.dc)}">` +
        `<h4>${esc(d.dc)} <span>${d.relayers} relayers</span></h4>` +
        `<table><caption class="sr-only">Per-world relayer breakdown for ${esc(d.dc)}</caption>` +
        `<thead><tr><th scope="col">World</th><th scope="col">#</th><th scope="col">% DC</th><th scope="col">% total</th></tr></thead>` +
        `<tbody>${rows.map(w => `<tr><td>${esc(w.world)}</td><td>${w.relayers}</td><td>${w.percentDc.toFixed(1)}%</td><td>${w.percentTotal.toFixed(1)}%</td></tr>`).join('')}</tbody>` +
        `</table></div>`
      );
    })
    .join('');
}

/** Render donut gradient style (conic-gradient string only) */
export function renderDonutStyle(byDc: DcStat[]): string {
  const gradient = donutGradient(sortByDc(byDc));
  if (import.meta.env.DEV) console.debug('[render-stats] donut gradient:', gradient);
  return gradient;
}

/** Apply stats to DOM (client-side live updates) */
export function applyStatsToDOM(data: {
  totalRelayers: number;
  coveredWorlds: number;
  activeDataCenters: number;
  byDc: DcStat[];
  worlds: WorldStat[];
  updatedAt?: string;
}): void {
  const setText = (id: string, value: string | number) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value);
  };

  setText('stat-total', data.totalRelayers);
  setText('stat-worlds', data.coveredWorlds);
  setText('stat-dcs', data.activeDataCenters);
  setText('donut-total', data.totalRelayers);

  const donut = document.getElementById('donut');
  if (donut) {
    const gradient = renderDonutStyle(data.byDc);
    if (import.meta.env.DEV)
      console.debug('[applyStatsToDOM] updating donut background:', gradient);
    donut.style.background = gradient;
  } else {
    if (import.meta.env.DEV) console.warn('[applyStatsToDOM] donut element not found');
  }

  const legend = document.getElementById('donut-legend');
  if (legend) legend.innerHTML = renderDonutLegend(data.byDc);

  const leaderList = document.getElementById('leader-list');
  if (leaderList) leaderList.innerHTML = renderLeaderboard(data.worlds);

  const cards = document.getElementById('dc-cards');
  if (cards) cards.innerHTML = renderDcCards(data.byDc, data.worlds);
}
