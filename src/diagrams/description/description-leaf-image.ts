/**
 * dsd D2: description's leaf images for the core svek driver, through the port-only `leafImageOf` seam
 * (`svek-driver-seams.ts#LeafImageOf`) until #303 moves them into core.
 *
 * Each answer carries what `SvekNode` reads off an `IEntityImage`, sized by description's own sizers: the `leafType`
 * images (`description-entity-image.ts#leafTypeImageFor`: map, json, the Problem Frames boxes) and
 * `leaf-sizing.ts#measureLeafNode` for the rest. `drawU` throws: description's renderer draws the leaves (D3).
 *
 * Not a port of an upstream class: the answer core `GraphvizImageBuilder#printEntityInternal` takes in place of
 * `GeneralImageBuilder.createEntityImageBlock` (upstream `GraphvizImageBuilder.java:386-390`).
 *
 * @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`)
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { USymbol } from '../../core/descriptive-keywords.js';
import { IllegalStateException, UnsupportedOperationException } from '../../core/real/AbstractReal.js';
import {
  hasSomeHorizontalLinkDoubleDecorated,
  hasSomeHorizontalLinkVisible,
  isThereADoubleLink,
} from '../../core/svek/image/EntityImageDescriptionLinkScan.js';
import {
  EntityImageDescription,
  type EntityImageDescriptionLinkInfo,
} from '../../core/svek/image/EntityImageDescription.js';
import { Margins } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import { EntityImageMap } from '../../core/svek/image/EntityImageMap.js';
import { transitionLabelImageOf } from './description-node-geo.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import { Ports } from '../../core/svek/Ports.js';
import { ShapeType } from '../../core/svek/ShapeType.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import { UnportedError } from '../../core/svek/UnportedError.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import { leafTypeImageFor, type LeafTypeImage } from './description-entity-image.js';
import { descriptionSkinParamOf, nodeGeoContext, nodeGeoOf, type NodeGeoContext } from './description-node-geo.js';
import { nodeWithVisibleStereotype } from './element-grammar.js';
import { measureLeafNode, measureLeafShield } from '../../core/svek/image/leaf-sizing.js';
import { portLabelWidthOf } from './port-label-width.js';
import { leafSizingCtx, type LeafSizingCtx } from './leaf-sizing-ctx.js';
import { leafSizingOpts } from './leaf-sizing-opts.js';
import { rawStereotypeLabels } from './parse-helpers.js';
import { buildEntityParams } from './renderer-entity.js';

/** The issue that moves description's leaf images into core and retires this adapter. */
const RETIRING_ISSUE = '#303';

/** What one leaf answers the driver. */
interface LeafAnswer {
  readonly size: { readonly width: number; readonly height: number };
  readonly shapeType: ShapeType;
  readonly shield?: () => Margins;
  readonly ports?: (stringBounder: StringBounder) => Ports;
  readonly portLabelWidth?: () => number;
  readonly magneticBorder?: () => MagneticBorder;
}

/** A description leaf's image for the driver: its measured size, no drawing (D2). */
export class DescriptionLeafImage implements SvekNodeImage {
  constructor(
    private readonly entity: Entity,
    private readonly answer: LeafAnswer,
  ) {}

  calculateDimension(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(this.answer.size.width, this.answer.size.height);
  }

  drawU(_ug: UGraphic): void {
    throw new UnportedError('description leaf drawU', RETIRING_ISSUE);
  }

  getShapeType(): ShapeType {
    return this.answer.shapeType;
  }

  getShield(_stringBounder: StringBounder): Margins {
    return this.answer.shield?.() ?? Margins.NONE;
  }

  /** The renderer counts a label wider than its interface circle in the ink walk (D4), so none is answered here. */
  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }

  /** `AbstractEntityImage#isHidden` (`AbstractEntityImage.java:64-66`). */
  isHidden(): boolean {
    return this.entity.isHidden();
  }

  /** `EntityImageDescription.java:359-362`: only a folder-shaped leaf has one. */
  getMagneticBorder(): MagneticBorder {
    return this.answer.magneticBorder?.() ?? new MagneticBorderNone();
  }

  getPorts(stringBounder: StringBounder): Ports {
    return this.answer.ports?.(stringBounder) ?? new Ports();
  }

  /** `EntityImagePort.java:90-94`; any other image is `SvekNode.java:177`'s `UnsupportedOperationException`. */
  getMaxWidthFromLabelForEntryExit(_stringBounder: StringBounder): number {
    if (this.answer.portLabelWidth === undefined)
      throw new UnsupportedOperationException(`a port label width on the non-port leaf ${this.entity.getName()}`);
    return this.answer.portLabelWidth();
  }
}

/** The links `contains(leaf)` selects, as `EntityImageDescription`'s three scans read them (`:261-289`). */
function linkInfosOf(leaf: Entity): EntityImageDescriptionLinkInfo[] {
  return leaf
    .getDiagram()
    .getLinks()
    .filter((link) => link.contains(leaf))
    .map((link) => ({
      otherEntityId: link.getOther(leaf).getUid(),
      length: link.getLength(),
      isInvis: link.isInvis(),
      isDoubleDecorated: link.getType().isDoubleDecorated(),
    }));
}

/** `getShield`'s three early returns. @see EntityImageDescription.java:237-247 */
function isShielded(leaf: Entity, fixCircleLabelOverlapping: boolean): boolean {
  const links = linkInfosOf(leaf);
  if (isThereADoubleLink(links)) return false;
  if (!fixCircleLabelOverlapping && hasSomeHorizontalLinkVisible(links)) return false;
  return !hasSomeHorizontalLinkDoubleDecorated(links);
}

/** `hideText = symbol == USymbols.INTERFACE`, which a `circle` leaf resolves to (`Entity.java:420-421`). */
function isHideText(symbol: USymbol): boolean {
  return symbol === 'interface' || symbol === 'circle';
}

/** `EntityImageDescription`'s constructor switch. @see EntityImageDescription.java:124-136 */
function shapeTypeOf(symbol: USymbol, fixCircleLabelOverlapping: boolean): ShapeType {
  if (symbol === 'folder' || symbol === 'package') return ShapeType.FOLDER;
  if (symbol === 'hexagon') return ShapeType.HEXAGON;
  if (symbol === 'usecase' || symbol === 'usecase-business') return ShapeType.OVAL;
  if (isHideText(symbol) && fixCircleLabelOverlapping) return ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE;
  return ShapeType.RECTANGLE;
}

/** A `leafType` leaf: the core image's own answers. */
function leafTypeAnswer(image: LeafTypeImage, stringBounder: StringBounder): LeafAnswer {
  const dim = image.calculateDimension(stringBounder);
  return {
    size: { width: dim.getWidth(), height: dim.getHeight() },
    shapeType: image.getShapeType(),
    ...(image instanceof EntityImageMap ? { ports: (sb: StringBounder) => image.getPorts(sb) } : {}),
  };
}

/** What every leaf of one layout is sized with. */
class LeafSizer {
  private readonly ctx: LeafSizingCtx;
  private readonly fontSpec: FontSpec;
  private readonly stereotypeRules: NonNullable<DescriptionDiagramAST['stereotypeVisibilityRules']>;
  private readonly sprites: DescriptionDiagramAST['sprites'];

  constructor(
    ast: DescriptionDiagramAST,
    private readonly theme: Theme,
    private readonly measurer: StringMeasurer,
    private readonly geoContext: NodeGeoContext,
  ) {
    this.sprites = ast.sprites;
    this.ctx = leafSizingCtx(ast, theme);
    this.fontSpec = { family: theme.fontFamily, size: theme.fontSize };
    this.stereotypeRules = ast.stereotypeVisibilityRules ?? [];
  }

  leafType(node: DescriptiveNode): LeafTypeImage | undefined {
    return node.leafType === undefined ? undefined : leafTypeImageFor(node, this.ctx.leafImageEnv);
  }

  /** The node with only its visible stereotype labels, and the sizer's options for it. */
  private subject(node: DescriptiveNode) {
    const { ctx } = this;
    const sized = nodeWithVisibleStereotype(node, this.stereotypeRules);
    const stereotypeRawLabels = sized.stereotype === undefined ? undefined : rawStereotypeLabels(sized.stereotype);
    const opts = {
      componentStyle: ctx.componentStyle,
      actorStyle: ctx.actorStyle,
      guillemet: ctx.guillemet,
      ...leafSizingOpts(ctx, node, sized.stereotype),
      emojiArtwork: ctx.emojiArtwork,
    };
    return { sized, stereotypeRawLabels, opts };
  }

  size(node: DescriptiveNode): { width: number; height: number } {
    const { sized, stereotypeRawLabels, opts } = this.subject(node);
    return measureLeafNode({ ...sized, stereotypeRawLabels }, this.fontSpec, this.measurer, opts, this.ctx.sprites);
  }

  /** `node`'s `EntityImageDescription` or `EntityImagePort` answers. */
  answer(leaf: Entity, node: DescriptiveNode): LeafAnswer {
    const size = this.size(node);
    if (node.symbol === 'port')
      return {
        size,
        shapeType: ShapeType.RECTANGLE_PORT,
        portLabelWidth: () => portLabelWidthOf(node, this.fontSpec, this.measurer),
      };
    const fixCircle = this.theme.fixCircleLabelOverlapping === true;
    const shapeType = shapeTypeOf(node.symbol, fixCircle);
    if (shapeType === ShapeType.FOLDER) return { size, shapeType, magneticBorder: this.memoizedBorder(leaf, size) };
    if (!isHideText(node.symbol) || !isShielded(leaf, fixCircle)) return { size, shapeType };
    return { size, shapeType, shield: () => this.shield(node) };
  }

  /** The border, built the first time an edge end asks and kept for this leaf: every end and every draw asks. */
  private memoizedBorder(leaf: Entity, size: LeafAnswer['size']): () => MagneticBorder {
    let border: MagneticBorder | undefined;
    return () => (border ??= this.folderBorder(leaf, size));
  }

  /** The border of the image the renderer draws (`renderer-entity.ts#buildEntityParams`). */
  private folderBorder(leaf: Entity, size: LeafAnswer['size']): MagneticBorder {
    const geo = nodeGeoOf(leaf, { x: 0, y: 0, ...size }, this.geoContext);
    return new EntityImageDescription(buildEntityParams(geo, this.theme, this.sprites)).getMagneticBorder();
  }

  private shield(node: DescriptiveNode): Margins {
    const { sized, opts } = this.subject(node);
    return measureLeafShield(sized, this.fontSpec, this.measurer, opts, this.ctx.sprites);
  }
}

/** The `leafImageOf` seam of one description layout. */
export function descriptionLeafImageOf(
  ast: DescriptionDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): (ent: Entity) => SvekNodeImage {
  const geoContext = nodeGeoContext(ast, theme.topurl);
  const nodes = geoContext.records;
  const sizer = new LeafSizer(ast, theme, measurer, geoContext);
  return (ent) => {
    if (ent.getLeafType() === LeafType.STATE_TRANSITION_LABEL) return transitionLabelImageOf(ent);
    const node = nodes.get(ent);
    if (node === undefined) throw new IllegalStateException(`description leaf ${ent.getName()} has no AST record`);
    if (ent.getLeafType() === LeafType.NOTE)
      return new EntityImageNoteSized(ent, descriptionSkinParamOf(ent), sizer.size(node));
    const image = sizer.leafType(node);
    return new DescriptionLeafImage(
      ent,
      image === undefined ? sizer.answer(ent, node) : leafTypeAnswer(image, new MeasurerStringBounder(measurer)),
    );
  };
}
