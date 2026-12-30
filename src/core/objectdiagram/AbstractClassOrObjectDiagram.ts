/**
 * `AbstractClassOrObjectDiagram`: the shared base of the class and object diagrams, an `AbstractEntityDiagram` whose
 * namespace separator defaults to `.` and which owns the association-class points (`Association`), the
 * link-splitting `insertBetween` and the horizontal-lollipop count (cmc D2).
 *
 * TS adaptations, each documented at its member:
 * - Java overloads `associationClass` by arity and parameter types; TS has one implementation per name, so the public
 *   overload set keeps the Java name and dispatches on the second argument to the two bodies, `associationClass4`
 *   (the four-entity form) and `associationClass3` (the mode form).
 * - The inner `Association` class reads its outer instance (`AbstractClassOrObjectDiagram.this`); here it is a
 *   module-private class taking the diagram as its first constructor argument.
 * - `getSkinParam().classAttributeIconSize()` is declared by upstream's `ISkinParam` (`SkinParam.java:583-584`); core's
 *   `ISkinParam` does not carry it (cmc D3), so this class narrows `getSkinParam()` to a skin param that answers it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/AbstractClassOrObjectDiagram.java:60-365
 */
import type { DisplayPositioned } from '../abel/DisplayPositioned.js';
import type { Entity } from '../abel/Entity.js';
import type { ISkinParam } from '../abel/ISkinParam.js';
import { LeafType } from '../abel/LeafType.js';
import { Link } from '../abel/Link.js';
import { LinkArg } from '../abel/LinkArg.js';
import { AbstractEntityDiagram } from '../classdiagram/AbstractEntityDiagram.js';
import { CommandExecutionResult } from '../command/CommandExecutionResult.js';
import { LinkDecor } from '../decoration/LinkDecor.js';
import { LinkType } from '../decoration/LinkType.js';
import { Display } from '../klimt/creole/Display.js';
import type { Quark } from '../plasma/Quark.js';
import type { DiagramType, Previous, UmlSource } from '../TitledDiagram.js';
import type { LineLocation } from '../tim/LineLocation.js';
import type { PreprocessingArtifact } from '../tim/PreprocessingArtifact.js';
import { APOINT, Association } from './Association.js';

/**
 * The skin param this diagram reads: core's `ISkinParam` plus the class attribute icon size.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:583-584
 */
export interface ClassOrObjectSkinParam extends ISkinParam {
  classAttributeIconSize(): number;
}

/** The error the four-entity `associationClass` returns when either couple already has a point. @see :140 */
const CANNOT_LINK_TWO_ASSOCIATION_POINTS = 'Cannot link two associations points';

/**
 * Port-only, for the xdot export (#428): a link that an association class cut in two at its point. Upstream removes
 * the link and keeps it in a local or a private field (`:145-150`, `:251-257`, `:302-308`); the export writes the
 * author's one link, and reads what it says from here.
 */
export interface CutLink {
  /** The `POINT_FOR_ASSOCIATION` leaf between the halves. */
  readonly point: Entity;
  /** The link as the author wrote it, or the plain one upstream makes where none was written. */
  readonly link: Link;
  /** `entity1ToPoint` and `pointToEntity2`. */
  readonly halves: readonly [Link, Link];
}

/** @see AbstractClassOrObjectDiagram.java:60 */
export abstract class AbstractClassOrObjectDiagram extends AbstractEntityDiagram {
  /** @see AbstractClassOrObjectDiagram.java:112 */
  private readonly associations: Association[] = [];

  private readonly cutLinks: CutLink[] = [];

  /** Port-only ({@link CutLink}): called where upstream adds the two halves. */
  keepCutLink(cut: CutLink): void {
    this.cutLinks.push(cut);
  }

  /** Port-only ({@link CutLink}): every link an association class cut, in the order they were cut. */
  getCutLinks(): readonly CutLink[] {
    return this.cutLinks;
  }

  /** @see AbstractClassOrObjectDiagram.java:62-66 */
  constructor(
    source: UmlSource,
    type: DiagramType,
    previous: Previous | undefined,
    preprocessingArtifact: PreprocessingArtifact,
  ) {
    super(source, type, previous, preprocessingArtifact);
    this.setNamespaceSeparator('.');
  }

  abstract override getSkinParam(): ClassOrObjectSkinParam;

  /**
   * Replaces the last link between `entity1` and `entity2` by two links through `node`: the first keeps quantifier 1,
   * the second quantifier 2. Mutates the link list in place (`addLink` twice, then `removeLink`).
   * @see AbstractClassOrObjectDiagram.java:68-85
   */
  insertBetween(location: LineLocation | undefined, entity1: Entity, entity2: Entity, node: Entity): boolean {
    // #lizard forgives -- 31 NLOC mirror upstream's body (:68-85) line for line; do-not-refactor-while-porting.
    const link = this.foundLink(entity1, entity2);
    if (link === undefined) return false;

    const manageVisibilityModifier = this.getSkinParam().classAttributeIconSize() > 0;
    const l1 = new Link(
      location,
      this,
      this.getSkinParam().getCurrentStyleBuilder(),
      entity1,
      node,
      link.getType(),
      LinkArg.build(link.getLabel(), link.getLength(), manageVisibilityModifier)
        .withQuantifier(link.getQuantifier1(), undefined)
        .withDistanceAngle(link.getLabeldistance(), link.getLabelangle()),
    );
    const l2 = new Link(
      location,
      this,
      this.getSkinParam().getCurrentStyleBuilder(),
      node,
      entity2,
      link.getType(),
      LinkArg.build(link.getLabel(), link.getLength(), manageVisibilityModifier)
        .withQuantifier(undefined, link.getQuantifier2())
        .withDistanceAngle(link.getLabeldistance(), link.getLabelangle()),
    );
    this.addLink(l1);
    this.addLink(l2);
    this.removeLink(link);
    return true;
  }

  /**
   * The last link between the two entities, either direction. Java `private`; the inner `Association` reads it, so it
   * is module-visible here.
   * @see AbstractClassOrObjectDiagram.java:87-96
   */
  foundLink(entity1: Entity, entity2: Entity): Link | undefined {
    const links = this.getLinks();
    for (let i = links.length - 1; i >= 0; i--) {
      const l = links[i] as Link;
      if (l.isBetween(entity1, entity2)) return l;
    }
    return undefined;
  }

  /**
   * How many length-1 links join `entity` to a lollipop. Upstream spelling kept.
   * @see AbstractClassOrObjectDiagram.java:98-110
   */
  getNbOfHozizontalLollipop(entity: Entity): number {
    if (entity.getLeafType() === LeafType.LOLLIPOP_FULL || entity.getLeafType() === LeafType.LOLLIPOP_HALF)
      throw new Error('IllegalArgumentException');

    let result = 0;
    for (const link of this.getLinks())
      if (
        link.getLength() === 1 &&
        link.contains(entity) &&
        (link.containsType(LeafType.LOLLIPOP_FULL) || link.containsType(LeafType.LOLLIPOP_HALF))
      )
        result++;

    return result;
  }

  /** The four-entity form: links two association points. @see AbstractClassOrObjectDiagram.java:114-141 */
  associationClass(
    // #lizard forgives -- 7 PARAM mirror upstream's overload (:114-115); do-not-refactor-while-porting.
    location: LineLocation | undefined,
    entity1A: Entity,
    entity1B: Entity,
    entity2A: Entity,
    entity2B: Entity,
    linkType: LinkType,
    label: Display,
  ): CommandExecutionResult;
  /** The mode form: an association class on one couple. @see AbstractClassOrObjectDiagram.java:178-197 */
  associationClass(
    // #lizard forgives -- 7 PARAM mirror upstream's overload (:178-179); do-not-refactor-while-porting.
    location: LineLocation | undefined,
    mode: number,
    entity1: Entity,
    entity2: Entity,
    associed: Entity,
    linkType: LinkType,
    label: Display,
  ): boolean;
  associationClass(
    location: LineLocation | undefined,
    second: Entity | number,
    third: Entity,
    fourth: Entity,
    fifth: Entity,
    linkType: LinkType,
    label: Display,
  ): CommandExecutionResult | boolean {
    // #lizard forgives -- the union of upstream's two 7-parameter overloads (:114-115, :178-179)
    if (typeof second === 'number')
      return this.associationClass3(location, second, third, fourth, fifth, linkType, label);
    return this.associationClass4(location, second, third, fourth, fifth, linkType, label);
  }

  /** @see AbstractClassOrObjectDiagram.java:114-141 */
  private associationClass4(
    location: LineLocation | undefined,
    entity1A: Entity,
    entity1B: Entity,
    entity2A: Entity,
    entity2B: Entity,
    linkType: LinkType,
    label: Display,
  ): CommandExecutionResult {
    // #lizard forgives -- 7 PARAM mirror upstream's overload (:114-115); do-not-refactor-while-porting.
    const same1 = this.getExistingAssociatedPoints(entity1A, entity1B);
    const same2 = this.getExistingAssociatedPoints(entity2A, entity2B);
    if (same1.length === 0 && same2.length === 0) {
      const tmp1 = this.getUniqueSequence(APOINT);
      const tmp2 = this.getUniqueSequence(APOINT);

      const code1: Quark<Entity> = this.getCurrentGroup().getQuark().child(tmp1);
      const point1 = this.reallyCreateLeaf(
        location,
        code1,
        Display.getWithNewlines(this.getPragma(), ''),
        LeafType.POINT_FOR_ASSOCIATION,
        undefined,
      );
      const code2: Quark<Entity> = this.getCurrentGroup().getQuark().child(tmp2);
      const point2 = this.reallyCreateLeaf(
        location,
        code2,
        Display.getWithNewlines(this.getPragma(), ''),
        LeafType.POINT_FOR_ASSOCIATION,
        undefined,
      );

      this.insertPointBetween(location, entity1A, entity1B, point1);
      this.insertPointBetween(location, entity2A, entity2B, point2);

      const length = 1;
      const point1ToPoint2 = new Link(
        location,
        this,
        this.getSkinParam().getCurrentStyleBuilder(),
        point1,
        point2,
        linkType,
        LinkArg.build(label, length),
      );
      this.addLink(point1ToPoint2);

      return CommandExecutionResult.ok();
    }
    return CommandExecutionResult.error(CANNOT_LINK_TWO_ASSOCIATION_POINTS);
  }

  /**
   * Splits the couple's last link (or a fresh invisible-decor length-2 link when there is none) through `point1`.
   * @see AbstractClassOrObjectDiagram.java:143-176
   */
  private insertPointBetween(
    location: LineLocation | undefined,
    entity1A: Entity,
    entity1B: Entity,
    point1: Entity,
  ): void {
    // #lizard forgives -- 35 NLOC mirror upstream's body (:143-176) line for line; do-not-refactor-while-porting.
    const existingLink1 = this.removeFoundOrNewLink(location, entity1A, entity1B);

    const entity1real = existingLink1.isInverted() ? existingLink1.getEntity2() : existingLink1.getEntity1();
    const entity2real = existingLink1.isInverted() ? existingLink1.getEntity1() : existingLink1.getEntity2();

    const entity1ToPoint = new Link(
      location,
      this,
      this.getSkinParam().getCurrentStyleBuilder(),
      entity1real,
      point1,
      existingLink1.getType().getPart2(),
      LinkArg.build(existingLink1.getLabel(), existingLink1.getLength())
        .withQuantifier(existingLink1.getQuantifier1(), undefined)
        .withDistanceAngle(existingLink1.getLabeldistance(), existingLink1.getLabelangle()),
    );
    entity1ToPoint.setLinkArrow(existingLink1.getLinkArrow());
    const pointToEntity2 = new Link(
      location,
      this,
      this.getSkinParam().getCurrentStyleBuilder(),
      point1,
      entity2real,
      existingLink1.getType().getPart1(),
      LinkArg.noDisplay(existingLink1.getLength())
        .withQuantifier(undefined, existingLink1.getQuantifier2())
        .withDistanceAngle(existingLink1.getLabeldistance(), existingLink1.getLabelangle()),
    );

    this.addLink(entity1ToPoint);
    this.addLink(pointToEntity2);
    this.keepCutLink({ point: point1, link: existingLink1, halves: [entity1ToPoint, pointToEntity2] });
  }

  /**
   * The couple's last link, removed from the list, or a new `NONE`/`NONE` length-2 link that was never added. Upstream
   * writes this `if` inline three times (`:145-150`, `:251-257`, `:302-308`); it is one helper here, module-visible for
   * `Association`.
   */
  removeFoundOrNewLink(location: LineLocation | undefined, entity1: Entity, entity2: Entity): Link {
    const found = this.foundLink(entity1, entity2);
    if (found === undefined)
      return new Link(
        location,
        this,
        this.getSkinParam().getCurrentStyleBuilder(),
        entity1,
        entity2,
        new LinkType(LinkDecor.NONE, LinkDecor.NONE),
        LinkArg.noDisplay(2),
      );
    this.removeLink(found);
    return found;
  }

  /** @see AbstractClassOrObjectDiagram.java:178-197 */
  private associationClass3(
    location: LineLocation | undefined,
    mode: number,
    entity1: Entity,
    entity2: Entity,
    associed: Entity,
    linkType: LinkType,
    label: Display,
  ): boolean {
    // #lizard forgives -- 7 PARAM mirror upstream's overload (:178-179); do-not-refactor-while-porting.
    const same = this.getExistingAssociatedPoints(entity1, entity2);
    if (same.length > 1) {
      return false;
    } else if (same.length === 0) {
      const association = new Association(this, location, entity1, entity2, associed);
      association.createNew(location, mode, linkType, label);

      this.associations.push(association);
      return true;
    }
    // Java `if (TeaVM.a()) assert same.size() == 1;` (:190-191): the branches above prove it.
    const association = (same[0] as Association).createSecondAssociation(location, associed);
    association.createInSecond(location, linkType, label);

    this.associations.push(association);
    return true;
  }

  /** @see AbstractClassOrObjectDiagram.java:199-206 */
  private getExistingAssociatedPoints(entity1: Entity, entity2: Entity): Association[] {
    const same: Association[] = [];
    for (const existing of this.associations) if (existing.sameCouple(entity1, entity2)) same.push(existing);

    return same;
  }

  /**
   * Inside a group, the legend belongs to the group; at root, to the diagram.
   * @see AbstractClassOrObjectDiagram.java:352-363
   */
  override setLegend(legend: DisplayPositioned): void {
    const currentGroup = this.getCurrentGroup();

    if (currentGroup.isRoot()) {
      super.setLegend(legend);
      return;
    }

    currentGroup.setLegend(legend);
  }
}
