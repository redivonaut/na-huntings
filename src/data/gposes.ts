// Starlight Celebration 2026 — GPose gallery data
// Photos taken by volunteers during the hunt trains.
// Add real photos here as volunteers submit them.
//
// Fields:
//   id        — stable identifier, matches the public/gposes/<id>.<ext> file (served as .webp)
//   title     — display title for the gallery card and lightbox
//   category  — filter category (glamour | photoshoot | candid | mount)
//   shot      — shot type label shown on the card overlay
//   src       — image URL, served from /gposes/
//   note      — short caption shown in the lightbox
//   photographer — volunteer photographer credit

export type GPoseCategory = 'glamour' | 'photoshoot' | 'candid' | 'mount';

export interface GPose {
  id: string;
  title: string;
  category: GPoseCategory;
  shot: string;
  src: string;
  note: string;
  photographer: string;
}

export interface GalleryCategory {
  key: GPoseCategory | 'all';
  label: string;
}

export const GPOSSES: GPose[] = [
  {
    id: 'ipsusu-screenie',
    title: 'Vanilla glamour',
    category: 'glamour',
    shot: 'Glamour',
    src: '/gposes/ipsusu-screenie.webp',
    note: 'Starlight finery beneath a pixel-art sky, late-night gpose session.',
    photographer: 'ipsusuScreenie',
  },
  {
    id: 'off-group',
    title: 'After the train',
    category: 'photoshoot',
    shot: 'Photoshoot',
    src: '/gposes/off-group.webp',
    note: 'The full train gathered in golden light after departure.',
    photographer: 'Off',
  },
  {
    id: 'okami-heaven',
    title: 'Okami Heaven',
    category: 'candid',
    shot: 'Candid',
    src: '/gposes/okami-heaven.webp',
    note: 'A quiet moment beneath the stars, city lights glowing below.',
    photographer: 'OkamiHeaven',
  },
  {
    id: 'truerealism-shaalooni',
    title: 'Camp at dusk',
    category: 'candid',
    shot: 'Candid',
    src: '/gposes/truerealism-shaalooni.webp',
    note: 'Dust and firelight at the edge of the mountains.',
    photographer: 'TRUEREALISM',
  },
  {
    id: 'ipsusu-ultimate-chocobo',
    title: 'Chocobo ride',
    category: 'mount',
    shot: 'Mount',
    src: '/gposes/ipsusu-ultimate-chocobo.webp',
    note: 'Riding high on a chocobo, golden hour glow.',
    photographer: 'ipsusuUltimate',
  },
];

export const CATEGORIES: GalleryCategory[] = [
  { key: 'all', label: 'All' },
  { key: 'candid', label: 'Candid' },
  { key: 'photoshoot', label: 'Photoshoot' },
  { key: 'mount', label: 'Mount' },
  { key: 'glamour', label: 'Glamour' },
];
