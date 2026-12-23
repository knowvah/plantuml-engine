/**
 * Renders every corpus and fixture input and compares two captures against the jar (class-scale-export).
 *
 *   capture <dir> [--shard i/n]   SVG of each distinct input under test-results/dot-cache and tests/fixtures
 *   compare <base> <now>          diff counts against the jar, base -> now, for each input whose SVG changed
 *   probes <dir>                  each <dir>/<name>.puml against the jar <name>.svg beside it, pages included
 *
 * Four shards take about a minute. Later pages are `<name>.pageN.svg`, drawn from a source of that page alone.
 * Each mode exits 1 when what it reports is not clean: a comparison with an input further from the jar, newly throwing or
 * missing, a probe above 0.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { combineAssetStores, loadElk, renderPagesSync, renderSync, type RenderOptions } from '../../../src/index.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { compareSvg } from '../../../tests/oracle/svg-conformance/compare.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const ROOTS = ['test-results/dot-cache', 'tests/fixtures'].map((dir) => join(REPO, dir));
const PUML = '.puml';
const LATER_PAGE = /\.page\d+$/;
const THROW = 'THROW';
const SHARD_FILE = /^(\d+)-of-(\d+)\.json$/;
const WHOLE = '0/1';
const USAGE = 'usage: scale-snapshot.mts capture <dir> [--shard i/n] | compare <base> <now> | probes <dir>';

type Capture = Record<string, string>;

const options: RenderOptions = withJarCompatibleStyleInput({
  measurer: new DeterministicMeasurer(),
  assetStore: combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore()),
  includeStore: fixtureIncludeStore(),
  filename: 'in.puml',
  elk: await loadElk(),
});

function pumlFiles(): string[] {
  return ROOTS.flatMap((root) =>
    readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith(PUML))
      .sort()
      .map((file) => join(root, file)),
  );
}

function drawn(text: string): string {
  try {
    return renderSync(text, options);
  } catch (error) {
    return `${THROW} ${String(error)}`;
  }
}

/** `i/n`, with `i` one of the `n` shards. */
function shardOf(text: string): [index: number, count: number] {
  const [, index, count] = (/^(\d+)\/(\d+)$/.exec(text) ?? []).map(Number);
  if (index === undefined || count === undefined || index >= count) throw new Error(USAGE);
  return [index, count];
}

function capture(dir: string, shard: string): void {
  const [index, count] = shardOf(shard);
  const shardFile = join(dir, `${index}-of-${count}.json`);
  // A run that dies leaves no file of an earlier one behind.
  rmSync(shardFile, { force: true });
  const seen = new Set<string>();
  const result: Capture = {};
  for (const file of pumlFiles()) {
    const text = readFileSync(file, 'utf8');
    const hash = createHash('sha256').update(text).digest('hex');
    if (seen.has(hash)) continue;
    if (seen.size % count === index) result[relative(REPO, file)] = drawn(text);
    seen.add(hash);
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(shardFile, JSON.stringify(result));
  console.log(`${Object.keys(result).length} of ${seen.size} inputs captured`);
}

/** The capture of `dir`: every shard of one count, or an error. */
function load(dir: string): Capture {
  const files = readdirSync(dir).filter((file) => SHARD_FILE.test(file));
  const counts = new Set(files.map((file) => Number(SHARD_FILE.exec(file)![2])));
  const [count] = counts;
  if (counts.size !== 1 || files.length !== count) {
    throw new Error(`${dir} is not one whole capture: ${files.join(', ') || 'no shard'}`);
  }
  // Code review: a truncated shard throws a JSON.parse error that does not name the file. Revisit if this script outlives
  // the mission.
  return Object.assign({}, ...files.map((file) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as Capture));
}

const throws = (svg: string | undefined): boolean => svg?.startsWith(THROW) === true;

function distance(svg: string | undefined, jar: string): number {
  return svg === undefined || throws(svg) ? Infinity : compareSvg(svg, jar, 'svg').diffs.length;
}

/** One changed input: its report line, and whether it is worse than before. */
function verdict(key: string, before: string, after: string): { worse: boolean; line: string } {
  const newlyThrows = throws(after) && !throws(before);
  const thrown = throws(after) ? ` ${after}` : '';
  const jarFile = join(REPO, key.replace(/\.puml$/, '.svg'));
  if (!existsSync(jarFile)) return { worse: newlyThrows, line: `NO-JAR ${key}${thrown}` };
  const jar = readFileSync(jarFile, 'utf8');
  const [was, is] = [distance(before, jar), distance(after, jar)];
  const worse = is > was || newlyThrows;
  return { worse, line: `${worse ? 'AWAY ' : ''}${was} -> ${is} ${key}${thrown}` };
}

function compare(baseDir: string, nowDir: string): void {
  const [base, now] = [load(baseDir), load(nowDir)];
  const keys = Object.keys(base);
  if (keys.length === 0) throw new Error(`${baseDir} holds no input`);
  const missing = keys.filter((key) => !(key in now));
  missing.forEach((key) => console.log(`MISSING ${key}`));
  Object.keys(now)
    .filter((key) => !(key in base))
    .forEach((key) => console.log(`NEW ${key}`));
  const verdicts = keys
    .filter((key) => key in now && base[key] !== now[key])
    .map((key) => verdict(key, base[key]!, now[key]!));
  verdicts.forEach(({ line }) => console.log(line));
  const further = verdicts.filter(({ worse }) => worse).length;
  console.log(`${verdicts.length} changed of ${keys.length}, ${further} further, ${missing.length} missing`);
  process.exitCode = further + missing.length > 0 ? 1 : 0;
}

/** Our drawing of each page of `<name>.puml`, by the name its jar SVG has. */
function drawnPages(dir: string, name: string, names: readonly string[]): [name: string, svg: string][] {
  const text = readFileSync(join(dir, `${name}${PUML}`), 'utf8');
  if (!names.includes(`${name}.page2`)) return [[name, drawn(text)]];
  return renderPagesSync(text, options).map((svg, page) => [page === 0 ? name : `${name}.page${page + 1}`, svg]);
}

/** One probe's report line, and whether it is open. */
function probe(jarFile: string, name: string, svg: string | undefined): { open: boolean; line: string } {
  if (svg === undefined) return { open: true, line: `MISSING ${name}` };
  if (!existsSync(jarFile)) return { open: true, line: `EXTRA ${name}` };
  const diffs = distance(svg, readFileSync(jarFile, 'utf8'));
  return { open: diffs > 0, line: `${diffs} ${name}${throws(svg) ? ` ${svg}` : ''}` };
}

function probes(dir: string): void {
  const names = readdirSync(dir)
    .filter((file) => file.endsWith(PUML))
    .map((file) => basename(file, PUML));
  if (names.length === 0) throw new Error(`${dir} holds no probe`);
  const ours = new Map(names.filter((name) => !LATER_PAGE.test(name)).flatMap((name) => drawnPages(dir, name, names)));
  const scored = [...new Set([...names, ...ours.keys()])].map((name) =>
    probe(join(dir, `${name}.svg`), name, ours.get(name)),
  );
  scored.forEach(({ line }) => console.log(line));
  const open = scored.filter((each) => each.open).length;
  console.log(`${open} of ${scored.length} above 0`);
  process.exitCode = open > 0 ? 1 : 0;
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'capture' && args.length === 1) capture(args[0]!, WHOLE);
else if (mode === 'capture' && args.length === 3 && args[1] === '--shard') capture(args[0]!, args[2]!);
else if (mode === 'compare' && args.length === 2) compare(args[0]!, args[1]!);
else if (mode === 'probes' && args.length === 1) probes(args[0]!);
else throw new Error(USAGE);
