/**
 * dsq T5: a description leaf's sizer inputs and drawing looks. A leaf with its three `EntityImageDescription` styles
 * stored reads them (`EntityImageDescription.java:149-191`); a leaf with none (a hand-built AST, D2) reads the theme's
 * per-symbol tiers. The sizer and the renderer decide "styled" by one test (`leafStylesOf`). The box floor and line
 * thickness stay on the theme tier for both (residual #324).
 */
import { describe, expect, it } from 'vitest';

import { HorizontalAlignment } from '../../../src/core/klimt/geom/HorizontalAlignment.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { annotateEntityStyles, leafStylesOf } from '../../../src/diagrams/description/description-entity-style.js';
import { descriptionPlugin } from '../../../src/diagrams/description/index.js';
import { leafSizingOpts } from '../../../src/diagrams/description/leaf-sizing-opts.js';
import type { DescriptionNodeGeo } from '../../../src/diagrams/description/layout-helpers-types.js';
import { leafLooks, stereotypeAlignmentOf } from '../../../src/diagrams/description/renderer-entity-looks.js';
import { descriptionNode, parseDescriptionLines } from '../../helpers/description-parse.js';

const NO_BUILDER = (): undefined => undefined;
const STYLED_SOURCE = [
  '<style>',
  'component { FontSize 20; MaximumWidth 80; LineColor red; BackGroundColor pink; RoundCorner 7',
  '  stereotype { FontSize 9; HorizontalAlignment right } }',
  '</style>',
  'component a <<tag>>',
];

/** The theme tiers a stub LeafSizingCtx answers, distinct from every style value above. */
const CTX = {
  minimumWidthFor: (): number => 77,
  wrapWidth: 300,
  fontSizeFor: (): number => 11,
  stereotypeFontSizeFor: (): number => 12,
  lineThicknessFor: (): number => 3,
};

function styledLeaf(): DescriptiveNode {
  const ast = parseDescriptionLines(...STYLED_SOURCE);
  annotateEntityStyles(ast.nodes, NO_BUILDER, defaultTheme);
  return descriptionNode(ast, 'a');
}

function leafGeo(lines: readonly string[], id: string): DescriptionNodeGeo {
  const ast = parseDescriptionLines(...lines);
  const geo = descriptionPlugin.layoutSync(ast, defaultTheme, new DeterministicMeasurer());
  const found = geo.nodes.find((n) => n.id === id);
  if (found === undefined) throw new Error(`no geo ${id}`);
  return found;
}

describe('leafSizingOpts (dsq T5)', () => {
  it('a styled leaf sizes off its styles, the floor and thickness off the theme tier (#324)', () => {
    const leaf = styledLeaf();
    expect(leafSizingOpts(CTX, leaf, leaf.stereotype)).toEqual({
      minimumWidth: 77,
      lineThickness: 3,
      wrapWidth: 80,
      fontSize: 20,
      stereotypeFontSize: 9,
    });
  });

  it('a leaf with no stored styles sizes off the theme tiers', () => {
    const { entityStyle: _style, entitySizing: _sizing, ...bare } = styledLeaf();
    expect(leafSizingOpts(CTX, bare, bare.stereotype)).toEqual({
      minimumWidth: 77,
      lineThickness: 3,
      wrapWidth: 300,
      fontSize: 11,
      stereotypeFontSize: 12,
    });
  });

  it('a leaf missing one of the three styles is unstyled for the sizer, as for the renderer', () => {
    const leaf = styledLeaf();
    const { stereo: _stereo, ...partial } = leaf.entityStyle!;
    const node = { ...leaf, entityStyle: partial };
    expect([leafStylesOf(node.entityStyle), leafSizingOpts(CTX, node, node.stereotype).fontSize]).toEqual([
      undefined,
      11,
    ]);
  });
});

describe('leafLooks and stereotypeAlignmentOf (dsq T5)', () => {
  it("a styled leaf draws its title style's colours and corner, and its stereotype style's alignment", () => {
    const geo = leafGeo(STYLED_SOURCE, 'a');
    const looks = leafLooks(geo, defaultTheme, {}, []);
    expect({
      fore: looks.forecolor,
      back: looks.backcolor,
      round: looks.roundCorner,
      title: looks.fcTitle.size,
    }).toEqual({ fore: '#FF0000', back: '#FFC0CB', round: 7, title: 20 });
    expect(stereotypeAlignmentOf(geo)).toBe(HorizontalAlignment.RIGHT);
  });

  it("an inline colour override comes before the title style's", () => {
    const looks = leafLooks(leafGeo(STYLED_SOURCE, 'a'), defaultTheme, { line: '#00FF00', back: '#0000FF' }, []);
    expect([looks.forecolor, looks.backcolor]).toEqual(['#00FF00', '#0000FF']);
  });

  it('a leaf with no stored styles draws the theme tiers, its stereotype centred', () => {
    const { entityStyle: _style, ...bare } = leafGeo(['component a'], 'a');
    const looks = leafLooks(bare, defaultTheme, {}, []);
    expect({ fore: looks.forecolor, back: looks.backcolor, round: looks.roundCorner }).toEqual({
      fore: '#181818',
      back: '#F1F1F1',
      round: 5,
    });
    expect(stereotypeAlignmentOf(bare)).toBe(HorizontalAlignment.CENTER);
  });
});
