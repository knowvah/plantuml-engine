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
import { UnsupportedOperationException, IllegalStateException } from '../../core/real/AbstractReal.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../../core/klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { XRectangle2D } from '../../core/klimt/geom/XRectangle2D.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { Margins } from '../../core/svek/image/EntityImageDescription.js';
import { createEntityImageBlockInternal } from '../../core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../core/svek/image/EntityImageActivity.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import type { PortionShower } from '../../core/cucadiagram/PortionShower.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { Ports } from '../../core/svek/Ports.js';
import { ShapeType } from '../../core/svek/ShapeType.js';
import { paintOf } from '../../core/svek/svek-edge-input.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import { UnportedError } from '../../core/svek/UnportedError.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Classifier, ClassNote } from './ast.js';
import type { ClassCoreLeaf } from './class-geo-types.js';
import type { ClassSkinParam } from './class-skin-param.js';
import { measureNote, type NoteMeasurement } from './note-layout-measure.js';
import { OPALE_Y_SPACING } from './note-geo.js';

/** `TextBlock#getInnerPosition`, which an image with members overrides (`TextBlock.java`). */
interface WithInnerPosition {
  getInnerPosition?(member: string, stringBounder: StringBounder): XRectangle2D | undefined;
}

/** The issue that moves class's leaf images into core and retires this adapter. */
const RETIRING_ISSUE = '#303';

/** What the leaves of one page are sized with. */
export interface ClassLeafContext {
  /** The page, its empty groups collapsed to leaf records. */
  readonly ast: ClassDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  /** The diagram, which says what portions of an entity show. */
  readonly portionShower: PortionShower;
}

/** What one leaf answers the driver. */
interface LeafAnswer {
  readonly size: () => { readonly width: number; readonly height: number };
  readonly shapeType: ShapeType;
  readonly shield?: () => Margins;
  readonly ports?: () => Ports;
}

/** A class leaf's image for the driver: its measured size, no drawing (D2). */
export class ClassLeafImage implements SvekNodeImage {
  private dim: XDimension2D | undefined;
  private readonly border = new MagneticBorderNone();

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

  /** None: of the leaf images only a folder has one, and core builds it. @see EntityImageDescription.java:408-427 */
  getMagneticBorder(): MagneticBorder {
    return this.border;
  }

  getPorts(_stringBounder: StringBounder): Ports {
    return this.answer.ports?.() ?? new Ports();
  }

  /** `EntityImagePort#getMaxWidthFromLabelForEntryExit`; no other image has one (`SvekNode.java:204`). */
  getMaxWidthFromLabelForEntryExit(_stringBounder: StringBounder): number {
    throw new UnsupportedOperationException(`a port label width on the non-port leaf ${this.entity.getName()}`);
  }
}

/** Every class entity's diagram is built with a `ClassSkinParam` (`ClassDiagram.ts#createClassDiagram`). */
function skinParamOf(ent: Entity): ClassSkinParam {
  return ent.getSkinParam() as ClassSkinParam;
}

/** The leaf images of one page. */
export class ClassLeafImages {
  private readonly classifiers = new Map<Entity, Classifier>();
  private readonly notes = new Map<Entity, ClassNote[]>();
  private readonly noteMeasures = new Map<string, NoteMeasurement>();
  private readonly images = new Map<Entity, SvekNodeImage>();

  constructor(private readonly ctx: ClassLeafContext) {
    for (const c of ctx.ast.classifiers) if (c.entity !== undefined) this.classifiers.set(c.entity, c);
    for (const n of ctx.ast.notes) this.indexNote(n);
  }

  /**
   * The `leafImageOf` seam: the image of a leaf class still sizes itself, none for every other leaf, which the driver
   * builds with core's dispatch and its own registry (`GeneralImageBuilder.java:104-262`; a port reads its node and its
   * parent cluster, a hexagon its polygon).
   */
  readonly imageOf = (ent: Entity): SvekNodeImage | undefined => {
    const image = this.build(ent);
    if (image !== undefined) this.images.set(ent, image);
    return image;
  };

  /**
   * `ent`'s image for a maker with no svek registry (ELK, `CucaDiagramFileMakerElk.java:462-475`): the seam's, else
   * core's over a registry whose nodes have no polygon. One per entity.
   */
  imageFor(ent: Entity): SvekNodeImage {
    const known = this.images.get(ent);
    if (known !== undefined) return known;
    const image =
      this.imageOf(ent) ??
      createEntityImageBlockInternal(ent, skinParamOf(ent), NO_POLYGONS, {
        isHideEmptyDescriptionForState: ent.getDiagram().isHideEmptyDescriptionForState(),
        portionShower: this.ctx.portionShower,
      });
    this.images.set(ent, image);
    return image;
  }

  /** What core draws of `ent`, a leaf that is no note: `image`, the one core built for it. */
  coreLeafOf(ent: Entity, image: TextBlock): ClassCoreLeaf {
    const bounder = new MeasurerStringBounder(this.ctx.measurer);
    const dim = image.calculateDimension(bounder);
    const backcolor = paintOf(skinParamOf(ent).getBackgroundColor());
    const innerPosition = (member: string): XRectangle2D | undefined => {
      const bestMatch = ent.getBestMatch(member);
      return bestMatch === undefined ? undefined : (image as WithInnerPosition).getInnerPosition?.(bestMatch, bounder);
    };
    return { image, width: dim.getWidth(), height: dim.getHeight(), backcolor, innerPosition };
  }

  /** Whether core built `image`, and so draws it: any image but class's own note and tips answers. */
  isCoreImage(image: TextBlock): boolean {
    return !(image instanceof ClassLeafImage || image instanceof EntityImageNoteSized);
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

  private build(ent: Entity): SvekNodeImage | undefined {
    const leafType = ent.getLeafType();
    const notes = this.notes.get(ent);
    if (leafType === LeafType.TIPS && notes !== undefined) return new ClassLeafImage(ent, this.tipsAnswer(notes));
    if (leafType === LeafType.NOTE && notes !== undefined)
      return new EntityImageNoteSized(ent, skinParamOf(ent), this.noteMeasure(notes[0]!));
    const classifier = this.classifiers.get(ent);
    if (classifier === undefined) throw new IllegalStateException(`class leaf ${ent.getName()} has no AST record`);
    return undefined;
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
}
