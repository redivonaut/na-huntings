// Data for the directed network diagram. Positions are in the SVG viewBox
// (1000 x 530). Keeping nodes and links here makes the graph easy to adjust
// without editing markup, and lets the client highlight connections.

export type NodeKind = 'source' | 'world' | 'dc' | 'hub' | 'leaf';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  r: number;
  lines: string[];
  note: string;
  parent?: string; // leaf -> its output world
}

export interface GraphLink {
  from: string;
  to: string;
  d: string;
  dir: 'in' | 'out';
}

export const STAGES = [
  { n: '01', label: 'SOURCE', x: 70 },
  { n: '02', label: 'WORLD', x: 225 },
  { n: '03', label: 'DATA CENTER', x: 385 },
  { n: '04', label: 'RELAY HUB', x: 520 },
  { n: '05', label: 'DATA CENTER', x: 660 },
  { n: '06', label: 'WORLD', x: 790 },
  { n: '07', label: 'CHANNELS', x: 920 },
];

export const NODES: GraphNode[] = [
  // 01 Sources
  { id: 's-rank', kind: 'source', x: 70, y: 115, r: 40, lines: ['S RANK'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },
  { id: 'hunt-train', kind: 'source', x: 60, y: 257, r: 40, lines: ['HUNT', 'TRAIN'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },
  { id: 'boss-fate', kind: 'source', x: 74, y: 397, r: 40, lines: ['BOSS', 'FATE'], note: 'A hunt report starts here: an S rank, a hunt train or a Boss FATE.' },

  // 02 Worlds reporting in
  { id: 'world-a', kind: 'world', x: 220, y: 84, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-b', kind: 'world', x: 205, y: 196, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-c', kind: 'world', x: 245, y: 310, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },
  { id: 'world-d', kind: 'world', x: 215, y: 435, r: 30, lines: ['WORLD'], note: 'The report is tied to the world where the hunt appeared.' },

  // 03 Inbound data center
  { id: 'dc-in', kind: 'dc', x: 385, y: 250, r: 43, lines: ['DATA', 'CENTER'], note: 'The world’s data center is identified before the report reaches the hub.' },

  // 04 Hub
  { id: 'hub', kind: 'hub', x: 520, y: 250, r: 66, lines: ['NA RELAY', 'NETWORK'], note: 'The NA Relay Network receives the report and fans it out across North America.' },

  // 05 Outbound data centers
  { id: 'dc-1', kind: 'dc', x: 656, y: 103, r: 28, lines: ['DC'], note: 'The hub sends the relay out through each North American data center.' },
  { id: 'dc-2', kind: 'dc', x: 665, y: 209, r: 28, lines: ['DC'], note: 'The hub sends the relay out through each North American data center.' },
  { id: 'dc-3', kind: 'dc', x: 650, y: 314, r: 28, lines: ['DC'], note: 'The hub sends the relay out through each North American data center.' },
  { id: 'dc-4', kind: 'dc', x: 660, y: 417, r: 28, lines: ['DC'], note: 'The hub sends the relay out through each North American data center.' },

  // 06 Output worlds
  { id: 'out-world-1', kind: 'world', x: 790, y: 90, r: 27, lines: ['WORLD'], note: 'Relayers on each world receive the relay for their local community.' },
  { id: 'out-world-2', kind: 'world', x: 781, y: 200, r: 27, lines: ['WORLD'], note: 'Relayers on each world receive the relay for their local community.' },
  { id: 'out-world-3', kind: 'world', x: 796, y: 322, r: 27, lines: ['WORLD'], note: 'Relayers on each world receive the relay for their local community.' },
  { id: 'out-world-4', kind: 'world', x: 786, y: 440, r: 27, lines: ['WORLD'], note: 'Relayers on each world receive the relay for their local community.' },

  // 07 Channels — multiple linkshells and at most one Novice Network per world
  { id: 'ls-1a', kind: 'leaf', x: 918, y: 54, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-1' },
  { id: 'ls-1b', kind: 'leaf', x: 918, y: 100, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-1' },
  { id: 'nn-1', kind: 'leaf', x: 918, y: 138, r: 14, lines: ['NN'], note: 'The Novice Network — at most one per world — is an optional local channel.', parent: 'out-world-1' },
  { id: 'ls-2a', kind: 'leaf', x: 918, y: 174, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-2' },
  { id: 'ls-2b', kind: 'leaf', x: 918, y: 216, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-2' },
  { id: 'nn-2', kind: 'leaf', x: 918, y: 252, r: 14, lines: ['NN'], note: 'The Novice Network — at most one per world — is an optional local channel.', parent: 'out-world-2' },
  { id: 'ls-3a', kind: 'leaf', x: 918, y: 302, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-3' },
  { id: 'ls-3b', kind: 'leaf', x: 918, y: 342, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-3' },
  { id: 'nn-3', kind: 'leaf', x: 918, y: 378, r: 14, lines: ['NN'], note: 'The Novice Network — at most one per world — is an optional local channel.', parent: 'out-world-3' },
  { id: 'ls-4a', kind: 'leaf', x: 918, y: 424, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-4' },
  { id: 'ls-4b', kind: 'leaf', x: 918, y: 466, r: 14, lines: ['LS'], note: 'Local linkshells — multiple per world — carry the relay to players.', parent: 'out-world-4' },
];

export const LINKS: GraphLink[] = [
  { from: 's-rank', to: 'world-a', d: 'M110 104 C140 92 158 82 190 84', dir: 'in' },
  { from: 's-rank', to: 'world-b', d: 'M108 126 C140 150 158 172 178 190', dir: 'in' },
  { from: 'hunt-train', to: 'world-b', d: 'M100 248 C130 240 152 220 176 203', dir: 'in' },
  { from: 'hunt-train', to: 'world-c', d: 'M100 266 C140 286 178 300 216 306', dir: 'in' },
  { from: 'boss-fate', to: 'world-c', d: 'M112 386 C150 370 185 345 216 322', dir: 'in' },
  { from: 'boss-fate', to: 'world-d', d: 'M114 408 C145 420 160 430 186 430', dir: 'in' },
  { from: 'world-a', to: 'dc-in', d: 'M250 88 C290 110 330 165 355 218', dir: 'in' },
  { from: 'world-b', to: 'dc-in', d: 'M234 198 C280 208 318 226 343 238', dir: 'in' },
  { from: 'world-c', to: 'dc-in', d: 'M273 306 C300 298 330 284 345 266', dir: 'in' },
  { from: 'world-d', to: 'dc-in', d: 'M243 418 C295 400 330 330 356 284', dir: 'in' },
  { from: 'dc-in', to: 'hub', d: 'M428 250 C438 250 444 250 452 250', dir: 'in' },

  { from: 'hub', to: 'dc-1', d: 'M588 230 C606 200 612 140 628 105', dir: 'out' },
  { from: 'hub', to: 'dc-2', d: 'M590 244 C610 230 620 216 636 207', dir: 'out' },
  { from: 'hub', to: 'dc-3', d: 'M590 256 C610 268 618 292 622 306', dir: 'out' },
  { from: 'hub', to: 'dc-4', d: 'M586 270 C606 310 622 380 632 410', dir: 'out' },
  { from: 'dc-1', to: 'out-world-1', d: 'M682 100 C710 92 736 86 762 88', dir: 'out' },
  { from: 'dc-2', to: 'out-world-2', d: 'M693 206 C718 202 732 200 754 199', dir: 'out' },
  { from: 'dc-3', to: 'out-world-3', d: 'M677 312 C710 316 740 318 768 320', dir: 'out' },
  { from: 'dc-4', to: 'out-world-4', d: 'M687 418 C712 428 734 436 758 440', dir: 'out' },
];

// Curved link from a world node to one of its channel leaves.
export function leafPath(world: GraphNode, leaf: GraphNode): string {
  const x1 = world.x + world.r;
  const x2 = leaf.x - leaf.r;
  const mid = (x1 + x2) / 2;
  return `M${x1} ${world.y} C${mid} ${world.y} ${mid} ${leaf.y} ${x2} ${leaf.y}`;
}
