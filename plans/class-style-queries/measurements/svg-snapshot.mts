/**
 * csq D5: the SVG snapshot. `capture <dir>` renders every page of every input (`render-inputs.mts`) in six modes and
 * writes one file per input and mode; `compare <dir>` re-renders, prints one `DIFF` line per input and mode that differs
 * (the first differing element, or that the input no longer reaches the engine), then the totals per mode, and exits 1 on
 * any difference. A render that threw is captured as text, so a new throw is a difference; `throws` counts today's and
 * `throws-base` the captured ones. `route-errors` counts inputs whose routing threw. Exit 2: nothing was measured; exit
 * 3: a shard died.
 *
 * Modes: `survey` (no theme), `dark`, `monochrome`, `sketchy`, `partial` (a `Partial<Theme>`: base border and text,
 * `graph.classBackground`, `graph.classBorderColorByStereo`, `graph.classTagCascade`, `graph.classCascadeFontColor`
 * and the `class` element bucket), `partial-flat` (the same without `colors.elements`, which turns the whole caller tier to
 * the theme's values, and with font sizes and thicknesses: it exercises the comparison with the untouched default).
 *
 * Usage: npx tsx plans/class-style-queries/measurements/svg-snapshot.mts capture|compare <dir>
 * `CSQ_SHARDS=<n>` sets the process count (4); `CSQ_ENGINES=state` snapshots the state engine instead (T14).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadElk } from '../../../src/index.js';
import {
  currentShard,
  isThrow,
  printCounts,
  refuse,
  render,
  routed,
  runShards,
  shardOf,
  type Elk,
  type Input,
  type ThemeOption,
} from './render-inputs.mjs';

const CONTEXT = 240;

const PARTIAL_COLORS = {
    border: '#123456',
    text: '#654321',
    graph: {
      classBackground: '#FEDCBA',
      classBorderColorByStereo: { a: '#FF00AA', even: '#FF00AB' },
      // csq T1: no base input carries `<<t>>` on a class; `<<even>>` is on 16.
      classTagCascade: {
        t: { background: '#00AA55', fontColor: '#AA5500' },
        even: { background: '#00AA56', fontColor: '#AA5501' },
      },
      classCascadeFontColor: '#5500AA',
    },
};
const PARTIAL_THEME = {
  colors: { ...PARTIAL_COLORS, elements: { class: { background: '#ABCDEF' } } },
} as unknown as ThemeOption;
const PARTIAL_FLAT_THEME = {
  fontSize: 17,
  colors: {
    ...PARTIAL_COLORS,
    graph: {
      ...PARTIAL_COLORS.graph,
      classFontSize: 19,
      classAttributeFontSize: 11,
      classStereotypeFontSize: 9,
      classBorderThickness: 3,
      packageBorderThickness: 4,
      arrowThickness: 2,
      arrowFontSize: 16,
    },
  },
} as unknown as ThemeOption;

const MODES: ReadonlyArray<{ name: string; theme?: ThemeOption }> = [
  { name: 'survey' },
  { name: 'dark', theme: 'dark' },
  { name: 'monochrome', theme: 'monochrome' },
  { name: 'sketchy', theme: 'sketchy' },
  { name: 'partial', theme: PARTIAL_THEME },
  { name: 'partial-flat', theme: PARTIAL_FLAT_THEME },
];

/** The element around the first differing byte, both sides. */
function firstDiff(base: string, now: string): string {
  let i = 0;
  while (i < base.length && i < now.length && base[i] === now[i]) i++;
  const start = Math.max(0, base.lastIndexOf('<', i));
  const cut = (s: string): string => {
    const end = s.indexOf('>', i);
    return s.slice(start, Math.min(end < 0 ? s.length : end + 1, start + CONTEXT)).replace(/\s+/g, ' ');
  };
  return `${cut(base)} ${cut(now)}`;
}

type Add = (name: string) => void;

const fileOf = (dir: string, mode: string, input: Input): string => join(dir, mode, input.kind, `${input.slug}.svg`);

function captureInput(dir: string, input: Input, elk: Elk, add: Add): void {
  for (const mode of MODES) {
    const file = fileOf(dir, mode.name, input);
    const svg = render(input, mode.theme, elk);
    if (isThrow(svg)) add(`throws ${mode.name}`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, svg);
  }
}

/** `input` against its captures. `lost` says why it no longer reaches the engine, when it does not. */
function compareInput(dir: string, input: Input, lost: string | undefined, elk: Elk, add: Add): void {
  for (const mode of MODES) {
    const file = fileOf(dir, mode.name, input);
    const base = existsSync(file) ? readFileSync(file, 'utf8') : '<missing>';
    const svg = lost === undefined ? render(input, mode.theme, elk) : lost;
    if (isThrow(svg)) add(`throws ${mode.name}`);
    if (isThrow(base)) add(`throws-base ${mode.name}`);
    if (base === svg) continue;
    add(`diffs ${mode.name}`);
    const what = lost === undefined ? firstDiff(base, svg) : lost;
    console.log(`DIFF ${mode.name} ${input.kind}/${input.slug} ${what}`);
  }
}

async function runShard(command: string, dir: string, index: number, count: number): Promise<void> {
  const elk = await loadElk();
  const counts = new Map<string, number>(MODES.map((mode) => [`diffs ${mode.name}`, 0]));
  const add: Add = (name) => void counts.set(name, (counts.get(name) ?? 0) + 1);
  for (const input of shardOf(index, count)) {
    let why = '';
    const parsed = routed(input.path, (error) => {
      why = ` (${String(error).slice(0, CONTEXT)})`;
      add('route-errors');
    });
    const captured = command === 'compare' && MODES.some((mode) => existsSync(fileOf(dir, mode.name, input)));
    if (parsed === undefined && !captured) continue;
    add(`inputs ${input.kind}`);
    if (command === 'capture') captureInput(dir, input, elk, add);
    else compareInput(dir, input, parsed === undefined ? `was routed, now is not${why}` : undefined, elk, add);
  }
  printCounts(counts);
}

const [command, dir] = process.argv.slice(2);
if ((command !== 'capture' && command !== 'compare') || dir === undefined) {
  refuse('usage: svg-snapshot.mts capture|compare <dir>');
}
const shard = currentShard();
if (shard !== undefined) {
  await runShard(command, dir, shard.index, shard.count);
} else {
  const totals = await runShards(fileURLToPath(import.meta.url), [command, dir]);
  for (const [name, n] of [...totals].sort()) console.log(`${name} ${n}`);
  if (![...totals.keys()].some((name) => name.startsWith('inputs '))) refuse('no input reached the engine');
  if (command === 'compare' && !existsSync(join(dir, 'survey'))) refuse(`no capture in ${dir}`);
  const diffs = [...totals].filter(([name]) => name.startsWith('diffs ')).reduce((sum, [, n]) => sum + n, 0);
  if (command === 'compare') console.log(`total ${diffs}`);
  process.exit(diffs === 0 ? 0 : 1);
}
