/**
 * Each optional part of a relationship line, on the record `parseRelationshipWithArrow` returns (ports, qualifiers,
 * length, weight, `swapDirection`) and on the core link `CommandLinkClass#executeArg` builds from it.
 */
import { describe, it, expect } from 'vitest';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { parsedLink } from '../../helpers/class-link-view.js';
import { parseRelationshipLine } from '../../helpers/class-relationship-line.js';

const color = (name: string): unknown => HColorSet.instance().getColor(name);

describe('a relationship line with every optional part', () => {
  const LINE =
    '@2.5 A [Q1] "1"/roleA <-[#blue,thickness=3]- "0..*"/roleB [Q2] B::member [[http://x]] <<tag>> : mylabel';

  it('the record holds the ports, qualifiers, length, weight and swap', () => {
    expect(parseRelationshipLine('@2.5 A [Q1] <-- [Q2] B::member : mylabel')).toEqual({
      from: 'B',
      to: 'A',
      type: 'association',
      length: 2,
      weight: 2.5,
      swapDirection: true,
      fromPort: 'member',
      fromQualifier: 'Q2',
      toQualifier: 'Q1',
    });
  });

  it('a line with none of them leaves the record bare', () => {
    expect(parseRelationshipLine('A --> B')).toEqual({ from: 'A', to: 'B', type: 'association', length: 2 });
  });

  it('the core link holds the quantifiers, roles, kals, label, weight and style in written order', () => {
    const { link } = parsedLink(LINE);
    expect([link.getQuantifier1(), link.getQuantifier2()]).toEqual(['1', '0..*']);
    expect([link.getRole1(), link.getRole2()]).toEqual(['roleA', 'roleB']);
    expect([link.getLinkArg().getKal1(), link.getLinkArg().getKal2()]).toEqual(['Q1', 'Q2']);
    expect([link.getPortName1(), link.getPortName2()]).toEqual([undefined, 'member']);
    expect([...link.getLabel()].map(String)).toEqual(['mylabel']);
    expect([link.getLength(), link.getWeight()]).toEqual([2, 2.5]);
    expect(link.getType().getStyle().toString()).toBe('NORMAL(3.0)');
    expect(link.getSpecificColor()).toEqual(color('blue'));
    expect(link.getUrl()?.getUrl()).toBe('http://x');
    expect(link.getStereotype()?.getLabels({ start: '', end: '' })).toEqual(['tag']);
  });

  it('norank and single set the constraint and the dedup flag', () => {
    const { rel, link } = parsedLink('A::a1 <|-[norank,single]- B::b1');
    expect([rel.fromPort, rel.toPort]).toEqual(['b1', 'a1']);
    expect([link.isSingle(), link.isConstraint()]).toEqual([true, false]);
    expect([link.getEntity1().getName(), link.getEntity2().getName()]).toEqual(['A', 'B']);
  });
});

/** `CommandLinkClass.java:376-377`: `setColors` for the trailing `#color` spec, then `applyStyle` for the bracket. */
describe('S-4 (cdd2-T7) — a trailing #color spec colours the link', () => {
  it.each([
    ['research .. correlations #Green : "label"', 'Green', 'label'],
    ['cl1 --> cl2 #red;text:blue : foo3', 'red', 'foo3'],
    ['A -[#blue]-> B #red', 'blue', undefined],
  ] as const)('%s', (line, name, label) => {
    const { link, view } = parsedLink(line);
    expect(link.getSpecificColor()).toEqual(color(name));
    expect(view.label).toBe(label);
  });

  it('a line with no colour has none', () => {
    expect(parsedLink('A --> B').link.getSpecificColor()).toBeUndefined();
  });
});
