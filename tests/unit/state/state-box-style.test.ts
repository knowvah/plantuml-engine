/**
 * ssq T7 (#244): a leaf box paints from its own merged styles, the entity's Colors first, then the style's value. A
 * caller theme is part of that style (#312). Java: `EntityImageState.java:75-96,138-150`,
 * `EntityImageStateEmptyDescription.java:72`, `EntityImageStateCommon.java:113-116,131-151`,
 * `EntityImageState2.java:62-80`.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme, deepMergeTheme } from '../../../src/core/theme.js';
import { fallbackBoxStyle } from '../../../src/diagrams/state/state-box-style.js';
import type { RenderOptions } from '../../../src/core/render-options.js';

function render(lines: readonly string[], theme?: RenderOptions['theme']): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), {
    measurer: new DeterministicMeasurer(),
    ...(theme === undefined ? {} : { theme }),
  });
}

const NAME_RED = [
  '<style>',
  'stateDiagram {',
  '  state {',
  '    name {',
  '      FontColor red',
  '    }',
  '  }',
  '}',
  '</style>',
];

describe('leaf box style', () => {
  it('draws the name text of an empty-description leaf from the name zone', () => {
    const svg = render([...NAME_RED, 'hide empty description', 'state A']);
    expect(svg).toMatch(/<text [^>]*fill="#F00"[^>]*>A<\/text>/);
  });

  it('draws the entity colours over the style (BACK, LINE and TEXT)', () => {
    const svg = render([...NAME_RED, 'state A <<#gold;line:red;text:blue>>']);
    expect(svg).toContain('fill="#FFD700" stroke="#F00"');
    expect(svg).toMatch(/<text [^>]*fill="#00F"[^>]*>A<\/text>/);
  });

  it('draws a stereotype style on the leaf that carries it only', () => {
    const svg = render([
      '<style>',
      'stateDiagram {',
      '  .one {',
      '    BackGroundColor lightblue',
      '  }',
      '}',
      '</style>',
      'state A <<one>>',
      'state B',
    ]);
    expect(svg.match(/<rect [^>]*fill="#ADD8E6"/g)).toHaveLength(1);
    expect(svg.match(/<rect [^>]*fill="#F1F1F1"/g)).toHaveLength(1);
  });

  it('draws a caller theme element where the document sets none (#312)', () => {
    const svg = render(
      ['state A'],
      deepMergeTheme(defaultTheme, { colors: { elements: { 'state.name': { font: '#123456' } } } }),
    );
    expect(svg).toMatch(/<text [^>]*fill="#123456"[^>]*>A<\/text>/);
  });

  it('draws the document style without a caller theme', () => {
    expect(render([...NAME_RED, 'state A'])).toMatch(/<text [^>]*fill="#F00"[^>]*>A<\/text>/);
  });

  it('draws the skin defaults for a hand-built geometry with no entity', () => {
    const style = fallbackBoxStyle({}, defaultTheme);
    expect(style.fill).toBe('#F1F1F1');
    expect(style.strokeWidth).toBe(0.5);
    expect(style.roundCorner).toBe(25);
    expect(style.name.fill).toBe('#000000');
  });
});
