import { describe, expect, it } from 'vitest';
import { Colors } from '../../../../src/core/abel/Colors.js';
import { CucaNote } from '../../../../src/core/abel/CucaNote.js';
import { DisplayPositioned } from '../../../../src/core/abel/DisplayPositioned.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { NoteLinkStrategy } from '../../../../src/core/abel/NoteLinkStrategy.js';
import { Position } from '../../../../src/core/abel/Position.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { HorizontalAlignment } from '../../../../src/core/klimt/geom/HorizontalAlignment.js';
import { VerticalAlignment } from '../../../../src/core/klimt/geom/VerticalAlignment.js';
import {
  AbstractClassOrObjectDiagram,
  type ClassOrObjectSkinParam,
} from '../../../../src/core/objectdiagram/AbstractClassOrObjectDiagram.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import { VisibilityModifier } from '../../../../src/core/skin/VisibilityModifier.js';
import { PreprocessingArtifact } from '../../../../src/core/tim/PreprocessingArtifact.js';
import { MockSkinParam } from '../abel/helpers.js';

const CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT = 10;

class TestSkinParam extends MockSkinParam implements ClassOrObjectSkinParam {
  constructor(private readonly iconSize: number) {
    super();
  }
  classAttributeIconSize(): number {
    return this.iconSize;
  }
}

/** Concrete harness (the cmde T1 `AbstractEntityDiagram` precedent). */
class T extends AbstractClassOrObjectDiagram {
  private readonly skinParam: TestSkinParam;
  private readonly pragma: Pragma = Pragma.createEmpty();

  constructor(iconSize = CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT) {
    super({}, 'CLASS', undefined, new PreprocessingArtifact());
    this.skinParam = new TestSkinParam(iconSize);
  }
  getSkinParam(): ClassOrObjectSkinParam {
    return this.skinParam;
  }
  override getPragma(): Pragma {
    return this.pragma;
  }
}

const NONE = new LinkType(LinkDecor.NONE, LinkDecor.NONE);
const EXTENDS = new LinkType(LinkDecor.EXTENDS, LinkDecor.NONE);

function leaf(d: T, name: string, type: LeafType = LeafType.CLASS): Entity {
  return d.reallyCreateLeaf(
    undefined,
    d.quarkInContext(true, name),
    Display.getWithNewlines(d.getPragma(), name),
    type,
    undefined,
  );
}

function link(d: T, a: Entity, b: Entity, length: number, type: LinkType = NONE, label = ''): Link {
  const l = new Link(
    undefined,
    d,
    d.getSkinParam().getCurrentStyleBuilder(),
    a,
    b,
    type,
    LinkArg.build(Display.getWithNewlines(d.getPragma(), label), length),
  );
  d.addLink(l);
  return l;
}

/** `name1->name2 {length}` per link, plus `invis` for invisible ones. */
function shape(d: T): string[] {
  return d
    .getLinks()
    .map(
      (l) =>
        `${l.getEntity1().getName()}->${l.getEntity2().getName()} {${l.getLength()}}${l.isInvis() ? ' invis' : ''}`,
    );
}

describe('AbstractClassOrObjectDiagram constructor', () => {
  it('sets the namespace separator to "."', () => {
    expect(new T().getNamespaceSeparator()).toBe('.');
  });
});

describe('AbstractClassOrObjectDiagram#associationClass (mode form)', () => {
  it('splits the couple through a point in their shared parent and links the associated class', () => {
    const d = new T();
    const a = leaf(d, 'A');
    const b = leaf(d, 'B');
    const c = leaf(d, 'C');
    link(d, a, b, 2, EXTENDS, 'lbl');
    const before = d.getUniqueSequenceValue();

    expect(d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL)).toBe(true);

    expect(shape(d)).toEqual([
      'A->apoint' + String(before + 1) + ' {2}',
      `apoint${before + 1}->B {2}`,
      `apoint${before + 1}->C {1}`,
    ]);
    const point = d.getLinks()[0]?.getEntity2() as Entity;
    expect(point.getLeafType()).toBe(LeafType.POINT_FOR_ASSOCIATION);
    expect(point.getQuark().getParent()).toBe(a.getQuark().getParent());
    expect(d.getLinks()[0]?.getType().getDecor1()).toBe(EXTENDS.getPart2().getDecor1());
    expect(d.getLinks()[1]?.getType().getDecor2()).toBe(EXTENDS.getPart1().getDecor2());
    expect(String(d.getLinks()[0]?.getLabel().get(0))).toBe('lbl');
    expect(Display.isNull(d.getLinks()[1]?.getLabel())).toBe(true);
  });

  it('mode 2 points the associated link from the associated class to the point', () => {
    const d = new T();
    const [a, b, c] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C')];
    link(d, a, b, 2);
    d.associationClass(undefined, 2, a, b, c, NONE, Display.NULL);
    expect(shape(d)[2]).toMatch(/^C->apoint\d+ \{1\}$/);
  });

  it('a length-1 couple gives the associated link length 2 and splits the note HALF_PRINTED', () => {
    const d = new T();
    const [a, b, c] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C')];
    const l = link(d, a, b, 1);
    l.addNote(CucaNote.build(Display.getWithNewlines(d.getPragma(), 'n'), Position.TOP, Colors.empty()));
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    const links = d.getLinks();
    expect(links.map((x) => x.getLength())).toEqual([1, 1, 2]);
    expect(links[0]?.getNote()?.getStrategy()).toBe(NoteLinkStrategy.HALF_PRINTED_FULL);
    expect(links[1]?.getNote()?.getStrategy()).toBe(NoteLinkStrategy.HALF_NOT_PRINTED);
  });

  it('a length-2 couple keeps length 1 and moves the note NORMAL onto the first half only', () => {
    const d = new T();
    const [a, b, c] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C')];
    const l = link(d, a, b, 2);
    l.addNote(CucaNote.build(Display.getWithNewlines(d.getPragma(), 'n'), Position.TOP, Colors.empty()));
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    const links = d.getLinks();
    expect(links[2]?.getLength()).toBe(1);
    expect(links[0]?.getNote()?.getStrategy()).toBe(NoteLinkStrategy.NORMAL);
    expect(links[1]?.getNote()).toBeUndefined();
  });

  it('a self couple of length 2 gives the associated link length 2', () => {
    const d = new T();
    const [a, c] = [leaf(d, 'A'), leaf(d, 'C')];
    link(d, a, a, 2);
    d.associationClass(undefined, 1, a, a, c, NONE, Display.NULL);
    expect(d.getLinks().map((x) => x.getLength())).toEqual([2, 2, 2]);
  });

  it('with no existing link, splits a fresh length-2 NONE link', () => {
    const d = new T();
    const [a, b, c] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C')];
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    expect(d.getLinks().map((x) => x.getLength())).toEqual([2, 2, 1]);
  });

  it('the second association on a length-1 couple re-lengths the first and adds the invisible point link', () => {
    const d = new T();
    const [a, b, c, e] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C'), leaf(d, 'E')];
    link(d, a, b, 1);
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    const [first1, first2, firstAssoc] = d.getLinks();
    expect(d.associationClass(undefined, 1, a, b, e, NONE, Display.NULL)).toBe(true);
    expect(first1?.getLength()).toBe(2);
    expect(first2?.getLength()).toBe(2);
    expect(firstAssoc?.getLength()).toBe(1);

    const names = shape(d);
    const p1 = first1?.getEntity2().getName() as string;
    const p2 = d
      .getLinks()
      .find((x) => x.getEntity2() === e)
      ?.getEntity1()
      .getName() as string;
    // createInSecond's foundLink finds no A-B link (the halves join A and B to the point), so it builds a fresh one.
    expect(names).toEqual([
      `A->${p1} {2}`,
      `${p1}->B {2}`,
      `A->${p2} {2}`,
      `${p2}->B {2}`,
      `C->${p1} {1}`,
      `${p2}->E {1}`,
      `${p1}->${p2} {1} invis`,
    ]);
  });

  it('refuses a third association on the same couple', () => {
    const d = new T();
    const [a, b, c, e, f] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C'), leaf(d, 'E'), leaf(d, 'F')];
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    d.associationClass(undefined, 1, b, a, e, NONE, Display.NULL);
    const count = d.getLinks().length;
    expect(d.associationClass(undefined, 1, a, b, f, NONE, Display.NULL)).toBe(false);
    expect(d.getLinks().length).toBe(count);
  });

  it('builds the point in context when the couple has different parents', () => {
    const d = new T();
    const a = leaf(d, 'A');
    d.gotoGroup(undefined, d.quarkInContext(true, 'P'), Display.getWithNewlines(d.getPragma(), 'P'), GroupType.PACKAGE);
    const b = leaf(d, 'B');
    const c = leaf(d, 'C');
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    const point = d.getLinks()[0]?.getEntity2() as Entity;
    expect(point.getQuark().getParent()?.getName()).toBe('P');
  });
});

describe('AbstractClassOrObjectDiagram#associationClass (four-entity form)', () => {
  it('builds two points in the current group, splits both couples and links the points', () => {
    const d = new T();
    const [a, b, c, e] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C'), leaf(d, 'E')];
    link(d, b, a, 1);
    const result = d.associationClass(undefined, a, b, c, e, NONE, Display.getWithNewlines(d.getPragma(), 'x'));
    expect(result.isOk()).toBe(true);
    const names = shape(d);
    expect(names).toHaveLength(5);
    expect(names[0]).toMatch(/^B->apoint\d+ \{1\}$/);
    expect(names[1]).toMatch(/^apoint\d+->A \{1\}$/);
    expect(names[2]).toMatch(/^C->apoint\d+ \{2\}$/);
    expect(names[4]).toMatch(/^apoint\d+->apoint\d+ \{1\}$/);
    expect(String(d.getLinks()[4]?.getLabel().get(0))).toBe('x');
  });

  it('swaps the real ends of an inverted existing link', () => {
    const d = new T();
    const [a, b, c, e] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C'), leaf(d, 'E')];
    d.addLink(link(d, a, b, 1).getInv());
    d.removeLink(d.getLinks()[0] as Link);
    d.associationClass(undefined, a, b, c, e, NONE, Display.NULL);
    expect(shape(d)[0]).toMatch(/^A->apoint\d+ \{1\}$/);
  });

  it('returns the error when a couple already has an association point', () => {
    const d = new T();
    const [a, b, c, e] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C'), leaf(d, 'E')];
    d.associationClass(undefined, 1, a, b, c, NONE, Display.NULL);
    const result = d.associationClass(undefined, a, b, c, e, NONE, Display.NULL);
    expect(result.isOk()).toBe(false);
    expect(result.getError()).toBe('Cannot link two associations points');
  });
});

describe('AbstractClassOrObjectDiagram#insertBetween', () => {
  it('replaces the link by two through the node, splitting the quantifiers', () => {
    const d = new T();
    const [a, b, n] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'N')];
    const l = new Link(
      undefined,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      a,
      b,
      EXTENDS,
      LinkArg.build(Display.getWithNewlines(d.getPragma(), '+lbl'), 2, false)
        .withQuantifier('q1', 'q2')
        .withDistanceAngle('3', '40'),
    );
    d.addLink(l);
    expect(d.insertBetween(undefined, a, b, n)).toBe(true);
    expect(shape(d)).toEqual(['A->N {2}', 'N->B {2}']);
    const [l1, l2] = d.getLinks() as [Link, Link];
    expect([l1.getQuantifier1(), l1.getQuantifier2(), l2.getQuantifier1(), l2.getQuantifier2()]).toEqual([
      'q1',
      undefined,
      undefined,
      'q2',
    ]);
    expect([l1.getLabeldistance(), l1.getLabelangle()]).toEqual(['3', '40']);
    expect(l1.getType()).toBe(EXTENDS);
    expect(l1.getVisibilityModifier()).toBe(VisibilityModifier.PUBLIC_METHOD);
  });

  it('passes classAttributeIconSize() > 0 as LinkArg.build`s third argument', () => {
    const d = new T(0);
    const [a, b, n] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'N')];
    const raw = LinkArg.build(Display.getWithNewlines(d.getPragma(), '+lbl'), 1, false);
    d.addLink(new Link(undefined, d, d.getSkinParam().getCurrentStyleBuilder(), a, b, NONE, raw));
    d.insertBetween(undefined, a, b, n);
    expect(d.getLinks()[0]?.getVisibilityModifier()).toBeUndefined();
  });

  it('returns false and changes nothing without a link', () => {
    const d = new T();
    const [a, b, n] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'N')];
    expect(d.insertBetween(undefined, a, b, n)).toBe(false);
    expect(d.getLinks()).toHaveLength(0);
  });

  it('splits the last of two links between the couple', () => {
    const d = new T();
    const [a, b, n] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'N')];
    link(d, a, b, 1, NONE, 'first');
    link(d, b, a, 1, NONE, 'second');
    d.insertBetween(undefined, a, b, n);
    expect(d.getLinks().map((l) => String(l.getLabel().get(0)))).toEqual(['first', 'second', 'second']);
    expect(shape(d)).toEqual(['A->B {1}', 'A->N {1}', 'N->B {1}']);
  });
});

describe('AbstractClassOrObjectDiagram#getNbOfHozizontalLollipop', () => {
  it('counts the length-1 links to a lollipop', () => {
    const d = new T();
    const a = leaf(d, 'A');
    const l1 = leaf(d, 'L1', LeafType.LOLLIPOP_FULL);
    const l2 = leaf(d, 'L2', LeafType.LOLLIPOP_HALF);
    const l3 = leaf(d, 'L3', LeafType.LOLLIPOP_FULL);
    const b = leaf(d, 'B');
    link(d, a, l1, 1);
    link(d, l2, a, 1);
    link(d, a, l3, 2);
    link(d, a, b, 1);
    expect(d.getNbOfHozizontalLollipop(a)).toBe(2);
  });

  it('throws on a lollipop', () => {
    const d = new T();
    expect(() => d.getNbOfHozizontalLollipop(leaf(d, 'L', LeafType.LOLLIPOP_HALF))).toThrow('IllegalArgumentException');
  });
});

describe('AbstractClassOrObjectDiagram#setLegend', () => {
  const legend = DisplayPositioned.none(HorizontalAlignment.LEFT, VerticalAlignment.TOP);

  it('lands on the current group when it is not root', () => {
    const d = new T();
    d.gotoGroup(undefined, d.quarkInContext(true, 'P'), Display.getWithNewlines(d.getPragma(), 'P'), GroupType.PACKAGE);
    d.setLegend(legend);
    expect(d.getCurrentGroup().getLegend()).toBe(legend);
    expect(d.getLegend()).not.toBe(legend);
  });

  it('lands on the diagram at root', () => {
    const d = new T();
    d.setLegend(legend);
    expect(d.getLegend()).toBe(legend);
    expect(d.getRootGroup().getLegend()).toBeUndefined();
  });
});
