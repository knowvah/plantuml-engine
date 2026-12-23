/**
 * The magic arrow of a link label (`> text`, `text <`): taken off the text, sized as a square of the font's size left
 * of
 * the label, and pointed along the line when drawn.
 */
import { describe, expect, it } from 'vitest';
import { LinkArrow, mute } from '../../../../src/core/abel/LinkArrow.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import type { GuideLine } from '../../../../src/core/svek/GuideLine.js';
import { StringWithArrow } from '../../../../src/core/svek/string-with-arrow.js';
import { buildLabelOnly, labelFontOf, type EdgeTextContext } from '../../../../src/core/svek/svek-edge-texts.js';
import { coreDotOf } from '../../../helpers/description-core-dot.js';
import { NO_GUIDE } from '../../../helpers/guide-line.js';
import { drawnAt } from '../../../helpers/legacy-leaf-images.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

describe('StringWithArrow (StringWithArrow.java:56-91)', () => {
  it.each([
    [undefined, undefined, LinkArrow.NONE_OR_SEVERAL],
    ['<', undefined, LinkArrow.BACKWARD],
    ['>', undefined, LinkArrow.DIRECT_NORMAL],
    ['< uses', 'uses', LinkArrow.BACKWARD],
    ['> uses', 'uses', LinkArrow.DIRECT_NORMAL],
    ['uses >', 'uses', LinkArrow.DIRECT_NORMAL],
    ['uses <', 'uses', LinkArrow.BACKWARD],
    ['"uses >"', 'uses', LinkArrow.DIRECT_NORMAL],
    ['<uses', '<uses', LinkArrow.NONE_OR_SEVERAL],
    ['> a\\n< b', '> a\\n< b', LinkArrow.NONE_OR_SEVERAL],
    // `trin` keeps the wide spaces and strips the control characters and the no-break space.
    ['> \u3000x', '\u3000x', LinkArrow.DIRECT_NORMAL],
    ['x\u2003 <', 'x\u2003', LinkArrow.BACKWARD],
    ['< \u00a0\tx\u00a0', 'x', LinkArrow.BACKWARD],
  ])('splits %j into %j and its arrow', (complete, label, arrow) => {
    const tmp = new StringWithArrow(complete);
    expect(tmp.getLabel()).toBe(label);
    expect(tmp.getLinkArrow()).toBe(arrow);
  });
});

describe('LinkArrow#mute (LinkArrow.java:55-72)', () => {
  const guide: GuideLine = { getArrowDirectionInRadian: () => 1 };

  it('keeps the guide along the link and reverses it against the link', () => {
    expect(mute(LinkArrow.DIRECT_NORMAL, guide)).toBe(guide);
    expect(mute(LinkArrow.BACKWARD, guide).getArrowDirectionInRadian()).toBe(Math.PI + 1);
    expect(() => mute(LinkArrow.NONE_OR_SEVERAL, guide)).toThrow('UnsupportedOperationException');
  });
});

/** `labelOnly` of a link labelled `label` with `arrow`, and its size. */
function labelOf(label: Display, arrow: LinkArrow, guide: GuideLine = NO_GUIDE) {
  const diagram = parseThroughPreprocessor('@startuml\n(*) --> "A"\n@enduml');
  const skinParam = diagram.getSkinParam();
  const [a, b] = diagram.leafs();
  const link = new Link(
    undefined,
    diagram,
    skinParam.getCurrentStyleBuilder(),
    a!,
    b!,
    new LinkType(LinkDecor.NONE, LinkDecor.NONE),
    LinkArg.build(label, 2),
  );
  link.setLinkArrow(arrow);
  const ctx: EdgeTextContext = { diagramType: 'ACTIVITY', skinParam, stringBounder: SEAMS.stringBounder };
  const font = labelFontOf(link, 'ACTIVITY', skinParam);
  const block = buildLabelOnly(link, font, ctx, guide);
  const dim = block.calculateDimension(SEAMS.stringBounder);
  return { block, width: dim.getWidth(), height: dim.getHeight(), fontSize: font.size };
}

const text = (s: string): Display => Display.getWithNewlines(Pragma.createEmpty(), s);

describe('buildLabelOnly with a magic arrow (SvekEdge.java:279-305)', () => {
  it('widens the label by a square of the font size', () => {
    const plain = labelOf(text('uses'), LinkArrow.NONE_OR_SEVERAL);
    const arrowed = labelOf(text('uses'), LinkArrow.DIRECT_NORMAL);
    expect(arrowed.width).toBe(plain.width + arrowed.fontSize);
    expect(arrowed.height).toBe(Math.max(plain.height, arrowed.fontSize));
  });

  it('is the glyph alone for a bare > label', () => {
    const { width, height, fontSize } = labelOf(Display.NULL, LinkArrow.DIRECT_NORMAL);
    expect([width, height]).toEqual([fontSize, fontSize]);
    expect(labelOf(Display.NULL, LinkArrow.NONE_OR_SEVERAL).width).toBe(0);
  });

  it('draws the glyph with the direction the guide has when drawn', () => {
    let angle = Number.NaN;
    const { block, fontSize } = labelOf(Display.NULL, LinkArrow.DIRECT_NORMAL, {
      getArrowDirectionInRadian: () => angle,
    });
    angle = Math.PI / 2;
    const half = Math.trunc(Math.trunc(fontSize * 0.8) / 2);
    const svg = drawnAt(0, 0, (ug) => block.drawU(ug));
    const [x, y] = /points="([\d.]+),([\d.]+)/.exec(svg)!.slice(1).map(Number);
    expect([x, y]).toEqual([2 * half, fontSize / 2]);
  });
});

describe('addSeveralMagicArrows (StringWithArrow.java:115-127)', () => {
  it('stacks one block per line, only the marked one with its own glyph', () => {
    const plain = labelOf(text('a'), LinkArrow.NONE_OR_SEVERAL);
    const { block, width, height, fontSize } = labelOf(text('a\\n> a\\n< a'), LinkArrow.NONE_OR_SEVERAL, {
      getArrowDirectionInRadian: () => 0,
    });
    expect(width).toBe(plain.width + fontSize);
    // `addVisibilityModifier` puts the 1px margin around the whole stack, not around each line (SvekEdge.java:302).
    const line = plain.height - 2;
    expect(height).toBe(line + 2 * Math.max(line, fontSize) + 2);
    expect(drawnAt(0, 0, (ug) => block.drawU(ug)).match(/<polygon/g)).toHaveLength(2);
  });
});

describe('the label wrap reads the current style builder (SvekEdge.java:288-294)', () => {
  it('takes a <style> written after the link, as the jar sizes it', () => {
    // description-style/probe_link_maximum_width_after: the jar's DOT has WIDTH="45" HEIGHT="54".
    const { graph } = coreDotOf([
      'component a',
      'component b',
      'a --> b : a label long enough to wrap',
      '<style>',
      'arrow { MaximumWidth 50 }',
      '</style>',
    ]);
    const attributes = graph.edges[0]!.attributes!;
    expect([Math.trunc(attributes.labelWidth!), Math.trunc(attributes.labelHeight!)]).toEqual([45, 54]);
  });
});
