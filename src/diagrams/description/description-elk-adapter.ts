/**
 * `ElkDiagramAdapter` over the description engine (cdd8 T3b, D13; core's model since dsd T16).
 *
 * Upstream's ELK maker is cuca-level (`CucaDiagram.java:478-479`), so a component / deployment / use-case / C4 diagram
 * with `!pragma layout elk` takes `CucaDiagramFileMakerElk` exactly like a class diagram does. Each member is the Java
 * call it names, answered from the parsed `DescriptionDiagram`. Until #303 a leaf is sized by description's own images
 * (`description-leaf-image.ts`, the svek driver's `leafImageOf`) and drawn by its renderer (`renderer-entity.ts`), as
 * is the cluster chrome (`renderer-cluster.ts`). Which maker runs stays an engine branch (#305).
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
import { MyElkDrawing, newMyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import { driverBounderFor, klimtStringBounderFor } from '../../core/klimt/drawing/ink-walk.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import type { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { XPoint2D } from '../../core/klimt/geom/XPoint2D.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { EntityImageDescription } from '../../core/svek/image/EntityImageDescription.js';
import { PackageStyle, type PackageStyleName } from '../../core/svek/PackageStyle.js';
import type { Theme } from '../../core/theme.js';
import { DescriptionElkLinks, type DescriptionElkInput } from './description-elk-links.js';
import { descriptionLeafImageOf } from './description-leaf-image.js';
import { diagramOf } from './layout.js';
import { nodeGeoContext, nodeGeoOf, type NodeGeoContext } from './description-node-geo.js';
import type { Bbox, DescriptionElkDrawing, DescriptionNodeGeo } from './layout-helpers-types.js';
import { buildHeader, buildStyleDefaults } from './renderer-cluster.js';
import { buildEntityParams, drawEntity } from './renderer-entity.js';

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
 * `style.getHorizontalAlignment()` of the cluster title (`ClusterHeader.java:121`): the root tier, `left` unless
 * `skinparam defaultTextAlignment` set it (`FromSkinparamToStyle.java:155`, `plantuml.skin:11`).
 */
function rootTextAlignment(theme: Theme): HorizontalAlignment {
  return theme.colors.elements?.['root']?.horizontalAlignment ?? HorizontalAlignment.LEFT;
}

/**
 * `ElkDiagramAdapter` for a description diagram. The diagram's phantom groups are built first, as
 * `CucaDiagram#getTextBlock` does before it picks a maker (`CucaDiagram.java:462-465`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/CucaDiagramFileMakerElk.java
 */
export class DescriptionElkAdapter extends DescriptionElkLinks implements ElkDiagramAdapter {
  private readonly entities = new Map<string, Entity>();
  private readonly stringBounder: StringBounder;
  private readonly imageOf: ReturnType<typeof descriptionLeafImageOf>;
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
    this.imageOf = descriptionLeafImageOf(ast, theme, measurer);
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

  /** `renderer-cluster.ts#buildCluster` passes no colour overrides either. */
  getEntityColors(_entityId: string): ElkColors {
    return NO_COLORS;
  }

  // --- printEntityInternal(ent) + Bibliotekon -----------------------------------

  /** Measured once per leaf, with the bounder the maker and the drawing share; another bounder measures afresh. */
  calculateDimension(entityId: string, stringBounder: StringBounder): XDimension2D {
    if (stringBounder !== this.stringBounder)
      return this.imageOf(this.entity(entityId)).calculateDimension(stringBounder);
    let size = this.leafSizes.get(entityId);
    if (size === undefined) {
      size = this.imageOf(this.entity(entityId)).calculateDimension(stringBounder);
      this.leafSizes.set(entityId, size);
    }
    return size;
  }

  drawLeaf(entityId: string, ug: UGraphic, corner: XPoint2D): void {
    const dim = this.calculateDimension(entityId, this.stringBounder);
    const box = { x: corner.x, y: corner.y, width: dim.getWidth(), height: dim.getHeight() };
    drawEntity(ug, this.nodeGeo(entityId, box), this.input.theme, this.input.ast.sprites);
  }

  getMagneticBorder(entityId: string): MagneticBorder {
    const geo = this.nodeGeo(entityId);
    if (geo.symbol === 'note' || geo.symbol === 'port') return new MagneticBorderNone();
    const params = buildEntityParams(geo, this.input.theme, this.input.ast.sprites);
    return new EntityImageDescription(params).getMagneticBorder();
  }

  // --- ClusterHeader + cluster style ---------------------------------------------

  getClusterHeader(groupId: string, stringBounder: StringBounder): ElkClusterHeader {
    const geo = this.nodeGeo(groupId);
    const header = buildHeader(geo, this.input.theme, {
      sprites: this.input.ast.sprites,
      alignment: rootTextAlignment(this.input.theme),
    });
    const stereoAndTitle = TextBlockUtils.mergeTB(header.stereo, header.title, header.titleHorizontalAlignment);
    const dimLabel = stereoAndTitle.calculateDimension(stringBounder);
    const uSymbol = this.getUSymbol(groupId);
    // ClusterHeader.java:81-95: the (int) cast, and no height at all for an empty label.
    const height =
      dimLabel.getWidth() > 0
        ? Math.trunc(dimLabel.getHeight() + (uSymbol === null ? 0 : uSymbol.suppHeightBecauseOfShape()))
        : 0;
    return { getTitleAndAttributeHeight: () => height, getTitle: () => header.title, getStereo: () => header.stereo };
  }

  /** `MyElkCluster#drawU` (MyElkCluster.java:92-96,99-101): the style is merged WITHOUT `withStereotype(stereotype)`,
   *  so the drawn ELK cluster never reads a stereotype-scoped colour (unlike `Cluster#getStyle`, Cluster.java:364). */
  getClusterStyle(groupId: string): ElkClusterStyle {
    return this.clusterStyle(groupId, []);
  }

  /** `MyElkCluster#getMagneticBorder` (MyElkCluster.java:147-149) DOES sign the group stereotype. */
  getClusterStyleForMagneticBorder(groupId: string, _uSymbol: UpstreamUSymbol): ElkClusterStyle {
    const geo = this.nodeGeo(groupId);
    return this.clusterStyle(groupId, geo.styleStereotype ?? geo.stereotype ?? []);
  }

  private clusterStyle(groupId: string, stereotypes: readonly string[]): ElkClusterStyle {
    const defaults = buildStyleDefaults(this.input.theme, this.nodeGeo(groupId).symbol, stereotypes);
    return {
      shadowing: defaults.shadowing,
      stroke: defaults.strokeDefault,
      roundCorner: defaults.roundCorner,
      lineColor: defaults.lineColorDefault,
    };
  }

  getClusterBackColor(groupId: string): Paint {
    return buildStyleDefaults(this.input.theme, this.nodeGeo(groupId).symbol).backGroundColorDefault!; // always set there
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
