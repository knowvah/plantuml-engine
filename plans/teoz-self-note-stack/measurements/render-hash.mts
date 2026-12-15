/**
 * tsn planning tool: one hash per render that can reach a note-on-message wrapper, to prove which rows a change moves.
 *
 *   npx tsx plans/teoz-self-note-stack/measurements/render-hash.mts <out.json> [root]
 *
 * Renders every `.puml` under `<root>/tests/corpus`, `<root>/tests/fixtures` and `<root>/oracle/goldens` whose source
 * holds a `note left|right|top|bottom` line without `of` (a note on the message before it, `TileBuilder.java:102-121`),
 * through `renderSync` + `DeterministicMeasurer`. `root` defaults to the current folder. A render that throws is
 * hashed as `THREW <message>`, and each one is also reported on stderr with its count.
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

/** A note on the message before it: `note left|right|top|bottom` not followed by `of`. */
const NOTE_ON_MESSAGE = /^\s*[rh]?note\s+(left|right|top|bottom)\b(?!\s+of\b)/im;

const hashes: Record<string, string> = {};
const threw: string[] = [];
for (const dir of ['tests/corpus', 'tests/fixtures', 'oracle/goldens']) {
  if (!existsSync(join(ROOT, dir))) {
    throw new Error(`${join(ROOT, dir)} not found: tests/corpus is gitignored, run python3 scripts/populate-corpus.py`);
  }
  const files = readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' });
  for (const f of files.filter((n) => n.endsWith('.puml')).sort()) {
    const source = readFileSync(join(ROOT, dir, f), 'utf8');
    if (!NOTE_ON_MESSAGE.test(source)) continue;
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
