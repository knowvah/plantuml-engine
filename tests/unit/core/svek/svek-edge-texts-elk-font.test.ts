/**
 * The label font of a link: `SvekEdge` mutes it by the link's own `text:` colour, the ELK maker's `getFontForLink` does
 * not.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/CucaDiagramFileMakerElk.java:158-164
 */
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { Colors } from '../../../../src/core/abel/Colors.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { elkLabelFontOf, labelFontOf } from '../../../../src/core/svek/svek-edge-texts.js';
import { parseThroughPreprocessor } from '../../../helpers/legacy-activity-dot.js';

function linkWithTextColour() {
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
    LinkArg.build(Display.NULL, 2),
  );
  const own = Colors.parse('text:red', skinParam.getIHtmlColorSet(), ColorType.LINE);
  return { link, skinParam, own };
}

describe('elkLabelFontOf', () => {
  it('keeps the arrow style colour where SvekEdge mutes it by the link text colour', () => {
    const { link, skinParam, own } = linkWithTextColour();
    const plain = labelFontOf(link, 'ACTIVITY', skinParam);
    link.setColors(own);
    const svek = labelFontOf(link, 'ACTIVITY', skinParam);
    const elk = elkLabelFontOf(link, 'ACTIVITY', skinParam);
    expect(svek.color).not.toBe(plain.color);
    expect(elk.color).toBe(plain.color);
    expect(elk.size).toBe(svek.size);
  });
});
