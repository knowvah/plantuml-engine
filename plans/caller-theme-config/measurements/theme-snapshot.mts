/**
 * ctc D8: what `RenderOptions.theme` does, over every engine.
 *
 *   capture <dir> [theme]      render every input, with no theme or with <theme>, and write one file each
 *   compare <dir> [theme]      re-render and print one DIFF line per input that differs; exit 1 on any
 *   equal <theme> <lines-file> render every input twice, with `{ theme }` and with <lines-file> written after every
 *                              `@start` line, and print one DIFF line per input whose two renders differ; exit 1 on any
 *
 * <theme> is a named theme (`dark`), or `@<file.json>` holding a `Partial<Theme>`. `equal` normalises the attributes that
 * carry a source line number: the written lines shift them, config lines do not (`ReadFilterAddConfig.java` gives every
 * inserted line the `@start` line's location). An error page prints its source, so of two error pages only the messages
 * are compared, and the pairs are counted. A pair whose document draws without the lines is listed as BROKEN when the
 * parser refused a line, as the jar's does, and is a DIFF when it is anything else: a crash.
 * Self-check: a file holding `{}` as <theme> and a comment as the line measures the tool's own noise.
 *
 * Inputs: every `in.puml` under `test-results/dot-cache/`, and every `.puml` under `tests/fixtures/`. Rendered as the
 * survey renders a row (deterministic measurer, jar-compatible style input, survey assets, ELK). `CTC_SHARDS` sets the
 * process count (6), `CTC_ONLY=<substring>` narrows the inputs. Exit 2: nothing was measured, an input root is missing or
 * a file cannot be read. Exit 3: a shard died.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineAssetStores, loadElk, renderPagesSync } from '../../../src/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const ROOTS = [join(REPO, 'test-results', 'dot-cache'), join(REPO, 'tests', 'fixtures')];
const PAGE_BREAK = '\n<!-- ctc: next page -->\n';
const CONTEXT = 200;
const USAGE_EXIT = 2;
const CRASH_EXIT = 3;
/** The end of a shard's stderr, shown when it dies; the rest is what documents `!log`. */
const STDERR_TAIL = 2000;
const START_LINE = /^([ \t]*[@\\]start.*)$/gm;
/** An error page prints the source and its line numbers above its message. */
const ERROR_PAGE = />\[From [^<]* \(line \d+\) \]</;
const TEXT = /<text[^>]*>([^<]*)<\/text>/g;
/** The end of a parser's message (`ErrorUml.java:91`); a crash has none. */
const PARSE_ERROR = /\(Assumed diagram type: /;
/** Attributes holding a source line number. */
const LINE_NUMBERS = / (?:codeLine|data-source-line)="\d+"/g;

type Options = NonNullable<Parameters<typeof renderPagesSync>[1]>;
type Elk = Awaited<ReturnType<typeof loadElk>>;

function refuse(why: string): never {
  console.error(why);
  process.exit(USAGE_EXIT);
}

const only = process.env['CTC_ONLY'] ?? '';

function inputs(): string[] {
  return ROOTS.flatMap((root) =>
    readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.puml'))
      .map((name) => join(root, name)),
  )
    .filter((path) => path.includes(only))
    .sort();
}

function readOrRefuse(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    return refuse(String(error));
  }
}

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

function render(source: string, theme: Options['theme'] | undefined, elk: Elk): string {
  try {
    return renderPagesSync(
      source,
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        assetStore,
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
        elk,
        ...(theme === undefined ? {} : { theme }),
      }),
    ).join(PAGE_BREAK);
  } catch (error) {
    return `THROW ${String(error)}`;
  }
}

/** The element around the first differing byte, both sides. */
function firstDiff(a: string, b: string): string {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const start = Math.max(0, a.lastIndexOf('<', i));
  const cut = (s: string): string => s.slice(start, Math.max(start + CONTEXT, i + 40)).replace(/\s+/g, ' ');
  return `${cut(a)}  ||  ${cut(b)}`;
}

/** Without line numbers, and without the ids seeded from the source text, renumbered by first use. */
function normalised(svg: string): string {
  const ids = new Map<string, string>();
  const plain = svg.replace(LINE_NUMBERS, '');
  for (const [, id] of plain.matchAll(/<(?:linearGradient|filter)[^>]* id="([^"]+)"/g))
    if (!ids.has(id!)) ids.set(id!, `id${ids.size}`);
  return [...ids].reduce((s, [id, name]) => s.replaceAll(id, name), plain);
}

const slugOf = (path: string): string => `${createHash('sha1').update(relative(REPO, path)).digest('hex')}.svg`;

function themeOf(arg: string): Options['theme'] {
  if (!arg.startsWith('@')) return arg as Options['theme'];
  const text = readOrRefuse(arg.slice(1));
  try {
    return (JSON.parse(text) ?? undefined) as Options['theme'];
  } catch (error) {
    return refuse(`${arg.slice(1)}: ${String(error)}`);
  }
}

/** DIFF: the two renders differ. BROKEN: both are the error page the lines cause. ERRORS: both are any other one. */
interface Outcome {
  readonly kind: 'DIFF' | 'BROKEN' | 'ERRORS';
  readonly text: string;
}
type Check = (path: string, source: string, elk: Elk) => Outcome | undefined;

function diffOf(a: string, b: string): Outcome | undefined {
  return a === b ? undefined : { kind: 'DIFF', text: firstDiff(a, b) };
}

/** What an error page says under its source. */
function messageOf(svg: string): string {
  return [...svg.matchAll(TEXT)].at(-1)?.[1] ?? '';
}

/** Two renders of `equal`; `plain` draws the document without the lines. */
function equalOf(byOption: string, written: string, plain: () => string): Outcome | undefined {
  if (!ERROR_PAGE.test(byOption) || !ERROR_PAGE.test(written)) return diffOf(normalised(byOption), normalised(written));
  const message = messageOf(byOption);
  if (message !== messageOf(written)) return { kind: 'DIFF', text: `${message}  ||  ${messageOf(written)}` };
  if (ERROR_PAGE.test(plain())) return { kind: 'ERRORS', text: message };
  return { kind: PARSE_ERROR.test(message) ? 'BROKEN' : 'DIFF', text: `only with the lines: ${message}` };
}

function checkOf([command, a, b]: readonly string[]): Check {
  const caller = b === undefined || command === 'equal' ? undefined : themeOf(b);
  if (command === 'capture' && a !== undefined) {
    mkdirSync(a, { recursive: true });
    return (path, source, elk) => {
      writeFileSync(join(a, slugOf(path)), render(source, caller, elk));
      return undefined;
    };
  }
  if (command === 'compare' && a !== undefined) {
    return (path, source, elk) => {
      const file = join(a, slugOf(path));
      const base = existsSync(file) ? readFileSync(file, 'utf8') : '<missing>';
      return diffOf(base, render(source, caller, elk));
    };
  }
  if (command === 'equal' && a !== undefined && b !== undefined) {
    const theme = themeOf(a);
    const lines = readOrRefuse(b).trimEnd();
    return (_path, source, elk) => {
      const written = source.replace(START_LINE, (start) => `${start}\n${lines}`);
      return equalOf(render(source, theme, elk), render(written, undefined, elk), () => render(source, undefined, elk));
    };
  }
  return refuse('usage: theme-snapshot.mts capture|compare <dir> [theme|@file.json] | equal <theme|@file.json> <lines-file>');
}

async function runShard(args: readonly string[], index: number, count: number): Promise<void> {
  const check = checkOf(args);
  const elk = await loadElk();
  let measured = 0;
  let throws = 0;
  for (const path of inputs().filter((_, i) => i % count === index)) {
    measured++;
    const outcome = check(path, readFileSync(path, 'utf8'), elk);
    if (outcome === undefined) continue;
    if (outcome.kind === 'DIFF' && outcome.text.includes('THROW ')) throws++;
    console.log(`${outcome.kind} ${relative(REPO, path)} ${outcome.text}`);
  }
  console.log(`COUNT ${measured} ${throws}`);
}

function spawnShard(args: readonly string[], shard: string): Promise<{ code: number | null; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['tsx', fileURLToPath(import.meta.url), ...args], {
      cwd: REPO,
      env: { ...process.env, CTC_SHARD: shard },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stderr.on('data', (chunk: Buffer) => (err = (err + chunk.toString('utf8')).slice(-STDERR_TAIL)));
    child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString('utf8')));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out, err }));
  });
}

/** How many files of a captured directory no input has any more. */
function orphansOf([command, dir]: readonly string[]): number {
  if (command !== 'compare' || only !== '') return 0;
  const known = new Set(inputs().map(slugOf));
  return readdirSync(dir!).filter((name) => name.endsWith('.svg') && !known.has(name)).length;
}

async function runAll(args: readonly string[]): Promise<void> {
  const missing = ROOTS.filter((root) => !existsSync(root));
  if (missing.length > 0) refuse(`missing input root: ${missing.join(', ')}`);
  checkOf(args);
  if (args[0] === 'compare' && !existsSync(args[1]!)) refuse(`nothing was captured in ${args[1]!}`);
  const shards = Number(process.env['CTC_SHARDS'] ?? '6');
  if (!Number.isInteger(shards) || shards < 1) refuse('CTC_SHARDS: a positive integer');
  const results = await Promise.all(Array.from({ length: shards }, (_, i) => spawnShard(args, `${i}/${shards}`)));
  const lines = results.flatMap(({ out }) => out.split('\n')).filter((line) => line !== '');
  const ofKind = (kind: Outcome['kind']): string[] => lines.filter((line) => line.startsWith(`${kind} `)).sort();
  const diffs = ofKind('DIFF');
  const broken = ofKind('BROKEN');
  for (const line of [...diffs, ...broken]) console.log(line);
  const dead = results.filter(({ code }) => code !== 0);
  if (dead.length > 0) {
    for (const { code, err } of dead) console.error(`exit ${code}: ${err}`);
    console.error('a shard died: this is not a result');
    process.exit(CRASH_EXIT);
  }
  const counts = lines.filter((line) => line.startsWith('COUNT ')).map((line) => line.split(' ').slice(1).map(Number));
  const total = counts.reduce((sum, [n]) => sum + n!, 0);
  const throws = counts.reduce((sum, [, n]) => sum + n!, 0);
  if (total === 0) refuse('no input was measured');
  const orphans = orphansOf(args);
  console.log(`inputs ${total}\ndiffs ${diffs.length}\nthrows in diffs ${throws}`);
  if (args[0] === 'compare') console.log(`captured files without an input ${orphans}`);
  if (args[0] === 'equal') console.log(`error pages: ${ofKind('ERRORS').length} without the lines too, ${broken.length} by the lines`);
  process.exit(diffs.length + orphans === 0 ? 0 : 1);
}

const shard = /^(\d+)\/(\d+)$/.exec(process.env['CTC_SHARD'] ?? '');
if (shard === null) await runAll(process.argv.slice(2));
else await runShard(process.argv.slice(2), Number(shard[1]), Number(shard[2]));
