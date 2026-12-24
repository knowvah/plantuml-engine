/**
 * `SkinParam` as a state diagram answers it: its background lookup, and its font and hyperlink members.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:333-341, 390-415
 */
import { describe, expect, it } from 'vitest';
import type { HColor } from '../../../src/core/abel/Colors.js';
import { FontParam } from '../../../src/core/abel/ISkinParam.js';
import { HColorSimple } from '../../../src/core/klimt/color/HColorSimple.js';
import { UFontFace } from '../../../src/core/klimt/font/UFont.js';
import { UStroke } from '../../../src/core/klimt/UStroke.js';
import { parseStyledState } from '../../helpers/state-style-source.js';

/** The background `SkinParam#getBackgroundColor` answers for a diagram with `skinparam` line `line`. */
function backgroundOf(line: string): string {
  const ast = parseStyledState(`@startuml\n${line}\nstate A\n@enduml`);
  const color: HColor = ast.diagram!.getSkinParam().getBackgroundColor();
  if (!(color instanceof HColorSimple)) throw new Error('expected a plain colour');
  return color.asString();
}

function skinParamOf() {
  return parseStyledState('@startuml\nstate A\n@enduml').diagram!.getSkinParam();
}

describe('SkinParam#getBackgroundColor (SkinParam.java:333-341, 390-415)', () => {
  it('reads backgroundColor through getColorOrWhite', () => {
    expect(backgroundOf('skinparam backgroundColor #112233')).toBe('#112233');
  });

  // A later `<style>` sets the document background the fallback reads: the skinparam must answer before it.
  const LATER_STYLE = '<style>\ndocument {\n  BackGroundColor #445566\n}\n</style>';

  it('reads none and transparent as transparent', () => {
    expect(backgroundOf(`skinparam backgroundColor none\n${LATER_STYLE}`)).toBe('transparent');
    expect(backgroundOf(`skinparam backgroundColor Transparent\n${LATER_STYLE}`)).toBe('transparent');
  });

  it('reads an unknown colour as white, not as unset: the document style is not consulted', () => {
    expect(backgroundOf(`skinparam backgroundColor notacolor\n${LATER_STYLE}`)).toBe('#FFFFFF');
  });

  it("falls back to the document style's BackGroundColor when unset", () => {
    expect(backgroundOf("' no skinparam")).toBe('#FFFFFF');
    expect(backgroundOf('<style>\ndocument {\n  BackGroundColor #445566\n}\n</style>')).toBe('#445566');
  });
});

describe('SkinParam font and hyperlink members (SkinParam.java:325-331, 461-575, 1077-1081)', () => {
  const PARAMS = [FontParam.STATE, FontParam.PACKAGE] as const;

  it('getFontHtmlColor is black', () => {
    expect((skinParamOf().getFontHtmlColor(undefined, ...PARAMS) as HColorSimple).asString()).toBe('#000000');
  });

  it("getFont is STATE's SansSerif 14, normal even in a title (FontParam.java:101, 169-171)", () => {
    const font = skinParamOf().getFont(undefined, true, ...PARAMS);
    expect([font.getFontStack().getFullDefinition(), font.getSize()]).toEqual(['SansSerif', 14]);
    expect(font.getFontFace()).toEqual(UFontFace.normal());
  });

  it('getHyperlinkColor is blue', () => {
    expect((skinParamOf().getHyperlinkColor() as HColorSimple).asString()).toBe('#0000FF');
  });

  it('useUnderlineForHyperlink is the simple stroke', () => {
    expect(skinParamOf().useUnderlineForHyperlink()).toEqual(UStroke.simple());
  });
});
