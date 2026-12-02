// Starlight Celebration 2026 — GPose gallery data
// Photos taken by volunteers during the hunt trains.
// Add new entries here as volunteers submit pictures; each entry is one photo.
//
// Fields:
//   id      — stable identifier, used in markup and any future anchors
//   src     — image URL or data URI (placeholder SVGs used for the demo)
//   alt     — image alt text
//   date    — ISO date the photo was taken (YYYY-MM-DD)
//   credit  — photographer (volunteer) name
//   world   — FFXIV world the photo was taken on (matches src/data/site.ts WORLDS)
//   caption — optional short description of the scene

export interface GPose {
  id: string;
  src: string;
  alt: string;
  date: string;
  credit: string;
  world: string;
  caption?: string;
}

// Inline placeholder photo SVGs in the starlight palette (evergreen/gold/cream)
// so the gallery is viewable immediately with no real assets.
const placeholder = (label: string, accent: string): string =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 500'%3E%3Crect width='400' height='500' fill='%2314241a'/%3E%3Crect x='40' y='40' width='320' height='420' fill='none' stroke='${accent}' stroke-width='3' rx='8'/%3E%3Ccircle cx='200' cy='140' r='45' fill='none' stroke='${accent}' stroke-width='2'/%3E%3Cpath d='M170 140 L200 110 L230 140' fill='none' stroke='${accent}' stroke-width='2' stroke-linecap='round'/%3E%3Ctext x='200' y='260' font-family='serif' font-size='16' fill='%23bac4ae' text-anchor='middle'%3E${label}%3C/text%3E%3Ctext x='200' y='290' font-family='monospace' font-size='12' fill='%237a5230' text-anchor='middle'%3Eplaceholder%3C/text%3E%3C/svg%3E`;

export const GPOSSES: GPose[] = [
  {
    id: 'gpose-001',
    src: placeholder('Midgardsormr dawn', '#e0bb66'),
    alt: 'Volunteer posing with Midgardsormr mount at dawn',
    date: '2026-12-18',
    credit: 'Takeru Yamato',
    world: 'Midgardsormr',
    caption: 'Morning train, first departure — glam check before the A marks.',
  },
  {
    id: 'gpose-002',
    src: placeholder('Siren evening glam', '#8f2f2f'),
    alt: 'Group photo on Siren at the evening train',
    date: '2026-12-19',
    credit: 'Hyacinthus Verlies',
    world: 'Siren',
    caption: 'Evening train group shot at the photoshoot spot near the aetheryte.',
  },
  {
    id: 'gpose-003',
    src: placeholder('A rank takedown', '#e0bb66'),
    alt: 'Volunteers celebrating an A rank kill',
    date: '2026-12-20',
    credit: 'Revo Lockheart',
    world: 'Gilgamesh',
    caption: 'Candid mid-train shot right after an A rank went down.',
  },
  {
    id: 'gpose-004',
    src: placeholder('Christmas Eve gifts', '#8f2f2f'),
    alt: 'Gift-giving at the Christmas Eve train',
    date: '2026-12-24',
    credit: 'Takeru Yamato',
    world: 'Midgardsormr',
    caption: 'Starlight gifts handed out after the Christmas Eve departure.',
  },
  {
    id: 'gpose-005',
    src: placeholder('Christmas Day finale', '#e0bb66'),
    alt: 'Final group photo on Christmas Day',
    date: '2026-12-25',
    credit: 'Hyacinthus Verlies',
    world: 'Siren',
    caption: 'Last train of the event — the full group in holiday glam.',
  },
  {
    id: 'gpose-006',
    src: placeholder('Chocobo break', '#8f2f2f'),
    alt: 'Volunteer and chocobo posing together',
    date: '2026-12-19',
    credit: 'Revo Lockheart',
    world: 'Gilgamesh',
    caption: '/sit + jump trick to reset the pose before the group shot.',
  },
  {
    id: 'gpose-007',
    src: placeholder('Aetheryte gathering', '#e0bb66'),
    alt: 'Attendees gathering at the aetheryte',
    date: '2026-12-20',
    credit: 'Takeru Yamato',
    world: 'Midgardsormr',
    caption: 'Latecomers joining the photoshoot spot after train end.',
  },
  {
    id: 'gpose-008',
    src: placeholder('Shaders at night', '#8f2f2f'),
    alt: 'Night photoshoot with shaders enabled',
    date: '2026-12-21',
    credit: 'Hyacinthus Verlies',
    world: 'Siren',
    caption: 'Shaders allowed during the 2–3 minute photoshoot window.',
  },
];
