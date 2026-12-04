/**
 * cmc D5: the AST snapshot, copied from `plans/cuca-model-description/measurements/ast-snapshot.mts`. `capture <dir>`
 * parses every class input and writes one stable JSON per input; `compare <dir>` re-parses and lists every
 * input whose JSON differs, with the first differing path.
 *
 * Inputs: every `in.puml` under every `test-results/dot-cache/<dir>/` whose first block the dispatcher hands to the
 * class engine (kind `cache`, slug `<dir>__<row>`; other engines' rows are skipped silently), and every `.puml`
 * under `tests/fixtures/` whose first block resolves to class (kind `fixture`). Each block is routed the way
 * `src/index.ts#prepareBlock` routes it (`registry.resolve` with the command cuts and the empty-block flag), with the
 * survey's include store, asset store and `in.puml` filename. The serialised value is the class plugin's AST
 * (every page inside `ast.pages`) or its refusal, plus a `derived` section per page: the hidden/removed answers and the
 * member-portion suppression layout folds at layout time (`derivedVisibility`, `layout.ts:122-160,296-309,404`).
 *
 * Usage: npx tsx plans/cuca-model-class/measurements/ast-snapshot.mts capture|compare <dir>
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../../src/index.js';
import { registry } from '../../../src/core/dispatcher.js';
import { buildBlockUmls, isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { combineAssetStores } from '../../../src/core/asset-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../scripts/sprite-assets-store.js';
import { buildEmojiAssetsStore } from '../../../scripts/emoji-assets-store.js';
import { buildUtilityAssetsStore } from '../../../scripts/utility-assets-store.js';
import { remoteImageFixtureStore } from '../../../tests/oracle/svg-conformance/remote-image-fixtures.js';
import type { ClassDiagramAST, Classifier } from '../../../src/diagrams/class/ast.js';
import { EntityPortion } from '../../../src/core/abel/EntityPortion.js';
import { collapseEmptyNamespacesFinal } from '../../../src/diagrams/class/class-namespace.js';
import { isMethodMember } from '../../../src/diagrams/class/class-layout-helpers.js';
import {
  exportVisibility,
  memberShown,
  portionShown,
  removedClassIds,
  shownRawBodyLines,
} from '../../../src/diagrams/class/class-visibility.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_ROOT = join(REPO, 'test-results', 'dot-cache');
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');
const CLASS = 'class';
const DROPPED_KEYS = new Set(['entity', 'link', 'tipsEntity']);
/**
 * A bodier's back-pointer to its entity (`BodierAbstract#setLeaf`): since T6 a map record's `mapBodier` is the entity's
 * own, so `leaf` is set; it serialises as `null`, as the fresh bodier's unset `leaf` did at the T3 capture.
 */
const NULLED_KEYS = new Set(['leaf']);
const ASSET_STORE = combineAssetStores(
  buildSpriteAssetsStore(),
  buildEmojiAssetsStore(),
  buildUtilityAssetsStore(),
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
  if (!existsSync(CACHE_ROOT)) throw new Error(`missing ${CACHE_ROOT}: run npm run svg:survey once`);
  const out: Input[] = [];
  for (const dir of readdirSync(CACHE_ROOT).sort()) {
    const full = join(CACHE_ROOT, dir);
    if (!statSync(full).isDirectory()) continue;
    for (const row of readdirSync(full).sort())
      if (existsSync(join(full, row, 'in.puml')))
        out.push({ kind: 'cache' as const, slug: `${dir}__${row}`, path: join(full, row, 'in.puml') });
  }
  return out;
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

/** The two member-portion answers for one classifier: suppressed when core's `showPortion` hides it (cmc T8). */
function portionAnswers(_page: ClassDiagramAST, classifier: Classifier): { fields: boolean; methods: boolean } {
  return {
    fields: !portionShown(classifier, EntityPortion.FIELD),
    methods: !portionShown(classifier, EntityPortion.METHOD),
  };
}

/**
 * cmc T8 (D5 amendment 2026-12-04): what a classifier draws of its portions, so the fold outputs written on the record
 * (dropped from the AST below) are compared by their effect: the circle and stereotype flags, and each compartment's
 * drawn member indexes (`null` when the compartment is suppressed). From T8 these read core.
 */
function drawnAnswers(classifier: Classifier, portion: { fields: boolean; methods: boolean }): unknown {
  const visible = classifier.members.flatMap((m, i) => (memberShown(classifier, m) ? [{ m, i }] : []));
  const objectLike = classifier.kind === 'object';
  const rows = (methods: boolean): number[] =>
    visible.filter(({ m }) => (objectLike ? !methods : isMethodMember(m) === methods)).map(({ i }) => i);
  return {
    circle: !portionShown(classifier, EntityPortion.CIRCLED_CHARACTER),
    stereotype: !portionShown(classifier, EntityPortion.STEREOTYPE),
    fields: portion.fields ? null : rows(false),
    methods: portion.methods || objectLike ? null : rows(true),
  };
}

/** The parse-end folds' outputs on a classifier record (D5 amendment 2026-12-04): compared through `drawn` instead. */
const FOLD_OUTPUT_KEYS = ['hideCircle', 'hideStereotype', 'suppressFields', 'suppressMethods', 'suppressFieldsSeq', 'suppressMethodsSeq'];

/**
 * cmc T8 (D5 amendment 2026-12-04, part 2): the directive record lists only the retired folds read, gone from the AST
 * once the commands run on the core diagram; dropped from the baseline side at `compare`.
 */
const RETIRED_RECORD_KEYS = [
  'directives',
  'removeDirectives',
  'hidePatternDirectives',
  'hideEntityDirectives',
  'hideKindDirectives',
  'hideVisibilityDirectives',
  'namespaceSeparator',
  'hideStereotypeDirectives',
];

/**
 * cmc T10: record fields that recomputed a core link or entity answer (`Link#idCommentForSvg`'s ends and decors,
 * `DotData#removeIrrelevantSametail`'s entity1, `Entity#getName` of a point or lollipop), read from core since T10 and
 * compared through the SVG survey; dropped from the baseline side at `compare`.
 */
const RETIRED_FIELD_KEYS: Readonly<Record<string, readonly string[]>> = {
  relationships: ['idEntity1', 'idEntity2', 'idEntity1Decor', 'idEntity2Decor', 'idEntity1FullId', 'idEntity2FullId'],
  classifiers: ['syntheticIdName'],
};

/** A baseline snapshot without the retired record lists, in the same JSON layout `snapshots` writes. */
function withoutRetiredRecords(json: string): string {
  const parsed = JSON.parse(json) as { ast?: Record<string, unknown> & { pages?: Record<string, unknown>[] } };
  const visit = (page: Record<string, unknown> & { pages?: unknown }): void => {
    for (const key of RETIRED_RECORD_KEYS) delete page[key];
    for (const [list, keys] of Object.entries(RETIRED_FIELD_KEYS)) {
      const records = page[list];
      if (Array.isArray(records)) for (const r of records) for (const key of keys) delete (r as Record<string, unknown>)[key];
    }
    if (Array.isArray(page.pages)) for (const p of page.pages) if (typeof p === 'object' && p !== null) visit(p);
  };
  if (parsed.ast === undefined) return json;
  visit(parsed.ast);
  return JSON.stringify(parsed, null, 1);
}

/** `ast` with the fold outputs dropped (those keys on each classifier; `Member.hidden` left the type at T8). */
function withoutFoldOutputs(ast: ClassDiagramAST): unknown {
  const strip = (page: ClassDiagramAST): unknown => ({
    ...page,
    classifiers: page.classifiers.map((c) => {
      const copy: Record<string, unknown> = { ...c };
      for (const key of FOLD_OUTPUT_KEYS) delete copy[key];
      // The raw lines the enhanced body draws: filtered in place by the fold before T8, at read time from T8.
      if (c.rawBodyLines !== undefined) copy.rawBodyLines = shownRawBodyLines(c);
      return copy;
    }),
  });
  const stripped = strip(ast) as Record<string, unknown>;
  if (ast.pages !== undefined) stripped.pages = ast.pages.map(strip);
  return stripped;
}

/**
 * The visibility layout folds at layout time, per page (D5): `computeRemovedIds`, `computeRemovedRanks`,
 * `computeHiddenIds(filterRemovedEntities(page))` (`layout.ts:296-309`), the ids of the surviving notes that hidden set
 * names (what `markHiddenNotes` marks, `layout.ts:404`; split by whether the note is a member tip, which
 * `markHiddenNotes` leaves alone), and per classifier the two `memberPortionSuppressed` answers.
 */
function derivedVisibility(page: ClassDiagramAST): unknown {
  const sorted = (ids: Iterable<string>): string[] => [...ids].sort();
  // The layout's order (`layout.ts`): the final empty-namespace collapse, then removal, the mute and `isHidden()`.
  const removed = removedClassIds(page);
  const { effAst, removedRanks, hiddenIds: hidden } = exportVisibility(collapseEmptyNamespacesFinal(page));
  const hiddenNotes = effAst.notes.filter((n) => hidden.has(n.id));
  const isTip = (n: ClassDiagramAST['notes'][number]): boolean => n.targetPort !== undefined && n.position !== undefined;
  const portions: Record<string, { fields: boolean; methods: boolean }> = {};
  const drawn: Record<string, unknown> = {};
  for (const classifier of page.classifiers) {
    portions[classifier.id] = portionAnswers(page, classifier);
    drawn[classifier.id] = drawnAnswers(classifier, portions[classifier.id]!);
  }
  return {
    removedIds: sorted(removed),
    removedRanks,
    hiddenIds: sorted(hidden),
    hiddenNotes: sorted(hiddenNotes.filter((n) => !isTip(n)).map((n) => n.id)),
    hiddenTips: sorted(hiddenNotes.filter(isTip).map((n) => n.id)),
    portions,
    drawn,
  };
}

function derivedOf(ast: ClassDiagramAST): unknown[] {
  const pages = ast.pages ?? [ast];
  return pages.map(derivedVisibility);
}

/** The class plugin's outcome for the first block, or undefined when another engine owns it. */
function parseInput(input: Input): unknown {
  let blocks;
  try {
    blocks = buildBlockUmls(readFileSync(input.path, 'utf8'), {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
  } catch {
    return undefined;
  }
  const first = blocks[0];
  if (first === undefined || !first.ok) return undefined;
  const source = first.source;
  const cuts = commandCutsOf(first.preprocessed, source);
  let resolution;
  try {
    resolution = registry.resolve(source, parseOptionsOf({ assetStore: ASSET_STORE }), cuts, isBlockEmpty(first));
  } catch (error) {
    return { resolveThrew: String(error) };
  }
  if (resolution.plugin.type !== CLASS) return undefined;
  if (resolution.refusal !== undefined) return { refusal: resolution.refusal };
  const ast = resolution.ast as ClassDiagramAST;
  // The AST is fixed before the derivation runs: `collapseEmptyNamespacesFinal` pushes into its input's namespace lists.
  const fixed = stable(withoutFoldOutputs(ast));
  return { ast: fixed, derived: derivedOf(ast) };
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
      if (NULLED_KEYS.has(key)) {
        out[key] = null;
        continue;
      }
      const v = stable((value as Record<string, unknown>)[key], ancestors);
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
  const counts = new Map<string, number>();
  for (const input of [...cacheInputs(), ...fixtureFiles()]) {
    const parsed = parseInput(input);
    if (parsed === undefined) continue;
    const group = input.kind === 'cache' ? `cache/${input.slug.split('__')[0]}` : 'fixture';
    counts.set(group, (counts.get(group) ?? 0) + 1);
    out.set(`${input.kind}/${input.slug}`, JSON.stringify(stable(parsed), null, 1));
  }
  console.log(`inputs: ${[...counts].map(([k, n]) => `${k} ${n}`).join(', ')}; total ${out.size}`);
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
    const base = withoutRetiredRecords(readFileSync(file, 'utf8'));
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
