/**
 * Eleven `Theme` members had no table line and no reader under `src`, and upstream has no such datum: no theme has one,
 * and an untyped caller who still sets one is told once and draws what the default theme draws.
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme, darkTheme, monochromeTheme, sketchyTheme } from '../../../src/core/theme.js';
import { BUILTIN_THEMES } from '../../../src/core/themes-builtin.js';
import { renderSync, type RenderOptions } from '../../../src/index.js';
import { REMOVED_UNREAD_THEME_FIELDS } from '../../helpers/removed-theme-fields.js';

type RemovedPath = (typeof REMOVED_UNREAD_THEME_FIELDS)[number];

/** A value of the type each field had. */
const VALUES: Partial<Record<RemovedPath, unknown>> = {
  'colors.graph.classTagCascadeGenerations': [{ tag: { background: '#123456' } }],
  'colors.graph.classBackgroundExplicit': true,
  'colors.graph.classFontColorRelative': 'automatic',
};
const COLOUR = '#123456';

const SOURCE = ['@startuml', 'class A<T> {', ' +a : int', '}', 'A --> B : go', 'note left of A : n', '@enduml'].join(
  '\n',
);
const JSON_SOURCE = ['@startjson', '{ "a": 1, "b": "x", "c": true, "d": null }', '@endjson'].join('\n');

function sourceOf(path: RemovedPath): string {
  return path.startsWith('colors.graph.json.') ? JSON_SOURCE : SOURCE;
}

/** `{ colors: { graph: { edgeLabel: value } } }` for `colors.graph.edgeLabel`. */
function themeSetting(path: RemovedPath): object {
  const value = VALUES[path] ?? COLOUR;
  return path.split('.').reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as object;
}

/** Whether `holder` has an own value at the dotted `path`. */
function holds(holder: unknown, path: RemovedPath): boolean {
  let at: unknown = holder;
  for (const key of path.split('.')) {
    if (typeof at !== 'object' || at === null || !Object.hasOwn(at, key)) return false;
    at = (at as Record<string, unknown>)[key];
  }
  return true;
}

function draw(path: RemovedPath, theme: object, onWarning?: (message: string) => void): string {
  const options = { measurer: new DeterministicMeasurer(), theme, onWarning } as unknown as RenderOptions;
  return renderSync(sourceOf(path), options);
}

describe('the theme fields nothing read', () => {
  it('lists eleven, each once', () => {
    expect(REMOVED_UNREAD_THEME_FIELDS).toHaveLength(11);
    expect(new Set(REMOVED_UNREAD_THEME_FIELDS).size).toBe(11);
  });

  it.each(Object.entries({ defaultTheme, darkTheme, sketchyTheme, monochromeTheme, ...BUILTIN_THEMES }))(
    '%s has none of them',
    (_name, theme) => {
      expect(REMOVED_UNREAD_THEME_FIELDS.filter((path) => holds(theme, path))).toEqual([]);
    },
  );
});

describe.each(REMOVED_UNREAD_THEME_FIELDS)('a caller of %s', (path) => {
  it('is warned once and draws the default', () => {
    const warnings: string[] = [];
    const svg = draw(path, themeSetting(path), (message) => void warnings.push(message));
    expect(svg).toBe(draw(path, {}));
    expect(warnings).toEqual([`theme: '${path}' is ignored, there is no such field`]);
  });
});
