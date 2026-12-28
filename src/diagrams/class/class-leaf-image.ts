/**
 * csd D2: class's leaf images for the core svek driver, through the port-only `leafImageOf` seam
 * (`svek-driver-seams.ts#LeafImageOf`) until #303 moves them into core.
 *
 * Each answer carries what `SvekNode` reads off an `IEntityImage`, sized by class's own sizers. `drawU` throws: class's
 * renderer draws the leaves (D3). The measured records stay here, as the size a like-class leaf answers may be wider
 * than its text ({@link likeClassSize}) and the renderer draws the box core laid out.
 *
 * Not a port of an upstream class: the answer core `GraphvizImageBuilder#printEntityInternal` takes in place of
 * `GeneralImageBuilder.createEntityImageBlock` (upstream `GraphvizImageBuilder.java:429-431`).
 *
 * @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`)
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { classUSymbolKeyword } from './class-description-style.js';
import { UnsupportedOperationException, IllegalStateException } from '../../core/real/AbstractReal.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { Margins, resolveShapeType } from '../../core/svek/image/EntityImageDescription.js';
import { descriptionLeafUSymbol } from '../../core/decoration/symbol/usymbol-resolve.js';
import { createEntityImageBlockInternal } from '../../core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../core/svek/image/EntityImageActivity.js';
import { EntityImageEmptyPackage } from '../../core/svek/image/EntityImageEmptyPackage.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import type { PortionShower } from '../../core/cucadiagram/PortionShower.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { Ports } from '../../core/svek/Ports.js';
import { ShapeType } from '../../core/svek/ShapeType.js';
import { paintOf } from '../../core/svek/svek-edge-input.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import { UnportedError } from '../../core/svek/UnportedError.js';
import { linkInfosOf } from '../../core/svek/image/EntityImageDescriptionLinkScan.js';
import { spriteDimsLookupFor } from '../../core/sprite-commands.js';
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import { Direction } from '../../core/abel/Direction.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Classifier, ClassNote } from './ast.js';
import type { ClassCoreLeaf } from './class-geo-types.js';
import type { ClassSkinParam } from './class-skin-param.js';
import { leafMagneticBorder } from './class-leaf-magnetic-border.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import { measureCircleInterfaceShield } from './class-layout-leaf-shapes.js';
import { widenMeasuredClassifier } from './class-layout-generic-classifier.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import { classFamilyPorts } from './class-port-rows.js';
import { mapPorts } from './class-map-port-rows.js';
import { portFont } from './class-port-style.js';
import { measureNote, type NoteMeasurement } from './note-layout-measure.js';
import { OPALE_Y_SPACING } from './note-geo.js';
import { ASSOC_POINT_SIZE, LOLLIPOP_SIZE } from './class-lollipop.js';

/** The issue that moves class's leaf images into core and retires this adapter. */
const RETIRING_ISSUE = '#303';

/** `getKalWidth() * 1.3`. @see EntityImageClass.java:113 */
const KAL_WIDTH_FACTOR = 1.3;

/** What the leaves of one page are sized with. */
export interface ClassLeafContext {
  /** The page, its empty groups collapsed to leaf records. */
  readonly ast: ClassDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  /** Every classifier's measured box; a like-class one is widened in place when core asks its size. */
  readonly measured: ReadonlyMap<string, MeasuredClassifier>;
  /** The diagram, which says what portions of an entity show. */
  readonly portionShower: PortionShower;
}

/** What one leaf answers the driver. */
interface LeafAnswer {
  readonly size: () => { readonly width: number; readonly height: number };
  readonly shapeType: ShapeType;
  readonly shield?: () => Margins;
  readonly ports?: () => Ports;
  readonly portLabelWidth?: () => number;
  readonly magneticBorder?: () => MagneticBorder;
}

/** A class leaf's image for the driver: its measured size, no drawing (D2). */
export class ClassLeafImage implements SvekNodeImage {
  private dim: XDimension2D | undefined;
  private border: MagneticBorder | undefined;
  /** The last angle core reported, which class's renderer draws a half lollipop at. */
  private impact: number | undefined;

  constructor(
    private readonly entity: Entity,
    private readonly answer: LeafAnswer,
  ) {}

  /** Asked once and kept, as every `AbstractEntityImage` is a `TextBlockMemoized` (`AbstractEntityImage.java:49`). */
  calculateDimension(_stringBounder: StringBounder): XDimension2D {
    if (this.dim === undefined) {
      const { width, height } = this.answer.size();
      this.dim = new XDimension2D(width, height);
    }
    return this.dim;
  }

  drawU(_ug: UGraphic): void {
    throw new UnportedError('class leaf drawU', RETIRING_ISSUE);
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

  /** Built the first time an edge end asks and kept: every end and every draw asks. */
  getMagneticBorder(): MagneticBorder {
    this.border ??= this.answer.magneticBorder?.() ?? new MagneticBorderNone();
    return this.border;
  }

  getPorts(_stringBounder: StringBounder): Ports {
    return this.answer.ports?.() ?? new Ports();
  }

  /** `EntityImagePort#getMaxWidthFromLabelForEntryExit`; no other image has one (`SvekNode.java:204`). */
  getMaxWidthFromLabelForEntryExit(_stringBounder: StringBounder): number {
    if (this.answer.portLabelWidth === undefined)
      throw new UnsupportedOperationException(`a port label width on the non-port leaf ${this.entity.getName()}`);
    return this.answer.portLabelWidth();
  }

  /** The last call wins. @see EntityImageLollipopInterface.java:138-140 */
  addImpact(angle: number): void {
    this.impact = angle;
  }

  getImpact(): number | undefined {
    return this.impact;
  }
}

/** Every class entity's diagram is built with a `ClassSkinParam` (`ClassDiagram.ts#createClassDiagram`). */
function skinParamOf(ent: Entity): ClassSkinParam {
  return ent.getSkinParam() as ClassSkinParam;
}

/** `EntityImageClass#getKalWidth`. @see EntityImageClass.java:117-127 */
function kalWidthOf(ent: Entity): number {
  const widthOf = (side: Direction): number =>
    ent.getKals(side).reduce((sum, kal) => sum + kal.getDimension().getWidth(), 0);
  return Math.max(widthOf(Direction.UP), widthOf(Direction.DOWN));
}

/**
 * `EntityImageClass#calculateDimensionSlow`'s last two floors, on the measured box (which holds `MinimumWidth`'s): the
 * record is laid out again at the width the driver gets, so the drawn box agrees.
 * @see EntityImageClass.java:108-113
 */
function likeClassSize(ent: Entity, measured: MeasuredClassifier): MeasuredClassifier {
  const width = Math.max(measured.width, skinParamOf(ent).getParamSameClassWidth(), kalWidthOf(ent) * KAL_WIDTH_FACTOR);
  if (width > measured.width) widenMeasuredClassifier(measured, width);
  return measured;
}

/** The shape `EntityImageDescription` gives `classifier`. */
function descriptionShape(classifier: Classifier, theme: Theme): ShapeType {
  const symbol = descriptionLeafUSymbol(classUSymbolKeyword(classifier), theme);
  return symbol === undefined
    ? ShapeType.RECTANGLE
    : resolveShapeType(symbol, theme.fixCircleLabelOverlapping === true);
}

/** The leaf images of one page. */
export class ClassLeafImages {
  private readonly classifiers = new Map<Entity, Classifier>();
  private readonly notes = new Map<Entity, ClassNote[]>();
  private readonly noteMeasures = new Map<string, NoteMeasurement>();
  private readonly images = new Map<Entity, SvekNodeImage>();
  /** The images core built and draws. */
  private readonly coreImages = new Set<SvekNodeImage>();

  constructor(private readonly ctx: ClassLeafContext) {
    for (const c of ctx.ast.classifiers) if (c.entity !== undefined) this.classifiers.set(c.entity, c);
    for (const n of ctx.ast.notes) this.indexNote(n);
  }

  /** The `leafImageOf` seam. */
  readonly imageOf = (ent: Entity): SvekNodeImage => {
    const image = this.build(ent);
    this.images.set(ent, image);
    return image;
  };

  /** The angle core reported on `ent`'s image (`EntityImageLollipopInterface#addImpact`). */
  impactOf(ent: Entity): number | undefined {
    const image = this.images.get(ent);
    return image instanceof ClassLeafImage ? image.getImpact() : undefined;
  }

  /** What core draws of `ent` itself; none for a leaf class's renderer draws. */
  coreLeafOf(ent: Entity): ClassCoreLeaf | undefined {
    const image = this.images.get(ent);
    if (image === undefined || !this.coreImages.has(image)) return undefined;
    const dim = image.calculateDimension(new MeasurerStringBounder(this.ctx.measurer));
    const backcolor = paintOf(skinParamOf(ent).getBackgroundColor());
    return { image, width: dim.getWidth(), height: dim.getHeight(), backcolor };
  }

  /** Whether core built `image`, and so draws it. */
  isCoreImage(image: SvekNodeImage): boolean {
    return this.coreImages.has(image);
  }

  /** The record of a leaf that is no note. */
  classifierOf(ent: Entity): Classifier | undefined {
    return this.classifiers.get(ent);
  }

  /** The records `ent` draws: a note's one, each tip of a `TIPS` leaf, none for any other leaf. */
  notesOf(ent: Entity): readonly ClassNote[] {
    return this.notes.get(ent) ?? [];
  }

  /** Every leaf entity a record of the page stands for. */
  entities(): Entity[] {
    return [...this.classifiers.keys(), ...this.notes.keys()];
  }

  /** `classifier`'s measured box, as wide as core's image once core asked its size. */
  measuredOf(classifier: Classifier): MeasuredClassifier {
    // `preMeasureClassifiers` measured every classifier of the page.
    return this.ctx.measured.get(classifier.id)!;
  }

  /** `note`'s measured body. */
  noteMeasure(note: ClassNote): NoteMeasurement {
    const known = this.noteMeasures.get(note.id);
    if (known !== undefined) return known;
    const { theme, measurer, ast } = this.ctx;
    const measure = measureNote(note.text, theme, measurer, ast.sprites);
    this.noteMeasures.set(note.id, measure);
    return measure;
  }

  private indexNote(note: ClassNote): void {
    const ent = note.entity ?? note.tipsEntity;
    if (ent === undefined) return;
    const group = this.notes.get(ent);
    if (group === undefined) this.notes.set(ent, [note]);
    else group.push(note);
  }

  private build(ent: Entity): SvekNodeImage {
    const leafType = ent.getLeafType();
    const notes = this.notes.get(ent);
    if (leafType === LeafType.TIPS && notes !== undefined) return new ClassLeafImage(ent, this.tipsAnswer(notes));
    if (leafType === LeafType.NOTE && notes !== undefined)
      return new EntityImageNoteSized(ent, skinParamOf(ent), this.noteMeasure(notes[0]!));
    const classifier = this.classifiers.get(ent);
    if (classifier === undefined) throw new IllegalStateException(`class leaf ${ent.getName()} has no AST record`);
    // A symbol-less empty package is core's own image (`GeneralImageBuilder.java:201-204`).
    if (leafType === LeafType.EMPTY_PACKAGE && ent.getUSymbol() === undefined)
      return this.core(new EntityImageEmptyPackage(ent, skinParamOf(ent), this.ctx.portionShower));
    if (leafType === LeafType.STATE) return this.core(this.stateImage(ent));
    return new ClassLeafImage(ent, this.answer(ent, classifier));
  }

  private core<T extends SvekNodeImage>(image: T): T {
    this.coreImages.add(image);
    return image;
  }

  /**
   * A `state` leaf of a mixed document (`CommandCreateElementFull2.java:239-241`) is core's own image, by the one
   * dispatch (`GeneralImageBuilder.java:130-143`). Its position is always NORMAL here, so the arm reads no node.
   */
  private stateImage(ent: Entity): SvekNodeImage {
    return createEntityImageBlockInternal(ent, skinParamOf(ent), NO_POLYGONS, {
      isHideEmptyDescriptionForState: ent.getDiagram().isHideEmptyDescriptionForState(),
      portionShower: this.ctx.portionShower,
    });
  }

  /** `EntityImageTips#calculateDimensionSlow`: the tips stacked, each with its `ySpacing`. @see EntityImageTips.java:119-130 */
  private tipsAnswer(notes: readonly ClassNote[]): LeafAnswer {
    const dims = notes.map((n) => this.noteMeasure(n));
    const size = {
      width: Math.max(...dims.map((d) => d.width)),
      height: dims.reduce((sum, d) => sum + d.height + OPALE_Y_SPACING, 0),
    };
    return { size: () => size, shapeType: ShapeType.RECTANGLE };
  }

  private answer(ent: Entity, classifier: Classifier): LeafAnswer {
    const measured = this.measuredOf(classifier);
    const size = (): MeasuredClassifier => measured;
    if (LIKE_CLASS_KINDS.has(classifier.kind)) return this.likeClassAnswer(ent, classifier, measured);
    switch (ent.getLeafType()) {
      case LeafType.OBJECT:
        return { size, ...this.rowPorts(ent, classifier, measured) };
      case LeafType.MAP:
        return { size, shapeType: ShapeType.RECTANGLE_HTML_FOR_PORTS, ports: () => mapPorts(classifier, measured) };
      case LeafType.JSON:
        return { size, shapeType: ShapeType.RECTANGLE_HTML_FOR_PORTS };
      case LeafType.LOLLIPOP_FULL:
      case LeafType.LOLLIPOP_HALF:
        return { size: () => ({ width: LOLLIPOP_SIZE, height: LOLLIPOP_SIZE }), shapeType: ShapeType.CIRCLE };
      case LeafType.POINT_FOR_ASSOCIATION:
        return { size: () => ({ width: ASSOC_POINT_SIZE, height: ASSOC_POINT_SIZE }), shapeType: ShapeType.CIRCLE };
      case LeafType.ASSOCIATION:
        return { size, shapeType: ShapeType.DIAMOND };
      default:
        return this.descriptionAnswer(ent, classifier, measured);
    }
  }

  /** `EntityImageClass`: the entity's own margins are its shield (`EntityImageClass.java:270-272`). */
  private likeClassAnswer(ent: Entity, classifier: Classifier, measured: MeasuredClassifier): LeafAnswer {
    return {
      size: () => likeClassSize(ent, measured),
      shield: () => ent.getMargins(),
      ...this.rowPorts(ent, classifier, measured),
    };
  }

  /** The shape and the ports of a leaf whose member rows are ports. @see EntityImageClass.java:245-258 */
  private rowPorts(ent: Entity, classifier: Classifier, measured: MeasuredClassifier) {
    const names = ent.getPortShortNames();
    if (names.size === 0) return { shapeType: ShapeType.RECTANGLE };
    return {
      shapeType: ShapeType.RECTANGLE_HTML_FOR_PORTS,
      ports: () => classFamilyPorts(measured, names, classifier.kind),
    };
  }

  /** `EntityImageDescription` or `EntityImagePort`. */
  private descriptionAnswer(ent: Entity, classifier: Classifier, measured: MeasuredClassifier): LeafAnswer {
    const { theme, ast } = this.ctx;
    const size = (): MeasuredClassifier => measured;
    switch (ent.getLeafType()) {
      case LeafType.PORTIN:
      case LeafType.PORTOUT:
        return { size, shapeType: ShapeType.RECTANGLE_PORT, portLabelWidth: () => this.portLabelWidth(classifier) };
      case LeafType.CIRCLE:
        return {
          size,
          shapeType: descriptionShape(classifier, theme),
          shield: () => this.circleShield(ent, classifier),
        };
      default: {
        const shapeType = descriptionShape(classifier, theme);
        if (shapeType !== ShapeType.FOLDER) return { size, shapeType };
        const magneticBorder = (): MagneticBorder =>
          leafMagneticBorder(classifier, measured, { theme, sprites: ast.sprites });
        return { size, shapeType, magneticBorder };
      }
    }
  }

  /** `getDesc()`'s width at the port style's font. @see AbstractEntityImageBorder.java:78-82, EntityImagePort.java:90-94 */
  private portLabelWidth(classifier: Classifier): number {
    const { theme, measurer } = this.ctx;
    const font = portFont(classifier, theme);
    const { lines } = splitDisplayLines(classifier.display);
    return Math.max(0, ...lines.map((l) => measurer.measure(l, font).width));
  }

  /** `EntityImageDescription#getShield` of an interface circle. @see EntityImageDescription.java:251-275 */
  private circleShield(ent: Entity, classifier: Classifier): Margins {
    const { theme, measurer, ast } = this.ctx;
    const sprites = ast.sprites === undefined ? undefined : spriteDimsLookupFor(ast.sprites);
    return measureCircleInterfaceShield(classifier, theme, measurer, sprites, linkInfosOf(ent));
  }
}
