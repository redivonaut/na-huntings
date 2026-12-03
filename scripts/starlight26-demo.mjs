/**
 * Build a demo copy of the Starlight 2026 page with a simulated clock so the
 * "past day" and rolling-countdown states can be inspected without waiting
 * for December. Run `npm run demo` (build + this script), then open
 * /starlight26-demo/ on the local preview server.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'dist/starlight26/index.html');
const targetDir = path.join(root, 'dist/starlight26-demo');
const target = path.join(targetDir, 'index.html');

// Sun, Dec 20 2026, 12:00 AST: Dec 18-19 are past, Dec 20's morning train has
// departed, and the afternoon train is the next one.
const simulatedNow = process.env.STARLIGHT_DEMO_NOW ?? '2026-12-20T12:00:00-04:00';

// Example runs for the demo only. The real page's RUNS stays empty.
const example = {
  world: 'Midgardsormr',
  conductor: 'Takeru Yamato',
  expansions: 'Dawntrail',
};

function fillExampleRuns(markup) {
  const values = [example.world, example.conductor, example.expansions];
  return markup.replace(/<tr class="slot"[\s\S]*?<\/tr>/g, (row) => {
    let filled = row.replace(
      'data-status="tba"',
      `data-status="confirmed" data-world="${example.world}" data-conductor="${example.conductor}" data-expansions="${example.expansions}"`
    );
    filled = filled
      .replace(/status--tba/g, 'status--confirmed')
      .replace(/> TBA <\/span>/g, '> Confirmed </span>');
    let index = 0;
    filled = filled.replace(/<td class="empty"([^>]*)>[\s\S]*?<\/td>/g, (_, attrs) => {
      return `<td${attrs}>${values[index++]}</td>`;
    });
    return filled.replace(
      /World%3A%20TBA%0AConductor%3A%20TBA%0AExpansions%3A%20TBA/g,
      'World%3A%20Midgardsormr%0AConductor%3A%20Takeru%20Yamato%0AExpansions%3A%20Dawntrail'
    );
  });
}

const override = `<script>
  (function () {
    var RealDate = Date;
    var fixed = RealDate.parse(${JSON.stringify(simulatedNow)});
    function FakeDate() {
      if (arguments.length === 0) return new RealDate(fixed);
      return Reflect.construct(RealDate, arguments, new.target || RealDate);
    }
    FakeDate.prototype = RealDate.prototype;
    FakeDate.now = function () { return fixed; };
    FakeDate.parse = RealDate.parse;
    FakeDate.UTC = RealDate.UTC;
    window.Date = FakeDate;
  })();
</script>`;

let html = fillExampleRuns(fs.readFileSync(source, 'utf8'));
if (!html.includes('<head>')) {
  throw new Error('Could not find <head> in the built Starlight page');
}
html = html.replace('<head>', '<head>\n    ' + override);

fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(target, html);
console.log(`Wrote ${target} (simulated time: ${simulatedNow})`);
