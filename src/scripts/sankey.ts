// Sankey diagram for the Statistics section: the NA Relay Network splits into
// the four data centers, which feed every world they cover. Ribbon width is
// proportional to real relayer counts from the sheet. Within each data center,
// worlds with fewer than five relayers fold into one "Other worlds" band that
// stays inside its own group, so ribbons never cross.
import { dcChartColor, dcKey, type Stats, type WorldStat } from '../data/stats';

const NS = 'http://www.w3.org/2000/svg';
const W = 1100;
const BASE_H = 470;
const TOP = 28;
const BOTTOM = 14;

const HUB_X = 70;
const DC_X = 380;
const WORLD_X = 740;
const BAR_W = 13;
const LABEL_GAP = 8;
const MIN_WORLD = 5;

interface Band {
  name: string;
  v: number;
  color: string;
  dc?: string;
  y?: number;
  h?: number;
}

interface WorldBand extends Band {
  count: number;
  dcName: string;
  small?: WorldStat[];
  first?: number;
  showLabel?: boolean;
}

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(NS, name);
  for (const key in attrs) node.setAttribute(key, String(attrs[key]));
  return node;
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c
  );
}

// A single tooltip node, reused across redraws and positioned in viewport
// coordinates so it is unaffected by the diagram's horizontal scroll.
let tipEl: HTMLDivElement | null = null;
function tooltipEl(): HTMLDivElement {
  if (!tipEl || !tipEl.isConnected) {
    tipEl = document.createElement('div');
    tipEl.className = 'sankey-tip';
    tipEl.hidden = true;
    tipEl.setAttribute('role', 'status');
    document.body.appendChild(tipEl);
  }
  return tipEl;
}

function bindTip(node: SVGElement, text: string, detail: string): void {
  node.setAttribute('tabindex', '0');
  // The diagram is a list of bars, not a single image, so its focusable bars
  // and their labels stay exposed to assistive technology.
  node.setAttribute('role', 'listitem');
  node.setAttribute('aria-label', `${text}. ${detail}`);
  const show = (x: number, y: number) => {
    const tip = tooltipEl();
    tip.innerHTML = `<strong>${escapeHtml(text)}</strong><span>${escapeHtml(detail)}</span>`;
    tip.hidden = false;
    tip.style.left = `${Math.round(x)}px`;
    tip.style.top = `${Math.round(y)}px`;
  };
  const hide = () => {
    tooltipEl().hidden = true;
  };
  node.addEventListener('mouseenter', event => {
    const e = event as MouseEvent;
    show(e.clientX, e.clientY);
  });
  node.addEventListener('mousemove', event => {
    const e = event as MouseEvent;
    show(e.clientX, e.clientY);
  });
  node.addEventListener('mouseleave', hide);
  node.addEventListener('focus', () => {
    const rect = node.getBoundingClientRect();
    show(rect.left + rect.width + 10, rect.top + rect.height / 2);
  });
  node.addEventListener('blur', hide);
}

function layout(nodes: Band[], gap: number, height: number): Band[] {
  const total = nodes.reduce((sum, n) => sum + n.v, 0) || 1;
  const usable = height - TOP - BOTTOM - gap * Math.max(0, nodes.length - 1);
  let y = TOP;
  nodes.forEach(n => {
    n.h = (usable * n.v) / total;
    n.y = y;
    y += n.h + gap;
  });
  return nodes;
}

function ribbon(
  x1: number,
  s: number,
  h1: number,
  x2: number,
  t: number,
  h2: number,
  color: string
) {
  const mid = (x1 + x2) / 2;
  return el('path', {
    d: `M${x1} ${s} C${mid} ${s} ${mid} ${t} ${x2} ${t} L${x2} ${t + h2} C${mid} ${t + h2} ${mid} ${s + h1} ${x1} ${s + h1} Z`,
    fill: color,
    'fill-opacity': 0.32,
    stroke: color,
    'stroke-opacity': 0.5,
    'stroke-width': 0.6,
    'aria-hidden': 'true',
  });
}

function bar(x: number, band: Band) {
  return el('rect', {
    x,
    y: band.y!,
    width: BAR_W,
    height: Math.max(2, band.h!),
    fill: band.color,
    rx: 1,
  });
}

function label(x: number, y: number, text: string, cls: string, anchor = 'start') {
  // Decorative captions: each bar's aria-label carries the same information.
  const node = el('text', { x, y, class: cls, 'text-anchor': anchor, 'aria-hidden': 'true' });
  node.textContent = text;
  return node;
}

// Lays out the world labels in one pass, pushing a label down just enough to
// clear the one above it. Returns the lowest baseline so the caller can grow
// the viewBox if the data ever needs more room.
function placeText(worlds: WorldBand[]): number {
  let last = -Infinity;
  let bottom = 0;
  worlds.forEach(w => {
    const wanted = w.y! + w.h! / 2 + 3;
    const baseline = Math.max(wanted, last + 14);
    // The folded band always keeps its label; a regular world label pushed far
    // below its bar is dropped instead of mislabelling another world.
    w.showLabel = Boolean(w.small) || baseline - wanted <= 10;
    if (w.showLabel) {
      w.first = baseline;
      last = baseline;
    }
    bottom = Math.max(bottom, last);
  });
  return bottom;
}

export function drawSankey(container: HTMLElement, stats: Stats): void {
  // A redraw replaces the bars under the pointer, so their leave handlers never
  // fire; clear any tooltip left over from the previous diagram.
  if (tipEl) tipEl.hidden = true;

  // Debug: log DC data for Sankey
  if (import.meta.env.DEV) {
    console.debug(
      '[sankey] DC data:',
      stats.byDc.map(d => ({ dc: d.dc, relayers: d.relayers, color: dcChartColor(d.dc) }))
    );
  }

  const svg = el('svg', {
    role: 'list',
    'aria-label':
      'Sankey diagram of relayer coverage from the NA Relay Network through data centers to worlds',
  });
  svg.setAttribute('class', 'sankey-svg');

  // Data centers ordered by relayer count; worlds follow their data center so
  // ribbons stay grouped, then run largest-first within each group.
  const dcsBase = [...stats.byDc]
    .sort((a, b) => b.relayers - a.relayers)
    .map(d => ({ name: d.dc, v: d.relayers, color: dcChartColor(d.dc), dc: dcKey(d.dc) }));

  const populated = stats.worlds.filter(w => w.relayers > 0);
  const groups = dcsBase.map(dc => {
    const mine = populated.filter(w => dcKey(w.dc) === dc.dc);
    const large = mine.filter(w => w.relayers >= MIN_WORLD).sort((a, b) => b.relayers - a.relayers);
    const small = mine.filter(w => w.relayers < MIN_WORLD).sort((a, b) => b.relayers - a.relayers);
    return { dc, large, small, otherTotal: small.reduce((sum, w) => sum + w.relayers, 0) };
  });
  // A world whose data center has no summary row would otherwise vanish; keep
  // it in the world column (without an incoming ribbon) rather than drop it.
  const known = new Set(dcsBase.map(dc => dc.dc));
  const leftovers = populated
    .filter(w => !known.has(dcKey(w.dc)))
    .sort((a, b) => b.relayers - a.relayers);

  const bands: WorldBand[] = [
    ...groups.flatMap(({ dc, large, small, otherTotal }) => [
      ...large.map(w => ({
        name: w.world,
        v: w.relayers,
        color: dcChartColor(w.dc),
        dc: dc.dc,
        count: w.relayers,
        dcName: dc.name,
      })),
      ...(otherTotal
        ? [
            {
              name: 'Other worlds',
              v: otherTotal,
              color: dc.color,
              dc: dc.dc,
              count: otherTotal,
              dcName: dc.name,
              small,
            },
          ]
        : []),
    ]),
    ...leftovers.map(w => ({
      name: w.world,
      v: w.relayers,
      color: dcChartColor(w.dc),
      dc: dcKey(w.dc),
      count: w.relayers,
      dcName: w.dc,
    })),
  ];

  // Grow the viewBox until the labels that can fit are visible. Growing by a
  // percentage keeps the diagram compact for typical data and still converges
  // when many worlds are covered.
  let H = BASE_H;
  let worlds: WorldBand[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    worlds = layout(bands, 2, H) as WorldBand[];
    const bottom = placeText(worlds);
    if (bottom <= H - BOTTOM) break;
    H = Math.ceil(Math.max(bottom + BOTTOM + 8, H * 1.15));
  }
  const dcs = layout(dcsBase, 14, H);
  const hubHeight = H - TOP - BOTTOM;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  svg.appendChild(label(HUB_X, 18, 'NETWORK', 'sankey-head'));
  svg.appendChild(label(DC_X, 18, 'DATA CENTER', 'sankey-head'));
  svg.appendChild(label(WORLD_X, 18, 'WORLD', 'sankey-head'));

  const dcTotal = dcs.reduce((sum, d) => sum + d.v, 0) || 1;
  const networkTotal = stats.totalRelayers || dcTotal;

  // Hub -> data centers.
  let hubOffset = TOP;
  dcs.forEach(dc => {
    const share = (hubHeight * dc.v) / dcTotal;
    svg.appendChild(
      ribbon(
        HUB_X + BAR_W,
        hubOffset + 1,
        Math.max(1, share - 2),
        DC_X,
        dc.y! + 1,
        Math.max(1, dc.h! - 2),
        dc.color
      )
    );
    hubOffset += share;
  });

  // Data centers -> their worlds, in the same order as the world bands so the
  // folded band stays inside its data center's slice.
  dcs.forEach(dc => {
    const members = worlds.filter(w => w.dc === dc.dc);
    // Normalise against the worlds' own total so a stale data-center summary
    // row can never push the last ribbon into the next group.
    const memberTotal = members.reduce((sum, w) => sum + w.v, 0) || dc.v || 1;
    let offset = dc.y!;
    members.forEach(w => {
      const share = Math.min((dc.h! * w.v) / memberTotal, dc.y! + dc.h! - offset);
      svg.appendChild(
        ribbon(
          DC_X + BAR_W,
          offset + 1,
          Math.max(1, share - 2),
          WORLD_X,
          w.y! + 1,
          Math.max(1, w.h! - 2),
          dc.color
        )
      );
      offset += Math.max(0, share);
    });
  });

  // Hub bar with its rotated name.
  const hubBar = bar(HUB_X, {
    name: 'NA Relay Network',
    v: dcTotal,
    color: 'var(--accent)',
    y: TOP,
    h: hubHeight,
  });
  bindTip(hubBar, 'NA Relay Network', `${networkTotal} relayers across ${dcs.length} data centers`);
  svg.appendChild(hubBar);
  const hubCenter = TOP + hubHeight / 2;
  const hubText = label(HUB_X - LABEL_GAP, hubCenter, 'NA RELAY NETWORK', 'sankey-label', 'middle');
  hubText.setAttribute('transform', `rotate(-90 ${HUB_X - LABEL_GAP} ${hubCenter})`);
  svg.appendChild(hubText);

  dcs.forEach(dc => {
    const dcBar = bar(DC_X, dc);
    const share = networkTotal ? (dc.v / networkTotal) * 100 : 0;
    bindTip(
      dcBar,
      dc.name,
      `${dc.v} relayer${dc.v === 1 ? '' : 's'} · ${share.toFixed(1)}% of network`
    );
    svg.appendChild(dcBar);
    svg.appendChild(
      label(DC_X + BAR_W + LABEL_GAP, dc.y! + dc.h! / 2 + 3, `${dc.name}  ${dc.v}`, 'sankey-label')
    );
  });

  // World bands. Worlds too thin to label still render as a visible hairline.
  worlds.forEach(w => {
    const rect = bar(WORLD_X, w);
    const detail = w.small
      ? `${w.count} relayers across ${w.small.length} worlds`
      : `${w.count} relayer${w.count === 1 ? '' : 's'} · ${((w.count / (networkTotal || 1)) * 100).toFixed(1)}% of network`;
    bindTip(rect, w.small ? `Other ${w.dcName} worlds` : w.name, detail);
    svg.appendChild(rect);
  });

  worlds.forEach(w => {
    if (!w.showLabel) return;
    const text = w.small ? 'Other' : `${w.name}  ${w.count}`;
    svg.appendChild(label(WORLD_X + BAR_W + LABEL_GAP, w.first!, text, 'sankey-small'));
  });

  container.replaceChildren(svg);
}
