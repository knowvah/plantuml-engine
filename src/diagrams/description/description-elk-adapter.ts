/**
 * `ElkDiagramAdapter` over the description engine (cdd8 T3b, D13; core's model since dsd T16).
 *
 * Upstream's ELK maker is cuca-level (`CucaDiagram.java:478-479`), so a component / deployment / use-case / C4 diagram
 * with `!pragma layout elk` takes `CucaDiagramFileMakerElk` exactly like a class diagram does. Each member is the Java
 * call it names, answered from the parsed `DescriptionDiagram`. A leaf's image is core's (`GeneralImageBuilder`, #303);
 * a note is still sized by `description-leaf-image.ts` and drawn by `renderer-note.ts` (#304). The cluster header and
 * styles are core's (`core/elk/my-elk-cluster-reads.ts`, #302). Which maker runs stays an engine branch (#305).
 *
 * Identity: an entity is named by its uid, the root group by {@link ROOT_GROUP}; a link by `description-elk-links.ts`.
 *
 * The cuca-level dispatch is `net/atmp/CucaDiagram.java:478-479`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/CucaDiagramFileMakerElk.java
 */
import type { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { GroupType } from '../../core/abel/GroupType.js';
import type { LeafType } from '../../core/abel/LeafType.js';
import type { USymbol as UpstreamUSymbol } from '../../core/decoration/symbol/USymbol.js';
import { resolveSymbol } from '../../core/decoration/symbol/usymbol-resolve.js';
import { makeElkLayout } from '../../core/elk/CucaDiagramFileMakerElk.js';
import type { ElkBackend } from '../../core/elk/elk-backend.js';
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
import { MyElkDrawing, newMyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import { driverBounderFor, klimtStringBounderFor } from '../../core/klimt/drawing/ink-walk.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import type { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { XPoint2D } from '../../core/klimt/geom/XPoint2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { createEntityImageBlockInternal } from '../../core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../core/svek/image/EntityImageActivity.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import type { LeafImageOf } from '../../core/svek/svek-driver-seams.js';
import { PackageStyle, type PackageStyleName } from '../../core/svek/PackageStyle.js';
import { DescriptionElkLinks, type DescriptionElkInput } from './description-elk-links.js';
import { descriptionLeafImageOf } from './description-leaf-image.js';
import { diagramOf } from './layout.js';
import { nodeGeoContext, nodeGeoOf, type NodeGeoContext } from './description-node-geo.js';
import type { Bbox, DescriptionElkDrawing, DescriptionNodeGeo } from './layout-helpers-types.js';
import { drawEntity } from './renderer-entity.js';

/** `GroupType.ROOT`'s group: `CucaDiagram#getRootGroup()` (`CucaDiagramFileMakerElk.java:301`, `:488`). */
export const ROOT_GROUP = '';

/** The box of an image not placed yet. */
const UNPLACED: Bbox = { x: 0, y: 0, width: 0, height: 0 };

/** `Colors.empty()`: no per-entity colours (`Entity#getColors()` of an uncoloured group). */
const NO_COLORS: ElkColors = {
  getColor(_key1: ColorType, _key2?: ColorType): Paint | null {
    return null;
  },
  getSpecificLineStroke(): UStroke | null {
    return null;
  },
};

/**
 * `ElkDiagramAdapter` for a description diagram. The diagram's phantom groups are built first, as
 * `CucaDiagram#getTextBlock` does before it picks a maker (`CucaDiagram.java:462-465`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/CucaDiagramFileMakerElk.java
 */
export class DescriptionElkAdapter extends DescriptionElkLinks implements ElkDiagramAdapter {
  private readonly entities = new Map<string, Entity>();
  private readonly stringBounder: StringBounder;
  private readonly noteImageOf: LeafImageOf;
  /** `printEntityInternal`'s image of each leaf, built once. */
  private readonly images = new Map<string, SvekNodeImage>();
  /** The geo of each entity before it is placed, and the size of each leaf: neither depends on the box. */
  private readonly unplacedGeos = new Map<string, DescriptionNodeGeo>();
  private readonly leafSizes = new Map<string, XDimension2D>();
  private readonly geoContext: NodeGeoContext;

  constructor(input: DescriptionElkInput) {
    diagramOf(input.ast).eventuallyBuildPhantomGroups(undefined);
    super(input);
    const { ast, theme, measurer } = input;
    const { diagram } = this;
    this.entities.set(ROOT_GROUP, diagram.getRootGroup());
    for (const entity of [...diagram.leafs(), ...diagram.groups()]) this.entities.set(entity.getUid(), entity);
    this.stringBounder = klimtStringBounderFor(driverBounderFor(measurer), measurer);
    this.noteImageOf = descriptionLeafImageOf(ast, theme, measurer);
    this.geoContext = nodeGeoContext(ast, theme.topurl);
  }

  protected override idOf(entity: Entity): string {
    return entity.isRoot() ? ROOT_GROUP : super.idOf(entity);
  }

  private entity(entityId: string): Entity {
    const found = this.entities.get(entityId);
    if (found === undefined) throw new Error(`DescriptionElkAdapter: unknown entity ${entityId}`);
    return found;
  }

  /**
   * `printEntityInternal(ent)`: `getSvekImage()` is always null here. The maker's own `Bibliotekon` holds no solved
   * node, so no image reads a polygon or a corner off it. @see CucaDiagramFileMakerElk.java:462-475
   */
  private imageOf(entityId: string): SvekNodeImage {
    let image = this.images.get(entityId);
    if (image === undefined) {
      const entity = this.entity(entityId);
      image =
        this.noteImageOf(entity) ??
        createEntityImageBlockInternal(entity, this.diagram.getSkinParam(), NO_POLYGONS, {
          isHideEmptyDescriptionForState: this.diagram.isHideEmptyDescriptionForState(),
          portionShower: this.diagram,
        });
      this.images.set(entityId, image);
    }
    return image;
  }

  private idsOf(entities: Iterable<Entity>): readonly string[] {
    return [...entities].map((entity) => this.idOf(entity));
  }

  /** The geo of an entity in `box`; the box is the only part that differs between asks, so the rest is built once. */
  private nodeGeo(entityId: string, box?: Bbox): DescriptionNodeGeo {
    let unplaced = this.unplacedGeos.get(entityId);
    if (unplaced === undefined) {
      const entity = this.entity(entityId);
      unplaced = nodeGeoOf(entity, UNPLACED, this.geoContext, entity.isGroup() ? [] : undefined);
      this.unplacedGeos.set(entityId, unplaced);
    }
    return box === undefined ? unplaced : { ...unplaced, ...box };
  }

  // --- CucaDiagram -----------------------------------------------------------

  getDefaultStringBounder(): StringBounder {
    return this.stringBounder;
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

  /** The group becomes a leaf, which is built and measured as one: what was kept for it as a group is stale. */
  muteToType(groupId: string, newType: LeafType): void {
    this.entity(groupId).muteToType(newType);
    this.unplacedGeos.delete(groupId);
    this.leafSizes.delete(groupId);
    this.images.delete(groupId);
  }

  groupLeafs(groupId: string): readonly string[] {
    return this.idsOf(this.entity(groupId).leafs());
  }

  getParentContainer(entityId: string): string {
    return this.idOf(this.entity(entityId).getParentContainer()!); // only the root has none
  }

  getUSymbol(groupId: string): UpstreamUSymbol | null {
    return resolveSymbol(this.nodeGeo(groupId).symbol, this.input.theme);
  }

  getPackageStyle(_groupId: string): PackageStyleName | null {
    return null;
  }

  /** No colour overrides: `MyElkCluster` reads the group's style (`MyElkCluster.java:93-99`). */
  getEntityColors(_entityId: string): ElkColors {
    return NO_COLORS;
  }

  // --- printEntityInternal(ent) + Bibliotekon -----------------------------------

  /** Measured once per leaf, with the bounder the maker and the drawing share; another bounder measures afresh. */
  calculateDimension(entityId: string, stringBounder: StringBounder): XDimension2D {
    if (stringBounder !== this.stringBounder) return this.imageOf(entityId).calculateDimension(stringBounder);
    let size = this.leafSizes.get(entityId);
    if (size === undefined) {
      size = this.imageOf(entityId).calculateDimension(stringBounder);
      this.leafSizes.set(entityId, size);
    }
    return size;
  }

  drawLeaf(entityId: string, ug: UGraphic, corner: XPoint2D): void {
    const dim = this.calculateDimension(entityId, this.stringBounder);
    const box = { x: corner.x, y: corner.y, width: dim.getWidth(), height: dim.getHeight() };
    const geo = this.nodeGeo(entityId, box);
    drawEntity(ug, geo.symbol === 'note' ? geo : { ...geo, image: this.imageOf(entityId) }, this.input.theme);
  }

  /** `TextBlock#getMagneticBorder`, none for an image with no such member. */
  getMagneticBorder(entityId: string): MagneticBorder {
    return this.imageOf(entityId).getMagneticBorder?.() ?? new MagneticBorderNone();
  }

  // --- ClusterHeader + cluster style ---------------------------------------------

  getClusterHeader(groupId: string, stringBounder: StringBounder): ElkClusterHeader {
    return elkClusterHeader(this.diagram, this.entity(groupId), stringBounder);
  }

  getClusterStyle(groupId: string): ElkClusterStyle {
    return elkClusterStyle(this.diagram, this.entity(groupId));
  }

  getClusterStyleForMagneticBorder(groupId: string, uSymbol: UpstreamUSymbol): ElkClusterStyle {
    return elkClusterStyleForMagneticBorder(this.diagram, this.entity(groupId), uSymbol);
  }

  getClusterBackColor(groupId: string): Paint {
    return elkClusterBackColor(this.diagram, this.entity(groupId));
  }

  // --- Skin parameters ---------------------------------------------------------

  packageStyle(): PackageStyleName {
    return PackageStyle.FOLDER;
  }

  /** `AlignmentParam.packageTitleAlignment` default (`AlignmentParam.java:44`). */
  getPackageTitleAlignment(): HorizontalAlignment {
    return HorizontalAlignment.CENTER;
  }

  /** `SkinParam#getStereotypeAlignment` default (`SkinParam.java:741-748`). */
  getStereotypeAlignment(): HorizontalAlignment {
    return HorizontalAlignment.CENTER;
  }

  /** `skinParam.getThickness(LineParam.arrow, null)` (`MyElkEdge.java:171`): null unless `skinparam arrowThickness`. */
  getArrowThickness(): UStroke | null {
    const thickness = this.input.theme.colors.graph.arrowThickness;
    return thickness === undefined ? null : UStroke.withThickness(thickness);
  }
}

/** Sizes and lays out a description diagram with ELK (`CucaDiagramFileMakerElk#getTextBlock`, `:477-499`). */
export function layoutDescriptionElk(
  input: DescriptionElkInput,
  backend: ElkBackend,
): { readonly drawing: DescriptionElkDrawing; readonly block: XDimension2D } {
  const adapter = new DescriptionElkAdapter(input);
  const result = makeElkLayout(adapter, backend, newMyElkDrawing);
  const drawing = new MyElkDrawing(adapter, result.minMax, result);
  return { drawing, block: drawing.calculateDimension(adapter.getDefaultStringBounder()) };
}
