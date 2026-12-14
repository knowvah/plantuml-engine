/**
 * Every style include of the `archimate` stdlib bundle through the ASYNC path, against the jar (#228).
 *
 * `renderSync` with an eager store never runs the prefetch walk, so the conformance survey cannot see
 * the walk failing on the relative include in a dead `!if ($ARCH_LOCAL == %true())` branch.
 *
 * @see ../../src/core/include-resolver.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { playgroundRegistry } from '../../docs-site/.vitepress/theme/playground-render.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { RenderOptions } from '../../src/core/render-options.js';
import { prepareIncludeStore, render, renderAll, renderPages, renderSync } from '../../src/index.js';
import { jarFixtureNames } from '../helpers/jar-fixture-dir.js';
import { buildSpriteAssetsStore } from '../helpers/sprite-assets-store.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';

const FIXTURES = join(import.meta.dirname, '..', 'fixtures', 'archimate-includes');
const SITE_BASE = '/';
/** The jar refuses this one, so it is an error pair and not a comparison. */
const LIVE_RELATIVE_INCLUDE = 'arch-local';
const SHARED_STYLE = 'shared_style.puml';

/** Fixtures that name an archimate theme. A theme body resolves in the folder of the diagram
 *  (`EaterTheme#getNewImportedFiles`), so its dead relative include is requested, and may miss. */
const THEMED = [
  'theme-alternate',
  'theme-handwriting',
  'theme-lowsaturation',
  'theme-only',
  'theme-saturated',
  'theme-standard',
];
const UNTHEMED = ['bundle-example', 'root', 'sequence-file', 'sequence-support', 'shared-style'];

const assetStore = buildSpriteAssetsStore();

const sourceOf = (name: string): string => readFileSync(join(FIXTURES, `${name}.puml`), 'utf8');
const oracleOf = (name: string): string => readFileSync(join(FIXTURES, 'oracle', `${name}.svg`), 'utf8');

function options(): RenderOptions {
  return { stdlibRegistry: playgroundRegistry(SITE_BASE), assetStore, measurer: new DeterministicMeasurer() };
}

describe('archimate style includes through render()', () => {
  const fetchStub = vi.fn(async (url: string) => Promise.reject(new TypeError(`no network in this test: ${url}`)));

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchStub.mockClear();
  });

  it('covers every fixture of the directory', () => {
    expect([...THEMED, ...UNTHEMED, LIVE_RELATIVE_INCLUDE].sort()).toEqual(jarFixtureNames(FIXTURES).sort());
  });

  it.each(UNTHEMED)('%s matches the jar without touching the network', async (name) => {
    const svg = await render(sourceOf(name), options());

    expect(compareSvg(svg, oracleOf(name), 'deterministic').diffs).toEqual([]);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it.each(THEMED)('%s matches the jar when the folder of the diagram has no shared_style', async (name) => {
    const svg = await render(sourceOf(name), options());

    expect(compareSvg(svg, oracleOf(name), 'deterministic').diffs).toEqual([]);
    expect(fetchStub.mock.calls.map(([url]) => url)).toEqual([SHARED_STYLE]);
  });

  it('draws the same through prepareIncludeStore then renderSync, as the playground does', async () => {
    const source = sourceOf('root');
    const includeStore = await prepareIncludeStore(source, options());

    const twoStep = renderSync(source, { includeStore, assetStore, measurer: new DeterministicMeasurer() });

    expect(twoStep).toBe(await render(source, options()));
  });

  it('draws the same through renderPages and renderAll', async () => {
    const source = sourceOf('root');
    const svg = await render(source, options());

    expect(await renderPages(source, options())).toEqual([svg]);
    expect(await renderAll(source, options())).toEqual([svg]);
  });

  it('draws a live relative include of a theme from the folder of the diagram, as the jar does', async () => {
    const local = join(FIXTURES, 'theme-local');
    const fetcher = vi.fn(async (name: string) => Promise.resolve(readFileSync(join(local, name), 'utf8')));

    const svg = await render(readFileSync(join(local, 'diagram.puml'), 'utf8'), { ...options(), fetcher });

    expect(compareSvg(svg, readFileSync(join(local, 'oracle', 'diagram.svg'), 'utf8'), 'deterministic').diffs).toEqual(
      [],
    );
    expect(fetcher.mock.calls).toEqual([[SHARED_STYLE]]);
  });

  it('ends on an error page, as the jar does, when the relative include is live', async () => {
    const svg = await render(sourceOf(LIVE_RELATIVE_INCLUDE), options());

    expect(svg).toContain(`Cannot resolve !include 'themes/${SHARED_STYLE}'`);
    expect(oracleOf(LIVE_RELATIVE_INCLUDE)).toContain('Fatal parsing error');
  });
});
