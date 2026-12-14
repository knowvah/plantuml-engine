/**
 * dsd T10: what the core svek driver reads off a parsed description diagram beyond its entities and links: an anonymous
 * container's null display (`CommandPackageWithUSymbol.java:193-198`), the pragmas (`CommandPragma.java:116`) and
 * the notes a group keeps under kermor (`CommandFactoryNoteOnEntity.java:337-340`).
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { Position } from '../../../src/core/abel/Position.js';
import type { CucaDiagram } from '../../../src/core/cucadiagram/CucaDiagram.js';
import { PragmaKey } from '../../../src/core/skin/PragmaKey.js';
import { coreDotOf, descriptionDiagramOf } from '../../helpers/description-core-dot.js';

const groupNamed = (d: CucaDiagram, name: string): Entity => d.groups().find((g) => g.getName() === name)!;
const notesOf = (g: Entity, position: Position): string[][] =>
  g.getNotes(position).map((n) => n.getDisplay().asList().map(String));
const uidsOf = (d: CucaDiagram): string[] => d.leafs().map((e) => `${e.getName()}:${e.getUid()}`);

describe('an anonymous container', () => {
  it('has a null display, so its cluster prints no title', () => {
    const { graph, diagram } = coreDotOf(['cloud {', 'component A', '}']);
    expect(diagram.groups()[0]!.getDisplay().isNull).toBe(true);
    expect([graph.clusters![0]!.label, graph.clusters![0]!.labelWidth]).toEqual([undefined, undefined]);
  });

  it('gets its display from the raw text, so a written newline makes two lines', () => {
    const displayOf = (...lines: string[]): string[] =>
      descriptionDiagramOf(...lines, 'component A', '}')
        .groups()[0]!
        .getDisplay()
        .asList()
        .map(String);
    expect(displayOf('cloud "one\\ntwo" as C {')).toEqual(['one', 'two']);
    expect(displayOf('cloud "one\\ntwo" {')).toEqual(['one', 'two']);
    expect(displayOf('domain "one\\ntwo" as D {')).toEqual(['one', 'two']);
  });

  it('keeps its display when it has a name', () => {
    expect(coreDotOf(['cloud C {', 'component A', '}']).graph.clusters![0]!.label).toBe('[C]');
  });
});

describe('!pragma', () => {
  it('defines every name on the diagram, lower-cased, but svgsize', () => {
    const pragma = descriptionDiagramOf('!pragma Kermor on', '!pragma svginteractive true', 'component A').getPragma();
    expect([pragma.isTrue(PragmaKey.KERMOR), pragma.isTrue(PragmaKey.SVG_INTERACTIVE)]).toEqual([true, true]);
    const none = descriptionDiagramOf('!pragma svgsize 3 4', 'component A').getPragma();
    expect(none.isTrue(PragmaKey.KERMOR)).toBe(false);
  });

  it('reaches the kermor printer, and its ranksep minimum of 40', () => {
    const lines = ['component Z', 'cloud C {', 'component A', '}'];
    const { graph } = coreDotOf(['!pragma kermor on', ...lines]);
    expect([graph.kermor, graph.rankSep]).toEqual([true, 40]);
    expect(coreDotOf(lines).graph.kermor).toBeUndefined();
  });

  it('turns off again: the last one wins', () => {
    const d = descriptionDiagramOf('!pragma kermor on', '!pragma kermor off', 'component A');
    expect(d.getPragma().isTrue(PragmaKey.KERMOR)).toBe(false);
  });
});

describe('a note on a group under kermor', () => {
  const GROUP = ['cloud G {', 'component A', '}'];

  it('stays on the group: no leaf, no link, no tick', () => {
    const d = descriptionDiagramOf('!pragma kermor on', ...GROUP, 'note top of G : hello', 'component B');
    const without = descriptionDiagramOf('!pragma kermor on', ...GROUP, 'component B');
    expect(notesOf(groupNamed(d, 'G'), Position.TOP)).toEqual([['hello']]);
    expect(uidsOf(d)).toEqual(uidsOf(without));
    expect(d.getLinks()).toHaveLength(without.getLinks().length);
  });

  it('keeps one display line per body line', () => {
    const d = descriptionDiagramOf('!pragma kermor on', ...GROUP, 'note bottom of G', '  one', '  two', 'end note');
    expect(notesOf(groupNamed(d, 'G'), Position.BOTTOM)).toEqual([['one', 'two']]);
  });

  it('turns with the direction (Position.withRankdir)', () => {
    const d = descriptionDiagramOf('!pragma kermor on', 'left to right direction', ...GROUP, 'note left of G : hello');
    expect(notesOf(groupNamed(d, 'G'), Position.TOP)).toEqual([['hello']]);
  });

  it('is a leaf and a link without kermor', () => {
    const d = descriptionDiagramOf(...GROUP, 'note top of G : hello');
    expect(notesOf(groupNamed(d, 'G'), Position.TOP)).toEqual([]);
    expect(d.leafs().map((e) => e.getName())).toHaveLength(2);
  });
});

describe("a cluster's stereotype block", () => {
  const titleOf = (...lines: string[]): (number | undefined)[] => {
    const cluster = coreDotOf([...lines, 'component A', '}']).graph.clusters![0]!;
    return [cluster.titleTableWidth, cluster.titleTableHeight];
  };
  const PLAIN = titleOf('node N {');

  it('follows hide stereotype (CommandHideShowByGender.java:181-225)', () => {
    expect(titleOf('node N <<x>> {')).not.toEqual(PLAIN);
    expect(titleOf('hide stereotype', 'node N <<x>> {')).toEqual(PLAIN);
    expect(titleOf('hide <<x>> stereotype', 'node N <<x>> {')).toEqual(PLAIN);
    expect(titleOf('hide <<y>> stereotype', 'node N <<x>> {')).toEqual(titleOf('node N <<x>> {'));
    expect(titleOf('hide stereotype', 'show <<x>> stereotype', 'node N <<x>> {')).toEqual(titleOf('node N <<x>> {'));
  });

  it('wraps the label in the skinparam pair (Guillemet.java:51-68), none being the narrowest', () => {
    const widthOf = (value: string): number =>
      titleOf(`skinparam guillemet ${value}`, 'node N <<a long stereotype>> {')[0]!;
    const none = widthOf('none');
    expect(widthOf('other')).toBe(titleOf('node N <<a long stereotype>> {')[0]);
    expect(widthOf('[ ]')).toBeGreaterThan(none);
    expect(widthOf('false')).toBe(widthOf('<< >>'));
    expect(widthOf('false')).toBeGreaterThan(widthOf('other'));
  });

  it('keeps a title line of one unknown sprite as a blank line (StripeSimple.java:122-127, 228-236)', () => {
    expect(titleOf('node "N\\n<$nosuch>" as N {')).toEqual(titleOf('node "N\\n " as N {'));
  });

  it('leaves the stereotype alone for another portion', () => {
    expect(titleOf('hide members', 'node N <<x>> {')).toEqual(titleOf('node N <<x>> {'));
  });

  it('is the sprite a stereotype names, at its scale, in place of the label (ClusterHeader.java:198-200)', () => {
    const sprite = ['sprite $dot [4x30/16] {', ...Array.from({ length: 30 }, () => 'FFFF'), '}'];
    expect(titleOf(...sprite, 'node N <<$dot>> {')).toEqual([PLAIN[0], PLAIN[1]! + 30]);
    expect(titleOf(...sprite, 'node N <<$dot{scale=2}>> {')).toEqual([PLAIN[0], PLAIN[1]! + 60]);
  });
});
