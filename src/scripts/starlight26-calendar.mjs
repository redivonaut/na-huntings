// Generate an iCalendar (ICS) file for the Starlight 2026 schedule
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

function toIcsUtc(date) {
  return (
    date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '') + 'Z'
  );
}

const schedule = [
  {
    start: new Date('2026-12-18T09:00:00-04:00'),
    end: new Date('2026-12-18T10:00:00-04:00'),
    summary: 'Starlight Train – Morning',
    description: 'First train of the day for Starlight Celebration 2026.',
    location: 'Eorzea – Midgardsormr',
  },
  {
    start: new Date('2026-12-18T13:00:00-04:00'),
    end: new Date('2026-12-18T13:00:00-04:00'),
    summary: 'Starlight Train – Afternoon',
    description: 'Afternoon train for Starlight Celebration 2026.',
    location: 'Eorzea – Siren',
  },
];

function buildIcs(events) {
  const lines = [];
  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//redivonaut/na-huntings//Starlight2026//EN');
  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${crypto.randomUUID()}@na-huntings`);
    lines.push(`DTSTAMP:${toIcsUtc(new Date())}`);
    lines.push(`DTSTART:${toIcsUtc(ev.start)}`);
    lines.push(`DTEND:${toIcsUtc(ev.end)}`);
    lines.push(`SUMMARY:${ev.summary}`);
    lines.push(`DESCRIPTION:${ev.description}`);
    lines.push(`LOCATION:${ev.location}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

async function main() {
  const ics = buildIcs(schedule);
  const outDir = join(process.cwd(), 'dist', 'starlight26');
  await mkdir(outDir, { recursive: true });
  const outPath = join(outDir, 'schedule.ics');
  await writeFile(outPath, ics, 'utf8');
  console.log('Wrote', outPath);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
