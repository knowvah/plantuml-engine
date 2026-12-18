/**
 * tosp planning tool: one hash per render that holds a note over several participants, to prove which rows a change
 * moves.
 *
 *   npx tsx plans/teoz-over-several-push/measurements/render-hash.mts <out.json> [root]
 *
 * Renders every `.puml` under `<root>/tests/corpus`, `<root>/tests/fixtures` and `<root>/oracle/goldens` whose source
 * holds a `note over X, Y` line (`NotePosition.OVER_SEVERAL`, `FactorySequenceNoteOverSeveralCommand`), through
 * `renderSync` + `DeterministicMeasurer`. `root` defaults to the current folder. A render that throws is hashed as
 * `THREW <message>`, and each one is also reported on stderr with its count.
 *
 * `root` moves only the `.puml` reads: `src/` is imported relative to this file, so a run always measures the `src/`
 * of the tree this script sits in. To hash two trees, run a copy of the script inside each (the base predates it, so
 * copy it into a base worktree), then `diff` the two files.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const OUT = process.argv[2];
const ROOT = process.argv[3] ?? '.';
if (OUT === undefined) throw new Error('usage: render-hash.mts <out.json> [root]');

/** A note over two participants: `[r|h]note over X, Y`. */
const OVER_SEVERAL = /^\s*[rh]?note\s+over\s+[^:\n]*,/im;

const hashes: Record<string, string> = {};
const threw: string[] = [];
for (const dir of ['tests/corpus', 'tests/fixtures', 'oracle/goldens']) {
  if (!existsSync(join(ROOT, dir))) {
    throw new Error(`${join(ROOT, dir)} not found: tests/corpus is gitignored, run python3 scripts/populate-corpus.py`);
  }
  const files = readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' });
  for (const f of files.filter((n) => n.endsWith('.puml')).sort()) {
    const source = readFileSync(join(ROOT, dir, f), 'utf8');
    if (!OVER_SEVERAL.test(source)) continue;
    let svg: string;
    try {
      svg = renderSync(source, { measurer: new DeterministicMeasurer() });
    } catch (err) {
      svg = `THREW ${String(err)}`;
      threw.push(`${dir}/${f}\t${String(err)}`);
    }
    hashes[`${dir}/${f}`] = createHash('sha256').update(svg).digest('hex').slice(0, 16);
  }
}
writeFileSync(OUT, `${JSON.stringify(hashes, null, 1)}\n`);
console.log(`rows ${String(Object.keys(hashes).length)} threw ${String(threw.length)}`);
for (const line of threw) console.error(`THREW\t${line}`);
