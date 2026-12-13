/**
 * ewc planning tool: one hash per activity render, to prove which rows a change moves.
 *
 *   npx tsx plans/else-when-colour/measurements/render-hash.mts <out.json> [root]
 *
 * Renders every `.puml` under `<root>/tests/corpus` and `<root>/tests/fixtures` that sits in an `activity` corpus
 * folder or holds an `endif`, through `renderSync` + `DeterministicMeasurer`. `root` defaults to the current folder.
 * Run it on the base and on the changed tree, then `diff` the two files. About 15 seconds.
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
for (const dir of ['tests/corpus', 'tests/fixtures']) {
  if (!existsSync(join(ROOT, dir))) {
    throw new Error(`${join(ROOT, dir)} not found: tests/corpus is gitignored, run python3 scripts/populate-corpus.py`);
  }
  const files = readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' });
  for (const f of files.filter((n) => n.endsWith('.puml')).sort()) {
    const source = readFileSync(join(ROOT, dir, f), 'utf8');
    if (!f.startsWith('activity/') && !/endif/i.test(source)) continue;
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
