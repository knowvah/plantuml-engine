/**
 * The leaves of one class page, by entity: the record of each, and the image core builds for a maker with no svek
 * registry. Core builds every leaf image itself, a note's and a tips leaf's included
 * (`GeneralImageBuilder.createEntityImageBlock`, upstream `GraphvizImageBuilder.java:429-431`).
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { createEntityImageBlockInternal } from '../../core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../core/svek/image/EntityImageActivity.js';
import type { PortionShower } from '../../core/cucadiagram/PortionShower.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { paintOf } from '../../core/svek/svek-edge-input.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Classifier, ClassNote } from './ast.js';
import type { ClassCoreLeaf } from './class-geo-types.js';
import type { ClassSkinParam } from './class-skin-param.js';

/** What the leaves of one page are read with. */
export interface ClassLeafContext {
  /** The page, its empty groups collapsed to leaf records. */
  readonly ast: ClassDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  /** The diagram, which says what portions of an entity show. */
  readonly portionShower: PortionShower;
}

/** Every class entity's diagram is built with a `ClassSkinParam` (`ClassDiagram.ts#createClassDiagram`). */
function skinParamOf(ent: Entity): ClassSkinParam {
  return ent.getSkinParam() as ClassSkinParam;
}

/** The leaves of one page. */
export class ClassLeafImages {
  private readonly classifiers = new Map<Entity, Classifier>();
  private readonly notes = new Map<Entity, ClassNote>();
  private readonly images = new Map<Entity, SvekNodeImage>();

  constructor(private readonly ctx: ClassLeafContext) {
    for (const c of ctx.ast.classifiers) if (c.entity !== undefined) this.classifiers.set(c.entity, c);
    for (const n of ctx.ast.notes) this.indexNote(n);
  }

  /**
   * `ent`'s image for a maker with no svek registry (ELK, `CucaDiagramFileMakerElk.java:462-475`): core's over a
   * registry whose nodes have no polygon. One per entity.
   */
  imageFor(ent: Entity): SvekNodeImage {
    const known = this.images.get(ent);
    if (known !== undefined) return known;
    const image = createEntityImageBlockInternal(ent, skinParamOf(ent), NO_POLYGONS, {
      isHideEmptyDescriptionForState: ent.getDiagram().isHideEmptyDescriptionForState(),
      portionShower: this.ctx.portionShower,
    });
    this.images.set(ent, image);
    return image;
  }

  /** What core draws of `ent`: `image`, the one core built for it. */
  coreLeafOf(ent: Entity, image: TextBlock): ClassCoreLeaf {
    const dim = image.calculateDimension(new MeasurerStringBounder(this.ctx.measurer));
    const backcolor = paintOf(skinParamOf(ent).getBackgroundColor());
    return { image, width: dim.getWidth(), height: dim.getHeight(), backcolor };
  }

  /** The record of a leaf that is no note. */
  classifierOf(ent: Entity): Classifier | undefined {
    return this.classifiers.get(ent);
  }

  /** The record of a note, or of the first tip of a `TIPS` leaf; none for any other leaf. */
  noteOf(ent: Entity): ClassNote | undefined {
    return this.notes.get(ent);
  }

  /** Every leaf entity a record of the page stands for. */
  entities(): Entity[] {
    return [...this.classifiers.keys(), ...this.notes.keys()];
  }

  private indexNote(note: ClassNote): void {
    const ent = note.entity ?? note.tipsEntity;
    if (ent !== undefined && !this.notes.has(ent)) this.notes.set(ent, note);
  }
}
