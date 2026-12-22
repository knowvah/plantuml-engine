/**
 * Authored `caller-theme` gate (ctc T1, issue #312): `RenderOptions.theme` draws what the jar draws when the same theme
 * reaches it as config lines (`ReadFilterAddConfig.java:71-81`), that is with `--theme <name>` or `-config <file>`.
 *
 * `tests/fixtures/caller-theme/`:
 * - `<doc>.puml`: one document per engine, then `d4_probe` and `doc_*` (the document's own styling against the
 *   caller's), and the documents that config lines change by themselves (`yaml_header`, `empty_block`, `nwdiag`,
 *   `nested`);
 * - `themes.json`: each theme's `RenderOptions.theme`, and the jar's `--theme` name or its config lines, side by side;
 * - `rows.json`: which themes each document is drawn under; `<doc>.<theme>.svg` is the jar's render
 *   (`plans/caller-theme-config/measurements/render-oracles.mjs`).
 *
 * - A ZERO row has 0 `compareSvg` diffs.
 * - An OPEN row's diff count never rises, and its `reason` says what holds it. `written` is the count of the same
 *   document with the config lines written after its `@start` line: that part of the difference is not the caller
 *   theme's.
 *
 * Rendered as `scripts/svg-parity-survey.ts` renders a row, plus `theme`.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { configLinesOf } from '../../../src/core/theme-config.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { ElkBackend, RenderOptions } from '../../../src/index.js';
import { combineAssetStores, renderSync } from '../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';
import { compareSvg } from './compare.js';
import { prepareElkOnce } from './render-fixture-class.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/caller-theme');

interface FixtureTheme {
  readonly theme: NonNullable<RenderOptions['theme']>;
  /** `--theme <name>`, which the jar turns into `!theme <name>` (`CliOptions.java:117-118`). */
  readonly jarTheme?: string;
  /** The lines of the `-config` file. */
  readonly config?: readonly string[];
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(FIXTURES, name), 'utf8')) as T;
}
const THEMES = readJson<Readonly<Record<string, FixtureTheme>>>('themes.json');
const ROWS = Object.entries(readJson<Readonly<Record<string, readonly string[]>>>('rows.json')).flatMap(
  ([doc, names]) => names.map((name) => `${doc}.${name}`),
);

/** Rows with 0 diffs. */
const ZERO: readonly string[] = [
  'class.dark',
  'class.monochrome',
  'object.dark',
  'object.monochrome',
  'description.dark',
  'description.monochrome',
  'state.dark',
  'state.monochrome',
  'activity.dark',
  'activity.monochrome',
  'activity.partial',
  'sequence.sketchy',
  'sequence.dark',
  'sequence.monochrome',
  'sequence.partial',
  'mindmap.monochrome',
  'mindmap.partial',
  'gantt.dark',
  'gantt.monochrome',
  'gantt.partial',
  'timing.sketchy',
  'timing.dark',
  'timing.monochrome',
  'timing.partial',
  'd4_probe.dark',
  'd4_probe.partial',
  'doc_theme.dark',
  'doc_theme.partial',
  'doc_skinparam.dark',
  'doc_skinparam.partial',
  'doc_style.dark',
  'doc_style.partial',
  'empty_block.dark',
  'nwdiag.cerulean',
  'nested.dark',
];

interface OpenRow {
  readonly maxDiffs: number;
  /** The diffs of the config lines written into the source. */
  readonly written: number;
  readonly reason: string;
}

const OPEN: Readonly<Record<string, OpenRow>> = {
  'class.sketchy': { maxDiffs: 24, written: 24, reason: '#402 (handwritten) and #256 (a note is sized at 13)' },
  'class.partial': { maxDiffs: 60, written: 61, reason: '#256 (a note is sized at 13)' },
  'object.sketchy': { maxDiffs: 23, written: 23, reason: '#402 (handwritten) and #256 (a note is sized at 13)' },
  'object.partial': { maxDiffs: 56, written: 57, reason: '#256 (a note is sized at 13)' },
  'description.sketchy': { maxDiffs: 133, written: 133, reason: '#256 (a note is sized at 13)' },
  'description.partial': { maxDiffs: 34, written: 34, reason: '#256 (a note is sized at 13)' },
  'state.sketchy': { maxDiffs: 30, written: 30, reason: '#402 (handwritten) and #256 (a note is sized at 13)' },
  'state.partial': { maxDiffs: 33, written: 33, reason: '#256 (a note is sized at 13)' },
  'activity.sketchy': { maxDiffs: 33, written: 33, reason: '#402 (handwritten)' },
  'mindmap.sketchy': { maxDiffs: 7, written: 7, reason: '#402 (handwritten)' },
  'mindmap.dark': { maxDiffs: 17, written: 17, reason: '#403 (mode dark)' },
  'json.sketchy': { maxDiffs: 507, written: 507, reason: 'Smetana geometry (DIVERGENCES.md)' },
  'json.dark': { maxDiffs: 51, written: 51, reason: 'Smetana geometry (DIVERGENCES.md)' },
  'json.monochrome': { maxDiffs: 51, written: 51, reason: 'Smetana geometry (DIVERGENCES.md)' },
  'json.partial': { maxDiffs: 51, written: 51, reason: 'Smetana geometry (DIVERGENCES.md)' },
  'gantt.sketchy': { maxDiffs: 29, written: 29, reason: '#402 (handwritten)' },
  'yaml_header.dark': {
    maxDiffs: 49,
    written: 49,
    reason: 'both draw an error page, each its own (docs/svg-conformance.md)',
  },
  'nested.partial': { maxDiffs: 55, written: 55, reason: '#256 (a note is sized at 13)' },
};

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

function onDisk(extension: '.puml' | '.svg'): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith(extension))
    .map((f) => f.slice(0, -extension.length))
    .sort();
}

/** `row` drawn under the `theme` option, or with the theme's lines written in the source. */
function drawn(row: string, how: 'option' | 'written'): string {
  const [doc, name] = row.split('.') as [string, string];
  const { theme, jarTheme, config } = THEMES[name]!;
  const source = readFileSync(join(FIXTURES, `${doc}.puml`), 'utf8');
  const lines = config ?? [`!theme ${jarTheme!}`];
  return renderSync(
    how === 'option' ? source : source.replace(/^@start.*$/m, (start) => [start, ...lines].join('\n')),
    withJarCompatibleStyleInput({
      measurer: new DeterministicMeasurer(),
      assetStore,
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
      elk,
      ...(how === 'option' ? { theme } : {}),
    }),
  );
}

function diffsOf(row: string, ours: string): readonly unknown[] {
  return compareSvg(ours, readFileSync(join(FIXTURES, `${row}.svg`), 'utf8'), 'svg').diffs;
}

/**
 * Written lines move the source's line numbers, which config lines do not (`ReadFilterAddConfig.java:75-76`).
 * An error page prints its line number too.
 */
const withoutLineNumbers = (svg: string): string =>
  svg
    .replace(/ (?:codeLine|data-source-line)="\d+"/gu, '')
    .replace(/<rect[^>]*\/><text[^>]*>\[From [^<]*<\/text>/gu, '');

describe('caller-theme authored fixtures — manifest shape', () => {
  it('rows are exactly the ones of rows.json, each listed once, with one document and one jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual([...ROWS].sort());
    expect(new Set(listed).size).toBe(listed.length);
    expect(onDisk('.svg')).toEqual(listed);
    expect(onDisk('.puml')).toEqual([...new Set(ROWS.map((row) => row.split('.')[0]!))].sort());
  });

  it('every theme has one jar form', () => {
    for (const [name, { jarTheme, config }] of Object.entries(THEMES))
      expect([jarTheme, config].filter((form) => form !== undefined).length, name).toBe(1);
  });
});

describe('caller-theme authored fixtures — the jar was given the lines we write', () => {
  it.each(Object.entries(THEMES))('%s', (_name, { theme, jarTheme, config }) => {
    expect(configLinesOf(theme)).toEqual(config ?? [`!theme ${jarTheme!}`]);
  });
});

describe('caller-theme authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs`, () => {
      const diffs = diffsOf(row, drawn(row, 'option'));
      expect(diffs.length, `${row}: ${JSON.stringify(diffs[0] ?? null)}`).toBe(0);
    });
  }
});

describe('caller-theme authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, written, reason }] of Object.entries(OPEN)) {
    it(`${row}: diffs <= ${String(maxDiffs)}, ${String(written)} with the lines written (${reason})`, () => {
      const option = drawn(row, 'option');
      const diffs = diffsOf(row, option);
      expect(diffs.length, `${row}: now 0 diffs — move it to ZERO`).toBeGreaterThan(0);
      expect(diffs.length, `${row}: ${JSON.stringify(diffs[0] ?? null)}`).toBeLessThanOrEqual(maxDiffs);
      const lines = drawn(row, 'written');
      expect(diffsOf(row, lines).length, `${row}: written lines`).toBe(written);
      expect(withoutLineNumbers(option), `${row}: the option and the written lines`).toBe(withoutLineNumbers(lines));
    });
  }
});
