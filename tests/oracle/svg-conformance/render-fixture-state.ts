/**
 * Shared render helper for svg-state conformance tests (G4/S0).
 *
 * A thin wrapper around the production `renderSync`: the state engine is the core svek driver and core's export of
 * its text block, reached through dispatch (`registered-plugins.ts`), so a harness of its own would measure a path
 * no shipped code takes. Callers inject the measurer and, for `<bundle/...>` or sprite fixtures, the stores.
 */
import type { ParseOptions } from '../../../src/core/dispatcher.js';
import type { StringMeasurer } from '../../../src/core/measurer.js';
import type { PreprocessOptions } from '../../../src/core/preprocessor.js';
import { renderSync } from '../../../src/index.js';
import { themedIncludeStore } from '../../helpers/theme-packages-store.js';

/** `PreprocessOptions` (the include store) and `ParseOptions` (`assetStore`, D6 cdd6-T1c). */
type FixtureStateOptions = PreprocessOptions & ParseOptions;

/**
 * Renders a `.puml` fixture through `renderSync` with `measurer` injected. With no store given it resolves includes
 * from a themes-only store (#180), so a fixture using a theme that left core still renders.
 */
export function renderFixtureState(markup: string, measurer: StringMeasurer, options?: FixtureStateOptions): string {
  return renderSync(markup, {
    ...options,
    measurer,
    includeStore: options?.includeStore ?? themedIncludeStore(),
  });
}
