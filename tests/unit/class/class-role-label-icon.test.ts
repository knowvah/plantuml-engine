/**
 * Role labels with a visibility icon (`RoleLabels#create`, upstream
 * a5731db447f). Every number is read off a probe of the pinned jar
 * (1.2026.11beta1) rendered through `scripts/oracle-render.sh`:
 *
 *   Company "1"/"-employer" o-- "0..*"/"+employees" Person
 *     tail role: `<text x="44.513" y="72.927">1</text>`, then
 *     `<rect x="56.5" y="66.816" width="6" height="6">` in
 *     `data-visibility-modifier="PRIVATE_FIELD"`, then
 *     `<text x="66.5" y="72.927" textLength="53.463">employer</text>`
 *     on the vertical line `M52.5,67 C… 52.5,124.04`.
 *   A /"-tailOnly" --> B (a role with no quantifier)
 *     `taillabel` table `WIDTH="55" HEIGHT="13"` = trunc(12 + 43.388).
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { classGraphOf } from '../../helpers/class-solved.js';
import { parseClassLines } from '../../helpers/class-parse.js';

const measurer = new DeterministicMeasurer();

describe('class rendering — role icons (probe of the jar)', () => {
  const svg = renderSync(
    '@startuml\nclass Company\nclass Person\nCompany "1"/"-employer" o-- "0..*"/"+employees" Person\n@enduml',
    { measurer },
  );

  it('wraps each role icon in its FIELD modifier group, drawn hollow', () => {
    expect(svg).toContain('data-visibility-modifier="PRIVATE_FIELD"');
    expect(svg).toContain('data-visibility-modifier="PUBLIC_FIELD"');
    expect(svg).not.toContain('data-visibility-modifier="PRIVATE_METHOD"');
  });

  it('draws the role text without its visibility character', () => {
    expect(svg).toMatch(/>employer</);
    expect(svg).toMatch(/>employees</);
    expect(svg).not.toMatch(/>-employer</);
  });
});

describe('a role standing in for the quantifier in the DOT', () => {
  function tailBox(end: string, ...commands: string[]): readonly (number | undefined)[] {
    const ast = parseClassLines('class A', 'class B', ...commands, `A ${end} --> B`);
    const { tailLabelWidth, tailLabelHeight } = classGraphOf(ast).edges[0]!.attributes!;
    return [tailLabelWidth, tailLabelHeight];
  }

  it('reserves the merged block: icon width added to the text width', () => {
    expect(tailBox('/"-tailOnly"')).toEqual([55, 13]);
  });

  it('reserves the text alone for a role without an icon', () => {
    expect(tailBox('/"tailOnly"')).toEqual([43, 13]);
  });

  it('never strips a quantifier: only a role carries the icon', () => {
    const width = Math.trunc(measurer.measure('-1', { family: 'SansSerif', size: 13 }).width);
    expect(tailBox('"-1"')).toEqual([width, 13]);
  });

  it('reserves the character as text when classAttributeIconSize is 0', () => {
    const width = Math.trunc(measurer.measure('-tailOnly', { family: 'SansSerif', size: 13 }).width);
    expect(tailBox('/"-tailOnly"', 'skinparam classAttributeIconSize 0')).toEqual([width, 13]);
  });
});
