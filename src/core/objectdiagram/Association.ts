/**
 * `Association`: the inner class of `AbstractClassOrObjectDiagram`, in its own file for the 500-line cap (the
 * `CucaDiagramBase` precedent). The Java inner class reads its outer instance (`AbstractClassOrObjectDiagram.this`);
 * here the diagram is the first constructor argument. Module-internal to `objectdiagram/`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/AbstractClassOrObjectDiagram.java:208-350
 */
import type { Entity } from '../abel/Entity.js';
import { LeafType } from '../abel/LeafType.js';
import { Link } from '../abel/Link.js';
import { LinkArg } from '../abel/LinkArg.js';
import { NoteLinkStrategy } from '../abel/NoteLinkStrategy.js';
import { LinkDecor } from '../decoration/LinkDecor.js';
import { LinkType } from '../decoration/LinkType.js';
import { Display } from '../klimt/creole/Display.js';
import type { LineLocation } from '../tim/LineLocation.js';
import type { AbstractClassOrObjectDiagram } from './AbstractClassOrObjectDiagram.js';

/** The prefix of every association point's unique id. @see AbstractClassOrObjectDiagram.java:120,226 */
export const APOINT = 'apoint';

/**
 * One association class on one couple: its point, the three links through it, and the association it was the second
 * of. Java's `mode` and `label` constructor/`createSecondAssociation` parameters are unread there (`:222`, `:237`) and
 * are dropped.
 * @see AbstractClassOrObjectDiagram.java:208-350
 */
export class Association {
  private readonly diagram: AbstractClassOrObjectDiagram;
  private readonly entity1: Entity;
  private readonly entity2: Entity;
  private readonly associed: Entity;
  private readonly point: Entity;

  private existingLink: Link | undefined = undefined;

  private entity1ToPoint: Link | undefined = undefined;
  private pointToEntity2: Link | undefined = undefined;
  private pointToAssocied: Link | undefined = undefined;

  private other: Association | undefined = undefined;

  /**
   * Creates the point: in the couple's shared parent when they have one, else in context.
   * @see AbstractClassOrObjectDiagram.java:222-235
   */
  constructor(
    diagram: AbstractClassOrObjectDiagram,
    location: LineLocation | undefined,
    entity1: Entity,
    entity2: Entity,
    associed: Entity,
  ) {
    this.diagram = diagram;
    this.entity1 = entity1;
    this.entity2 = entity2;
    this.associed = associed;
    const idShort = diagram.getUniqueSequence(APOINT);
    // Java compares the parents with `==` (`:228`). An entity's quark is never the root, so its parent is always set
    // and the `undefined` test only narrows the type: two top-level entities share the root as their parent.
    const parent1 = entity1.getQuark().getParent();
    const quark =
      parent1 !== undefined && parent1 === entity2.getQuark().getParent()
        ? parent1.child(idShort)
        : diagram.quarkInContext(true, diagram.cleanId(idShort) ?? idShort); // `cleanId` answers null only for null
    this.point = diagram.reallyCreateLeaf(
      location,
      quark,
      Display.getWithNewlines(diagram.getPragma(), ''),
      LeafType.POINT_FOR_ASSOCIATION,
      undefined,
    );
  }

  /**
   * The second association on the same couple; when the first one's link had length 1, its two halves grow to length 2
   * and its associated link shrinks to 1 (`Link#setLength` mutates in place).
   * @see AbstractClassOrObjectDiagram.java:237-248
   */
  createSecondAssociation(location: LineLocation | undefined, associed2: Entity): Association {
    const result = new Association(this.diagram, location, this.entity1, this.entity2, associed2);
    result.existingLink = this.existingLink;
    result.other = this;

    if (requireSet(this.existingLink, 'existingLink').getLength() === 1) {
      requireSet(this.entity1ToPoint, 'entity1ToPoint').setLength(2);
      requireSet(this.pointToEntity2, 'pointToEntity2').setLength(2);
      requireSet(this.pointToAssocied, 'pointToAssocied').setLength(1);
    }
    return result;
  }

  /** @see AbstractClassOrObjectDiagram.java:250-299 */
  createNew(location: LineLocation | undefined, mode: number, linkType: LinkType, label: Display): void {
    // #lizard forgives -- 52 NLOC mirror upstream's body (:250-299) line for line; do-not-refactor-while-porting.
    const d = this.diagram;
    const existingLink = d.removeFoundOrNewLink(location, this.entity1, this.entity2);
    this.existingLink = existingLink;

    const entity1real = existingLink.getEntity1();
    const entity2real = existingLink.getEntity2();

    const entity1ToPoint = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      entity1real,
      this.point,
      existingLink.getType().getPart2(),
      LinkArg.build(existingLink.getLabel(), existingLink.getLength())
        .withQuantifier(existingLink.getQuantifier1(), undefined)
        .withDistanceAngle(existingLink.getLabeldistance(), existingLink.getLabelangle()),
    );
    entity1ToPoint.setLinkArrow(existingLink.getLinkArrow());
    const pointToEntity2 = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      this.point,
      entity2real,
      existingLink.getType().getPart1(),
      LinkArg.noDisplay(existingLink.getLength())
        .withQuantifier(undefined, existingLink.getQuantifier2())
        .withDistanceAngle(existingLink.getLabeldistance(), existingLink.getLabelangle()),
    );
    this.entity1ToPoint = entity1ToPoint;
    this.pointToEntity2 = pointToEntity2;

    const length = this.associedLength(existingLink.getLength());
    if (length === 1) {
      entity1ToPoint.addNoteFrom(existingLink, NoteLinkStrategy.NORMAL);
    } else {
      entity1ToPoint.addNoteFrom(existingLink, NoteLinkStrategy.HALF_PRINTED_FULL);
      pointToEntity2.addNoteFrom(existingLink, NoteLinkStrategy.HALF_NOT_PRINTED);
    }
    d.addLink(entity1ToPoint);
    d.addLink(pointToEntity2);
    d.keepCutLink({ point: this.point, link: existingLink, halves: [entity1ToPoint, pointToEntity2] });

    const [from, to] = mode === 1 ? [this.point, this.associed] : [this.associed, this.point];
    this.pointToAssocied = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      from,
      to,
      linkType,
      LinkArg.build(label, length),
    );

    d.addLink(this.pointToAssocied);
  }

  /** The associated link's length. @see AbstractClassOrObjectDiagram.java:273-278 */
  private associedLength(existingLength: number): number {
    let length = 1;
    if (existingLength === 1 && this.entity1 !== this.entity2) length = 2;

    if (existingLength === 2 && this.entity1 === this.entity2) length = 2;

    return length;
  }

  /**
   * The second association's links; the first association's associated link is inverted when it starts at its point,
   * and an invisible length-1 link joins the two points.
   * @see AbstractClassOrObjectDiagram.java:301-339
   */
  createInSecond(location: LineLocation | undefined, linkType: LinkType, label: Display): void {
    // #lizard forgives -- 57 NLOC mirror upstream's body (:301-339) line for line; do-not-refactor-while-porting.
    const d = this.diagram;
    const existingLink = d.removeFoundOrNewLink(location, this.entity1, this.entity2);
    this.existingLink = existingLink;

    this.entity1ToPoint = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      this.entity1,
      this.point,
      existingLink.getType().getPart2(),
      LinkArg.build(existingLink.getLabel(), 2)
        .withQuantifier(existingLink.getQuantifier1(), undefined)
        .withDistanceAngle(existingLink.getLabeldistance(), existingLink.getLabelangle()),
    );
    this.pointToEntity2 = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      this.point,
      this.entity2,
      existingLink.getType().getPart1(),
      LinkArg.noDisplay(2)
        .withQuantifier(undefined, existingLink.getQuantifier2())
        .withDistanceAngle(existingLink.getLabeldistance(), existingLink.getLabelangle()),
    );
    d.addLink(this.entity1ToPoint);
    d.addLink(this.pointToEntity2);
    d.keepCutLink({ point: this.point, link: existingLink, halves: [this.entity1ToPoint, this.pointToEntity2] });
    const other = requireSet(this.other, 'other');
    const otherPointToAssocied = requireSet(other.pointToAssocied, 'pointToAssocied');
    if (otherPointToAssocied.getEntity1().getLeafType() === LeafType.POINT_FOR_ASSOCIATION) {
      d.removeLink(otherPointToAssocied);
      other.pointToAssocied = otherPointToAssocied.getInv();
      d.addLink(other.pointToAssocied);
    }
    this.pointToAssocied = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      this.point,
      this.associed,
      linkType,
      LinkArg.build(label, 1),
    );
    d.addLink(this.pointToAssocied);

    const lnode = new Link(
      location,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      other.point,
      this.point,
      new LinkType(LinkDecor.NONE, LinkDecor.NONE),
      LinkArg.noDisplay(1),
    );
    lnode.setInvis(true);
    d.addLink(lnode);
  }

  /** Either order. @see AbstractClassOrObjectDiagram.java:341-349 */
  sameCouple(entity1: Entity, entity2: Entity): boolean {
    if (this.entity1 === entity1 && this.entity2 === entity2) return true;

    if (this.entity1 === entity2 && this.entity2 === entity1) return true;

    return false;
  }
}

/**
 * A field `createNew`/`createInSecond`/`createSecondAssociation` set before it is read. Java reads the field directly
 * and would throw `NullPointerException` on an unset one; the port names the field instead of casting.
 */
function requireSet<T>(value: T | undefined, field: string): T {
  if (value === undefined) throw new Error(`NullPointerException: Association.${field} is read before it is set`);
  return value;
}
