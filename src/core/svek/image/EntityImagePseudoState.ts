/**
 * `EntityImagePseudoState` — a history pseudo-state (`[H]`, `state h <<history>>`): its style query, the implicit
 * `history` stereotype every history state answers to, and the style and colours its constructor reads.
 *
 * Ported: the query parts (`getStyleQuery`, `getImplicitStereotypes`, the constructor's merged style and `Colors`,
 * `calculateDimensionSlow`, `getShapeType`). Not ported, throwing `unported:`: `drawU`, which the state engine still
 * draws in `renderer-pseudostate.ts` (#303). Port-only: the query parts take the skin param's builder and colour set
 * rather than extending `AbstractEntityImage`, whose `LeafImageSkinParam` the state skin param does not implement (the
 * images move into core with #302/#303); `getStyle`/`getColors` hand the constructor's fields to that drawing.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePseudoState.java:60-137
 */
import type { Colors } from '../../abel/Colors.js';
import type { Entity } from '../../abel/Entity.js';
import type { HColorSet } from '../../klimt/color/HColorSet.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { Style } from '../../style/Style.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { getStyleName } from '../diagram-type-style-name.js';
import { ShapeType } from '../ShapeType.js';
import { UnportedError } from '../UnportedError.js';

/** `H`, the shallow history's letter. @see EntityImagePseudoState.java:67-69 */
export const HISTORY_TEXT = 'H';

/** The two skin-param members the constructor reads. */
export interface PseudoStateSkinParam {
  getCurrentStyleBuilder(): StyleBuilder;
  getIHtmlColorSet(): HColorSet;
}

/** @see EntityImagePseudoState.java:60 */
export class EntityImagePseudoState {
  /** @see EntityImagePseudoState.java:62 */
  static readonly SIZE = 22;

  protected readonly entity: Entity;
  /** @see EntityImagePseudoState.java:64 */
  private readonly style: Style;
  /** @see EntityImagePseudoState.java:65 */
  private readonly colors: Colors;
  /** The letter `desc` is built from (`Display.create(historyText)`, java:101). */
  readonly historyText: string;

  /**
   * The query with the entity's stereotype, then each implicit stereotype; the style merged from the current builder.
   * @see EntityImagePseudoState.java:84-102
   */
  constructor(entity: Entity, skinParam: PseudoStateSkinParam, historyText: string = HISTORY_TEXT) {
    this.entity = entity;
    this.historyText = historyText;
    let query = this.getStyleQuery().withStereotype(entity.getStereotype());
    for (const implicit of this.getImplicitStereotypes()) query = query.withStereotype(implicit);

    const style = skinParam.getCurrentStyleBuilder().getMergedStyle(query);
    if (style === undefined) throw new Error('NullPointerException: no pseudo-state style merged');
    this.style = style;
    this.colors = entity.getColors();
  }

  /** `DIAMOND.add(getStyleName())`. @see EntityImagePseudoState.java:71-74 */
  getStyleQuery(): StyleQuery {
    return StyleQueries.DIAMOND.add(getStyleName(this.entity.getDiagramType()));
  }

  /**
   * Every history pseudo-state answers to `history`, so `.history { … }` reaches `[H]`, `<<history>>` and the deep
   * variant alike. @see EntityImagePseudoState.java:76-86
   */
  protected getImplicitStereotypes(): readonly string[] {
    return ['history'];
  }

  /** Port-only: the merged style `drawU` reads. */
  getStyle(): Style {
    return this.style;
  }

  /** Port-only: the entity's colours `drawU` passes to `colors.getColor(style, …)`. */
  getColors(): Colors {
    return this.colors;
  }

  /** @see EntityImagePseudoState.java:104-107 */
  calculateDimensionSlow(): XDimension2D {
    return new XDimension2D(EntityImagePseudoState.SIZE, EntityImagePseudoState.SIZE);
  }

  /** @see EntityImagePseudoState.java:109-132 */
  drawU(): never {
    throw new UnportedError('EntityImagePseudoState.drawU, which renderer-pseudostate.ts draws', '#303');
  }

  /** @see EntityImagePseudoState.java:134-136 */
  getShapeType(): ShapeType {
    return ShapeType.CIRCLE;
  }
}
