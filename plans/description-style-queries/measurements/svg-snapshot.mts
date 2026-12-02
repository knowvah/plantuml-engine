/**
 * dsq D5 (copied from `plans/state-style-queries/measurements/svg-snapshot.mts`): the SVG snapshot. `capture <dir>`
 * renders every description input in five modes and writes one SVG per input and
 * mode; `compare <dir>` re-renders, prints one `DIFF` line per input and mode that differs (the first differing
 * element), a total per mode, and exits 1 on any difference.
 *
 * Inputs: every `in.puml` under `test-results/dot-cache/{component,usecase,c4}/` (kind `cache`, slug `<dir>__<row>`)
 * and every `.puml` under `tests/fixtures/` (kind `fixture`) whose first block the dispatcher hands to the description
 * engine (the routing of
 * `plans/cuca-model-state/measurements/ast-snapshot.mts`). Rendered as `scripts/svg-parity-survey.ts` renders a row
 * (`plans/hidden-note-host/measurements/measure.mts`: deterministic measurer, jar-compatible style input, the survey
 * asset store, `in.puml`, ELK), plus each mode's caller theme.
 *
 * Modes: `survey` (no theme), `dark`, `monochrome`, `sketchy`, `partial` (a `Partial<Theme>`: `colors.border`,
 * `colors.text`, `graph.packageBackground`, the `component` element bucket's background and
 * `graph.descriptionArrowTagCascade` for `<<read>>`, a link tag `component/gekage-52-dato745` and
 * `component/radiga-95-junu817` carry).
 *
 * Usage: npx tsx plans/description-style-queries/measurements/svg-snapshot.mts capture|compare <dir>
 */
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
import { buildUtilityAssetsStore } from '../../../tests/helpers/utility-assets-store.js';
import { remoteImageFixtureStore } from '../../../tests/oracle/svg-conformance/remote-image-fixtures.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_ROOT = join(REPO, 'test-results', 'dot-cache');
const CACHE_KINDS = ['component', 'usecase', 'c4'] as const;
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');
const DESCRIPTION = 'description';
const CONTEXT = 120;

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());
const routingStore = combineAssetStores(assetStore, remoteImageFixtureStore());

type RenderOptions = Parameters<typeof renderSync>[1];
type ThemeOption = NonNullable<NonNullable<RenderOptions>['theme']>;

const PARTIAL_THEME = {
  colors: {
    border: '#123456',
    text: '#654321',
    elements: { component: { background: '#ABCDEF' } },
    graph: {
      packageBackground: '#FEDCBA',
      descriptionArrowTagCascade: { read: { color: '#FF00AA', thickness: 3, fontColor: '#00AA55' } },
    },
  },
} as unknown as ThemeOption;

const MODES: ReadonlyArray<{ name: string; theme?: ThemeOption }> = [
  { name: 'survey' },
  { name: 'dark', theme: 'dark' },
  { name: 'monochrome', theme: 'monochrome' },
  { name: 'sketchy', theme: 'sketchy' },
  { name: 'partial', theme: PARTIAL_THEME },
];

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
  return CACHE_KINDS.flatMap((kind) => {
    const dir = join(CACHE_ROOT, kind);
    if (!existsSync(dir)) throw new Error(`missing ${dir}: run npm run svg:survey once`);
    return readdirSync(dir)
      .sort()
      .filter((row) => existsSync(join(dir, row, 'in.puml')) && routesToDescription(join(dir, row, 'in.puml')))
      .map((row) => ({ kind: 'cache' as const, slug: `${kind}__${row}`, path: join(dir, row, 'in.puml') }));
  });
}

/** True when the first block of `path` routes to the description engine (ast-snapshot.mts#parseInput's routing). */
function routesToDescription(path: string): boolean {
  try {
    const blocks = buildBlockUmls(readFileSync(path, 'utf8'), {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
    const first = blocks[0];
    if (first === undefined || !first.ok) return false;
    const cuts = commandCutsOf(first.preprocessed, first.source);
    const resolution = registry.resolve(
      first.source,
      parseOptionsOf({ assetStore: routingStore }),
      cuts,
      isBlockEmpty(first),
    );
    return resolution.plugin.type === DESCRIPTION;
  } catch {
    return false;
  }
}

function fixtureInputs(): Input[] {
  const files: string[] = [];
  walk(FIXTURES_DIR, files);
  return files.filter(routesToDescription).map((path) => ({
    kind: 'fixture' as const,
    slug: relative(FIXTURES_DIR, path).replace(/\.puml$/, '').replaceAll('/', '__'),
    path,
  }));
}

function render(input: Input, theme: ThemeOption | undefined, elk: Awaited<ReturnType<typeof loadElk>>): string {
  try {
    return renderSync(
      readFileSync(input.path, 'utf8'),
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        assetStore,
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
        elk,
        ...(theme === undefined ? {} : { theme }),
      }),
    );
  } catch (e) {
    return `THROW ${String(e)}`;
  }
}

/** The element around the first differing byte: from the `<` before it to the `>` after it, both sides. */
function firstDiff(base: string, now: string): { base: string; now: string } {
  let i = 0;
  while (i < base.length && i < now.length && base[i] === now[i]) i++;
  const start = Math.max(0, base.lastIndexOf('<', i));
  const cut = (s: string): string => {
    const end = s.indexOf('>', i);
    return s.slice(start, end < 0 ? s.length : Math.min(end + 1, start + CONTEXT * 2)).replace(/\s+/g, ' ');
  };
  return { base: cut(base), now: cut(now) };
}

const [command, dir] = process.argv.slice(2);
if ((command !== 'capture' && command !== 'compare') || dir === undefined) {
  console.error('usage: svg-snapshot.mts capture|compare <dir>');
  process.exit(2);
}

const elk = await loadElk();
const cache = cacheInputs();
const fixtures = fixtureInputs();
console.log(`inputs cache ${cache.length} fixture ${fixtures.length}`);
let total = 0;
for (const mode of MODES) {
  let diffs = 0;
  for (const input of [...cache, ...fixtures]) {
    const file = join(dir, mode.name, input.kind, `${input.slug}.svg`);
    const svg = render(input, mode.theme, elk);
    if (command === 'capture') {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, svg);
      continue;
    }
    const base = existsSync(file) ? readFileSync(file, 'utf8') : '<missing>';
    if (base === svg) continue;
    diffs++;
    const d = firstDiff(base, svg);
    console.log(`DIFF ${mode.name} ${input.kind}/${input.slug} ${d.base} ${d.now}`);
  }
  total += diffs;
  console.log(`mode ${mode.name} ${command === 'capture' ? 'captured' : `diffs ${diffs}`}`);
}
if (command === 'compare') console.log(`total ${total}`);
process.exit(total === 0 ? 0 : 1);
