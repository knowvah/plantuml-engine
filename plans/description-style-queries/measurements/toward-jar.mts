/**
 * dsq (from `plans/state-style-queries/measurements/toward-jar.mts`): for every survey-mode input whose render today
 * differs from `<snapshot-dir>/survey/` (svg-snapshot.mts's capture), the diff count and weighted score of the
 * captured render and of today's render against the jar oracle (`compareSvg`, 'svg' mode, as measure.mts).
 * Unlike the ssq copy it needs no compare log: it re-renders each captured survey input and keeps those that moved.
 *
 * Usage: npx tsx plans/description-style-queries/measurements/toward-jar.mts <snapshot-dir>
 * Prints `row base(diffs/score) -> now(diffs/score) verdict` and a summary; exits 1 when a row moved away.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareSvg, weightedScore } from '../../../tests/oracle/svg-conformance/compare.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { buildUtilityAssetsStore } from '../../../tests/helpers/utility-assets-store.js';

const [dir] = process.argv.slice(2) as [string];
if (dir === undefined) {
  console.error('usage: toward-jar.mts <snapshot-dir>');
  process.exit(2);
}
const elk = await loadElk();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());

function paths(row: string): { puml: string; jar: string } {
  const [kind, slug] = row.split('/') as [string, string];
  if (kind === 'cache') {
    const [engine, ...rest] = slug.split('__');
    const d = join('test-results/dot-cache', engine!, rest.join('__'));
    return { puml: join(d, 'in.puml'), jar: join(d, 'in.svg') };
  }
  // The slug joins path segments with `__`, which a file name may also hold: try each split, deepest first.
  const parts = slug.split('__');
  for (let n = parts.length; n >= 1; n--) {
    const base = join(
      'tests/fixtures',
      parts.slice(0, n).join('/') + (n < parts.length ? '__' + parts.slice(n).join('__') : ''),
    );
    if (!existsSync(`${base}.puml`)) continue;
    const jar = existsSync(`${base}.svg`) ? `${base}.svg` : join(base, '..', 'jar', `${base.split('/').pop()}.svg`);
    return { puml: `${base}.puml`, jar };
  }
  return { puml: '', jar: '' };
}

function renderNow(puml: string): string {
  try {
    return renderSync(
      readFileSync(puml, 'utf8'),
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        assetStore,
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
        elk,
      }),
    );
  } catch (e) {
    return `THROW ${String(e)}`;
  }
}

const rows = (['cache', 'fixture'] as const).flatMap((kind) => {
  const d = join(dir, 'survey', kind);
  return existsSync(d)
    ? readdirSync(d)
        .sort()
        .map((f) => `${kind}/${f.replace(/\.svg$/, '')}`)
    : [];
});

let away = 0;
let toward = 0;
let flat = 0;
let noOracle = 0;
let moved = 0;
for (const row of rows) {
  const { puml, jar } = paths(row);
  if (puml === '' || !existsSync(puml)) continue;
  const before = readFileSync(join(dir, 'survey', `${row}.svg`), 'utf8');
  const now = renderNow(puml);
  if (now === before) continue;
  moved++;
  if (!existsSync(jar)) {
    noOracle++;
    console.log(`${row} no-oracle`);
    continue;
  }
  const jarSvg = readFileSync(jar, 'utf8');
  const b = compareSvg(before, jarSvg, 'svg').diffs;
  const n = compareSvg(now, jarSvg, 'svg').diffs;
  const [bs, ns] = [weightedScore(b), weightedScore(n)];
  const verdict = ns < bs ? 'TOWARD' : ns > bs ? 'AWAY' : 'FLAT';
  if (verdict === 'AWAY') away++;
  else if (verdict === 'TOWARD') toward++;
  else flat++;
  const first = verdict === 'AWAY' ? ' ' + JSON.stringify(n[0]).slice(0, 200) : '';
  console.log(`${row} ${b.length}/${bs} -> ${n.length}/${ns} ${verdict}${first}`);
}
console.log(`rows ${moved} toward ${toward} flat ${flat} away ${away} no-oracle ${noOracle}`);
process.exit(away === 0 ? 0 : 1);
