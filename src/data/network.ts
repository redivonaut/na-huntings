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
  sub?: boolean; // thinner secondary link
}

const HUB = { x: 530, y: 310, r: 78 };
const point = (radius: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return {
    x: Math.round(HUB.x + radius * Math.cos(a)),
    y: Math.round(HUB.y + radius * Math.sin(a)),
  };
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
  {
    id: 's-rank',
    kind: 'source',
    x: 70,
    y: 150,
    r: 38,
    lines: ['S RANK'],
    note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.',
  },
  {
    id: 'hunt-train',
    kind: 'source',
    x: 70,
    y: 310,
    r: 38,
    lines: ['HUNT', 'TRAIN'],
    note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.',
  },
  {
    id: 'boss-fate',
    kind: 'source',
    x: 70,
    y: 470,
    r: 38,
    lines: ['BOSS', 'FATE'],
    note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.',
  },

  // Eight worlds reporting in
  ...[70, 138, 206, 274, 342, 410, 478, 546].map((y, i) => ({
    id: `world-${i + 1}`,
    kind: 'world' as const,
    x: 215,
    y,
    r: 24,
    lines: ['WORLD'],
    note: 'The report is tied to the world where the hunt appeared.',
  })),

  // Inbound data center
  {
    id: 'dc-in',
    kind: 'dc',
    x: 385,
    y: 310,
    r: 43,
    lines: ['DATA', 'CENTER'],
    note: 'The world’s data center is identified before the report reaches the hub.',
  },

  // External sources above and below the hub
  {
    id: 'discord',
    kind: 'platform',
    x: HUB.x,
    y: 105,
    r: 32,
    lines: ['DISCORD'],
    note: 'Discord can announce hunt trains, which then enter the relay network.',
  },
  {
    id: 'faloop',
    kind: 'platform',
    x: HUB.x,
    y: 515,
    r: 32,
    lines: ['FALOOP'],
    note: 'Faloop can announce S ranks and Boss FATEs, which then enter the relay network.',
  },

  // Hub
  {
    id: 'hub',
    kind: 'hub',
    ...HUB,
    lines: ['NA RELAY', 'NETWORK'],
    note: 'The NA Relay Network receives the report and fans it out across North America.',
  },

  // Output data centers, worlds and channels placed on a radial fan
  ...DC_ANGLES.flatMap((angle, i) => {
    const dc = point(190, angle);
    const world = point(300, angle);
    const leaves =
      i < 3
        ? ([
            ['ls', -6],
            ['ls', 3],
            ['nn', 12],
          ] as const)
        : ([
            ['ls', -6],
            ['ls', 3],
          ] as const);
    return [
      {
        id: `dc-${i + 1}`,
        kind: 'dc' as const,
        x: dc.x,
        y: dc.y,
        r: 38,
        lines: [DC_NAMES[i]],
        note: `The hub sends the relay out through ${DC_NAMES[i].charAt(0) + DC_NAMES[i].slice(1).toLowerCase()}.`,
      },
      {
        id: `out-world-${i + 1}`,
        kind: 'world' as const,
        x: world.x,
        y: world.y,
        r: 27,
        lines: ['WORLD'],
        note: 'Relayers on each world receive the relay for their local community.',
      },
      ...leaves.map(([kind, off], j) => {
        const p = point(350, angle + off);
        return {
          id: `${kind === 'nn' ? 'nn' : 'ls'}-${i + 1}${j}`,
          kind: 'leaf' as const,
          x: p.x,
          y: p.y,
          r: 14,
          lines: [kind === 'nn' ? 'NN' : 'LS'],
          note:
            kind === 'nn'
              ? 'The Novice Network — at most one per world — is an optional local channel.'
              : 'Local linkshells — multiple per world — carry the relay to players.',
          parent: `out-world-${i + 1}`,
        };
      }),
    ];
  }),
];

const byId = (id: string) => NODES.find(n => n.id === id)!;

const SOURCE_IDS = ['s-rank', 'hunt-train', 'boss-fate'];
const WORLD_IDS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `world-${i}`);

export const LINKS: GraphLink[] = [
  // Every hunt type can be reported from every world.
  ...SOURCE_IDS.flatMap(from => {
    const source = byId(from);
    return WORLD_IDS.map(to => ({
      from,
      to,
      d: `M${source.x + source.r} ${source.y} C${source.x + source.r + 34} ${source.y} ${191 - 34} ${byId(to).y} 191 ${byId(to).y}`,
      dir: 'in' as const,
      sub: true,
    }));
  }),

  // Eight worlds converge on the inbound data center, then the hub.
  ...WORLD_IDS.map(from => {
    const world = byId(from);
    return {
      from,
      to: 'dc-in',
      d: `M${world.x + world.r} ${world.y} C280 ${world.y} 315 310 342 310`,
      dir: 'in' as const,
    };
  }),
  { from: 'dc-in', to: 'hub', d: 'M428 310 C436 310 444 310 452 310', dir: 'in' },

  // External platforms can announce specific hunt types, and feed the hub directly.
  {
    from: 'discord',
    to: 'hub',
    d: `M${HUB.x} 137 C${HUB.x} 162 ${HUB.x} 192 ${HUB.x} ${HUB.y - HUB.r}`,
    dir: 'external',
  },
  {
    from: 'faloop',
    to: 'hub',
    d: `M${HUB.x} 483 C${HUB.x} 458 ${HUB.x} 428 ${HUB.x} ${HUB.y + HUB.r}`,
    dir: 'external',
  },
  {
    from: 'discord',
    to: 'hunt-train',
    d: 'M498 105 C350 65 200 130 108 292',
    dir: 'external',
    sub: true,
  },
  {
    from: 'faloop',
    to: 'boss-fate',
    d: 'M498 515 C350 560 200 525 112 480',
    dir: 'external',
    sub: true,
  },
  {
    from: 'faloop',
    to: 's-rank',
    d: 'M498 515 C300 605 40 520 45 185',
    dir: 'external',
    sub: true,
  },

  // Radial fan out: hub -> DC -> world -> channels
  ...DC_ANGLES.flatMap((_, i) => {
    const dc = byId(`dc-${i + 1}`);
    const world = byId(`out-world-${i + 1}`);
    const leaves = NODES.filter(n => n.parent === world.id);
    return [
      { from: 'hub', to: dc.id, d: spoke(byId('hub'), dc), dir: 'out' as const },
      { from: dc.id, to: world.id, d: spoke(dc, world), dir: 'out' as const },
      ...leaves.map(leaf => ({
        from: world.id,
        to: leaf.id,
        d: spoke(world, leaf, 0.02),
        dir: 'out' as const,
      })),
    ];
  }),
];
