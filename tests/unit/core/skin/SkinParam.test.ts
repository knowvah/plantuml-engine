/**
 * Core's one `SkinParam`: the members every engine reads.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java
 */
import { describe, expect, it } from 'vitest';

import { FontParam } from '../../../../src/core/abel/ISkinParam.js';
import type { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import type { CreoleAtom } from '../../../../src/core/klimt/creole/atom/Atom.js';
import { CreoleMode } from '../../../../src/core/klimt/creole/CreoleMode.js';
import { CreoleParser } from '../../../../src/core/klimt/creole/legacy/CreoleParser.js';
import { HorizontalAlignment } from '../../../../src/core/klimt/geom/HorizontalAlignment.js';
import { FontStyle } from '../../../../src/core/klimt/shape/UText.js';
import { FontPosition } from '../../../../src/core/klimt/font/FontPosition.js';
import { UFontFace, type UFont } from '../../../../src/core/klimt/font/UFont.js';
import { UStroke } from '../../../../src/core/klimt/UStroke.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { ColorParam } from '../../../../src/core/skin/ColorParam.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import { SkinParam } from '../../../../src/core/skin/SkinParam.js';
import { createSpriteRegistry } from '../../../../src/core/sprite-registry.js';
import { Stereotype } from '../../../../src/core/stereo/Stereotype.js';
import { createMindmapSkinParam } from '../../../../src/core/style/mindmap-style-builder.js';
import { OptionKey } from '../../../../src/core/tim/EaterOption.js';

function skinParam(skinparams: Record<string, string> = {}, pragma?: Pragma): SkinParam {
  return new SkinParam({
    style: createMindmapSkinParam({}),
    skinparam: new Map(Object.entries(skinparams)),
    sprites: createSpriteRegistry(),
    ...(pragma === undefined ? {} : { pragma }),
  });
}

describe('SkinParam#getPragma (SkinParam.java:1333-1335)', () => {
  it("is the source's own pragma", () => {
    const pragma = Pragma.createEmpty();
    expect(skinParam({}, pragma).getPragma()).toBe(pragma);
  });

  it('is one empty pragma when the source has none', () => {
    const sp = skinParam();
    expect(sp.getPragma()).toBeInstanceOf(Pragma);
    expect(sp.getPragma()).toBe(sp.getPragma());
  });
});

describe('SkinParam#getlengthAdjust (SkinParam.java:1278-1290)', () => {
  it.each([
    ['spacingAndGlyphs', 'spacingAndGlyphs'],
    ['SPACINGANDGLYPHS', 'spacingAndGlyphs'],
    ['spacing', 'spacing'],
    ['None', 'none'],
  ])('%s is %s', (value, expected) => {
    expect(skinParam({ lengthAdjust: value }).getlengthAdjust()).toBe(expected);
  });

  it('is undefined, the default, for no line or another name', () => {
    expect(skinParam().getlengthAdjust()).toBeUndefined();
    expect(skinParam({ lengthAdjust: 'wide' }).getlengthAdjust()).toBeUndefined();
  });
});

describe('SkinParam#svgDimensionStyle (SkinParam.java:1216-1218)', () => {
  it('is false for `false` in any case, else true', () => {
    expect(skinParam({ svgDimensionStyle: 'FALSE' }).svgDimensionStyle()).toBe(false);
    expect(skinParam({ svgDimensionStyle: 'no' }).svgDimensionStyle()).toBe(true);
    expect(skinParam().svgDimensionStyle()).toBe(true);
  });
});

describe('SkinParam#swimlanes (SkinParam.java:877-879)', () => {
  it('reads `swimlane` or `swimlanes`', () => {
    expect(skinParam({ swimlane: 'true' }).swimlanes()).toBe(true);
    expect(skinParam({ swimlanes: 'TRUE' }).swimlanes()).toBe(true);
    expect(skinParam({ swimlanes: 'yes' }).swimlanes()).toBe(false);
    expect(skinParam().swimlanes()).toBe(false);
  });
});

/** The size, weight, slant and family `getFont` answers. */
function fontOf(sp: SkinParam, inPackageTitle: boolean, ...params: [FontParam, ...FontParam[]]): unknown[] {
  return describeFont(sp.getFont(undefined, inPackageTitle, ...params));
}

function describeFont(font: UFont): unknown[] {
  const face = font.getFontFace();
  return [font.getSize(), face.cssWeight, face.italic, font.getFontStack().getFullDefinition()];
}

function paint(color: object): unknown {
  return (color as HColorSimple).asPaint();
}

const STEREOTYPE = Stereotype.build('<<foo>>', false);

describe('SkinParam#getFont (SkinParam.java:461-575, FontParam.java:155-184)', () => {
  it('without a line answers the defaults of the first FontParam', () => {
    expect(fontOf(skinParam(), false, FontParam.TIMING)).toEqual([12, 400, false, 'SansSerif']);
    expect(fontOf(skinParam(), true, FontParam.TIMING)).toEqual([12, 700, false, 'SansSerif']);
    expect(fontOf(skinParam(), false, FontParam.PACKAGE)).toEqual([14, 700, false, 'SansSerif']);
    expect(fontOf(skinParam(), true, FontParam.STATE, FontParam.PACKAGE)).toEqual([14, 400, false, 'SansSerif']);
  });

  it('size: the param, then the default, each only when all digits', () => {
    const size = (lines: Record<string, string>): unknown => fontOf(skinParam(lines), false, FontParam.TIMING)[0];
    expect(size({ timingFontSize: '20', defaultFontSize: '30' })).toBe(20);
    expect(size({ defaultFontSize: '30' })).toBe(30);
    expect(size({ timingFontSize: '2x', defaultFontSize: '30' })).toBe(30);
    expect(size({ timingFontSize: '2x', defaultFontSize: '3.5' })).toBe(12);
  });

  it('several params: the first with a value decides its tier', () => {
    const size = (lines: Record<string, string>): unknown =>
      fontOf(skinParam(lines), true, FontParam.STATE, FontParam.PACKAGE)[0];
    expect(size({ stateFontSize: '20', packageFontSize: '30' })).toBe(20);
    expect(size({ packageFontSize: '30' })).toBe(30);
    // `2x` is STATE's value, so PACKAGE's is not read (SkinParam.java:527-535, 471-473).
    expect(size({ stateFontSize: '2x', packageFontSize: '30', defaultFontSize: '40' })).toBe(40);
  });

  it('several params: name, face and a stereotyped key fall back to the next param too', () => {
    const font = (lines: Record<string, string>, stereotype?: Stereotype): unknown[] =>
      describeFont(skinParam(lines).getFont(stereotype, true, FontParam.STATE, FontParam.PACKAGE));
    const packageLines = { packageFontName: 'Courier', packageFontStyle: 'italic' };
    expect(font(packageLines)).toEqual([14, 400, true, 'Courier']);
    expect(font({ ...packageLines, stateFontName: 'Serif', stateFontStyle: 'bold' })).toEqual([
      14,
      700,
      false,
      'Serif',
    ]);
    // The stereotyped tier asks every param before the plain tier asks the first (SkinParam.java:461-478).
    expect(font({ 'packageFontSize<<foo>>': '30', stateFontSize: '20' }, STEREOTYPE)[0]).toBe(30);
    expect(font({ 'packageFontSize<<foo>>': '30', stateFontSize: '20' })[0]).toBe(20);
  });

  it('a stereotyped key wins over the plain one, and a stereotyped size that is not digits falls through', () => {
    const font = (lines: Record<string, string>): unknown[] =>
      describeFont(skinParam(lines).getFont(STEREOTYPE, false, FontParam.TIMING));
    const plain = { timingFontSize: '20', timingFontName: 'Serif', timingFontStyle: 'plain' };
    const own = { 'timingFontSize<<foo>>': '30', 'timingFontName<<foo>>': 'Courier', 'timingFontStyle<<foo>>': 'bold' };
    expect(font({ ...plain, ...own })).toEqual([30, 700, false, 'Courier']);
    expect(font({ ...plain, 'timingFontSize<<foo>>': 'x' })).toEqual([20, 400, false, 'Serif']);
  });

  it('family: the param, then the default, without surrounding quotes', () => {
    const family = (lines: Record<string, string>): unknown => fontOf(skinParam(lines), false, FontParam.TIMING)[3];
    expect(family({ timingFontName: '"Courier"' })).toBe('Courier');
    expect(family({ defaultFontName: 'Serif' })).toBe('Serif');
    expect(family({ timingFontName: 'Monospaced', defaultFontName: 'Serif' })).toBe('Monospaced');
  });

  it('face: bold and/or italic in any case, from the param, then the default', () => {
    const face = (lines: Record<string, string>): unknown[] =>
      fontOf(skinParam(lines), false, FontParam.TIMING).slice(1, 3);
    expect(face({ timingFontStyle: 'Bold' })).toEqual([700, false]);
    expect(face({ timingFontStyle: 'italic' })).toEqual([400, true]);
    expect(face({ timingFontStyle: 'bold italic' })).toEqual([700, true]);
    expect(face({ timingFontStyle: 'plain' })).toEqual([400, false]);
    expect(face({ defaultFontStyle: 'bold' })).toEqual([700, false]);
    // A named style replaces PACKAGE's bold default (SkinParam.java:549-562).
    expect(fontOf(skinParam({ packageFontStyle: 'plain' }), false, FontParam.PACKAGE)[1]).toBe(400);
  });
});

describe('SkinParam#getFontHtmlColor (SkinParam.java:503-525)', () => {
  const color = (lines: Record<string, string>, stereotype?: Stereotype): unknown =>
    paint(skinParam(lines).getFontHtmlColor(stereotype, FontParam.TIMING));

  it('the stereotyped key, the param, the default, then black', () => {
    expect(color({})).toBe('#000000');
    expect(color({ defaultFontColor: 'red' })).toBe('#FF0000');
    expect(color({ timingFontColor: 'blue', defaultFontColor: 'red' })).toBe('#0000FF');
    expect(color({ 'timingFontColor<<foo>>': 'red', timingFontColor: 'blue' }, STEREOTYPE)).toBe('#FF0000');
  });

  it('several params: the first with a colour', () => {
    const two = (lines: Record<string, string>): unknown =>
      paint(skinParam(lines).getFontHtmlColor(undefined, FontParam.STATE, FontParam.PACKAGE));
    expect(two({ packageFontColor: 'red', defaultFontColor: 'blue' })).toBe('#FF0000');
    expect(two({ stateFontColor: 'blue', packageFontColor: 'red' })).toBe('#0000FF');
  });

  it('an unknown colour is white', () => {
    expect(color({ timingFontColor: 'nosuchcolour' })).toBe('#FFFFFF');
  });
});

describe('SkinParam hyperlink members (SkinParam.java:325-331, 1077-1081)', () => {
  it('getHyperlinkColor is blue unless a line sets it', () => {
    expect(paint(skinParam().getHyperlinkColor())).toBe('#0000FF');
    expect(paint(skinParam({ hyperlinkColor: 'red' }).getHyperlinkColor())).toBe('#FF0000');
    expect(paint(skinParam({ hyperlinkColor: 'nosuchcolour' }).getHyperlinkColor())).toBe('#FFFFFF');
  });

  it('useUnderlineForHyperlink is null for `false` in any case, else the simple stroke', () => {
    expect(skinParam({ hyperlinkUnderline: 'False' }).useUnderlineForHyperlink()).toBeNull();
    expect(skinParam({ hyperlinkUnderline: 'no' }).useUnderlineForHyperlink()).toEqual(UStroke.simple());
    expect(skinParam().useUnderlineForHyperlink()).toEqual(UStroke.simple());
  });
});

describe('SkinParam values (SkinParam.java:221-232, 345-360)', () => {
  it('reads a key case-insensitively, trimmed, and null when absent', () => {
    const sp = skinParam({ DefaultFontSize: ' 20 ' });
    expect(sp.getValue('defaultfontsize')).toBe('20');
    expect(sp.getValue('nothing')).toBeNull();
    expect(sp.values().get('defaultfontsize')).toBe('20');
  });

  it('copyAllFrom overwrites by raw key', () => {
    const sp = skinParam();
    sp.copyAllFrom(new Map([['tabsize', '4']]));
    expect(sp.getTabSize()).toBe(4);
  });

  it('numeric members take digits only and otherwise their default', () => {
    expect([skinParam().getDpi(), skinParam({ dpi: '300' }).getDpi(), skinParam({ dpi: '0' }).getDpi()]).toEqual([
      96, 300, 96,
    ]);
    expect([skinParam().getTabSize(), skinParam({ tabsize: 'x' }).getTabSize()]).toEqual([8, 8]);
    expect(skinParam({ padding: '3.5' }).getPadding().getTop()).toBe(3.5);
    expect(skinParam({ padding: 'x' }).getPadding().getTop()).toBe(0);
    expect(skinParam().getPadding().getLeft()).toBe(0);
  });

  it('monospaced family, the md5 and size hacks, and no sprite of an unknown name', () => {
    expect(skinParam().getMonospacedFamily()).toBe('monospaced');
    expect(skinParam({ defaultMonospacedFontName: 'Courier' }).getMonospacedFamily()).toBe('Courier');
    expect(skinParam().getFromMd5('x')).toBeNull();
    expect(skinParam().transformStringForSizeHack('abc')).toBe('abc');
    expect(skinParam().getSprite('missing')).toBeNull();
  });

  it("getSprites is the source's own registry", () => {
    const sprites = createSpriteRegistry();
    const sp = new SkinParam({ style: createMindmapSkinParam({}), skinparam: new Map(), sprites });
    expect(sp.getSprites()).toBe(sprites);
  });
});

describe('SkinParam#guillemet (SkinParam.java:1089-1093)', () => {
  it('reads `skinparam guillemet`, else the default pair', () => {
    expect(skinParam().guillemet()).toEqual({ start: '«', end: '»' });
    expect(skinParam({ guillemet: 'false' }).guillemet()).toEqual({ start: '<<', end: '>>' });
  });
});

describe('SkinParam#getBackgroundColor (SkinParam.java:333-341, 390-415)', () => {
  it('is the skinparam, transparent for transparent/none, white for an unknown one, else the document style', () => {
    expect(paint(skinParam({ backgroundColor: '#EEEEEE' }).getBackgroundColor())).toBe('#EEEEEE');
    expect(paint(skinParam({ backgroundColor: 'nosuchcolour' }).getBackgroundColor())).toBe('#FFFFFF');
    for (const value of ['transparent', 'NONE'])
      expect((skinParam({ backgroundColor: value }).getBackgroundColor() as HColorSimple).isTransparent()).toBe(true);
    expect(paint(skinParam().getBackgroundColor())).toBe('#FFFFFF');
  });
});

describe('SkinParam style, colour set and atom ops', () => {
  it("has the source's current style builder and the shared colour set", () => {
    const style = createMindmapSkinParam({});
    const sp = new SkinParam({ style, skinparam: new Map(), sprites: createSpriteRegistry() });
    expect(sp.getCurrentStyleBuilder()).toBe(style.getCurrentStyleBuilder());
    expect(paint(sp.getIHtmlColorSet().getColorOrWhite('#FFC0CB'))).toBe('#FFC0CB');
  });

  it('the shared atom ops carry all four members, `isDrawable` included', () => {
    expect(Object.keys(skinParam().atomOps).sort()).toEqual([
      'calculateDimension',
      'drawU',
      'getStartingAltitude',
      'isDrawable',
    ]);
  });
});

describe('SkinParam#atomOps', () => {
  it("measures an atom without a font of its own at the root style's size", () => {
    const icon: CreoleAtom = { kind: 'inline', atom: { kind: 'openiconic', name: 'home', scale: 1 } };
    const bounder = new MeasurerStringBounder(new DeterministicMeasurer());
    const height = (size: number): number => {
      const style = createMindmapSkinParam({});
      style.executeStyle(`root { FontSize ${size} }`);
      const sp = new SkinParam({ style, skinparam: new Map(), sprites: createSpriteRegistry() });
      return sp.atomOps.calculateDimension(icon, bounder).getHeight();
    };
    expect(height(28) / height(14)).toBe(2);
  });
});

describe('SkinParam#options and #getHtmlColor', () => {
  it("options answers the source's map, and null for a key it has not", () => {
    const base = { style: createMindmapSkinParam({}), skinparam: new Map(), sprites: createSpriteRegistry() };
    const options = new SkinParam({ ...base, options: new Map([[OptionKey.DEBUG, 'false']]) }).options();
    expect(options.getValue(OptionKey.DEBUG)).toBe('false');
    expect(options.getValue(OptionKey.HANDWRITTEN)).toBeNull();
    expect(new SkinParam(base).options().getValue(OptionKey.DEBUG)).toBeNull();
  });

  it('getHtmlColor answers null, even for a colour a line sets', () => {
    expect(skinParam({ iconPrivateColor: 'red' }).getHtmlColor(ColorParam.iconPrivate, undefined, false)).toBeNull();
  });
});

describe('SkinParam#shadowing (SkinParam.java:782-801)', () => {
  it.each([
    [{}, true],
    [{ style: 'strictuml' }, false],
    [{ style: 'strictuml', shadowing: 'true' }, true],
    [{ shadowing: 'false' }, false],
    [{ shadowing: 'false', 'shadowing<<foo>>': 'true' }, true],
    [{ shadowing: 'true', 'shadowing<<foo>>': 'false' }, false],
  ])('%j is %s for <<foo>>', (lines: Record<string, string>, expected) => {
    expect(skinParam(lines).shadowing(STEREOTYPE)).toBe(expected);
  });
});

describe('SkinParam#getDefaultTextAlignment (SkinParam.java:750-758)', () => {
  it('answers the skinparam, else the default', () => {
    const alignment = (lines: Record<string, string>, by: HorizontalAlignment): HorizontalAlignment =>
      skinParam(lines).getDefaultTextAlignment(by);
    expect(alignment({}, HorizontalAlignment.LEFT)).toBe(HorizontalAlignment.LEFT);
    expect(alignment({ defaultTextAlignment: 'center' }, HorizontalAlignment.LEFT)).toBe(HorizontalAlignment.CENTER);
    expect(alignment({ defaultTextAlignment: 'bogus' }, HorizontalAlignment.RIGHT)).toBe(HorizontalAlignment.RIGHT);
  });
});

describe('SkinParam#strictUmlStyle (SkinParam.java:1006-1009)', () => {
  it('is `skinparam style strictuml` in any case', () => {
    expect(skinParam({ style: 'StrictUML' }).strictUmlStyle()).toBe(true);
    expect(skinParam({ style: 'uml2' }).strictUmlStyle()).toBe(false);
    expect(skinParam().strictUmlStyle()).toBe(false);
  });
});

describe('SkinParam#sheet (SkinParam.java:1304-1323)', () => {
  const FONT = { family: 'x', size: 10, color: '#000000', styles: new Set<FontStyle>() };

  it('answers a creole parser, one per font, alignment and mode', () => {
    const sp = skinParam();
    const sheet = sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL);
    expect(sheet).toBeInstanceOf(CreoleParser);
    expect(sp.sheet({ ...FONT }, HorizontalAlignment.LEFT, CreoleMode.FULL)).toBe(sheet);
    expect(sp.sheet(FONT, HorizontalAlignment.RIGHT, CreoleMode.FULL)).not.toBe(sheet);
    expect(sp.sheet({ ...FONT, size: 11 }, HorizontalAlignment.LEFT, CreoleMode.FULL)).not.toBe(sheet);
  });

  // FontConfiguration#equals, FontConfiguration.java:184-192.
  it.each([
    ['no hyperlink underline', { hyperlinkUnderlineStroke: null }],
    ['an extended colour', { extendedColor: '#FF0000' }],
    ['a font position', { fontPosition: FontPosition.EXPOSANT }],
    ['a hyperlink colour', { hyperlinkColor: '#FF0000' }],
    ['a family', { family: 'y' }],
    ['a colour', { color: '#FF0000' }],
    ['a style', { styles: new Set([FontStyle.BOLD]) }],
    ['a face', { fontFace: UFontFace.bold() }],
  ])('another font by %s has its own parser', (_name, change) => {
    const sp = skinParam();
    const sheet = sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL);
    expect(sp.sheet({ ...FONT, ...change }, HorizontalAlignment.LEFT, CreoleMode.FULL)).not.toBe(sheet);
  });

  it('another mode or stereotype font has its own parser', () => {
    const sp = skinParam();
    const sheet = sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL);
    expect(sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.SIMPLE_LINE)).not.toBe(sheet);
    expect(sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL, FONT)).not.toBe(sheet);
    // Without one, the stereotype font is the italic copy.
    const italic = { ...FONT, styles: new Set([FontStyle.ITALIC]) };
    expect(sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL, italic)).toBe(sheet);
  });

  it('the order of the styles does not matter', () => {
    const sp = skinParam();
    const styled = (...styles: FontStyle[]): unknown =>
      sp.sheet({ ...FONT, styles: new Set(styles) }, HorizontalAlignment.LEFT, CreoleMode.FULL);
    expect(styled(FontStyle.BOLD, FontStyle.WAVE)).toBe(styled(FontStyle.WAVE, FontStyle.BOLD));
  });

  it('the defaults written out are the same font', () => {
    const sp = skinParam();
    const written = { ...FONT, hyperlinkUnderlineStroke: UStroke.simple(), fontPosition: FontPosition.NORMAL };
    const sheet = sp.sheet(FONT, HorizontalAlignment.LEFT, CreoleMode.FULL);
    expect(sp.sheet(written, HorizontalAlignment.LEFT, CreoleMode.FULL)).toBe(sheet);
  });
});

describe('SkinParam#getCircledCharacterRadius (SkinParam.java:577-580)', () => {
  it('is a third of the circled character font plus 6, an integer division', () => {
    // `FontParam.CIRCLED_CHARACTER` is 17 (FontParam.java:57): 17 / 3 + 6.
    expect(skinParam().getCircledCharacterRadius()).toBe(11);
    expect(skinParam({ circledcharacterfontsize: '20' }).getCircledCharacterRadius()).toBe(12);
  });

  it('is `skinparam circledCharacterRadius` when the source names one', () => {
    expect(skinParam({ circledcharacterradius: '15' }).getCircledCharacterRadius()).toBe(15);
  });

  it('draws the character in bold Monospaced at 17 (FontParam.java:57)', () => {
    expect(fontOf(skinParam(), false, FontParam.CIRCLED_CHARACTER)).toEqual([17, 700, false, 'Monospaced']);
  });

  it('keeps its own family under `defaultFontName`, but takes the default size and style (SkinParam.java:494)', () => {
    const sp = skinParam({ defaultfontname: 'Verdana', defaultfontsize: '12', defaultfontstyle: 'italic' });
    expect(fontOf(sp, false, FontParam.CIRCLED_CHARACTER)).toEqual([12, 400, true, 'Monospaced']);
    expect(fontOf(sp, false, FontParam.STATE)).toEqual([12, 400, true, 'Verdana']);
  });

  it('takes the family `circledCharacterFontName` names', () => {
    const sp = skinParam({ defaultfontname: 'Verdana', circledcharacterfontname: 'Helvetica' });
    expect(fontOf(sp, false, FontParam.CIRCLED_CHARACTER)).toEqual([17, 700, false, 'Helvetica']);
  });
});
