/**
 * Feature: a transition reads the `{stateDiagram, arrow}` style of its own link (ssq T9, #292;
 * `SvekEdge.java:816-821,899-902`, `GraphvizImageBuilder.java:234-235`, `EntityImageTransitionLabel.java:65-70`).
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { deepMergeTheme, defaultTheme } from '../../../src/core/theme.js';
import { legacyLabelColor, transitionLabelFont } from '../../../src/diagrams/state/state-arrow-style.js';

const measurer = new DeterministicMeasurer();

function render(lines: string[], options: Parameters<typeof renderSync>[1] = {}): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer, ...options });
}

const ARROW_STYLE = [
  '<style>',
  'stateDiagram {',
  '  arrow {',
  '    LineColor green',
  '    HeadColor blue',
  '    LineThickness 3',
  '    FontColor red',
  '    FontStyle bold',
  '  }',
  '}',
  '</style>',
];

describe('state transition arrow style', () => {
  it('draws line, head and thickness from the arrow style', () => {
    const svg = render([...ARROW_STYLE, 'state A', 'state B', 'A --> B : go']);
    expect(svg).toContain('style="stroke:#008000;stroke-width:3;" fill="none" id="A-to-B"');
    expect(svg).toMatch(/<polygon [^>]*fill="#00F" style="stroke:#00F;stroke-width:3;/);
  });

  it('draws the label in the arrow style font colour and weight', () => {
    const svg = render([...ARROW_STYLE, 'state A', 'state B', 'A --> B : go']);
    expect(svg).toMatch(/<text[^>]*font-weight="700"[^>]*>go<\/text>/);
    expect(svg).toMatch(/<text[^>]*fill="#F00"[^>]*>go<\/text>/);
  });

  it("keeps the link's own colour over the style's LineColor", () => {
    const svg = render([...ARROW_STYLE, 'state A', 'state B', 'A -[#red]-> B']);
    expect(svg).toContain('style="stroke:#F00;stroke-width:3;" fill="none" id="A-to-B"');
    expect(svg).toMatch(/<polygon [^>]*fill="#F00" style="stroke:#F00;/);
  });

  it("takes the link's stereotype tier", () => {
    const svg = render([
      '<style>',
      'stateDiagram {',
      '  arrow {',
      '    .tag { LineColor green; FontColor blue }',
      '  }',
      '}',
      '</style>',
      'state A',
      'state B',
      'A --> B <<tag>> : go',
    ]);
    expect(svg).toContain('style="stroke:#008000;stroke-width:1;" fill="none" id="A-to-B"');
    expect(svg).toMatch(/<text[^>]*fill="#00F"[^>]*>go<\/text>/);
  });

  it('draws a node-style label in the arrow style font', () => {
    const svg = render([
      'skinparam stateDiagramEdgeLabelStyle node',
      ...ARROW_STYLE,
      'state A',
      'state B',
      'A --> B : go',
    ]);
    expect(svg).toMatch(/<text[^>]*font-weight="700"[^>]*fill="#F00"[^>]*>go<\/text>/);
  });

  it("draws the skin's dark arrow under the caller theme 'dark'", () => {
    const svg = render(['state A', 'state B', 'A --> B : go'], { theme: 'dark' });
    expect(svg).toContain('style="stroke:#E7E7E7;stroke-width:1;" fill="none" id="A-to-B"');
  });

  it('draws the jar default without a document style or a caller theme', () => {
    const svg = render(['state A', 'state B', 'A --> B : go']);
    expect(svg).toContain('style="stroke:#181818;stroke-width:1;" fill="none" id="A-to-B"');
  });
});

describe('transitionLabelFont', () => {
  it('answers the theme font for a leaf with no entity', () => {
    const font = transitionLabelFont({}, defaultTheme);
    expect(font).toEqual({ family: defaultTheme.fontFamily, size: 13, color: legacyLabelColor(defaultTheme) });
    expect(font.color).toBe('#000000');
  });

  it("takes the leaf's own arrow tag over the arrow colour, with no entity", () => {
    const theme = deepMergeTheme(defaultTheme, {
      colors: { graph: { stateArrowTagCascade: { tag: { fontColor: '#00FF00' } } } },
    });
    expect(transitionLabelFont({ stereotype: 'tag' }, theme).color).toBe('#00FF00');
    expect(transitionLabelFont({ stereotype: 'other' }, theme).color).toBe('#000000');
  });
});
