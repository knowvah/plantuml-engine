/** ssq T5 (D4): the caller-theme tier shared by the per-element style readers. */
import { describe, expect, it } from 'vitest';
import { buildTheme } from '../../../src/core/build-theme.js';
import { callerThemeValue, hasCallerTheme, isUntouchedDefault } from '../../../src/core/style-caller-theme.js';
import { buildMindmapStyleBuilder } from '../../../src/core/style/mindmap-style-builder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import { preprocess } from '../../../src/core/preprocessor.js';
import { currentStyleBuilderOf } from '../../../src/core/document-back-color.js';

const QUERY = StyleQueries.STATEDIAG_STATE;
/** A caller `Partial<Theme>`, as `RenderOptions.theme` takes it. */
type ThemeOption = NonNullable<NonNullable<Parameters<typeof buildTheme>[1]>['theme']>;
const STYLED_SOURCE = ['@startuml', '<style>', 'state { LineColor red }', '</style>', 'state A', '@enduml'].join('\n');

function themeOf(source: string, theme?: 'dark'): ReturnType<typeof buildTheme>['theme'] {
  return buildTheme(preprocess(source), theme === undefined ? undefined : { theme }, 'state').theme;
}

describe('style-caller-theme (ssq D4)', () => {
  const defaults = buildMindmapStyleBuilder({ skinparam: new Map(), styles: [] });
  const styled = currentStyleBuilderOf(preprocess(STYLED_SOURCE));

  it('marks a theme built with a caller theme, and only then', () => {
    expect(hasCallerTheme(themeOf('@startuml\nstate A\n@enduml', 'dark'))).toBe(true);
    expect(hasCallerTheme(themeOf('@startuml\nstate A\n@enduml'))).toBe(false);
  });

  it('compares Value#toString, priority included', () => {
    const untouched = defaults.getMergedStyle(QUERY)?.value('LineColor');
    expect(isUntouchedDefault(defaults.getMergedStyle(QUERY)?.value('LineColor'), untouched)).toBe(true);
    expect(isUntouchedDefault(styled.getMergedStyle(QUERY)?.value('LineColor'), untouched)).toBe(false);
  });

  it('yields an untouched default to the theme value under a caller theme', () => {
    const caller = themeOf('@startuml\nstate A\n@enduml', 'dark');
    const plain = themeOf('@startuml\nstate A\n@enduml');
    const value = defaults.getMergedStyle(QUERY)?.value('LineColor');
    expect(callerThemeValue(caller, QUERY, 'LineColor', value, '#CCC')).toBe('#CCC');
    expect(callerThemeValue(plain, QUERY, 'LineColor', value, '#CCC')).toBeUndefined();
    expect(
      callerThemeValue(caller, QUERY, 'LineColor', styled.getMergedStyle(QUERY)?.value('LineColor'), '#CCC'),
    ).toBeUndefined();
    expect(callerThemeValue(caller, QUERY, 'LineColor', value, undefined)).toBeUndefined();
  });

  it('keeps a pre-ssq render whole when a caller Partial<Theme> replaced colors.elements (D4 addendum)', () => {
    const pre = preprocess('@startuml\nstate A\n@enduml');
    const replaced = buildTheme(
      pre,
      { theme: { colors: { elements: { state: { background: '#ABCDEF' } } } } as unknown as ThemeOption },
      'state',
    ).theme;
    const kept = buildTheme(pre, { theme: { colors: { border: '#123456' } } as unknown as ThemeOption }, 'state').theme;
    const documentValue = styled.getMergedStyle(QUERY)?.value('LineColor');
    expect(callerThemeValue(replaced, QUERY, 'LineColor', documentValue, '#222222')).toBe('#222222');
    expect(callerThemeValue(kept, QUERY, 'LineColor', documentValue, '#222222')).toBeUndefined();
  });
});
