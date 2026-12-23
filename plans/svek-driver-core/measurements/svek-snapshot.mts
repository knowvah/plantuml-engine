/**
 * sdc D4: the SVG + DOT-input snapshot. `capture <dir>` renders every input routed to legacy activity, Chen EER,
 * state, description or class and stores, per input, the SVG and every `DotInputGraph` handed to `layoutGraph`
 * (`setLayoutInputObserver`, `src/core/graph-layout.ts`) as stable JSON, plus `index.json` (engine, kind, path).
 * `compare <dir> [--engines a,b]` re-renders the selected engines, prints `DIFF <engine> <key> <first differing path>`
 * per input, a total per engine, and exits 1 on any difference or any missing/extra input.
 *
 * Inputs (de-duplicated by content hash, first path kept as the key):
 * - `oracle/goldens/{activity-legacy,cheneer,state,description,class,object}/<slug>/input.puml` (kind `golden`);
 * - `test-results/dot-cache/{activity,state,class,object,component,usecase,unknown}/<row>/in.puml` (kind `cache`);
 * - every `.puml` under `tests/fixtures/` (kind `fixture`).
 * Each is kept only when its first block routes to one of the five engines. Routing copied from
 * `plans/state-style-queries/measurements/svg-snapshot.mts#routesToState` (itself from
 * `plans/cuca-model-state/measurements/ast-snapshot.mts#parseInput`); rendering from the same file's `render` (the
 * survey's row render: deterministic measurer, jar-compatible style input, the survey asset store, `in.puml`, ELK);
 * `stable`/`firstDiff` from `ast-snapshot.mts`.
 *
 * `--shard i/n` takes every n-th distinct input, so n processes split one run; a sharded `capture` writes
 * `index.<i>.json`, and `merge <dir>` then writes the one `index.json` that `compare` and `jar-ward.mts` read. The
 * shards' inputs together are the unsharded run's.
 *
 * Usage: npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture|compare <dir> [--engines a,b]
 *        [--shard i/n]
 *        npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts merge <dir>
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { registry } from '../../../src/core/dispatcher.js';
import { buildBlockUmls, isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { setLayoutInputObserver } from '../../../src/core/graph-layout.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { remoteImageFixtureStore } from '../../../tests/oracle/svg-conformance/remote-image-fixtures.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');
/** The golden trees; `object` holds class-engine diagrams. */
const GOLDEN_TREES = ['activity-legacy', 'cheneer', 'state', 'description', 'class', 'object'] as const;
const CACHE_TYPES = ['activity', 'state', 'class', 'object', 'component', 'usecase', 'unknown'] as const;
/** Plugin `type` → snapshot engine name (`src/diagrams/<engine>/index.ts`). */
const ENGINE_OF_PLUGIN: Record<string, string> = {
  'activity-legacy': 'activity-legacy',
  chen: 'cheneer',
  state: 'state',
  description: 'description',
  class: 'class',
};
const ENGINES = Object.values(ENGINE_OF_PLUGIN);

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
const routingStore = combineAssetStores(assetStore, remoteImageFixtureStore());

type Kind = 'golden' | 'cache' | 'fixture';
interface Input {
  readonly engine: string;
  readonly kind: Kind;
  readonly key: string;
  readonly path: string;
}

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.puml')) out.push(full);
  }
}

/** The snapshot engine the first block of `text` routes to, or undefined (svg-snapshot.mts#routesToState). */
function engineOf(text: string): string | undefined {
  try {
    const blocks = buildBlockUmls(text, {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
    const first = blocks[0];
    if (first === undefined || !first.ok) return undefined;
    const cuts = commandCutsOf(first.preprocessed, first.source);
    const resolution = registry.resolve(
      first.source,
      parseOptionsOf({ assetStore: routingStore }),
      cuts,
      isBlockEmpty(first),
    );
    return ENGINE_OF_PLUGIN[resolution.plugin.type];
  } catch {
    return undefined;
  }
}

function candidates(): Array<{ kind: Kind; path: string }> {
  const out: Array<{ kind: Kind; path: string }> = [];
  for (const tree of GOLDEN_TREES) {
    const dir = join(REPO, 'oracle', 'goldens', tree);
    for (const slug of readdirSync(dir).sort()) {
      const path = join(dir, slug, 'input.puml');
      if (existsSync(path)) out.push({ kind: 'golden', path });
    }
  }
  for (const type of CACHE_TYPES) {
    const dir = join(REPO, 'test-results', 'dot-cache', type);
    if (!existsSync(dir)) throw new Error(`missing ${dir}: run npm run svg:survey once`);
    for (const row of readdirSync(dir).sort()) {
      const path = join(dir, row, 'in.puml');
      if (existsSync(path)) out.push({ kind: 'cache', path });
    }
  }
  const files: string[] = [];
  walk(FIXTURES_DIR, files);
  for (const path of files) out.push({ kind: 'fixture', path });
  return out;
}

/** `--shard i/n`: this process's index and the number of them. */
type Shard = readonly [index: number, count: number];

function inputs([shard, shards]: Shard): Input[] {
  const seen = new Set<string>();
  const out: Input[] = [];
  for (const { kind, path } of candidates()) {
    const text = readFileSync(path, 'utf8');
    const hash = createHash('sha256').update(text).digest('hex');
    if (seen.has(hash)) continue;
    seen.add(hash);
    // Before the routing, which costs more than half of a run's fixed time.
    if ((seen.size - 1) % shards !== shard) continue;
    const engine = engineOf(text);
    if (engine === undefined) continue;
    const key = relative(REPO, path).replace(/\.puml$/, '').replaceAll('/', '__');
    out.push({ engine, kind, key, path });
  }
  return out;
}

/** Stable JSON: sorted keys, Map as entry arrays, Set sorted, functions dropped, cycles marked (ast-snapshot.mts). */
function stable(value: unknown, ancestors: Set<object> = new Set()): unknown {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value === 'function') return undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  if (typeof value === 'bigint') return String(value);
  if (typeof value !== 'object') return value;
  if (ancestors.has(value)) return '[cycle]';
  ancestors.add(value);
  let result: unknown;
  if (Array.isArray(value)) result = value.map((v) => stable(v, ancestors) ?? null);
  else if (value instanceof Map) {
    result = { $map: [...value.entries()].map(([k, v]) => [stable(k, ancestors), stable(v, ancestors)]) };
  } else if (value instanceof Set) {
    const items = [...value].map((v) => stable(v, ancestors));
    result = { $set: items.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  } else {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const v = stable((value as Record<string, unknown>)[key], ancestors);
      if (v !== undefined) out[key] = v;
    }
    result = out;
  }
  ancestors.delete(value);
  return result;
}

function firstDiff(a: unknown, b: unknown, path: string): string | undefined {
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return JSON.stringify(a) === JSON.stringify(b) ? undefined : path;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return path;
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(ra), ...Object.keys(rb)])].sort((x, y) =>
    Array.isArray(a) ? Number(x) - Number(y) : x < y ? -1 : 1,
  );
  for (const key of keys) {
    const d = firstDiff(ra[key], rb[key], `${path}.${key}`);
    if (d !== undefined) return d;
  }
  return undefined;
}

/** The first differing byte offset of two SVG strings, with a short excerpt of each side. */
function svgDiff(base: string, now: string): string {
  let i = 0;
  while (i < base.length && i < now.length && base[i] === now[i]) i++;
  const cut = (s: string): string => JSON.stringify(s.slice(Math.max(0, i - 30), i + 60));
  return `svg@${i} ${cut(base)} -> ${cut(now)}`;
}

interface Snap {
  svg: string;
  dots: unknown[];
}

function render(input: Input, elk: Awaited<ReturnType<typeof loadElk>>): Snap {
  const dots: unknown[] = [];
  setLayoutInputObserver(({ graph, nestedDepth }) => dots.push(stable({ graph, nestedDepth })));
  let svg: string;
  try {
    svg = renderSync(
      readFileSync(input.path, 'utf8'),
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        assetStore,
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
        elk,
      }),
    );
  } catch (e) {
    svg = `THROW ${String(e)}`;
  } finally {
    setLayoutInputObserver(undefined);
  }
  return { svg, dots };
}

const COMMANDS = ['capture', 'compare', 'merge'];
const SHARD_INDEX = /^index\.\d+\.json$/;

function shardOf(rest: readonly string[]): Shard {
  const flag = rest.indexOf('--shard');
  const [index, count] = (flag < 0 ? '0/1' : (rest[flag + 1] ?? '')).split('/').map(Number);
  if (index === undefined || count === undefined || !(index >= 0 && index < count)) {
    console.error('--shard takes i/n with 0 <= i < n');
    process.exit(2);
  }
  return [index, count];
}

/** One `index.json` from the `index.<i>.json` files a sharded capture wrote. */
function mergeIndex(dir: string): void {
  const files = readdirSync(dir).filter((f) => SHARD_INDEX.test(f));
  const rows = files.flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as unknown[]);
  writeFileSync(join(dir, 'index.json'), `${JSON.stringify(rows, null, 1)}\n`);
  for (const f of files) rmSync(join(dir, f));
  console.log(`merged ${files.length} shards, ${rows.length} inputs`);
}

function parseArgs(argv: string[]): { command: string; dir: string; engines: Set<string>; shard: Shard } {
  const [command, dir, ...rest] = argv;
  if (command === undefined || !COMMANDS.includes(command) || dir === undefined) {
    console.error('usage: svek-snapshot.mts capture|compare|merge <dir> [--engines a,b] [--shard i/n]');
    process.exit(2);
  }
  const flag = rest.indexOf('--engines');
  const engines = new Set(flag < 0 ? ENGINES : (rest[flag + 1] ?? '').split(','));
  for (const e of engines) {
    if (!ENGINES.includes(e)) {
      console.error(`unknown engine ${e}; known: ${ENGINES.join(',')}`);
      process.exit(2);
    }
  }
  return { command, dir, engines, shard: shardOf(rest) };
}

const { command, dir, engines, shard } = parseArgs(process.argv.slice(2));
if (command === 'merge') {
  mergeIndex(dir);
  process.exit(0);
}
const started = Date.now();
const elk = await loadElk();
const all = inputs(shard);
const selected = all.filter((i) => engines.has(i.engine));
const counts: Record<string, Record<string, number>> = {};
for (const i of selected) {
  counts[i.engine] ??= {};
  counts[i.engine]![i.kind] = (counts[i.engine]![i.kind] ?? 0) + 1;
}
console.log(`inputs ${JSON.stringify(counts)}`);

const diffs: Record<string, number> = Object.fromEntries([...engines].map((e) => [e, 0]));
if (command === 'capture') {
  mkdirSync(join(dir, 'snap'), { recursive: true });
  for (const input of selected) {
    writeFileSync(join(dir, 'snap', `${input.key}.json`), JSON.stringify(render(input, elk)));
  }
  const index = selected.map(({ engine, kind, key, path }) => ({ engine, kind, key, path: relative(REPO, path) }));
  const name = shard[1] === 1 ? 'index.json' : `index.${shard[0]}.json`;
  writeFileSync(join(dir, name), `${JSON.stringify(index, null, 1)}\n`);
} else {
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as Array<{ engine: string; key: string }>;
  // A shard sees only its own inputs: which base rows are missing is known once `/shard` outputs are put together, so
  // each shard prints `SEEN` rows for the rows it owns and an unsharded run checks the whole index.
  const baseKeys = new Set(index.filter((r) => engines.has(r.engine)).map((r) => `${r.engine} ${r.key}`));
  for (const input of selected) {
    const id = `${input.engine} ${input.key}`;
    if (shard[1] > 1) console.log(`SEEN ${id}`);
    if (!baseKeys.delete(id)) {
      console.log(`DIFF ${id} extra-input`);
      diffs[input.engine]!++;
      continue;
    }
    const base = JSON.parse(readFileSync(join(dir, 'snap', `${input.key}.json`), 'utf8')) as Snap;
    const now = render(input, elk);
    const where =
      base.svg !== now.svg
        ? svgDiff(base.svg, now.svg)
        : firstDiff(base.dots, JSON.parse(JSON.stringify(now.dots)) as unknown, 'dots');
    if (where !== undefined) {
      console.log(`DIFF ${id} ${where}`);
      diffs[input.engine]!++;
    }
  }
  for (const id of shard[1] === 1 ? baseKeys : []) {
    console.log(`DIFF ${id} missing-input`);
    diffs[id.split(' ')[0]!]!++;
  }
}
for (const e of engines) console.log(`engine ${e} ${command === 'capture' ? 'captured' : `diffs ${diffs[e]}`}`);
const total = Object.values(diffs).reduce((a, b) => a + b, 0);
console.log(`total ${total} wall ${((Date.now() - started) / 1000).toFixed(1)}s`);
process.exit(total === 0 ? 0 : 1);
