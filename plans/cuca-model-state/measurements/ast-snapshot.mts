/**
 * cms D4: the AST snapshot. `capture <dir>` parses every state input and writes one stable JSON per input;
 * `compare <dir>` re-parses and lists every input whose JSON differs, with the first differing path.
 *
 * Inputs: every `in.puml` under `test-results/dot-cache/state/` (kind `cache`), and every `.puml` under
 * `tests/fixtures/` whose first diagram block the dispatcher hands to the state engine (kind `fixture`).
 * Each block is routed the way `src/index.ts#prepareBlock` routes it (`registry.resolve` with the command cuts and
 * the empty-block flag), with the survey's include store, asset store and `in.puml` filename, so the parse measured
 * is the parse the survey renders. The serialised value is the state plugin's AST, or its refusal.
 *
 * Usage: npx tsx plans/cuca-model-state/measurements/ast-snapshot.mts capture|compare <dir>
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../../src/index.js';
import type { Entity } from '../../../src/core/abel/Entity.js';
import type { StateDiagram } from '../../../src/diagrams/state/StateDiagram.js';
import { registry } from '../../../src/core/dispatcher.js';
import { buildBlockUmls, isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { combineAssetStores } from '../../../src/core/asset-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../scripts/sprite-assets-store.js';
import { buildEmojiAssetsStore } from '../../../scripts/emoji-assets-store.js';
import { remoteImageFixtureStore } from '../../../tests/oracle/svg-conformance/remote-image-fixtures.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_DIR = join(REPO, 'test-results', 'dot-cache', 'state');
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');
const STATE = 'state';
// clst T1: `styleBuilder` is the dispatch's builder, too large to serialise; `location` is a command's source line.
const DROPPED_KEYS = new Set(['entity', 'link', 'styleBuilder', 'location']);
const ASSET_STORE = combineAssetStores(
  buildSpriteAssetsStore(),
  buildEmojiAssetsStore(),
  remoteImageFixtureStore(),
);

interface Input {
  readonly kind: 'cache' | 'fixture';
  readonly slug: string;
  readonly path: string;
}

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.puml')) out.push(full);
  }
}

function cacheInputs(): Input[] {
  if (!existsSync(CACHE_DIR)) throw new Error(`missing ${CACHE_DIR}: run npm run svg:survey once`);
  return readdirSync(CACHE_DIR)
    .sort()
    .filter((row) => existsSync(join(CACHE_DIR, row, 'in.puml')))
    .map((row) => ({ kind: 'cache' as const, slug: row, path: join(CACHE_DIR, row, 'in.puml') }));
}

function fixtureFiles(): Input[] {
  const files: string[] = [];
  walk(FIXTURES_DIR, files);
  return files.map((path) => ({
    kind: 'fixture' as const,
    slug: relative(FIXTURES_DIR, path).replace(/\.puml$/, '').replaceAll('/', '__'),
    path,
  }));
}

/** The state plugin's outcome for the first block, or undefined when another engine owns it. */
function parseInput(input: Input): unknown {
  let blocks;
  try {
    blocks = buildBlockUmls(readFileSync(input.path, 'utf8'), {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
  } catch (error) {
    return input.kind === 'cache' ? { preprocessThrew: String(error) } : undefined;
  }
  const first = blocks[0];
  if (first === undefined || !first.ok) return input.kind === 'cache' ? { noBlock: true } : undefined;
  const source = first.source;
  const cuts = commandCutsOf(first.preprocessed, source);
  let resolution;
  try {
    resolution = registry.resolve(source, parseOptionsOf({ assetStore: ASSET_STORE }), cuts, isBlockEmpty(first));
  } catch (error) {
    return input.kind === 'cache' ? { resolveThrew: String(error) } : undefined;
  }
  if (resolution.plugin.type !== STATE) return input.kind === 'cache' ? { plugin: resolution.plugin.type } : undefined;
  return resolution.refusal === undefined ? { ast: resolution.ast } : { refusal: resolution.refusal };
}

/** The body lines, or the reason there are none (a `BodierMap` has no raw body). */
function bodyOf(entity: Entity): unknown {
  try {
    return entity.getBodier().getRawBody();
  } catch (error) {
    return String(error);
  }
}

/** clst T1: what the commands left on the core model, since the AST has carried the whole diagram from ssd T3 on. */
function modelOf(diagram: StateDiagram): unknown {
  const entities = diagram.quarks().flatMap((quark) => {
    const e = quark.getData();
    if (e === undefined || e.isRoot()) return [];
    return [
      {
        uid: e.getUid(),
        name: e.getName(),
        parent: e.getParentContainer()?.getUid(),
        type: e.isGroup() ? e.getGroupType() : e.getLeafType(),
        display: String(e.getDisplay()),
        stereotype: e.getStereotype()?.getMultipleLabels(),
        tags: e.stereotags().map((tag) => tag.getName()),
        colors: e.getColors(),
        url: e.getUrl99(),
        separator: e.getConcurrentSeparator(),
        usymbol: e.getUSymbol()?.constructor.name,
        position: e.getEntityPosition(),
        hidden: e.isHidden(),
        removed: e.isRemoved(),
        fields: bodyOf(e),
      },
    ];
  });
  const links = diagram.getLinks().map((link) => ({
    ends: [link.getEntity1().getUid(), link.getEntity2().getUid()],
    scope: diagram.getLinkScope(link).getName(),
    label: String(link.getLabel()),
    type: link.getType(),
    length: link.getLength(),
    weight: link.getWeight(),
    colors: link.getColors(),
    stereotype: link.getStereotype()?.getMultipleLabels(),
    url: link.getUrl(),
    note: link.getNote(),
  }));
  return { entities, links };
}

/** Stable JSON: sorted keys, Map as entry arrays, Set sorted, functions and back-pointers dropped, cycles marked. */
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
  else if (value instanceof Map) result = { $map: [...value.entries()].map(([k, v]) => [stable(k, ancestors), stable(v, ancestors)]) };
  else if (value instanceof Set) {
    const items = [...value].map((v) => stable(v, ancestors));
    result = { $set: items.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  } else {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (DROPPED_KEYS.has(key)) continue;
      const raw = (value as Record<string, unknown>)[key];
      const v = stable(key === 'diagram' ? modelOf(raw as StateDiagram) : raw, ancestors);
      if (v !== undefined) out[key] = v;
    }
    result = out;
  }
  ancestors.delete(value);
  return result;
}

function firstDiff(a: unknown, b: unknown, path: string): [string, unknown, unknown] | undefined {
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return JSON.stringify(a) === JSON.stringify(b) ? undefined : [path, a, b];
  }
  if (Array.isArray(a) !== Array.isArray(b)) return [path, a, b];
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

function short(v: unknown): string {
  const s = JSON.stringify(v) ?? 'undefined';
  return s.length > 120 ? `${s.slice(0, 117)}...` : s;
}

function snapshots(): Map<string, string> {
  const out = new Map<string, string>();
  let fixtures = 0;
  const cache = cacheInputs();
  for (const input of cache) out.set(`cache/${input.slug}`, JSON.stringify(stable(parseInput(input)), null, 1));
  for (const input of fixtureFiles()) {
    const parsed = parseInput(input);
    if (parsed === undefined) continue;
    fixtures++;
    out.set(`fixture/${input.slug}`, JSON.stringify(stable(parsed), null, 1));
  }
  console.log(`inputs: cache ${cache.length}, fixture ${fixtures}`);
  return out;
}

function main(): void {
  const [mode, dir] = process.argv.slice(2);
  if ((mode !== 'capture' && mode !== 'compare') || dir === undefined) {
    console.error('usage: ast-snapshot.mts capture|compare <dir>');
    process.exit(2);
  }
  const current = snapshots();
  if (mode === 'capture') {
    for (const [key, json] of current) {
      const file = join(dir, `${key}.json`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, json);
    }
    console.log(`captured ${current.size} to ${dir}`);
    return;
  }
  let diffs = 0;
  const seen = new Set<string>();
  for (const [key, json] of current) {
    seen.add(key);
    const file = join(dir, `${key}.json`);
    if (!existsSync(file)) {
      diffs++;
      console.log(`DIFF ${key} <new input> - -`);
      continue;
    }
    const base = readFileSync(file, 'utf8');
    if (base === json) continue;
    diffs++;
    const d = firstDiff(JSON.parse(base), JSON.parse(json), '$') ?? ['$', '?', '?'];
    console.log(`DIFF ${key} ${d[0]} ${short(d[1])} ${short(d[2])}`);
  }
  for (const kind of ['cache', 'fixture']) {
    const kdir = join(dir, kind);
    if (!existsSync(kdir)) continue;
    for (const name of readdirSync(kdir)) {
      const key = `${kind}/${name.replace(/\.json$/, '')}`;
      if (!seen.has(key)) {
        diffs++;
        console.log(`DIFF ${key} <input gone> - -`);
      }
    }
  }
  console.log(`differences: ${diffs}`);
  process.exit(diffs === 0 ? 0 : 1);
}

main();
