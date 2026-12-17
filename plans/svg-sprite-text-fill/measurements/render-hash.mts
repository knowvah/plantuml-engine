/**
 * stf planning tool: one hash per render that can reach `SvgNanoParser#drawText`, to prove which rows a change moves.
 *
 *   npx tsx plans/svg-sprite-text-fill/measurements/render-hash.mts <out.json> [root]
 *
 * Renders every `.puml` under `<root>/tests/corpus`, `<root>/tests/fixtures` and `<root>/oracle/goldens` whose source
 * holds `<text` (an SVG sprite's text element, the only input `drawText` reads), through `renderSync` +
 * `DeterministicMeasurer`. `root` defaults to the current folder.
 *
 * `root` moves only the `.puml` reads: `src/` is imported relative to this file, so a run always measures the `src/`
 * of the tree this script sits in. To hash two trees, run a copy of the script inside each (the base predates it, so
 * copy it into a base worktree), then `diff` the two files.
 *
 * The filter reads the `.puml` source only, so a sprite whose `<text>` arrives through `!include` or the stdlib is not
 * rendered (and `renderSync` gets no include store). stf covered those by reading every stdlib `<text>` directly
 * (decision-journal row 0, D3).
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const OUT = process.argv[2];
const ROOT = process.argv[3] ?? '.';
if (OUT === undefined) throw new Error('usage: render-hash.mts <out.json> [root]');

const hashes: Record<string, string> = {};
for (const dir of ['tests/corpus', 'tests/fixtures', 'oracle/goldens']) {
  if (!existsSync(join(ROOT, dir))) {
    throw new Error(`${join(ROOT, dir)} not found: tests/corpus is gitignored, run python3 scripts/populate-corpus.py`);
  }
  const files = readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' });
  for (const f of files.filter((n) => n.endsWith('.puml')).sort()) {
    const source = readFileSync(join(ROOT, dir, f), 'utf8');
    if (!source.includes('<text')) continue;
    let svg: string;
    try {
      svg = renderSync(source, { measurer: new DeterministicMeasurer() });
    } catch (err) {
      svg = `THREW ${String(err)}`;
    }
    hashes[`${dir}/${f}`] = createHash('sha256').update(svg).digest('hex').slice(0, 16);
  }
}
writeFileSync(OUT, `${JSON.stringify(hashes, null, 1)}\n`);
console.log(`rows ${String(Object.keys(hashes).length)}`);
