/**
 * `%load_json('<bundle/x.json>')` through the vendored stdlib's JSON channel, under `renderSync` (#249, sjc T2).
 *
 * `upstream/<area>__<name>`: upstream's own vega fixtures (`src/test/resources/vega/<area>/`, front matter
 * stripped) whose includes are driven from a bundle's `all.json` -- `office`, `gcp`, `material7.4.47`'s
 * listsprite pages. `edge/`: authored rows for each branch of
 * `Stdlib.getJsonResource` (Stdlib.java:117-138). The jar crashes on a key missing from a present channel
 * (`new String(null, UTF_8)`, Stdlib.java:131) and draws nothing; ours draws its error page, conformant by the
 * 2026-10-10 rule (`docs/svg-conformance.md` "Error pages"). Oracles: `scripts/oracle-render.sh`.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { render, renderSync } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { buildEmojiAssetsStore } from '../../../../scripts/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../../../scripts/sprite-assets-store.js';
import { LARGE_GOLDEN_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { errorPagesOf, errorPagesOfAsync, missingKeyError } from '../../../helpers/error-pages.js';
import { fixtureIncludeStore } from '../../../helpers/fixture-include-store.js';
import { stdlibAssetsRegistry } from '../../../helpers/stdlib-assets-registry.js';
import { compareSvg } from '../../../oracle/svg-conformance/compare.js';

// The two material listsprite rows are 112083 px tall, 6.6 MB of SVG each.
vi.setConfig({ testTimeout: LARGE_GOLDEN_BUDGET_MS });

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../../fixtures/stdlib-json');
/**
 * The edge rows where the jar dies with the NullPointerException of Stdlib.java:131 and writes no SVG, with the
 * key and the bundle (as written) that the error names.
 */
const CRASH: Readonly<Record<string, readonly [file: string, bundle: string]>> = {
  alias_missing_key: ['ALL.json', 'awslib'],
  missing_file: ['nope.json', 'office'],
  no_ext: ['all', 'office'],
  upper_file: ['ALL.json', 'office'],
};
const CRASH_ROWS = Object.keys(CRASH);

const assetStore = { ...buildSpriteAssetsStore(), ...buildEmojiAssetsStore() };
const includeStore = fixtureIncludeStore();

function names(group: string): string[] {
  return readdirSync(join(FIXTURES, group))
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length));
}

const pathOf = (group: string, name: string, ext: string): string => join(FIXTURES, group, `${name}.${ext}`);
const read = (group: string, name: string, ext: string): string => readFileSync(pathOf(group, name, ext), 'utf-8');
const ours = (group: string, name: string): string =>
  renderSync(read(group, name, 'puml'), { measurer: new DeterministicMeasurer(), assetStore, includeStore });

describe('stdlib json channel: upstream rows', () => {
  it('holds the 22 rows', () => {
    expect(names('upstream')).toHaveLength(22);
  });

  it.each(names('upstream'))('%s draws what the jar draws', (name) => {
    expect(compareSvg(ours('upstream', name), read('upstream', name, 'svg'), 'deterministic').diffs).toEqual([]);
  });
});

// sjc T3: the same rows through `render()`'s prefetch, with the eager store; with a registry alone, blocked (#374).
describe('stdlib json channel: upstream rows under render()', () => {
  it.each(names('upstream'))('%s, eager includeStore', async (name) => {
    const svg = await render(read('upstream', name, 'puml'), {
      measurer: new DeterministicMeasurer(),
      assetStore,
      includeStore,
    });
    expect(compareSvg(svg, read('upstream', name, 'svg'), 'deterministic').diffs).toEqual([]);
  });

  // #374 (needs ruling): with a registry alone, the computed `!include <office/$group/$item>` that `all.puml`
  // issues from the json is left to the interpreter, which has no registry content for it (StdlibNotBundledError).
  for (const name of names('upstream')) it.todo(`${name}, stdlibRegistry and no includeStore (#374)`);
});

describe('stdlib json channel: edge rows', () => {
  const drawing = names('edge').filter((n) => !CRASH_ROWS.includes(n));

  it('holds 12 drawing rows with an oracle and 4 crash rows without one', () => {
    expect(drawing).toHaveLength(12);
    expect(drawing.every((n) => existsSync(pathOf('edge', n, 'svg')))).toBe(true);
    expect(CRASH_ROWS.filter((n) => existsSync(pathOf('edge', n, 'puml')))).toEqual(CRASH_ROWS);
    expect(CRASH_ROWS.some((n) => existsSync(pathOf('edge', n, 'svg')))).toBe(false);
  });

  it.each(drawing)('%s draws what the jar draws', (name) => {
    expect(compareSvg(ours('edge', name), read('edge', name, 'svg'), 'deterministic').diffs).toEqual([]);
  });

  it.each(CRASH_ROWS)('%s draws our error page where the jar crashes', (name) => {
    const pages = errorPagesOf(() => ours('edge', name));
    expect(pages).toHaveLength(1);
    expect(pages[0]?.getFirstError().getError()).toBe(missingKeyError(...CRASH[name]!));
    expect(pages[0]?.getFirstError().getPosition()).toBe(1);
  });
});

// sjc T3: the same edge rows through `render()`'s prefetch with a registry alone (`BackedIncludeStore`).
describe('stdlib json channel: edge rows under render() with a stdlibRegistry', () => {
  const drawing = names('edge').filter((n) => !CRASH_ROWS.includes(n));
  const viaRegistry = (name: string): Promise<string> =>
    render(read('edge', name, 'puml'), {
      measurer: new DeterministicMeasurer(),
      assetStore,
      stdlibRegistry: stdlibAssetsRegistry(),
    });

  it.each(drawing)('%s draws what the jar draws', async (name) => {
    expect(compareSvg(await viaRegistry(name), read('edge', name, 'svg'), 'deterministic').diffs).toEqual([]);
  });

  it.each(CRASH_ROWS)('%s draws our error page where the jar crashes', async (name) => {
    const pages = await errorPagesOfAsync(() => viaRegistry(name));
    expect(pages).toHaveLength(1);
    expect(pages[0]?.getFirstError().getError()).toBe(missingKeyError(...CRASH[name]!));
    expect(pages[0]?.getFirstError().getPosition()).toBe(1);
  });
});
