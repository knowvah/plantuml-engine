/**
 * ssd T1: the jar-ward check. Reads a `svek-snapshot.mts compare` output and, for each `DIFF <engine> <key> …` line,
 * scores the base SVG (stored in `<base-dir>/snap/<key>.json`) and the SVG rendered now against the jar SVG with
 * `compareSvg`. Prints `key base=<n> now=<m> verdict=<same|closer|AWAY>` per row and a totals line. Exits 1 on any
 * `AWAY` row, or on a conformant row (`n = 0`) with `m > 0`.
 *
 * Jar SVG sources: `test-results/dot-cache/<type>/<slug>/in.svg` for golden and cache inputs (goldens share the
 * slug); for a fixture, the `.svg` beside the `.puml`, else a render with `scripts/oracle-render.sh` cached in
 * `/tmp/ssd-oracles/`. Rendering uses the snapshot's options (`svek-snapshot.mts#render`).
 *
 * Usage: npx tsx plans/state-svek-driver/measurements/jar-ward.mts <base-dir> <compare-output-file>
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { buildUtilityAssetsStore } from '../../../tests/helpers/utility-assets-store.js';
import { compareSvg } from '../../../tests/oracle/svg-conformance/compare.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_DIR = join(REPO, 'test-results', 'dot-cache');
const ORACLE_DIR = '/tmp/ssd-oracles';
const DIFF_LINE = /^DIFF (\S+) (\S+) /;

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());

interface Row {
  readonly engine: string;
  readonly key: string;
  readonly path: string;
  readonly kind: string;
}

/** The jar SVG for an input, or undefined when none can be found or rendered. */
function jarSvg(row: Row): string | undefined {
  if (row.kind !== 'fixture') {
    const slug = basename(dirname(row.path));
    for (const type of readdirSync(CACHE_DIR)) {
      const svg = join(CACHE_DIR, type, slug, 'in.svg');
      if (existsSync(svg)) return readFileSync(svg, 'utf8');
    }
    return undefined;
  }
  const beside = join(REPO, row.path.replace(/\.puml$/, '.svg'));
  if (existsSync(beside)) return readFileSync(beside, 'utf8');
  const out = join(ORACLE_DIR, row.key);
  const svg = join(out, `${basename(row.path, '.puml')}.svg`);
  if (!existsSync(svg)) {
    mkdirSync(out, { recursive: true });
    execFileSync(join(REPO, 'scripts', 'oracle-render.sh'), [out, join(REPO, row.path)], { stdio: 'ignore' });
    for (const f of readdirSync(out)) if (/^svek-\d+\.dot$/.test(f)) rmSync(join(out, f));
  }
  return existsSync(svg) ? readFileSync(svg, 'utf8') : undefined;
}

function renderNow(path: string, elk: Awaited<ReturnType<typeof loadElk>>): string {
  try {
    return renderSync(
      readFileSync(join(REPO, path), 'utf8'),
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

function count(ours: string, jar: string): number {
  if (ours.startsWith('THROW')) return Number.POSITIVE_INFINITY;
  return compareSvg(ours, jar, 'deterministic').diffs.length;
}

const [baseDir, compareFile] = process.argv.slice(2);
if (baseDir === undefined || compareFile === undefined) {
  console.error('usage: jar-ward.mts <base-dir> <compare-output-file>');
  process.exit(2);
}
const index = JSON.parse(readFileSync(join(baseDir, 'index.json'), 'utf8')) as Row[];
const byId = new Map(index.map((r) => [`${r.engine} ${r.key}`, r]));
const elk = await loadElk();
let rows = 0;
let away = 0;
let closer = 0;
let noJar = 0;
for (const line of readFileSync(compareFile, 'utf8').split('\n')) {
  const m = DIFF_LINE.exec(line);
  if (m === null) continue;
  const row = byId.get(`${m[1]} ${m[2]}`);
  rows++;
  if (row === undefined) {
    console.log(`${m[2]} not-in-base verdict=AWAY`);
    away++;
    continue;
  }
  const jar = jarSvg(row);
  if (jar === undefined) {
    console.log(`${row.key} no-jar-svg`);
    noJar++;
    continue;
  }
  const base = (JSON.parse(readFileSync(join(baseDir, 'snap', `${row.key}.json`), 'utf8')) as { svg: string }).svg;
  const n = count(base, jar);
  const now = count(renderNow(row.path, elk), jar);
  const verdict = now === n ? 'same' : now < n ? 'closer' : 'AWAY';
  const lost = n === 0 && now > 0;
  if (verdict === 'AWAY' || lost) away++;
  if (verdict === 'closer') closer++;
  console.log(`${row.engine} ${row.key} base=${n} now=${now} verdict=${verdict}${lost ? ' LOST' : ''}`);
}
console.log(`rows ${rows} closer ${closer} away ${away} no-jar ${noJar}`);
process.exit(away > 0 ? 1 : 0);
