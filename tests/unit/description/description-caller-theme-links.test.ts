/** #312: a caller's description arrow colour is `componentDiagram { arrow { LineColor } }`, in either mode. */
import { describe, expect, it } from 'vitest';

import type { Theme } from '../../../src/core/theme.js';
import { renderSync, type RenderOptions } from '../../../src/index.js';

const CASCADE = '#0B0B0B';
/** A caller `Partial<Theme>` setting the one field, as an untyped caller may. */
const CALLER_CASCADE: RenderOptions = {
  theme: { colors: { graph: { descriptionCascadeArrowColor: CASCADE } } } as unknown as Partial<Theme>,
};

function linkStroke(source: string, options: RenderOptions): string | undefined {
  const svg = renderSync(source, options);
  return /<path[^>]*d="M[^"]*"[^>]*style="[^"]*stroke:(#[0-9A-Fa-f]+)/.exec(svg)?.[1];
}

function sourceOf(dark: boolean): string {
  return [
    '@startuml',
    ...(dark ? ['skinparam mode dark'] : []),
    'component A',
    'component B',
    'A --> B',
    '@enduml',
  ].join('\n');
}

describe('a caller`s descriptionCascadeArrowColor (#312)', () => {
  it.each([
    ['dark', true, '#E7E7E7'],
    ['light', false, '#181818'],
  ])('reaches the links in %s mode', (_mode, dark, skin) => {
    expect([linkStroke(sourceOf(dark), {}), linkStroke(sourceOf(dark), CALLER_CASCADE)]).toEqual([skin, CASCADE]);
  });
});

/** A caller's link fonts size and colour the label the layout reserves room for, under the document's own `<style>`. */
describe('a caller`s link fonts (#312)', () => {
  const FONTS: RenderOptions = {
    theme: {
      cardinalityFontSize: 20,
      colors: { graph: { arrowFontSize: 22, arrowFontColor: '#0000FF' } },
    } as unknown as Partial<Theme>,
  };
  const WRITTEN = [
    'skinparam arrowFontColor #0000FF',
    'skinparam arrowFontSize 22',
    '<style>',
    'arrow { cardinality { FontSize 20 } }',
    '</style>',
  ];
  const BODY = [
    'left to right direction',
    'component A',
    'component B',
    'A "1" -> "n" B : first label',
    'B -> A : second',
  ];
  const documentOf = (...lines: string[]): string => ['@startuml', ...lines, ...BODY, '@enduml'].join('\n');
  const textOf = (svg: string, label: string): (string | undefined)[] => {
    const tag = new RegExp(`<text[^>]*>${label}</text>`).exec(svg)?.[0] ?? '';
    return ['font-size', 'fill'].map((name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1]);
  };

  it('draw as the same lines written in the source', () => {
    const svg = renderSync(documentOf(), FONTS);
    expect(textOf(svg, 'first label')).toEqual(['22', '#00F']);
    expect(textOf(svg, 'n')[0]).toBe('20');
    expect(svg).toBe(renderSync(documentOf(...WRITTEN)));
  });

  it('lose to a size the document sets', () => {
    const svg = renderSync(documentOf('<style>', 'arrow { FontSize 30 }', '</style>'), FONTS);
    expect(textOf(svg, 'first label')).toEqual(['30', '#00F']);
  });
});
