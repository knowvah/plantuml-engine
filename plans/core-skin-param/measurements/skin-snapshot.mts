/**
 * The SVG snapshot of every engine that reads a skin param of this mission. `capture <dir>` renders each input and
 * stores its SVG; `compare <dir>` renders again and prints one `DIFF` line per changed input, scored against the jar:
 * `base=` and `now=` are `compareSvg` diff counts (`nojar` when no jar SVG lies beside the input). A changed input
 * whose `now` is above its `base`, or that throws or no longer parses where the base did not, is marked `AWAY`. A throw
 * prints its message. Exits 1 on an `AWAY`, on an input of the base that no longer routes (`UNROUTED`), or when no input
 * was compared, and 2 on a bad command line or a `compare` directory with no snapshot in it.
 *
 * Inputs, once per content: every `.puml` under `test-results/dot-cache`, `tests/fixtures` and `oracle/goldens` whose
 * first block routes to one of ENGINES. An input the base does not know prints `NEW` and does not fail.
 *
 * Rendered as the survey renders: deterministic measurer, jar-compatible style input, sprite and emoji stores, ELK.
 *
 * Usage: npx tsx plans/core-skin-param/measurements/skin-snapshot.mts capture|compare <dir> [--shard i/n]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { registry } from '../../../src/core/dispatcher.js';
import { buildBlockUmls, isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { remoteImageFixtureStore } from '../../../tests/oracle/svg-conformance/remote-image-fixtures.js';
import { compareSvg } from '../../../tests/oracle/svg-conformance/compare.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
/** Plugin types, all on core's `SkinParam`: the thirteen, regex, listsprite (`sprites`), and the three cuca engines. */
const ENGINES = new Set([
  ...['activity-legacy', 'board', 'chart', 'chen', 'ebnf', 'files', 'gantt', 'mindmap', 'nwdiag', 'packetdiag'],
  ...['timing', 'wbs', 'wire', 'regex', 'sprites', 'state', 'class', 'description'],
]);
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
const routingStore = combineAssetStores(assetStore, remoteImageFixtureStore());

function walk(dir: string, out: string[]): string[] {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.puml')) out.push(full);
  }
  return out;
}

/** The plugin type, `none` for a refused block, or `THROW <error>`. */
function engineOf(text: string): string {
  try {
    const block = buildBlockUmls(text, {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1])[0];
    if (block === undefined || !block.ok) return 'none';
    const cuts = commandCutsOf(block.preprocessed, block.source);
    const options = parseOptionsOf({ assetStore: routingStore });
    return registry.resolve(block.source, options, cuts, isBlockEmpty(block)).plugin.type;
  } catch (e) {
    return `THROW ${String(e)}`;
  }
}

const elk = await loadElk();
function render(text: string): string {
  try {
    const options = { measurer: new DeterministicMeasurer(), assetStore, filename: 'in.puml', elk };
    return renderSync(text, withJarCompatibleStyleInput({ ...options, includeStore: fixtureIncludeStore() }));
  } catch (e) {
    return `THROW ${String(e)}`;
  }
}

/** The `compareSvg` count, or why there is none. */
function score(ours: string, path: string): number | string {
  if (ours.startsWith('THROW')) return 'throw';
  const jar = path.replace(/in\.puml$/, 'in.svg').replace(/\.puml$/, '.svg');
  if (!existsSync(jar)) return 'nojar';
  try {
    return compareSvg(ours, readFileSync(jar, 'utf8'), 'deterministic').diffs.length;
  } catch {
    return 'unparsed';
  }
}

/** ` (<first line>)` of a throw, else nothing. */
function messageOf(output: string): string {
  return output.startsWith('THROW') ? ` (${output.split('\n')[0]})` : '';
}

/** Further from the jar, or no longer an SVG to score. */
function isAway(was: number | string, is: number | string): boolean {
  if (is === 'throw' || is === 'unparsed') return was !== is;
  return typeof was === 'number' && typeof is === 'number' && is > was;
}

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

const USAGE = 'usage: skin-snapshot.mts capture|compare <dir> [--shard i/n], 0 <= i < n';
const [mode, dir, flag, shardArg, ...extra] = process.argv.slice(2);
if ((mode !== 'capture' && mode !== 'compare') || dir === undefined || extra.length > 0) fail(USAGE);
const shardMatch = flag === undefined ? ['', '0', '1'] : flag === '--shard' && /^(\d+)\/(\d+)$/.exec(shardArg ?? '');
if (!shardMatch) fail(USAGE);
const [shard, shards] = [Number(shardMatch[1]), Number(shardMatch[2])];
if (shard >= shards) fail(USAGE);
if (mode === 'capture') mkdirSync(dir, { recursive: true });
else if (!existsSync(dir) || !readdirSync(dir).some((f) => f.endsWith('.svg'))) fail(`no snapshot in ${dir}: capture first`);
const seen = new Set<string>();
const counts: Record<string, number> = {};
let changed = 0;
let bad = 0;
for (const root of ['test-results/dot-cache', 'tests/fixtures', 'oracle/goldens']) {
  for (const path of walk(join(REPO, root), [])) {
    const text = readFileSync(path, 'utf8');
    const hash = createHash('sha256').update(text).digest('hex');
    if (seen.has(hash)) continue;
    seen.add(hash);
    if ((seen.size - 1) % shards !== shard) continue;
    const engine = engineOf(text);
    const file = join(dir, `${hash}.svg`);
    if (!ENGINES.has(engine)) {
      if (engine.startsWith('THROW')) console.log(`ROUTE-THROW ${relative(REPO, path)}${messageOf(engine)}`);
      if (mode === 'compare' && existsSync(file)) {
        bad++;
        console.log(`UNROUTED ${relative(REPO, path)}`);
      }
      continue;
    }
    counts[engine] = (counts[engine] ?? 0) + 1;
    const now = render(text);
    if (mode === 'capture') {
      writeFileSync(file, now);
      continue;
    }
    const id = `${engine} ${relative(REPO, path)}`;
    if (!existsSync(file)) {
      console.log(`NEW ${id} now=${score(now, path)}${messageOf(now)}`);
      continue;
    }
    const base = readFileSync(file, 'utf8');
    if (base === now) continue;
    changed++;
    const [was, is] = [score(base, path), score(now, path)];
    const away = isAway(was, is);
    if (away) bad++;
    console.log(`DIFF ${id} base=${was} now=${is}${away ? ' AWAY' : ''}${messageOf(now)}`);
  }
}
console.log(`COUNT ${JSON.stringify(counts)} changed=${changed} away=${bad}`);
process.exit(bad === 0 && Object.keys(counts).length > 0 ? 0 : 1);
