import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'public', 'gposes');
const QUALITY = 80;

/* Starlight 2026 GPose gallery images — same ids as src/data/gposes.ts */
const GPOSSES = [
  'ipsusu-screenie',
  'off-group',
  'okami-heaven',
  'truerealism-shaalooni',
  'ipsusu-ultimate-chocobo',
];

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function main() {
  let totalIn = 0;
  let totalOut = 0;
  let processed = 0;

  for (const id of GPOSSES) {
    const inPath = path.join(SRC_DIR, `${id}.png`);
    if (!fs.existsSync(inPath)) {
      console.error(`MISSING ${inPath}`);
      continue;
    }

    const stats = fs.statSync(inPath);
    totalIn += stats.size;

    const outPath = path.join(SRC_DIR, `${id}.webp`);
    await sharp(inPath)
      .webp({ quality: QUALITY, effort: 6, nearLossless: false })
      .toFile(outPath);

    const outStats = fs.statSync(outPath);
    totalOut += outStats.size;
    processed++;

    const saved = stats.size - outStats.size;
    const pct = (100 * saved) / stats.size;
    console.log(
      `${id}: ${formatBytes(stats.size)} -> ${formatBytes(outStats.size)} ` +
      `(${pct.toFixed(1)}% smaller)`
    );
  }

  console.log('---');
  console.log(`Processed ${processed} image(s).`);
  console.log(`Total: ${formatBytes(totalIn)} -> ${formatBytes(totalOut)}`);
  console.log(`Saved: ${formatBytes(totalIn - totalOut)} ` +
    `(${((100 * (totalIn - totalOut)) / totalIn).toFixed(1)}% smaller)`);
}

main().catch((err) => {
  console.error(`optimize-gposes failed: ${err.message}`);
  process.exit(1);
});
