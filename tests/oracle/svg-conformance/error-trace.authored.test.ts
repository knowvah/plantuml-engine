/**
 * Authored error-trace gate (etu, issues #287 and #371): the error page lists the jar's trace.
 *
 * Upstream's page lists `it.getTrace()`: the lines of `UmlSource.source` its factory iterated, which the preprocessor
 * has already stripped and expanded, up to the last line the failing command read
 * (`command/PSystemCommandFactory.java:204-247`, `version/IteratorCounter2Impl.java:78-83,100-102`,
 * `error/PSystemError.java#getTextFullBody`). `[From … (line N) ]` is that last line's own place, then each parent's
 * (`#getTextFromStack`), and the assumed type is the factory's whose `trace.size() * 10 + score` is greatest (`#score`).
 *
 * Rows are the `.puml` files under `tests/fixtures/error-trace/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`); the `.iuml` files are what they include. A row passes when, rendered by `renderSync` and
 * by `render`, our error page has the jar's `(line N)` numbers, listing, message and Welcome block, the two svgs are
 * one, and every `compareSvg` diff sits on the footer (`error-page-footer.ts`).
 */
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { IncludeStore } from '../../../src/core/tim/IncludeStore.js';
import { combineAssetStores, render, renderAll, renderSync, type RenderOptions } from '../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { errorPageText } from '../../helpers/error-page-text.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';
import { nonFooterDiffs } from './error-page-footer.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/error-trace');

/** Rows whose first block is the error page. */
const ERROR_PAGE: readonly string[] = [
  // Stripped lines: comments, a joined line, and what a noise-dropping factory never saw (`removeInitialNoise`).
  'comment-sequence',
  'comment-welcome',
  'comment-welcome5',
  'empty-comment-mindmap',
  'mergelines',
  'noise-free',
  // Expanded lines: the failing one shares its document position with others, so only its index can name it.
  'breakline-mid',
  'class-proc-twice',
  'definelong-mid',
  'foreach-mid',
  'proc-twice',
  // Included lines: each parent adds its own `(line N)`; a listing over 40 lines is abridged.
  'classy',
  'inc-mid',
  'includesub',
  'long-inc',
  'nested-inc',
  'startsub',
  'state-inc',
  'theme-text',
  // Hoisted commands: the trace ends on the faulty line of the sheet (`traceUpTo`), or on the command.
  'skin-inc',
  'style-inc',
  'style-loop',
  'style-single',
  // A multi-line command runs, and fails, at its last line.
  'json-component',
  'multi-mindmap',
  'multi-wbs',
  'note-activity-legacy',
  'note-class',
  'note-component',
  'note-gantt',
  'note-proc',
  'note-sequence',
  'note-state',
  'note-timing',
  // No command takes the line: its trace ends there, whatever was joined to it.
  'activity-joined',
  'brace-syntax',
  'flow-line',
  'note-unclosed',
  // `finalizeDiagram` reports at the line after the start line (`PSystemCommandFactory.java:187-191`).
  'final-chart',
  'final-gantt',
  'final-salt',
  // The message and its score: `SingleLineCommand2.java:176-180`, `ActivityDiagram3.java:88-93`.
  'activity-lane',
  'bad-color-return',
  // The preprocessor itself failed: the trace holds a stdlib sprite as the one line the jar's stdlib has.
  'failure-assert',
];

/** Its first block draws; its second is the error page. */
const SECOND_BLOCK = 'second-block';
/** The jar's file for the second page. */
const SECOND_PAGE = `${SECOND_BLOCK}_001`;

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

/** The fixture store, serving the `.iuml` files beside the rows first. */
function rowIncludeStore(): IncludeStore {
  const base = fixtureIncludeStore();
  const isLocal = (path: string): boolean => /^[\w-]+\.iuml$/.test(path) && existsSync(join(FIXTURES, path));
  return {
    ...base,
    has: (path) => isLocal(path) || base.has(path),
    get: (path) => (isLocal(path) ? readFileSync(join(FIXTURES, path), 'utf8') : base.get(path)),
  };
}

const read = (file: string): string => readFileSync(join(FIXTURES, file), 'utf8');

function options(): RenderOptions {
  const includeStore = rowIncludeStore();
  return withJarCompatibleStyleInput({
    measurer: new DeterministicMeasurer(),
    assetStore,
    includeStore,
    filename: 'in.puml',
  });
}

describe('error-trace authored fixtures', () => {
  it('rows are exactly the .puml files on disk, each listed once', () => {
    const onDisk = readdirSync(FIXTURES).filter((f) => f.endsWith('.puml'));
    expect([...ERROR_PAGE, SECOND_BLOCK].map((row) => `${row}.puml`).sort()).toEqual(onDisk.sort());
  });

  it.each(ERROR_PAGE)("%s: renderSync and render draw the jar's page", async (row) => {
    const source = read(`${row}.puml`);
    const jar = read(`${row}.svg`);
    const ours = renderSync(source, options());
    expect(errorPageText(ours)).toEqual(errorPageText(jar));
    expect(nonFooterDiffs(ours, jar)).toEqual([]);
    expect(await render(source, options())).toBe(ours);
  });

  it(`${SECOND_BLOCK}: renderAll draws the jar's page for the second block`, async () => {
    const jar = read(`${SECOND_PAGE}.svg`);
    const pages = await renderAll(read(`${SECOND_BLOCK}.puml`), options());
    expect(pages).toHaveLength(2);
    expect(errorPageText(pages[1]!)).toEqual(errorPageText(jar));
    expect(nonFooterDiffs(pages[1]!, jar)).toEqual([]);
  });
});
