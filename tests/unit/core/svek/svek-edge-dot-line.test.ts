/**
 * dsd T3 (D5): the ends `SvekEdge#appendLine` names, split for the seam into a bare node id and a port attribute: `h`
 * for a shielded node (`Bibliotekon#getNodeUid`), the encoded member port of a map row or a class member, and nothing
 * for a `usePortP` node, whose `P` the seam writes itself.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:417-430
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Bibliotekon.java:124-138
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/abel/Link.java:219-231
 */
import { describe, it, expect } from 'vitest';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { EntityPosition } from '../../../../src/core/abel/EntityPosition.js';
import type { DotInputEdge } from '../../../../src/core/graph-layout.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import { Ports } from '../../../../src/core/svek/Ports.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import { SvekEdgeLine } from '../../../../src/core/svek/svek-edge-line.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import type { SvekNodeImage } from '../../../../src/core/svek/SvekNode.js';
import { MEASURER, parseThroughPreprocessor } from '../../../helpers/legacy-activity-dot.js';
import { stubImage } from '../../../helpers/svek-node-image.js';
import { makeLeaf, makeWorld, type World } from '../abel/helpers.js';

const SB = new MeasurerStringBounder(MEASURER);
const SKIN_PARAM = parseThroughPreprocessor('@startuml\nA --> B\n@enduml\n').getSkinParam();

const PLAIN = stubImage(40, 20);
const SHIELDED = stubImage(40, 20, ShapeType.RECTANGLE, { getShield: () => new Margins(5, 5, 4, 4) });
const ROWS = stubImage(40, 20, ShapeType.RECTANGLE_HTML_FOR_PORTS, { getPorts: () => new Ports() });
const SHIELDED_ROWS = stubImage(40, 20, ShapeType.RECTANGLE_HTML_FOR_PORTS, {
  getPorts: () => new Ports(),
  getShield: () => new Margins(5, 5, 4, 4),
});

interface End {
  readonly image: SvekNodeImage;
  readonly member?: string;
  readonly leaf?: (world: World, name: string) => Entity;
}

/** `appendLine` of one link between two fresh leaves drawn by the given images. */
function edgeBetween(tail: End, head: End): { edge: DotInputEdge; a: Entity; b: Entity } {
  const world = makeWorld();
  const a = (tail.leaf ?? makeLeaf)(world, 'a');
  const b = (head.leaf ?? makeLeaf)(world, 'b');
  const link = new Link(
    undefined,
    world.diagram,
    SKIN_PARAM.getCurrentStyleBuilder(),
    a,
    b,
    new LinkType(LinkDecor.NONE, LinkDecor.NONE),
    LinkArg.noDisplay(1),
  );
  link.setPortMembers(tail.member, head.member);
  const bibliotekon = new Bibliotekon([link]);
  bibliotekon.createNode(a, tail.image, SB);
  bibliotekon.createNode(b, head.image, SB);
  const ctx = { diagramType: 'DESCRIPTION', skinParam: SKIN_PARAM, stringBounder: SB } as const;
  return { edge: new SvekEdgeLine('edge-0', link, ctx, bibliotekon).appendLine(false, SB), a, b };
}

describe('SvekEdge#appendLine ends (dsd T3)', () => {
  it('names two plain nodes by their uids, with no port', () => {
    const { edge, a, b } = edgeBetween({ image: PLAIN }, { image: PLAIN });
    expect([edge.from, edge.to]).toEqual([a.getUid(), b.getUid()]);
    expect(edge.attributes).not.toHaveProperty('tailport');
    expect(edge.attributes).not.toHaveProperty('headport');
  });

  it("a shielded head is the bare uid with headport 'h', and no tailport", () => {
    const { edge, b } = edgeBetween({ image: PLAIN }, { image: SHIELDED });
    expect(edge.to).toBe(b.getUid());
    expect(edge.attributes!.headport).toBe('h');
    expect(edge.attributes).not.toHaveProperty('tailport');
  });

  it('a link leaving a map row takes the encoded row as tailport', () => {
    const { edge, a } = edgeBetween({ image: ROWS, member: 'row' }, { image: PLAIN });
    expect(edge.from).toBe(a.getUid());
    expect(edge.attributes!.tailport).toBe(Ports.encodePortNameToId('row'));
    expect(edge.attributes).not.toHaveProperty('headport');
  });

  it("a row of a shielded map is `uid:h:p<md5>`: graphviz reads 'h' as the port", () => {
    const { edge, a } = edgeBetween({ image: SHIELDED_ROWS, member: 'row' }, { image: PLAIN });
    expect(edge.from).toBe(a.getUid());
    expect(edge.attributes!.tailport).toBe('h');
  });

  it("a port entity keeps its bare uid: the seam writes 'P' from the node's isPort", () => {
    const portLeaf = (world: World, name: string): Entity => {
      const leaf = makeLeaf(world, name);
      leaf.getEntityPosition = () => EntityPosition.PORTIN;
      return leaf;
    };
    const { edge, a } = edgeBetween({ image: PLAIN, leaf: portLeaf }, { image: PLAIN });
    expect(edge.from).toBe(a.getUid());
    expect(edge.attributes).not.toHaveProperty('tailport');
  });
});
