/** Building, rendering and theming the small sources the `csq-*` tests write inline or read off `class-style/`. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { ThemeOverride } from '../../src/core/theme.js';
import { renderSync, type RenderOptions } from '../../src/index.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../fixtures/class-style');

/** `lines` as one `@startuml` document. */
export const uml = (...lines: readonly string[]): string => ['@startuml', ...lines, '@enduml'].join('\n');

/** `lines` as one `<style>` block. */
export const style = (...lines: readonly string[]): string[] => ['<style>', ...lines, '</style>'];

/** `source` rendered with the measurer whose widths the jar's deterministic text has. */
export const render = (source: string, options: RenderOptions = {}): string =>
  renderSync(source, { ...options, measurer: new DeterministicMeasurer() });

/** The authored fixture `slug`, rendered as {@link render} does. */
export const renderFixture = (slug: string, options: RenderOptions = {}): string =>
  render(readFileSync(join(FIXTURES, `${slug}.puml`), 'utf8'), options);

/** The jar's own SVG of the authored fixture `slug`. */
export const jarSvg = (slug: string): string => readFileSync(join(FIXTURES, `${slug}.svg`), 'utf8');

/**
 * A caller theme that sets some nested fields. `RenderOptions.theme` types only the top level as partial, while
 * `build-theme.ts` merges it with `deepMergeTheme`, which takes a {@link ThemeOverride}: this is that one cast.
 */
export const partialTheme = (theme: ThemeOverride): RenderOptions => ({
  theme: theme as RenderOptions['theme'] & object,
});
