import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import type { ISkinParam } from '../../../../src/core/abel/ISkinParam.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { AbstractEntityDiagram } from '../../../../src/core/classdiagram/AbstractEntityDiagram.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import { PreprocessingArtifact } from '../../../../src/core/tim/PreprocessingArtifact.js';
import { MockSkinParam } from '../abel/helpers.js';

const FIXED_DOT_STRINGS = [
  'nodesep=.35;',
  'ranksep=0.8;',
  'edge [fontsize=11,labelfontsize=11];',
  'node [fontsize=11,height=.35,width=.55];',
];

/** Concrete harness: a stable pragma, and the protected members made callable. */
class TestEntityDiagram extends AbstractEntityDiagram {
  private readonly skinParam = new MockSkinParam();
  private readonly pragma: Pragma = Pragma.createEmpty();

  constructor() {
    super({}, 'DESCRIPTION', undefined, new PreprocessingArtifact());
  }

  getSkinParam(): ISkinParam {
    return this.skinParam;
  }
  override getPragma(): Pragma {
    return this.pragma;
  }
  dotStrings(): readonly string[] {
    return this.getDotStrings();
  }
  pack(): void {
    this.packSomePackage();
  }
}

function group(d: TestEntityDiagram, name: string): Entity {
  d.gotoGroup(undefined, d.quarkInContext(true, name), Display.getWithNewlines(d.getPragma(), name), GroupType.PACKAGE);
  return d.getCurrentGroup();
}

function leaf(d: TestEntityDiagram, name: string): Entity {
  const display = Display.getWithNewlines(d.getPragma(), name);
  return d.reallyCreateLeaf(undefined, d.quarkInContext(true, name), display, LeafType.DESCRIPTION, undefined);
}

/** `A { B { leaf c } }`, returning A, B and c. */
function nested(d: TestEntityDiagram): [Entity, Entity, Entity] {
  const a = group(d, 'A');
  const b = group(d, 'B');
  const c = leaf(d, 'c');
  d.endGroup();
  d.endGroup();
  return [a, b, c];
}

function firstLine(e: Entity): string {
  return String(e.getDisplay().get(0));
}

describe('AbstractEntityDiagram#packSomePackage', () => {
  it('packs a group holding one non-empty group and prefixes the child display', () => {
    const d = new TestEntityDiagram();
    const [a, b] = nested(d);
    d.pack();
    expect(a.isPacked()).toBe(true);
    expect(b.isPacked()).toBe(false);
    expect(firstLine(b)).toBe('A.B');
  });

  it('changes nothing on a second call', () => {
    const d = new TestEntityDiagram();
    const [a, b] = nested(d);
    d.pack();
    d.pack();
    expect(a.isPacked()).toBe(true);
    expect(firstLine(b)).toBe('A.B');
  });

  it('packs nothing when a link touches the group', () => {
    const d = new TestEntityDiagram();
    const [a, b, c] = nested(d);
    d.addLink(new Link(undefined, d, {}, a, c, new LinkType(LinkDecor.NONE, LinkDecor.NONE), LinkArg.noDisplay(1)));
    d.pack();
    expect(a.isPacked()).toBe(false);
    expect(firstLine(b)).toBe('B');
  });

  it('uses the namespace separator when the diagram has one', () => {
    const d = new TestEntityDiagram();
    const [, b] = nested(d);
    d.setNamespaceSeparator('::');
    d.pack();
    expect(firstLine(b)).toBe('A::B');
  });

  it('packs a chain from the outside in, rescanning until stable', () => {
    const d = new TestEntityDiagram();
    const a = group(d, 'A');
    const b = group(d, 'B');
    const c = group(d, 'C');
    leaf(d, 'x');
    d.endGroup();
    d.endGroup();
    d.endGroup();
    d.pack();
    expect([a.isPacked(), b.isPacked(), c.isPacked()]).toEqual([true, true, false]);
    expect(firstLine(b)).toBe('A.B');
    expect(firstLine(c)).toBe('A.B.C');
  });
});

describe('AbstractEntityDiagram#getDotStrings', () => {
  it('returns the four fixed lines without the graph-attributes pragma', () => {
    expect(new TestEntityDiagram().dotStrings()).toEqual(FIXED_DOT_STRINGS);
  });

  it('appends the graph-attributes pragma value', () => {
    const d = new TestEntityDiagram();
    d.getPragma().define('graphattributes', 'x=y');
    expect(d.dotStrings()).toEqual([...FIXED_DOT_STRINGS, 'x=y']);
  });
});

describe('AbstractEntityDiagram#getDescription', () => {
  it('counts the leaves', () => {
    const d = new TestEntityDiagram();
    nested(d);
    leaf(d, 'z');
    expect(d.getDescription()).toBe('(2 entities)');
  });
});
