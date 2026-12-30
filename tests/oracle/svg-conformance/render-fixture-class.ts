/**
 * The render helper of the class conformance tests: production's `renderSync` with the measurer injected. A class page
 * is drawn by core's export of the maker's text block (`class/class-text-block.ts`), so there is no class pipeline to
 * assemble by hand.
 */
import type { StringMeasurer } from '../../../src/core/measurer.js';
import type { AssetStore } from '../../../src/core/asset-store.js';
import type { IncludeStore } from '../../../src/core/tim/IncludeStore.js';
import { loadElk, renderSync, type ElkBackend } from '../../../src/index.js';

/**
 * cdd5-T1 (D3): `renderClassFixture`'s options bag, restricted to the two
 * fields a census caller may pass -- the same types `RenderOptions.assetStore`
 * /`RenderOptions.includeStore` take (`src/core/render-options.ts`).
 */
export interface ClassFixtureRenderOptions {
  assetStore?: AssetStore | undefined;
  includeStore?: IncludeStore | undefined;
}

/**
 * Census = survey minus the measurer (D3): the first page of `markup` through `renderSync` itself, so the census and
 * the survey (`scripts/svg-parity-survey.ts`) differ in nothing but which measurer is injected.
 */
export function renderClassFixture(markup: string, measurer: StringMeasurer, opts?: ClassFixtureRenderOptions): string {
  const { assetStore, includeStore } = opts ?? {};
  return renderSync(markup, {
    measurer,
    ...(preparedElk === undefined ? {} : { elk: preparedElk }),
    ...(assetStore === undefined ? {} : { assetStore }),
    ...(includeStore === undefined ? {} : { includeStore }),
  });
}

let elkLoad: Promise<ElkBackend> | undefined;
let preparedElk: ElkBackend | undefined;

/**
 * cdd8-T2e (D2d): loads the ELK backend ONCE per module instance (one per vitest worker)
 * and remembers the backend, so `renderClassFixture` can pass `{ elk }` to
 * `renderSync` -- which refuses `!pragma layout elk` without
 * `options.elk` (`src/core/elk/layout-services.ts`). `renderClassFixture` stays
 * synchronous; ratchet tests `await prepareElkOnce()` in `beforeAll`. Before
 * the call, renders behave exactly as they did (no `elk` option).
 */
export function prepareElkOnce(): Promise<ElkBackend> {
  elkLoad ??= loadElk().then((backend) => (preparedElk = backend));
  return elkLoad;
}
