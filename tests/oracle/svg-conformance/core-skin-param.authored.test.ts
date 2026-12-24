/**
 * Authored gate of the one core `SkinParam` (csp, issue #350): upstream has one `skin/SkinParam.java`, and every engine
 * reads it. Rows are exactly the `.puml` files under `tests/fixtures/core-skin-param/`, each with its jar `.svg` beside
 * it (`scripts/oracle-render.sh`):
 *
 * - `sprite-*`, `atom-*`: a line of only an unknown sprite is one blank line (`StripeSimple.java:122-127, 228-236`).
 * - `guillemet-*`: `skinparam guillemet` (`SkinParam.java:1090-1093`).
 * - `hyperlink-*`: `skinparam hyperlinkUnderline false`: null for a `FontParam` font (`SkinParam.java:1077-1081`), a
 *   thickness of 0 for a style's, which `*-underline` reads with underlined text (`FontConfiguration.java:212-222`).
 * - `sheet-cache-*`: one `Sheet` per `Display`, compared line by line (`Display.java:114-116`).
 * - `background-*`, `same-class-width-*`, `swimlanes-*`, `regex-*`: members that must not move.
 *
 * A ZERO row renders at 0 diffs. An OPEN row's count never rises, and its `reason` names the issue that holds it.
 *
 * Rendered as the survey renders (`scripts/svg-parity-survey.ts`): `renderSync`, `DeterministicMeasurer`, the sprite and
 * emoji stores, the jar-compatible style input.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { combineAssetStores, renderSync } from '../../../src/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';
import { compareSvg, type Diff } from './compare.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/core-skin-param');

/** Rows at 0 diffs. */
const ZERO: readonly string[] = [
  'atom-icon-table-mindmap',
  'atom-icon-tree-wbs',
  'atom-sprite-mindmap',
  'atom-sprite-table-mindmap',
  'background-activity-legacy-automatic',
  'background-activity-legacy-none',
  'background-activity-legacy-relative',
  'background-activity-legacy-unknown',
  'background-cheneer-relative',
  'background-cheneer-unknown',
  'background-timing-automatic',
  'background-timing-relative',
  'guillemet-activity-legacy',
  'guillemet-board',
  'guillemet-chart',
  'guillemet-cheneer',
  'guillemet-ebnf',
  'guillemet-gantt',
  'guillemet-mindmap',
  'guillemet-nwdiag',
  'guillemet-packetdiag',
  'guillemet-timing',
  'guillemet-wbs',
  'guillemet-wire',
  'hyperlink-ebnf',
  'hyperlink-ebnf-underline',
  'hyperlink-files',
  'hyperlink-timing-highlight',
  'hyperlink-timing-note',
  'hyperlink-timing-note-ctl',
  'hyperlink-timing-underline',
  'regex-named',
  'same-class-width-activity-legacy',
  'same-class-width-cheneer',
  'sheet-cache-mindmap',
  'sprite-activity-legacy',
  'sprite-activity-legacy-control',
  'sprite-board',
  'sprite-board-control',
  'sprite-board-only',
  'sprite-chart',
  'sprite-chart-control',
  'sprite-cheneer',
  'sprite-cheneer-control',
  'sprite-ebnf-note',
  'sprite-ebnf-note-control',
  'sprite-ebnf-title',
  'sprite-ebnf-title-control',
  'sprite-files-note',
  'sprite-files-note-control',
  'sprite-gantt',
  'sprite-gantt-control',
  'sprite-gantt-note',
  'sprite-gantt-note-control',
  'sprite-gantt-only',
  'sprite-mindmap',
  'sprite-mindmap-control',
  'sprite-nwdiag',
  'sprite-nwdiag-control',
  'sprite-packetdiag',
  'sprite-packetdiag-control',
  'sprite-regex',
  'sprite-regex-control',
  'sprite-timing',
  'sprite-timing-control',
  'sprite-timing-note',
  'sprite-timing-note-control',
  'sprite-wbs',
  'sprite-wbs-control',
  'sprite-wire',
  'sprite-wire-control',
  'swimlanes-activity-legacy',
];

// Not the skin param's (csp D9): `chromeSkinSimple` (`blocks-creole.ts`) hard-codes the pair a title's sheet reads.
const TITLE_GUILLEMET = "#413: a title does not read the diagram's skin param, so it ignores `skinparam guillemet`";

/** Row -> the diff count it may not exceed, and the issue that holds its residual. */
const OPEN: Readonly<Record<string, { readonly maxDiffs: number; readonly reason: string }>> = {
  'guillemet-regex': { maxDiffs: 4, reason: TITLE_GUILLEMET },
};

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

function rowsOnDisk(): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
    .sort();
}

function diffsOf(row: string): readonly Diff[] {
  const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
  const options = { measurer: new DeterministicMeasurer(), assetStore, filename: 'in.puml' };
  const ours = renderSync(readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'), withJarCompatibleStyleInput(options));
  return compareSvg(ours, jar, 'deterministic').diffs;
}

describe('core skin param authored fixtures: manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk());
    expect(new Set(listed).size).toBe(listed.length);
    for (const row of listed) expect(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8')).toContain('<svg');
  });

  it('every open row names its issue', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('core skin param authored fixtures: zero rows', () => {
  it.each(ZERO)('%s: 0 diffs', (row) => {
    expect(diffsOf(row)).toEqual([]);
  });
});

describe('core skin param authored fixtures: open rows never rise', () => {
  it.each(Object.entries(OPEN))('%s stays within its count', (row, { maxDiffs, reason }) => {
    expect(diffsOf(row).length, reason).toBeLessThanOrEqual(maxDiffs);
  });
});
