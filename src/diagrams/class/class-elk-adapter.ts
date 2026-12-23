/**
 * Class's `ElkDiagramAdapter` (cdd8 T3a, D13; core's model since csd T16): upstream's ELK maker reads the abel model
 * directly, so each member is the Java call it names, answered from the parsed `ClassDiagram`. Until #303 a leaf is
 * sized by class's own images (`class-leaf-image.ts`, the svek driver's `leafImageOf`) and drawn by its renderer
 * (`renderer-leaf.ts`); until #302 a cluster's colours come from the group's record. Which maker runs stays an engine
 * branch (#305).
 *
 * `drawLeaf` is supplied by the caller: the layout's `LimitFinder` pass (`class-elk-layout.ts`) and the SVG pass
 * (`renderer-elk.ts`) draw the same leaf differently, as upstream's one `IEntityImage#drawU` does under `LimitFinder`
 * and `UGraphicSvg`.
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
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { XPoint2D } from '../../core/klimt/geom/XPoint2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { createClusterHeader } from '../../core/svek/ClusterHeader.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import type { PackageStyleName } from '../../core/svek/PackageStyle.js';
import { packageStyleOf } from '../../core/svek/svek-result-cluster.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Namespace } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { ClassElkLinks } from './class-elk-links.js';
import {
  classElkGroupBackColor,
  classElkGroupUSymbol,
  classElkRoundCorner,
  classElkUSymbolClusterStyle,
} from './class-elk-usymbol-cluster.js';
import { classifierGeoAt } from './class-geo-builders.js';
import type { ClassifierGeo } from './class-geo-types.js';
import type { ClassLeafImages } from './class-leaf-image.js';
import { packageBorderColor, packageBorderThickness } from './class-package-style.js';

/** `CucaDiagram#getRootGroup()`'s id: no uid is empty. */
const ROOT_GROUP = '';
/** `plantuml.skin:102-114`: `group { package { LineThickness 1.5; LineColor black } }`. */
const PACKAGE_LINE_THICKNESS = 1.5;
const PACKAGE_LINE_COLOR = '#000000';

/** The group's own inline colours are not carried on this path. */
const NO_COLORS: ElkColors = { getColor: () => null, getSpecificLineStroke: () => null };

/** One page under ELK. */
interface ClassElkModel {
  /** The page, its empty groups collapsed to leaf records. */
  readonly ast: ClassDiagramAST;
  readonly diagram: ClassDiagram;
  readonly images: ClassLeafImages;
  readonly theme: Theme;
  readonly stringBounder: StringBounder;
}

/** {@link ElkDiagramAdapter.drawLeaf}, over the leaf's geometry with its corner at (0, 0). */
export type ClassElkLeafDrawer = (leaf: ClassifierGeo, ug: UGraphic, corner: XPoint2D) => void;

/** The leaf types class draws as notes. */
const NOTE_LEAVES: ReadonlySet<LeafType | undefined> = new Set([LeafType.NOTE, LeafType.TIPS]);

/**
 * Upstream features the class ELK path does not reach yet: refused rather than drawn wrong. Only what the maker would
 * print counts: it skips a removed entity and a link with a removed end (`elk/CucaDiagramFileMakerElk.java:368-470`).
 */
function assertSupported({ ast, diagram }: ClassElkModel): void {
  const entities = [...diagram.leafs(), ...diagram.groups()].filter((entity) => !entity.isRemoved());
  const groups = ast.namespaces.filter((ns) => ns.entity?.isRemoved() !== true);
  const unsupported = [
    entities.some((entity) => NOTE_LEAVES.has(entity.getLeafType())) ? 'notes' : undefined,
    groups.some((ns) => ns.stereotype !== undefined || ns.legend !== undefined) ? 'stereotyped packages' : undefined,
    diagram.getLinks().some((link) => !link.isRemoved() && link.getNote() !== undefined) ? 'notes on links' : undefined,
    entities.some((entity) => entity.getTogether() !== undefined) ? 'together groups' : undefined,
  ].filter((s) => s !== undefined);
  if (unsupported.length > 0)
    throw new Error(`!pragma layout elk: ${unsupported.join(', ')} not yet supported in class diagrams`);
}

/** The maker's and the drawing's reads: `elk/CucaDiagramFileMakerElk.java:296-474`, `elk/MyElkCluster.java:86-161`. */
export class ClassElkAdapter extends ClassElkLinks implements ElkDiagramAdapter {
  private readonly entities = new Map<string, Entity>();
  private readonly leaves = new Map<string, { readonly image: SvekNodeImage; readonly geo: ClassifierGeo }>();

  constructor(
    private readonly model: ClassElkModel,
    private readonly drawer: ClassElkLeafDrawer,
  ) {
    assertSupported(model);
    super(model.diagram, model.theme);
    this.entities.set(ROOT_GROUP, this.diagram.getRootGroup());
    for (const entity of [...this.diagram.leafs(), ...this.diagram.groups()])
      this.entities.set(entity.getUid(), entity);
  }

  /** The same diagram, its leaves drawn by `drawer`: the SVG pass's. */
  drawnBy(drawer: ClassElkLeafDrawer): ClassElkAdapter {
    return new ClassElkAdapter(this.model, drawer);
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

  /** The record of a group. */
  private record(groupId: string): Namespace {
    const record = this.diagram.namespaceOrClaimPhantom(this.entity(groupId));
    if (record === undefined) throw new Error(`class ELK: the group ${groupId} has no AST record`);
    return record;
  }

  /** `printEntityInternal(ent)`, and the leaf it draws; one per entity (`Entity#getSvekImage`). */
  private leaf(entityId: string): { readonly image: SvekNodeImage; readonly geo: ClassifierGeo } {
    const known = this.leaves.get(entityId);
    if (known !== undefined) return known;
    const entity = this.entity(entityId);
    const { images, theme, stringBounder } = this.model;
    const image = images.imageOf(entity);
    const dim = image.calculateDimension(stringBounder);
    const classifier = images.classifierOf(entity)!; // only a note leaf has none, and `assertSupported` refused those
    const box = { x: 0, y: 0, width: dim.getWidth(), height: dim.getHeight() };
    const geo = classifierGeoAt(classifier, images.measuredOf(classifier), box, {
      uid: entity.getUid(),
      hidden: entity.isHidden(),
      protectedLeaf: false, // `GeneralImageBuilder.java:112-114` needs a neighborhood, which only svek's `DotData.java:148-149` sets
      theme,
    });
    const leaf = { image, geo };
    this.leaves.set(entityId, leaf);
    return leaf;
  }

  /** Every leaf the maker has printed, its corner at (0, 0). */
  leafGeos(): readonly ClassifierGeo[] {
    return [...this.leaves.values()].map((leaf) => leaf.geo);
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

  /** Null for the folder family, which the package path draws. */
  getUSymbol(groupId: string): USymbol | null {
    return classElkGroupUSymbol(this.record(groupId), this.model.theme);
  }

  getPackageStyle(_groupId: string): PackageStyleName | null {
    return null;
  }

  getEntityColors(_entityId: string): ElkColors {
    return NO_COLORS;
  }

  // --- printEntityInternal(ent) + Bibliotekon -----------------------------------

  calculateDimension(entityId: string, _stringBounder: StringBounder): XDimension2D {
    const { geo } = this.leaf(entityId);
    return new XDimension2D(geo.width, geo.height);
  }

  drawLeaf(entityId: string, ug: UGraphic, corner: XPoint2D): void {
    this.drawer(this.leaf(entityId).geo, ug, corner);
  }

  getMagneticBorder(entityId: string): MagneticBorder {
    return this.leaf(entityId).image.getMagneticBorder?.() ?? new MagneticBorderNone();
  }

  // --- ClusterHeader + cluster style ---------------------------------------------

  getClusterHeader(groupId: string, stringBounder: StringBounder): ElkClusterHeader {
    const { diagram } = this;
    const header = createClusterHeader(
      this.entity(groupId),
      getStyleName(diagram.getDiagramType()),
      diagram.getSkinParam(),
      diagram,
      stringBounder,
    );
    return {
      getTitleAndAttributeHeight: () => header.titleAndAttributeHeight,
      getTitle: () => header.title,
      getStereo: () => header.stereo,
    };
  }

  /** The merged facts of `Cluster.getDefaultStyleDefinition(...)`; a stereotyped group is refused, so both reads agree. */
  getClusterStyle(groupId: string): ElkClusterStyle {
    const { theme } = this.model;
    const ns = this.record(groupId);
    return (
      classElkUSymbolClusterStyle(ns, theme, []) ?? {
        shadowing: theme.shadowing ?? 0,
        stroke: UStroke.withThickness(packageBorderThickness(theme, [], PACKAGE_LINE_THICKNESS)),
        roundCorner: classElkRoundCorner(ns, theme),
        lineColor: packageBorderColor(theme, [], PACKAGE_LINE_COLOR),
      }
    );
  }

  getClusterStyleForMagneticBorder(groupId: string, _uSymbol: USymbol): ElkClusterStyle {
    return this.getClusterStyle(groupId);
  }

  /** `getBackColor(diagramType)` is null (`elk/MyElkCluster.java:124-126`): the style's `BackGroundColor`. */
  getClusterBackColor(groupId: string): Paint {
    return classElkGroupBackColor(this.record(groupId), this.model.theme);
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
