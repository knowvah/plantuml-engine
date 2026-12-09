/**
 * `StateSkinParam`, the state engine's slice of `SkinParam`: its background lookup and the members the state engine
 * does not reach yet.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:333-341, 390-415
 */
import { describe, expect, it } from 'vitest';
import type { HColor } from '../../../src/core/abel/Colors.js';
import { HColorSimple } from '../../../src/core/klimt/color/HColorSimple.js';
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

describe('StateSkinParam#getBackgroundColor (SkinParam.java:333-341, 390-415)', () => {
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

describe('StateSkinParam members the state engine does not reach yet', () => {
  it.each([
    ['getFontHtmlColor', () => skinParamOf().getFontHtmlColor(undefined)],
    ['getFont', () => skinParamOf().getFont(undefined, false)],
    ['getHyperlinkColor', () => skinParamOf().getHyperlinkColor()],
    ['useUnderlineForHyperlink', () => skinParamOf().useUnderlineForHyperlink()],
  ])('%s throws an unported error naming the member', (member, call) => {
    expect(call).toThrow(`unported: SkinParam#${member} is not reached by the state engine yet`);
  });
});
