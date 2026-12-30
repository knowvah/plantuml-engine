/**
 * Class's `ElkDiagramAdapter` (cdd8 T3a, D13; core's model since csd T16): upstream's ELK maker reads the abel model
 * directly, so each member is the Java call it names, answered from the parsed `ClassDiagram`. A leaf is core's image
 * of its entity; until #302 a cluster's colours come from the group's record. Which maker runs stays an engine branch
 * (#305).
 *
 * Identity: an entity is named by its uid, the root group by {@link ROOT_GROUP}; a link by `class-elk-links.ts`.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { GroupType } from '../../core/abel/GroupType.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { USymbol } from '../../core/decoration/symbol/USymbol.js';
import type {
  ElkClusterHeader,
  ElkClusterStyle,
  ElkColors,
  ElkDiagramAdapter,
} from '../../core/elk/ElkDiagramAdapter.js';
import {
  elkClusterBackColor,
  elkClusterHeader,
  elkClusterStyle,
  elkClusterStyleForMagneticBorder,
} from '../../core/elk/my-elk-cluster-reads.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import type { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { XPoint2D } from '../../core/klimt/geom/XPoint2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { Paint } from '../../core/paint.js';
import { createEntityImageBlockInternal } from '../../core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../core/svek/image/EntityImageActivity.js';
import type { PackageStyleName } from '../../core/svek/PackageStyle.js';
import { packageStyleOf } from '../../core/svek/svek-result-cluster.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { ClassElkLinks } from './class-elk-links.js';

/** `CucaDiagram#getRootGroup()`'s id: no uid is empty. */
const ROOT_GROUP = '';

/** The group's own inline colours are not carried on this path. */
const NO_COLORS: ElkColors = { getColor: () => null, getSpecificLineStroke: () => null };

/** One page under ELK. */
interface ClassElkModel {
  readonly diagram: ClassDiagram;
  readonly theme: Theme;
  readonly stringBounder: StringBounder;
}

/** The leaf types class draws as notes. */
const NOTE_LEAVES: ReadonlySet<LeafType | undefined> = new Set([LeafType.NOTE, LeafType.TIPS]);

/**
 * Upstream features the class ELK path does not reach yet: refused rather than drawn wrong. Only what the maker would
 * print counts: it skips a removed entity and a link with a removed end (`elk/CucaDiagramFileMakerElk.java:368-470`).
 */
function assertSupported({ diagram }: ClassElkModel): void {
  const entities = [...diagram.leafs(), ...diagram.groups()].filter((entity) => !entity.isRemoved());
  const unsupported = [
    entities.some((entity) => NOTE_LEAVES.has(entity.getLeafType())) ? 'notes' : undefined,
    diagram.getLinks().some((link) => !link.isRemoved() && link.getNote() !== undefined) ? 'notes on links' : undefined,
    entities.some((entity) => entity.getTogether() !== undefined) ? 'together groups' : undefined,
  ].filter((s) => s !== undefined);
  if (unsupported.length > 0)
    throw new Error(`!pragma layout elk: ${unsupported.join(', ')} not yet supported in class diagrams`);
}

/** The maker's and the drawing's reads: `elk/CucaDiagramFileMakerElk.java:296-474`, `elk/MyElkCluster.java:86-161`. */
export class ClassElkAdapter extends ClassElkLinks implements ElkDiagramAdapter {
  private readonly entities = new Map<string, Entity>();
  private readonly leaves = new Map<string, SvekNodeImage>();

  constructor(private readonly model: ClassElkModel) {
    assertSupported(model);
    super(model.diagram, model.theme);
    this.entities.set(ROOT_GROUP, this.diagram.getRootGroup());
    for (const entity of [...this.diagram.leafs(), ...this.diagram.groups()])
      this.entities.set(entity.getUid(), entity);
  }

  protected override idOf(entity: Entity): string {
    return entity.isRoot() ? ROOT_GROUP : super.idOf(entity);
  }

  private entity(entityId: string): Entity {
    const found = this.entities.get(entityId);
    if (found === undefined) throw new Error(`class ELK: unknown entity ${entityId}`);
    return found;
  }

  private idsOf(entities: Iterable<Entity>): readonly string[] {
    return [...entities].map((entity) => this.idOf(entity));
  }

  /**
   * `printEntityInternal(ent)` (`elk/CucaDiagramFileMakerElk.java:461-474`): core's image of the leaf over a registry
   * whose nodes have no polygon, one per entity (`Entity#getSvekImage`).
   */
  private leaf(entityId: string): SvekNodeImage {
    const known = this.leaves.get(entityId);
    if (known !== undefined) return known;
    const entity = this.entity(entityId);
    const image = createEntityImageBlockInternal(entity, this.diagram.getSkinParam(), NO_POLYGONS, {
      isHideEmptyDescriptionForState: this.diagram.isHideEmptyDescriptionForState(),
      portionShower: this.diagram,
    });
    this.leaves.set(entityId, image);
    return image;
  }

  // --- CucaDiagram -----------------------------------------------------------

  getDefaultStringBounder(): StringBounder {
    return this.model.stringBounder;
  }

  getRootGroup(): string {
    return ROOT_GROUP;
  }

  leafs(): readonly string[] {
    return this.idsOf(this.diagram.leafs());
  }

  getChildrenGroups(groupId: string): readonly string[] {
    return this.idsOf(this.diagram.getChildrenGroups(this.entity(groupId)));
  }

  isEmpty(groupId: string): boolean {
    return this.diagram.isEmpty(this.entity(groupId));
  }

  // --- Entity ----------------------------------------------------------------

  isRemoved(entityId: string): boolean {
    return this.entity(entityId).isRemoved();
  }

  getGroupType(groupId: string): GroupType {
    return this.entity(groupId).getGroupType()!; // the maker asks a group only
  }

  muteToType(groupId: string, newType: LeafType): void {
    this.entity(groupId).muteToType(newType);
  }

  groupLeafs(groupId: string): readonly string[] {
    return this.idsOf(this.entity(groupId).leafs());
  }

  getParentContainer(entityId: string): string {
    return this.idOf(this.entity(entityId).getParentContainer()!); // only the root has none
  }

  /** `group.getUSymbol()` (`MyElkCluster.java:94`, `:113`). */
  getUSymbol(groupId: string): USymbol | null {
    return this.entity(groupId).getUSymbol() ?? null;
  }

  getPackageStyle(_groupId: string): PackageStyleName | null {
    return null;
  }

  getEntityColors(_entityId: string): ElkColors {
    return NO_COLORS;
  }

  // --- printEntityInternal(ent) + Bibliotekon -----------------------------------

  calculateDimension(entityId: string, stringBounder: StringBounder): XDimension2D {
    return this.leaf(entityId).calculateDimension(stringBounder);
  }

  /** {@link ElkDiagramAdapter.drawLeaf}: core's image of the leaf, at `corner`. */
  drawLeaf(entityId: string, ug: UGraphic, corner: XPoint2D): void {
    this.leaf(entityId).drawU(ug.apply(new UTranslate(corner.x, corner.y)));
  }

  getMagneticBorder(entityId: string): MagneticBorder {
    return this.leaf(entityId).getMagneticBorder?.() ?? new MagneticBorderNone();
  }

  // --- ClusterHeader + cluster style ---------------------------------------------

  getClusterHeader(groupId: string, stringBounder: StringBounder): ElkClusterHeader {
    return elkClusterHeader(this.diagram, this.entity(groupId), stringBounder);
  }

  getClusterStyle(groupId: string): ElkClusterStyle {
    return elkClusterStyle(this.diagram, this.entity(groupId));
  }

  getClusterStyleForMagneticBorder(groupId: string, uSymbol: USymbol): ElkClusterStyle {
    return elkClusterStyleForMagneticBorder(this.diagram, this.entity(groupId), uSymbol);
  }

  getClusterBackColor(groupId: string): Paint {
    return elkClusterBackColor(this.diagram, this.entity(groupId));
  }

  // --- Skin parameters ---------------------------------------------------------

  packageStyle(): PackageStyleName {
    return packageStyleOf(this.diagram.getSkinParam());
  }

  /** `AlignmentParam.packageTitleAlignment(CENTER)` (`AlignmentParam.java:44`). */
  getPackageTitleAlignment(): HorizontalAlignment {
    return HorizontalAlignment.CENTER;
  }

  /** `SkinParam#getStereotypeAlignment` defaults to CENTER (`skin/SkinParam.java:761-768`). */
  getStereotypeAlignment(): HorizontalAlignment {
    return HorizontalAlignment.CENTER;
  }
}
