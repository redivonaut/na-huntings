/**
 * Generate dist/starlight26.ics from the built Starlight page so subscribers
 * have one stable URL that is refreshed on every deploy. Run by `npm run build`.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlPath = path.join(root, 'dist/starlight26/index.html');
const feedPath = path.join(root, 'dist/starlight26.ics');

const html = fs.readFileSync(htmlPath, 'utf8');

function attributes(chunk) {
  const out = {};
  for (const match of chunk.matchAll(/(data-[\w-]+)="([^"]*)"/g)) {
    out[match[1]] = match[2];
  }
  return out;
}

const rows = [...html.matchAll(/<tr class="slot"([^>]*)>/g)]
  .map((match) => attributes(match[1]))
  .filter(
    (row) =>
      row['data-status'] !== 'cancelled' &&
      row['data-start'] &&
      Number.isFinite(Date.parse(row['data-start']))
  );



const pad = (value) => String(value).padStart(2, '0');

function utcStamp(time) {
  return new Date(time)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

// AST is a fixed UTC-4 offset, so shifting back 4h yields the wall-clock stamp.
function astStamp(time) {
  const wall = new Date(time - 4 * 3600000);
  return (
    wall.getUTCFullYear() +
    pad(wall.getUTCMonth() + 1) +
    pad(wall.getUTCDate()) +
    'T' +
    pad(wall.getUTCHours()) +
    pad(wall.getUTCMinutes()) +
    '00'
  );
}

function escapeText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// RFC 5545: fold lines longer than 75 octets onto continuation lines.
function fold(line) {
  let out = '';
  let rest = line;
  while (rest.length > 75) {
    out += rest.slice(0, 75) + '\r\n ';
    rest = rest.slice(75);
  }
  return out + rest;
}

const durationMinutes = 60;
const dtstamp = utcStamp(Date.now());
const lines = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//NA Hunts//Starlight 2026//EN',
  'CALSCALE:GREGORIAN',
  'METHOD:PUBLISH',
  'X-WR-CALNAME:Starlight Celebration 2026 hunt trains',
  'X-WR-TIMEZONE:America/Halifax',
  'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
  'X-PUBLISHED-TTL:PT1H',
  'BEGIN:VTIMEZONE',
  'TZID:America/Halifax',
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:-0400',
  'TZOFFSETTO:-0400',
  'TZNAME:AST',
  'END:STANDARD',
  'END:VTIMEZONE',
];

for (const row of rows) {
  const start = Date.parse(row['data-start']);
  const end = start + durationMinutes * 60000;
  const description = [
    `World: ${row['data-world'] || 'TBA'}`,
    `Conductor: ${row['data-conductor'] || 'TBA'}`,
    `Expansions: ${row['data-expansions'] || 'TBA'}`,
    `Approximate duration: ${durationMinutes} minutes. Times are Atlantic (AST).`,
  ].join('\n');
  lines.push(
    'BEGIN:VEVENT',
    `UID:starlight2026-${row['data-slot']}-${astStamp(start)}@na-hunt.ing`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=America/Halifax:${astStamp(start)}`,
    `DTEND;TZID=America/Halifax:${astStamp(end)}`,
    `SUMMARY:${escapeText('Starlight hunt train - ' + (row['data-when'] || ''))}`,
    `DESCRIPTION:${escapeText(description)}`,
    'LOCATION:Final Fantasy XIV',
    'END:VEVENT'
  );
}
lines.push('END:VCALENDAR');

fs.writeFileSync(feedPath, lines.map(fold).join('\r\n') + '\r\n');
console.log(`Wrote ${feedPath} (${rows.length} events)`);
