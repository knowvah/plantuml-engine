/**
 * cdd3-T10 (S-4t): a relationship's trailing `#color[;key:color]` spec is
 * tokenized by `Colors(String, HColorSet, ColorType)` (`klimt/color/
 * Colors.java:95-124`) keyed to `ColorType.LINE` (`CommandLinkClass.java:
 * 173-174`); `SvekEdge.java:260-262` mutes the label font with the TEXT
 * entry (`FontConfiguration#mute`, `klimt/font/FontConfiguration.java:195-
 * 201`), and `SvekEdge.java:884-885` reads `getColor(ARROW, LINE)`.
 */
import { describe, it, expect } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { parsedLink } from '../../helpers/class-link-view.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const color = (name: string): unknown => HColorSet.instance().getColor(name);

/** What `spec`, trailing a link, leaves under ARROW-else-LINE (`SvekEdge.java:884-885`) and TEXT (`:260-262`). */
function colorsOf(spec: string, arrow = '-->'): readonly unknown[] {
  const colors = parsedLink(`A ${arrow} B ${spec}`).link.getColors();
  return [colors.getColor(ColorType.ARROW, ColorType.LINE), colors.getColor(ColorType.TEXT)];
}

describe('a trailing colour spec on the core link (Colors.java:95-124, mainType LINE)', () => {
  it.each([
    ['', undefined, undefined],
    ['#red;text:blue', 'red', 'blue'],
    ['#line.dashed;text:777', undefined, '777'],
    ['#line:yellow', 'yellow', undefined],
    ['#blue;line.bold:purple', 'purple', undefined],
    ['#blue;shadowing:true', 'blue', undefined],
  ] as const)('%j: line %s, text %s', (spec, line, text) => {
    expect(colorsOf(spec)).toEqual([line, text].map((name) => (name === undefined ? undefined : color(name))));
  });

  it('a bracket colour owns the line and the spec keeps the text colour (CommandLinkClass.java:376-377)', () => {
    expect(colorsOf('#blue;text:red : x', '-[#green]->')).toEqual([color('green'), color('red')]);
  });
});

describe('link label drawn in the muted font colour (SvekEdge.java:260-262)', () => {
  it('fills the label text with text:COLOR (xoxuni `cl1 --> cl2 #red;text:blue : foo3`)', () => {
    const svg = renderSync('@startuml\nclass cl1\nclass cl2\ncl1 --> cl2 #red;text:blue : foo3\n@enduml', {
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toMatch(/<text[^>]*fill="#00F"[^>]*>foo3<\/text>/);
  });

  it('keeps the default label fill without a text: token', () => {
    const svg = renderSync('@startuml\nclass cl1\nclass cl2\ncl1 --> cl2 #red : foo3\n@enduml', {
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toMatch(/<text[^>]*fill="#000"[^>]*>foo3<\/text>/);
  });
});
