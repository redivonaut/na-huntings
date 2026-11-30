// Data for the directed network diagram. Positions are in the SVG viewBox
// (1100 x 620). The left half stays layered (source -> world -> data center),
// while the right half fans out radially around a large central hub.

export type NodeKind = 'source' | 'platform' | 'world' | 'dc' | 'hub' | 'leaf';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  r: number;
  lines: string[];
  note: string;
  parent?: string;
}

export interface GraphLink {
  from: string;
  to: string;
  d: string;
  dir: 'in' | 'out' | 'external';
}

const HUB = { x: 530, y: 310, r: 78 };
const point = (radius: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: Math.round(HUB.x + radius * Math.cos(a)), y: Math.round(HUB.y + radius * Math.sin(a)) };
};

// Straight spoke between two nodes, trimmed to their edges with a slight bend.
function spoke(a: GraphNode, b: GraphNode, bend = 0.08): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const x1 = a.x + ux * a.r;
  const y1 = a.y + uy * a.r;
  const x2 = b.x - ux * b.r;
  const y2 = b.y - uy * b.r;
  const mx = (x1 + x2) / 2 - bend * dy;
  const my = (y1 + y2) / 2 + bend * dx;
  return `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
}

const DC_ANGLES = [-45, -15, 15, 45];
const DC_NAMES = ['AETHER', 'CRYSTAL', 'DYNAMIS', 'PRIMAL'];

export const NODES: GraphNode[] = [
  // Sources (layered, left)
  { id: 's-rank', kind: 'source', x: 70, y: 175, r: 40, lines: ['S RANK'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },
  { id: 'hunt-train', kind: 'source', x: 60, y: 317, r: 40, lines: ['HUNT', 'TRAIN'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },
  { id: 'boss-fate', kind: 'source', x: 74, y: 457, r: 40, lines: ['BOSS', 'FATE'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },

  // Worlds reporting in
  { id: 'world-a', kind: 'world', x: 220, y: 144, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-b', kind: 'world', x: 205, y: 256, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-c', kind: 'world', x: 245, y: 370, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-d', kind: 'world', x: 215, y: 495, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },

  // Inbound data center
  { id: 'dc-in', kind: 'dc', x: 385, y: 310, r: 43, lines: ['DATA', 'CENTER'], note: 'The world’s data center is identified before the report reaches the hub.' },

  // External sources above and below the hub
  { id: 'discord', kind: 'platform', x: HUB.x, y: 105, r: 32, lines: ['DISCORD'], note: 'Discord is an external source: reports and requests can enter the network there.' },
  { id: 'faloop', kind: 'platform', x: HUB.x, y: 515, r: 32, lines: ['FALOOP'], note: 'Faloop is an external source: hunt information can enter the network there too.' },

  // Hub
  { id: 'hub', kind: 'hub', ...HUB, lines: ['NA RELAY', 'NETWORK'], note: 'The NA Relay Network receives the report and fans it out across North America.' },

  // Output data centers, worlds and channels placed on a radial fan
  ...DC_ANGLES.flatMap((angle, i) => {
    const dc = point(190, angle);
    const world = point(300, angle);
    const leaves = i < 3
      ? [['ls', -6], ['ls', 3], ['nn', 12]] as const
      : [['ls', -6], ['ls', 3]] as const;
    return [
      {
        id: `dc-${i + 1}`,
        kind: 'dc' as const,
        x: dc.x, y: dc.y, r: 38,
        lines: [DC_NAMES[i]],
        note: `The hub sends the relay out through ${DC_NAMES[i].charAt(0) + DC_NAMES[i].slice(1).toLowerCase()}.`,
      },
      {
        id: `out-world-${i + 1}`,
        kind: 'world' as const,
        x: world.x, y: world.y, r: 27,
        lines: ['WORLD'],
        note: 'Relayers on each world receive the relay for their local community.',
      },
      ...leaves.map(([kind, off], j) => {
        const p = point(350, angle + off);
        return {
          id: `${kind === 'nn' ? 'nn' : 'ls'}-${i + 1}${j}`,
          kind: 'leaf' as const,
          x: p.x, y: p.y, r: 14,
          lines: [kind === 'nn' ? 'NN' : 'LS'],
          note: kind === 'nn'
            ? 'The Novice Network — at most one per world — is an optional local channel.'
            : 'Local linkshells — multiple per world — carry the relay to players.',
          parent: `out-world-${i + 1}`,
        };
      }),
    ];
  }),
];

const byId = (id: string) => NODES.find((n) => n.id === id)!;

export const LINKS: GraphLink[] = [
  // Inbound reports (layered, left)
  { from: 's-rank', to: 'world-a', d: 'M110 164 C140 152 158 142 190 144', dir: 'in' },
  { from: 's-rank', to: 'world-b', d: 'M108 186 C140 210 158 232 178 250', dir: 'in' },
  { from: 'hunt-train', to: 'world-b', d: 'M100 308 C130 300 152 280 176 263', dir: 'in' },
  { from: 'hunt-train', to: 'world-c', d: 'M100 326 C140 346 178 360 216 366', dir: 'in' },
  { from: 'boss-fate', to: 'world-c', d: 'M112 446 C150 430 185 405 216 382', dir: 'in' },
  { from: 'boss-fate', to: 'world-d', d: 'M114 468 C145 480 160 490 186 490', dir: 'in' },
  { from: 'world-a', to: 'dc-in', d: 'M250 148 C290 170 330 225 355 278', dir: 'in' },
  { from: 'world-b', to: 'dc-in', d: 'M234 258 C280 268 318 286 343 298', dir: 'in' },
  { from: 'world-c', to: 'dc-in', d: 'M273 372 C300 364 330 350 345 322', dir: 'in' },
  { from: 'world-d', to: 'dc-in', d: 'M243 478 C295 460 330 390 356 340', dir: 'in' },
  { from: 'dc-in', to: 'hub', d: 'M428 310 C436 310 444 310 452 310', dir: 'in' },

  // External sources into the hub
  { from: 'discord', to: 'hub', d: `M${HUB.x} 137 C${HUB.x} 162 ${HUB.x} 192 ${HUB.x} ${HUB.y - HUB.r}`, dir: 'external' },
  { from: 'faloop', to: 'hub', d: `M${HUB.x} 483 C${HUB.x} 458 ${HUB.x} 428 ${HUB.x} ${HUB.y + HUB.r}`, dir: 'external' },

  // Radial fan out: hub -> DC -> world -> channels
  ...DC_ANGLES.flatMap((_, i) => {
    const dc = byId(`dc-${i + 1}`);
    const world = byId(`out-world-${i + 1}`);
    const leaves = NODES.filter((n) => n.parent === world.id);
    return [
      { from: 'hub', to: dc.id, d: spoke(byId('hub'), dc), dir: 'out' as const },
      { from: dc.id, to: world.id, d: spoke(dc, world), dir: 'out' as const },
      ...leaves.map((leaf) => ({
        from: world.id,
        to: leaf.id,
        d: spoke(world, leaf, 0.02),
        dir: 'out' as const,
      })),
    ];
  }),
];
