/**
 * ssq: for every input `svg-snapshot.mts compare` reported in survey mode, the diff count and weighted score of the
 * base capture and of today's render against the jar oracle (`compareSvg`, 'svg' mode, as measure.mts).
 * Usage: npx tsx plans/state-style-queries/measurements/toward-jar.mts <snapshot-dir> <compare-log>
 * Prints `row base(diffs/score) -> now(diffs/score) verdict` and a summary; exits 1 when a row moved away.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareSvg, weightedScore } from '../../../tests/oracle/svg-conformance/compare.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { buildUtilityAssetsStore } from '../../../tests/helpers/utility-assets-store.js';

const [dir, log] = process.argv.slice(2) as [string, string];
const elk = await loadElk();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());
const rows = readFileSync(log, 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('DIFF survey '))
  .map((l) => l.split(' ')[2]!);

function paths(row: string): { puml: string; jar: string } {
  const [kind, slug] = row.split('/') as [string, string];
  if (kind === 'cache') {
    const d = join('test-results/dot-cache/state', slug);
    return { puml: join(d, 'in.puml'), jar: join(d, 'in.svg') };
  }
  // The slug joins path segments with `__`, which a file name may also hold: try each split, deepest first.
  const parts = slug.split('__');
  for (let n = parts.length; n >= 1; n--) {
    const base = join('tests/fixtures', parts.slice(0, n).join('/') + (n < parts.length ? '__' + parts.slice(n).join('__') : ''));
    if (!existsSync(`${base}.puml`)) continue;
    const jar = existsSync(`${base}.svg`) ? `${base}.svg` : join(base, '..', 'jar', `${base.split('/').pop()}.svg`);
    return { puml: `${base}.puml`, jar };
  }
  return { puml: '', jar: '' };
}

let away = 0;
let toward = 0;
let flat = 0;
let noOracle = 0;
for (const row of rows) {
  const { puml, jar } = paths(row);
  if (!existsSync(jar)) {
    noOracle++;
    console.log(`${row} no-oracle`);
    continue;
  }
  const jarSvg = readFileSync(jar, 'utf8');
  const before = readFileSync(join(dir, 'survey', `${row}.svg`), 'utf8');
  const now = renderSync(
    readFileSync(puml, 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), assetStore, includeStore: fixtureIncludeStore(), filename: 'in.puml', elk }),
  );
  const b = compareSvg(before, jarSvg, 'svg').diffs;
  const n = compareSvg(now, jarSvg, 'svg').diffs;
  const [bs, ns] = [weightedScore(b), weightedScore(n)];
  const verdict = ns < bs ? 'TOWARD' : ns > bs ? 'AWAY' : 'FLAT';
  if (verdict === 'AWAY') away++;
  else if (verdict === 'TOWARD') toward++;
  else flat++;
  console.log(`${row} ${b.length}/${bs} -> ${n.length}/${ns} ${verdict}${verdict === 'AWAY' ? ' ' + JSON.stringify(n[0]).slice(0, 200) : ''}`);
}
console.log(`rows ${rows.length} toward ${toward} flat ${flat} away ${away} no-oracle ${noOracle}`);
process.exit(away === 0 ? 0 : 1);
