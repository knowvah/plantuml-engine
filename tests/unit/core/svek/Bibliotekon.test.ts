/**
 * sdc T3: the svek pass registry. `addLine`'s `first` ordering into `lines0`/`lines1`, and `getNodeUid`'s three arms.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Bibliotekon.java:87-138
 */
import { describe, it, expect } from 'vitest';
import { IllegalArgumentException, IllegalStateException } from '../../../../src/core/real/AbstractReal.js';
import { Bibliotekon, type BibliotekonLine } from '../../../../src/core/svek/Bibliotekon.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { stubImage } from '../../../helpers/svek-node-image.js';
import { getSpecialPointId } from '../../../../src/core/svek/Cluster.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { makeWorld, makeLeaf, makeGroup, type World } from '../abel/helpers.js';

function makeLink(world: World, e1: Entity, e2: Entity): Link {
  return new Link(
    undefined,
    world.diagram,
    { mock: 'sb' },
    e1,
    e2,
    new LinkType(LinkDecor.NONE, LinkDecor.NONE),
    LinkArg.noDisplay(2),
  );
}

/** A line between two entities, of a given link length, with or without a note label. */
function line(
  name: string,
  from: Entity,
  to: Entity,
  length: number,
  noteLabel = false,
  link?: Link,
): BibliotekonLine & { name: string } {
  const self = {
    name,
    getLength: () => length,
    hasNoteLabelText: () => noteLabel,
    sameConnections: (other: BibliotekonLine) => {
      const o = other as typeof self;
      return (o.from === from && o.to === to) || (o.from === to && o.to === from);
    },
    isLinkFromOrTo: (entity: Entity) => entity === from || entity === to,
    isLink: (other: Link) => other === link,
    from,
    to,
  };
  return self;
}

const SB = { mock: 'sb' } as never;

const names = (lines: readonly BibliotekonLine[]): string[] =>
  lines.map((l) => (l as unknown as { name: string }).name);

describe('Bibliotekon#addLine (Bibliotekon.java:87-114)', () => {
  it('puts length-1 lines in lines0, others in lines1, every line in allLines', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    bib.addLine(line('ab1', a, b, 1));
    bib.addLine(line('ab2', a, b, 1));
    bib.addLine(line('bc', b, c, 2));
    expect(names(bib.lines0())).toEqual(['ab1', 'ab2']);
    expect(names(bib.lines1())).toEqual(['bc']);
    expect(names(bib.allLines())).toEqual(['ab1', 'ab2', 'bc']);
  });

  it('inserts a note-labelled length-1 line before the first unlabelled line with the same connections', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    bib.addLine(line('bc', b, c, 1));
    bib.addLine(line('ab', a, b, 1));
    bib.addLine(line('ba-noted', b, a, 1, true));
    bib.addLine(line('ca-noted', c, a, 1, true));
    expect(names(bib.lines0())).toEqual(['bc', 'ba-noted', 'ab', 'ca-noted']);
    expect(names(bib.lines1())).toEqual([]);
  });

  it('getAllLineConnectedTo keeps allLines order', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    bib.addLine(line('bc', b, c, 2));
    bib.addLine(line('ab', a, b, 1));
    expect(names(bib.getAllLineConnectedTo(b))).toEqual(['bc', 'ab']);
    expect(names(bib.getAllLineConnectedTo(a))).toEqual(['ab']);
  });
});

describe('Bibliotekon#getNodeUid (Bibliotekon.java:124-138)', () => {
  it("returns the node's uid, with :h when the node is shielded", () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    bib.createNode(a, stubImage(10, 10), SB);
    bib.createNode(b, stubImage(10, 10, undefined, { getShield: () => new Margins(1, 2, 3, 4) }), SB);
    expect(bib.getNodeUid(a)).toBe(a.getUid());
    expect(bib.getNodeUid(b)).toBe(`${b.getUid()}:h`);
  });

  it("returns a group's special point id when the group has no node", () => {
    const world = makeWorld();
    const g = makeGroup(world, 'g');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    expect(bib.getNodeUid(g)).toBe(getSpecialPointId(g));
    expect(bib.getNodeUid(g)).toBe(`za${g.getUid()}`);
  });

  it('throws IllegalStateException for a leaf with no node', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    expect(() => new Bibliotekon<BibliotekonLine>([]).getNodeUid(a)).toThrow(IllegalStateException);
  });
});

describe('Bibliotekon node registry (Bibliotekon.java:140-220)', () => {
  it('reports width overruns and maxX in node insertion order', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const bib = new Bibliotekon<BibliotekonLine>([]);
    const na = bib.createNode(a, stubImage(40, 10), SB);
    const nb = bib.createNode(b, stubImage(60, 10), SB);
    nb.moveDelta(50, 0);
    expect(bib.getWarningOrError(100)).toBe('b is overpassing the width limit.\n');
    expect([...bib.getMaxX()]).toEqual([
      ['a', 40],
      ['b', 110],
    ]);
    expect(bib.allNodes()).toEqual([na, nb]);
    expect(bib.getNode(b)).toBe(nb);
    expect(bib.getLeaf(nb)).toBe(b);
    expect(() => bib.getLeaf(new Bibliotekon<BibliotekonLine>([]).createNode(a, stubImage(1, 1), SB))).toThrow(
      IllegalArgumentException,
    );
  });

  it('getColorSequence starts at 2 (ColorSequence.java:40-48)', () => {
    const seq = new Bibliotekon<BibliotekonLine>([]).getColorSequence();
    expect([seq.getValue(), seq.getValue()]).toEqual([2, 3]);
  });
});

describe('Bibliotekon link lookups (Bibliotekon.java:195-212)', () => {
  it('getLine finds the line of a link and throws for an unknown one', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const ab = makeLink(world, a, b);
    const bib = new Bibliotekon<BibliotekonLine>([ab]);
    const l = line('ab', a, b, 2, false, ab);
    bib.addLine(l);
    expect(bib.getLine(ab)).toBe(l);
    expect(() => bib.getLine(makeLink(world, b, a))).toThrow(IllegalArgumentException);
  });

  it("getOnlyOther returns the first link's other end, or undefined", () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const d = makeLeaf(world, 'd');
    const bib = new Bibliotekon<BibliotekonLine>([makeLink(world, a, b), makeLink(world, c, a)]);
    expect(bib.getOnlyOther(a)).toBe(b);
    expect(bib.getOnlyOther(c)).toBe(a);
    expect(bib.getOnlyOther(d)).toBeUndefined();
  });
});
