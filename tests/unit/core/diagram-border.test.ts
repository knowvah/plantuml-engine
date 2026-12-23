/** `TextBlockExporter#maybeDrawBorder` (`core/TextBlockExporter.java:326-343`), from the skin params to the rectangle. */
import { describe, expect, it } from 'vitest';

import { diagramBorderOf, diagramBorderRect } from '../../../src/core/diagram-border.js';
import { withDeferredFormat } from '../../../src/core/svg-format.js';
import { rect } from '../../../src/core/svg.js';
import { defaultTheme, type Theme } from '../../../src/core/theme.js';

const RED = '#FF0000';
const BLACK = '#000000';
const DOCUMENT = { width: 100, height: 60 };

const themeWith = (graph: Partial<Theme['colors']['graph']>): Theme => ({
  ...defaultTheme,
  colors: { ...defaultTheme.colors, graph: { ...defaultTheme.colors.graph, ...graph } },
});

describe('diagramBorderOf', () => {
  it.each([
    ['nothing when neither is set, whatever the corner', { diagramBorderRoundCorner: 10 }, {}],
    ['the colour alone', { diagramBorderColor: 'red' }, { diagramBorderColor: RED }],
    [
      'black for the thickness alone',
      { diagramBorderThickness: 3 },
      { diagramBorderColor: BLACK, diagramBorderThickness: 3 },
    ],
    [
      'the corner of the skin param',
      { diagramBorderColor: 'red', diagramBorderRoundCorner: 10 },
      { diagramBorderColor: RED, diagramBorderRoundCorner: 10 },
    ],
    // `SkinParam.java:911-925` reads no style.
    [
      'no corner a `<style>` set',
      { diagramBorderColor: 'red', classCascadeRoundCorner: 20 },
      { diagramBorderColor: RED },
    ],
  ])('is %s', (_what, graph, expected) => {
    expect(diagramBorderOf(themeWith(graph))).toEqual(expected);
  });
});

describe('diagramBorderRect', () => {
  it('draws nothing without a colour, or without a dimension', () => {
    expect(diagramBorderRect({}, DOCUMENT)).toBe('');
    expect(diagramBorderRect({ diagramBorderColor: RED }, undefined)).toBe('');
  });

  it('is the document less the thickness, its corner halved', () => {
    const border = { diagramBorderColor: RED, diagramBorderThickness: 4, diagramBorderRoundCorner: 10 };
    expect(diagramBorderRect(border, DOCUMENT)).toBe(
      rect(0, 0, 96, 56, { fill: 'none', stroke: RED, strokeWidth: 4, rx: 5, ry: 5 }),
    );
  });

  it('draws nothing when it is thicker than the document (`SvgGraphics.java:618-619`)', () => {
    expect(diagramBorderRect({ diagramBorderColor: RED, diagramBorderThickness: 61 }, DOCUMENT)).toBe('');
  });

  it('throws when it is exactly as thick (`URectangle.java:141-145`)', () => {
    expect(() => diagramBorderRect({ diagramBorderColor: RED, diagramBorderThickness: 60 }, DOCUMENT)).toThrow(
      'height=0',
    );
  });

  it('leaves its numbers to the export when the fragment defers them', () => {
    const exact = { width: 84.6416, height: 60 };
    const expected = { fill: 'none', stroke: RED, strokeWidth: 1 };
    const deferred = diagramBorderRect({ diagramBorderColor: RED, numbersDeferred: true }, exact);
    expect(deferred).toBe(withDeferredFormat(true, () => rect(0, 0, exact.width - 1, 59, expected)));
    expect(deferred).toContain('83.6416');
    expect(diagramBorderRect({ diagramBorderColor: RED }, exact)).toContain('width="83.642"');
  });
});
