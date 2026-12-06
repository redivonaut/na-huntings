// Data for the network diagram: how a hunt report moves, left to right.
//
//   Source (S rank / Hunt train / Boss FATE, plus Discord and Faloop)
//     -> World & DC LS        (spotted and relayed locally first)
//     -> NA Relay Network     (the central hub — deliberately oversized)
//     -> Aether / Crystal / Dynamis / Primal
//
// That is the whole story: 11 nodes, 10 links. Everything is expressed as
// plain centres/sizes plus generated edge paths, so the same model could
// drive a canvas/WebGL/3D rendering later without changing the data.
// Positions are SVG user units; (x, y) is the node centre. The viewBox is
// derived from the node bounds (VIEW_RECT below), not fixed.

import type { DcKey } from './site';

export type NodeKind = 'source' | 'platform' | 'local' | 'hub' | 'dc';
export type HuntType = 'srank' | 'train' | 'boss';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  /** Pill/card size. The hub is a circle and uses `r` instead. */
  w: number;
  h: number;
  r: number;
  lines: string[];
  note: string;
  huntType?: HuntType;
  dc?: DcKey;
}

export interface GraphLink {
  id: string;
  from: string;
  to: string;
  d: string;
  /** `in` = up to the hub, `out` = hub to a data center. */
  dir: 'in' | 'out';
  huntType?: HuntType;
  dc?: DcKey;
}

// The hub sits at the centre of the node field (see VIEW_RECT below).
export const HUB = { x: 590, y: 250, r: 78 };

const SOURCES: Array<{ id: string; huntType: HuntType; label: string; y: number; note: string }> = [
  {
    id: 's-rank',
    huntType: 'srank',
    label: 'S RANK',
    y: 82,
    note: 'An S rank is spotted on a world. Its World & DC linkshell picks it up first.',
  },
  {
    id: 'hunt-train',
    huntType: 'train',
    label: 'HUNT TRAIN',
    y: 166,
    note: 'A hunt train is announced. Its World & DC linkshell picks it up first.',
  },
  {
    id: 'boss-fate',
    huntType: 'boss',
    label: 'BOSS FATE',
    y: 250,
    note: 'A Boss FATE spawns. Its World & DC linkshell picks it up first.',
  },
];

// Places a report may be spotted before the local linkshell relays it.
// Rendered as neutral dashed pills so they read as channels, not hunt types.
const PLATFORMS: Array<{ id: string; label: string; y: number; note: string }> = [
  {
    id: 'discord',
    label: 'DISCORD',
    y: 334,
    note: 'A report spotted on Discord enters the same way: through the World & DC linkshell.',
  },
  {
    id: 'faloop',
    label: 'FALOOP',
    y: 418,
    note: 'A report spotted on Faloop enters the same way: through the World & DC linkshell.',
  },
];

const DATA_CENTERS: Array<{ dc: DcKey; name: string; y: number }> = [
  { dc: 'aether', name: 'AETHER', y: 100 },
  { dc: 'crystal', name: 'CRYSTAL', y: 190 },
  { dc: 'dynamis', name: 'DYNAMIS', y: 310 },
  { dc: 'primal', name: 'PRIMAL', y: 400 },
];

export const NODES: GraphNode[] = [
  ...SOURCES.map(s => ({
    id: s.id,
    kind: 'source' as const,
    x: 118,
    y: s.y,
    w: 172,
    h: 54,
    r: 0,
    lines: [s.label],
    note: s.note,
    huntType: s.huntType,
  })),
  ...PLATFORMS.map(p => ({
    id: p.id,
    kind: 'platform' as const,
    x: 118,
    y: p.y,
    w: 172,
    h: 54,
    r: 0,
    lines: [p.label],
    note: p.note,
  })),
  {
    id: 'local-ls',
    kind: 'local',
    x: 350,
    y: 250,
    w: 162,
    h: 68,
    r: 0,
    lines: ['WORLD & DC LS'],
    note: "Relayers in that world's and data center's linkshells send the report onward.",
  },
  {
    id: 'hub',
    kind: 'hub',
    x: HUB.x,
    y: HUB.y,
    w: 0,
    h: 0,
    r: HUB.r,
    lines: ['NA RELAY', 'NETWORK'],
    note: 'The NA Relay Network receives the local report and sends it NA-wide.',
  },
  ...DATA_CENTERS.map(d => ({
    id: `dc-${d.dc}`,
    kind: 'dc' as const,
    x: 1010,
    y: d.y,
    w: 180,
    h: 52,
    r: 0,
    lines: [d.name],
    note: `The relay fans out to ${d.name.charAt(0) + d.name.slice(1).toLowerCase()}, where local relayers pick it up.`,
    dc: d.dc,
  })),
];

/**
 * Canvas bounds, derived from the nodes rather than fixed.
 * The SVG needs a viewBox to scale responsively, but it no longer puts a
 * ceiling on the layout: add a node and the canvas grows to fit it (plus
 * padding). Set PAD larger for more breathing room / future elements.
 */
const VIEW_PAD = 44;
export const VIEW_RECT = (() => {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const n of NODES) {
    // The hub's glow/orbit rings extend well past its core circle.
    const halfW = n.kind === 'hub' ? n.r + 48 : n.w / 2;
    const halfH = n.kind === 'hub' ? n.r + 48 : n.h / 2;
    minX = Math.min(minX, n.x - halfW);
    maxX = Math.max(maxX, n.x + halfW);
    minY = Math.min(minY, n.y - halfH);
    maxY = Math.max(maxY, n.y + halfH);
  }
  return {
    x: Math.round(minX - VIEW_PAD),
    y: Math.round(minY - VIEW_PAD),
    width: Math.round(maxX - minX + VIEW_PAD * 2),
    height: Math.round(maxY - minY + VIEW_PAD * 2),
  };
})();
export const VIEW_BOX = `${VIEW_RECT.x} ${VIEW_RECT.y} ${VIEW_RECT.width} ${VIEW_RECT.height}`;

const byId = (id: string) => NODES.find(n => n.id === id)!;

const rectRight = (n: GraphNode) => ({ x: n.x + n.w / 2, y: n.y });
const rectLeft = (n: GraphNode) => ({ x: n.x - n.w / 2, y: n.y });

/** Trimmed start point on the hub circle, aimed at (tx, ty). */
function hubEdge(tx: number, ty: number, hub: GraphNode) {
  const dx = tx - hub.x;
  const dy = ty - hub.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: hub.x + (dx / len) * hub.r, y: hub.y + (dy / len) * hub.r };
}

/**
 * Path for a link between two nodes, by node kind (so new source, platform,
 * or DC nodes need no new branches). Used for the server render.
 */
// Where each inbound link lands on the local pill's left edge, spread out
// so the five curves don't merge into one dot-cluster at a single point.
// (Boss FATE is nudged off-centre so it doesn't form one straight axis
// through local -> hub.) Unknown future senders land at 0.
const LOCAL_IN_OFFSETS: Record<string, number> = {
  's-rank': -24,
  'hunt-train': -12,
  'boss-fate': 8,
  discord: 18,
  faloop: 28,
};

export function buildLinkD(link: Omit<GraphLink, 'd'>, getNode: (id: string) => GraphNode): string {
  const fromNode = getNode(link.from);
  const toNode = getNode(link.to);

  // Into the local linkshell (any source/platform kind): a smooth S-curve.
  // The endpoint is tucked 6 units inside the pill's opaque fill.
  if (toNode.kind === 'local') {
    const from = rectRight(fromNode);
    const to = {
      x: toNode.x - toNode.w / 2 + 6,
      y: toNode.y + (LOCAL_IN_OFFSETS[link.from] ?? 0),
    };
    const midX = (from.x + to.x) / 2;
    return `M${from.x} ${from.y} C${midX} ${from.y} ${midX} ${to.y} ${to.x} ${to.y}`;
  }

  // Local linkshell -> hub (any circular node): straight into its left edge.
  if (fromNode.kind === 'local') {
    const from = rectRight(fromNode);
    return `M${from.x} ${from.y} L${toNode.x - toNode.r} ${toNode.y}`;
  }

  // Hub -> out: trimmed spoke with a gentle fan bend.
  const to = rectLeft(toNode);
  const from = hubEdge(to.x, to.y, fromNode);
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)} C${from.x + 52} ${from.y.toFixed(1)} ${to.x - 52} ${to.y} ${to.x} ${to.y}`;
}

const LINK_DEFS: Array<Omit<GraphLink, 'd'>> = [
  // Sources converge on the local linkshell.
  ...SOURCES.map(s => ({
    id: `link-${s.id}-local`,
    from: s.id,
    to: 'local-ls',
    dir: 'in' as const,
    huntType: s.huntType,
  })),

  // Platforms converge on the local linkshell the same way.
  ...PLATFORMS.map(p => ({
    id: `link-${p.id}-local`,
    from: p.id,
    to: 'local-ls',
    dir: 'in' as const,
  })),

  // Local linkshell -> hub.
  { id: 'link-local-hub', from: 'local-ls', to: 'hub', dir: 'in' as const },

  // Hub -> each data center.
  ...DATA_CENTERS.map(d => ({
    id: `link-hub-${d.dc}`,
    from: 'hub',
    to: `dc-${d.dc}`,
    dir: 'out' as const,
    dc: d.dc,
  })),
];

export const LINKS: GraphLink[] = LINK_DEFS.map(def => ({
  ...def,
  d: buildLinkD(def, byId),
}));
