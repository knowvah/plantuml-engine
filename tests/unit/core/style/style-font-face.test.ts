/**
 * Font face and weight reads off a style, ported from upstream `style/ValueImplFontFaceTest.java`
 * and `style/StyleFontWeightTest.java` (sie T8). The port's `UFontFace` is the plain
 * `{ cssWeight, italic }` record (`klimt/shape/UText.ts`): `UFontFace.normal()` is
 * `{ 400, false }`, `bold()` `{ 700, false }`, `italic()` `{ 400, true }`, and `isBold()` is
 * `cssWeight >= 700` (UFontFace.java).
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/ValueImplFontFaceTest.java
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/StyleFontWeightTest.java
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import type { PName } from '../../../../src/core/style/PName.js';
import { Specificity } from '../../../../src/core/style/Specificity.js';
import { Style } from '../../../../src/core/style/Style.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';
import type { Value } from '../../../../src/core/style/Value.js';
import { ValueImpl } from '../../../../src/core/style/ValueImpl.js';
import { ValueNull } from '../../../../src/core/style/ValueNull.js';
import { renderSync } from '../../../../src/index.js';

const NORMAL = { cssWeight: 400, italic: false };

/** ValueImplFontFaceTest.java:21-23 */
const value = (s: string): ValueImpl => ValueImpl.regular(s, Specificity.atOrder(0));

describe('ValueImplFontFaceTest', () => {
  it.each([
    ['bold', { cssWeight: 700, italic: false }],
    ['italic', { cssWeight: 400, italic: true }],
    ['plain', NORMAL],
    ['normal', NORMAL],
    ['lighter', { cssWeight: 300, italic: false }],
    ['bolder', { cssWeight: 800, italic: false }],
    ['100', { cssWeight: 100, italic: false }],
    ['500', { cssWeight: 500, italic: false }],
    ['900', { cssWeight: 900, italic: false }],
    ['  600  ', { cssWeight: 600, italic: false }],
    ['', NORMAL],
    ['ultrabold', NORMAL],
    ['heavy', NORMAL],
    ['abc', NORMAL],
  ])('%j reads as %j', (text, face) => {
    expect(value(text).asFontFace()).toEqual(face);
  });

  it('700 is bold, 600 is not (UFontFace#isBold)', () => {
    expect(value('700').asFontFace().cssWeight >= 700).toBe(true);
    expect(value('600').asFontFace().cssWeight >= 700).toBe(false);
  });

  it('ValueNull reads as normal', () => {
    expect(ValueNull.NULL.asFontFace()).toEqual(NORMAL);
  });
});

/** A style on the empty query, every value at order 0 (StyleFontWeightTest.java:52-61). */
function style(values: Partial<Record<PName, string>>): Style {
  const map = new Map<PName, Value>();
  for (const [name, raw] of Object.entries(values))
    map.set(name as PName, ValueImpl.regular(raw, { getNextInt: () => 0 }));
  return new Style(StyleQuery.empty(), map);
}

describe('StyleFontWeightTest', () => {
  it.each([
    [{ FontWeight: '900' }, 900, false],
    [{ FontWeight: '300' }, 300, false],
    [{ FontWeight: 'bold' }, 700, false],
    [{ FontWeight: '900', FontStyle: 'italic' }, 900, true],
    [{ FontWeight: '500', FontStyle: 'italic' }, 500, true],
    [{ FontWeight: '900', FontStyle: 'bold' }, 900, false],
    [{ FontStyle: 'bold' }, 700, false],
    [{ FontSize: '14' }, 400, false],
  ] as const)('%j gives weight %d, italic %s', (values, weight, italic) => {
    expect(style(values).getUFont().getFontFace()).toEqual({ cssWeight: weight, italic });
  });

  it('FontWeight 900 with FontSize 26: the size is honoured independently', () => {
    const font = style({ FontWeight: '900', FontSize: '26' }).getUFont();
    expect([font.getSize(), font.getFontFace().cssWeight]).toEqual([26, 900]);
  });

  it('integration: a participant with FontWeight 900 and FontStyle italic renders weight 900, italic', () => {
    const puml =
      '@startuml\n<style>\n  sequenceDiagram {\n    participant {\n      FontName: Roboto;\n      FontColor: green;\n' +
      '      FontSize: 26;\n      FontStyle: italic;\n      LineColor: #E00;\n      FontWeight: 900\n    }\n  }\n' +
      '</style>\n\nparticipant Alice\nparticipant Bob\n\nAlice -> Bob : hello\n@enduml\n';
    const svg = renderSync(puml, { measurer: new DeterministicMeasurer() });
    expect(svg).not.toContain('An error has occurred');
    expect(svg).toContain('font-weight="900"');
    expect(svg).toContain('font-style="italic"');
    expect(svg).not.toContain('font-weight="bold"');
  });
});
