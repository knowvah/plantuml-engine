/**
 * A caller-themed render of a link with no stored arrow style draws the theme's arrow font, so core sizes the label
 * with it too (`description-caller-links.ts#applyCallerLinkFonts`). Expected sizes: the render at fecaeab4c, which
 * sized the label table with the font it drew (`skinparam mode dark`, `left to right direction`, arrowFontSize 22).
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { withCallerTheme } from '../../../src/core/style-caller-theme.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import { getStyleName } from '../../../src/core/svek/diagram-type-style-name.js';
import { styleBuilderOf } from '../../../src/core/svek/svek-edge-texts.js';
import { defaultTheme, type Theme } from '../../../src/core/theme.js';
import { applyCallerLinkFonts } from '../../../src/diagrams/description/description-caller-links.js';
import { diagramOf, layoutDescription } from '../../../src/diagrams/description/layout.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const measurer = new DeterministicMeasurer();
const THEME_ARROW_SIZE = 22;
const THEME_CARDINALITY_SIZE = 20;
const DOCUMENT_ARROW_SIZE = 30;
/** `<svg width height>` of the same document at fecaeab4c. */
const BASE_CANVAS = [132, 167];
const SOURCE = [
  'left to right direction',
  'component A',
  'component B',
  'A "1" -> "n" B : first label',
  'B -> A : second',
];

function themeOf(caller: boolean): Theme {
  const graph = { ...defaultTheme.colors.graph, arrowFontSize: THEME_ARROW_SIZE };
  const themed: Theme = {
    ...defaultTheme,
    cardinalityFontSize: THEME_CARDINALITY_SIZE,
    colors: { ...defaultTheme.colors, graph },
  };
  return caller ? withCallerTheme(themed, {}) : themed;
}

function sizesOf(source: readonly string[], theme: Theme) {
  const ast = parseDescriptionLines(...source);
  const diagram = diagramOf(ast);
  applyCallerLinkFonts(diagram, theme);
  const link = diagram.getLinks()[0]!;
  const styleName = getStyleName(diagram.getDiagramType());
  const builder = styleBuilderOf(link);
  const sizeOf = (query: typeof StyleQueries.ARROW) =>
    builder.getMergedStyle(query.add(styleName))!.getUFont().getSize();
  const geo = layoutDescription(ast, theme, measurer);
  return {
    arrow: sizeOf(StyleQueries.ARROW),
    cardinality: sizeOf(StyleQueries.ARROW_CARDINALITY),
    total: [geo.totalWidth, geo.totalHeight],
  };
}

describe('applyCallerLinkFonts', () => {
  it('loads the caller theme arrow and cardinality sizes into the link style builder', () => {
    const { arrow, cardinality } = sizesOf(SOURCE, themeOf(true));
    expect([arrow, cardinality]).toEqual([THEME_ARROW_SIZE, THEME_CARDINALITY_SIZE]);
  });

  it('does nothing without a caller theme', () => {
    const { arrow, cardinality } = sizesOf(SOURCE, themeOf(false));
    expect([arrow, cardinality]).toEqual([13, 13]);
  });

  it('keeps a size the document set itself', () => {
    const source = ['<style>', 'arrow { FontSize 30 }', '</style>', ...SOURCE];
    const { arrow } = sizesOf(source, themeOf(true));
    expect(arrow).toBe(DOCUMENT_ARROW_SIZE);
  });

  it('sizes the label table with the font the caller tier draws', () => {
    const { total } = sizesOf(SOURCE, themeOf(true));
    // The SVG's 132x167 canvas at fecaeab4c is the geometry plus the one pixel `SvgGraphics` adds.
    expect(total.map((side) => Math.trunc(side) + 1)).toEqual(BASE_CANVAS);
  });
});
