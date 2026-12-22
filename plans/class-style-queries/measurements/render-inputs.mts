/**
 * What the csq measurement scripts share: the inputs, how one is rendered, and how a script splits itself into shards.
 *
 * Inputs: every `in.puml` under `test-results/dot-cache/{class,object,unknown}/` (kind `cache`, slug `<dir>__<row>`) and
 * every `.puml` under `tests/fixtures/` (kind `fixture`) whose first block the dispatcher hands to one of the engines in
 * `CSQ_ENGINES` (default `class`; T14 sets `CSQ_ENGINES=state`, which reads the `state` cache dir instead).
 * Rendered as `scripts/svg-parity-survey.ts` renders a row: deterministic measurer, jar-compatible style input, the
 * survey asset store, `in.puml`, ELK.
 */
// Code review: plans/ measurement scripts are neither format- nor lint-checked. Revisit if this script outlives the
// mission or moves to scripts/.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineAssetStores, loadElk, renderPagesSync, type renderSync } from '../../../src/index.js';
import { buildBlockUmls, isBlockEmpty, type BlockUmlOk } from '../../../src/core/BlockUmlBuilder.js';
import { registry } from '../../../src/core/dispatcher.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { umlSourceOfBlock } from '../../../src/core/uml-source-of-block.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';

export const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_ROOT = join(REPO, 'test-results', 'dot-cache');
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');
const CACHE_DIRS_OF: Readonly<Record<string, readonly string[]>> = {
  class: ['class', 'object', 'unknown'],
  state: ['state'],
  description: ['component', 'usecase'],
};
/** The script was asked for something it cannot measure, or measured nothing. */
export const USAGE_EXIT = 2;
/** A shard died, so its part of the answer is missing. */
const CRASH_EXIT = 3;
const ENGINES = enginesAsked();
const SHARDS = shardsAsked();

/** Prints `why` and ends the process: a run that measured nothing must not look like a pass. */
export function refuse(why: string): never {
  console.error(why);
  process.exit(USAGE_EXIT);
}

function enginesAsked(): string[] {
  const asked = (process.env['CSQ_ENGINES'] ?? 'class').split(',');
  const unknown = asked.filter((engine) => !Object.hasOwn(CACHE_DIRS_OF, engine));
  if (unknown.length > 0) refuse(`CSQ_ENGINES: unknown ${unknown.join(', ')}; one of ${Object.keys(CACHE_DIRS_OF)}`);
  return asked;
}

function shardsAsked(): number {
  const asked = process.env['CSQ_SHARDS'] ?? '4';
  if (!/^[1-9]\d*$/.test(asked)) refuse(`CSQ_SHARDS: ${asked} is not a positive integer`);
  return Number(asked);
}

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

type RenderOptions = NonNullable<Parameters<typeof renderSync>[1]>;
export type ThemeOption = NonNullable<RenderOptions['theme']>;
export type Elk = Awaited<ReturnType<typeof loadElk>>;

export interface Input {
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

/** Every candidate file, unrouted: routing one means parsing it, so each shard routes only its own. */
export function candidates(): Input[] {
  const cache = ENGINES.flatMap((engine) => CACHE_DIRS_OF[engine] ?? []).flatMap((kind) => {
    const dir = join(CACHE_ROOT, kind);
    if (!existsSync(dir)) throw new Error(`missing ${dir}: run npm run svg:survey once`);
    return readdirSync(dir)
      .sort()
      .filter((row) => existsSync(join(dir, row, 'in.puml')))
      .map((row): Input => ({ kind: 'cache', slug: `${kind}__${row}`, path: join(dir, row, 'in.puml') }));
  });
  const files: string[] = [];
  walk(FIXTURES_DIR, files);
  const fixtures = files.map(
    (path): Input => ({
      kind: 'fixture',
      slug: relative(FIXTURES_DIR, path).replace(/\.puml$/, '').replaceAll('/', '__'),
      path,
    }),
  );
  return [...cache, ...fixtures];
}

/**
 * The first block of `path` parsed by the engine it routes to, or `undefined` when none of `CSQ_ENGINES` takes it.
 * `onError` receives what the block builder or a parser threw, which also answers `undefined`.
 */
export function routed(
  path: string,
  onError: (error: unknown) => void = () => undefined,
): { first: BlockUmlOk; ast: unknown } | undefined {
  try {
    const blocks = buildBlockUmls(readFileSync(path, 'utf8'), {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
    const first = blocks[0];
    if (first === undefined || !first.ok) return undefined;
    const resolution = registry.resolve(
      umlSourceOfBlock(first),
      parseOptionsOf({ assetStore }),
      commandCutsOf(first.preprocessed, first.source),
      isBlockEmpty(first),
    );
    if (!ENGINES.includes(resolution.plugin.type)) return undefined;
    return { first, ast: 'ast' in resolution ? resolution.ast : undefined };
  } catch (error) {
    onError(error);
    return undefined;
  }
}

/** The jar's SVG for `input`, or `undefined` when it has none. */
export function oracleOf(input: Input): string | undefined {
  const beside = input.path.replace(/\.puml$/, '.svg');
  const jarDir = join(dirname(input.path), 'jar', `${input.path.split('/').pop()!.replace(/\.puml$/, '')}.svg`);
  const found = [beside, jarDir].find((path) => existsSync(path));
  return found === undefined ? undefined : readFileSync(found, 'utf8');
}

/** Between the pages of one captured render; a render of one page holds none. */
const PAGE_BREAK = '\n<!-- csq: next page -->\n';

/** What `render` answers instead of an SVG when the renderer threw. */
export const isThrow = (svg: string): boolean => svg.startsWith('THROW ');

/** The first page of a captured render: the only one the jar draws in its SVG. */
export const firstPage = (svg: string): string => svg.split(PAGE_BREAK, 1)[0]!;

/** Every page of `input`'s first block. */
export function render(input: Input, theme: ThemeOption | undefined, elk: Elk): string {
  try {
    return renderPagesSync(
      readFileSync(input.path, 'utf8'),
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        assetStore,
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
        elk,
        ...(theme === undefined ? {} : { theme }),
      }),
    ).join(PAGE_BREAK);
  } catch (e) {
    return `THROW ${String(e)}`;
  }
}

/** The inputs of shard `index` of `count`. */
export function shardOf(index: number, count: number): Input[] {
  return candidates().filter((_, i) => i % count === index);
}

/** Totals a shard prints as `COUNT <name> <n>`; the parent sums them. */
export function printCounts(counts: ReadonlyMap<string, number>): void {
  for (const [name, n] of counts) console.log(`COUNT ${name} ${n}`);
}

/**
 * Runs this script `CSQ_SHARDS` times at once (default 4, each one node process) with `CSQ_SHARD=<i>/<n>` set, prints
 * every line but the counts, and answers the summed counts. When a shard dies, what the shards printed is still shown and
 * the process exits with {@link CRASH_EXIT}: a partial result is no result.
 */
export async function runShards(script: string, args: readonly string[]): Promise<Map<string, number>> {
  const shards = await Promise.all(Array.from({ length: SHARDS }, (_, i) => runShard(script, args, `${i}/${SHARDS}`)));
  const totals = new Map<string, number>();
  for (const line of shards.flatMap(({ out }) => out.split('\n')).filter((l) => l !== '')) {
    const m = /^COUNT (.+) (\d+)$/.exec(line);
    if (m === null) console.log(line);
    else totals.set(m[1]!, (totals.get(m[1]!) ?? 0) + Number(m[2]));
  }
  const crashed = shards.flatMap(({ code }, i) => (code === 0 ? [] : [`shard ${i}/${SHARDS} exited ${code}`]));
  if (crashed.length > 0) {
    console.error(crashed.join('\n'));
    process.exit(CRASH_EXIT);
  }
  return totals;
}

interface ShardResult {
  readonly code: number | null;
  readonly out: string;
}

function runShard(script: string, args: readonly string[], shard: string): Promise<ShardResult> {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['tsx', script, ...args], {
      cwd: REPO,
      env: { ...process.env, CSQ_SHARD: shard },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let out = '';
    child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString('utf8')));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out }));
  });
}

/** This process's shard, or `undefined` in the parent. */
export function currentShard(): { index: number; count: number } | undefined {
  const m = /^(\d+)\/(\d+)$/.exec(process.env['CSQ_SHARD'] ?? '');
  return m === null ? undefined : { index: Number(m[1]), count: Number(m[2]) };
}
