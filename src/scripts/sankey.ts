// Sankey diagram for the Statistics section. Ribbon width is proportional to
// real relayer counts from the sheet; incoming reports are equal-weight.
import type { Stats } from '../data/stats';

const NS = 'http://www.w3.org/2000/svg';
const W = 1100;
const H = 410;
const TOP = 28;
const BOTTOM = 12;

// Theme-aware palette: CSS custom properties resolve per light/dark theme.
const dcColors: Record<string, string> = {
  dynamis: 'var(--chart-1)',
  aether: 'var(--chart-2)',
  crystal: 'var(--chart-3)',
  primal: 'var(--chart-4)',
};
const SOURCE_COLOR = 'var(--chart-2)';
const PLATFORM_COLOR = 'var(--chart-4)';
const OTHER_COLOR = 'var(--muted)';

interface Band { name: string; v: number; color: string; dc?: string; y?: number; h?: number }

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(NS, name);
  for (const key in attrs) node.setAttribute(key, String(attrs[key]));
  return node;
}

function layout(nodes: Band[], gap: number): Band[] {
  const total = nodes.reduce((sum, n) => sum + n.v, 0) || 1;
  const usable = H - TOP - BOTTOM - gap * Math.max(0, nodes.length - 1);
  let y = TOP;
  nodes.forEach((n) => {
    n.h = (usable * n.v) / total;
    n.y = y;
    y += n.h + gap;
  });
  return nodes;
}

function ribbon(x1: number, s: number, h1: number, x2: number, t: number, h2: number, color: string) {
  const mid = (x1 + x2) / 2;
  return el('path', {
    d: `M${x1} ${s} C${mid} ${s} ${mid} ${t} ${x2} ${t} L${x2} ${t + h2} C${mid} ${t + h2} ${mid} ${s + h1} ${x1} ${s + h1} Z`,
    fill: color,
    'fill-opacity': 0.32,
    stroke: color,
    'stroke-opacity': 0.5,
    'stroke-width': 0.6,
  });
}

function bar(x: number, band: Band) {
  return el('rect', { x, y: band.y!, width: 13, height: Math.max(2, band.h!), fill: band.color, rx: 1 });
}

function label(x: number, y: number, text: string, cls: string, anchor = 'start') {
  const node = el('text', { x, y, class: cls, 'text-anchor': anchor });
  node.textContent = text;
  return node;
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

export function drawSankey(container: HTMLElement, stats: Stats): void {
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Sankey diagram of relayer coverage by data center and world' });
  svg.setAttribute('class', 'sankey-svg');

  const hubHeight = H - TOP - BOTTOM;

  const sources = layout(
    [
      { name: 'S rank', v: 1, color: SOURCE_COLOR },
      { name: 'Hunt train', v: 1, color: SOURCE_COLOR },
      { name: 'Boss FATE', v: 1, color: SOURCE_COLOR },
      { name: 'Discord', v: 1, color: PLATFORM_COLOR },
      { name: 'Faloop', v: 1, color: PLATFORM_COLOR },
    ],
    8,
  );
  const hub = { name: 'Hub', v: 1, color: SOURCE_COLOR, y: TOP, h: hubHeight };
  const dcs = layout(
    [...stats.byDc]
      .sort((a, b) => b.relayers - a.relayers)
      .map((d) => ({ name: d.dc, v: d.relayers, color: dcColors[key(d.dc)] || 'var(--chart-3)', dc: key(d.dc) })),
    14,
  );
  const topWorlds = [...stats.worlds].sort((a, b) => b.relayers - a.relayers).slice(0, 8);
  const topTotal = topWorlds.reduce((sum, w) => sum + w.relayers, 0);
  const otherTotal = Math.max(0, stats.totalRelayers - topTotal);
  const worldBands = layout(
    [
      ...topWorlds.map((w) => ({
        name: w.world,
        v: w.relayers,
        color: dcColors[key(w.dc)] || 'var(--chart-3)',
        dc: key(w.dc),
        count: w.relayers,
      })),
      ...(otherTotal ? [{ name: 'Other worlds', v: otherTotal, color: OTHER_COLOR, dc: 'other', count: otherTotal }] : []),
    ],
    8,
  ) as (Band & { count: number })[];

  svg.appendChild(label(40, 18, 'SOURCES', 'sankey-head'));
  svg.appendChild(label(290, 18, 'HUB', 'sankey-head'));
  svg.appendChild(label(580, 18, 'DATA CENTER', 'sankey-head'));
  svg.appendChild(label(880, 18, 'WORLD', 'sankey-head'));

  const sourceStep = hubHeight / sources.length;
  sources.forEach((s, i) => {
    const targetY = TOP + i * sourceStep;
    svg.appendChild(ribbon(94, s.y! + 1, s.h! - 2, 290, targetY + 1, sourceStep - 2, s.color));
    svg.appendChild(bar(80, s));
    svg.appendChild(label(72, s.y! + s.h! / 2 + 3, s.name, 'sankey-label', 'end'));
  });
  svg.appendChild(bar(290, hub));
  const hubCenter = TOP + hubHeight / 2;
  const hubText = label(297, hubCenter, 'NA RELAY NETWORK', 'sankey-label');
  hubText.setAttribute('transform', `rotate(-90 297 ${hubCenter})`);
  svg.appendChild(hubText);

  let hubOffset = TOP;
  dcs.forEach((dc) => {
    const share = (hubHeight * dc.v) / (stats.totalRelayers || 1);
    svg.appendChild(ribbon(303, hubOffset + 1, share - 2, 580, dc.y! + 1, dc.h! - 2, dc.color));
    hubOffset += share;
    svg.appendChild(bar(580, dc));
    svg.appendChild(label(601, dc.y! + dc.h! / 2 + 3, `${dc.name}  ${dc.v}`, 'sankey-label'));
  });

  dcs.forEach((dc) => {
    const dcWorlds = worldBands.filter((w) => w.dc === dc.dc && w.dc !== 'other');
    const covered = dcWorlds.reduce((sum, w) => sum + w.v, 0);
    const remainder = Math.max(0, dc.v - covered);
    let offset = dc.y!;
    dcWorlds.forEach((w) => {
      const h = (dc.h! * w.v) / (dc.v || 1);
      svg.appendChild(ribbon(593, offset + 1, Math.max(1, h - 2), 880, w.y! + 1, w.h! - 2, dc.color));
      offset += h;
    });
    const spare = dc.h! - (offset - dc.y!);
    const other = worldBands.find((w) => w.dc === 'other');
    if (other && remainder > 0 && spare > 1) {
      const share = (other.h! * remainder) / (other.v || 1);
      svg.appendChild(ribbon(593, offset + 1, spare - 2, 880, other.y! + 1, share - 2, dc.color));
    }
  });

  worldBands.forEach((w) => {
    svg.appendChild(bar(880, w));
    svg.appendChild(label(901, w.y! + w.h! / 2 + 3, `${w.name}  ${w.count}`, 'sankey-small'));
  });

  container.replaceChildren(svg);
}
