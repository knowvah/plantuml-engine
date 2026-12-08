/**
 * A state leaf's size and shape type, as the core driver's `SvekNode` reads them off its image (ssd D2,
 * `state-leaf-image.ts`): `measureState`'s box and shape, the border point's fixed box, the JSON table. A border
 * point's shape type and box are core `EntityPosition#getShapeType`/`#getDimension`'s; an entry/exit point answers its
 * label width and core `SvekNode` chooses the port table or the plain rect.
 *
 * @see ~/git/plantuml/.../svek/image/EntityImageStateBorder.java
 * @see ~/git/plantuml/.../abel/EntityPosition.java
 */
import type { State } from './ast.js';
import { stateNameFontSizeOf } from '../../core/state-style-facts.js';
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import { ShapeType } from '../../core/svek/ShapeType.js';
import { measureState, hidesEmptyDescription } from './state-sizing.js';
import { stateFontFamily } from './state-render-colors.js';
import type { Entity } from '../../core/abel/Entity.js';
import { EntityPosition, getDimension, getShapeType } from '../../core/abel/EntityPosition.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';

/** What the leaf sizer reads: the layout's theme, measurer, rankdir and `hide empty description`. */
export interface LeafNodeCtx {
  theme: Theme;
  measurer: StringMeasurer;
  rankdir: 'TB' | 'LR';
  /** `ast.hideEmptyDescription` (`DiagramCtx.hideEmptyDescription`). */
  hideEmptyDescription: boolean;
}

/** What a state sizer answered for one leaf, as an `IEntityImage` reads it. */
export interface StateLeafSize {
  readonly width: number;
  readonly height: number;
  readonly shapeType: ShapeType;
  /** `EntityImageStateBorder#getMaxWidthFromLabelForEntryExit`, for a `RECTANGLE_PORT` leaf. */
  readonly labelWidth?: number;
}

/** A border point: core `EntityPosition#getShapeType` at its `getDimension` box (`EntityImageStateBorder`). */
function borderPointSize(entity: Entity, s: State, ctx: LeafNodeCtx): StateLeafSize {
  const pos = entity.getEntityPosition();
  const dim = getDimension(pos, ctx.rankdir === 'LR' ? Rankdir.LEFT_TO_RIGHT : Rankdir.TOP_TO_BOTTOM);
  const size = { width: dim.getWidth(), height: dim.getHeight(), shapeType: getShapeType(pos) };
  if (size.shapeType !== ShapeType.RECTANGLE_PORT) return size;
  // ENTRY_POINT/EXIT_POINT: the width of the entity's own description, for core `SvekNode` to choose the port table
  // (`EntityImageStateBorder#getMaxWidthFromLabelForEntryExit`, `EntityImageStateBorder.java:110-114`).
  const font: FontSpec = { family: stateFontFamily(ctx.theme), size: stateNameFontSizeOf(ctx.theme) };
  return { ...size, labelWidth: ctx.measurer.measure(s.display, font).width };
}

/**
 * A leaf's size and shape type: the border-point box when the entity position is not NORMAL (it overrides the
 * stereotype-derived kind, mechanisms.md §1), else `measureState`. `State.explicitComposite` tells `state A` from
 * `state B {}` for `hide empty description` (stdd T6c, `GeneralImageBuilder.java:135-136` against
 * `GroupMakerState.java:113-114`).
 */
export function stateLeafSize(s: State, ctx: LeafNodeCtx): StateLeafSize {
  if (s.entity !== undefined && s.entity.getEntityPosition() !== EntityPosition.NORMAL)
    return borderPointSize(s.entity, s, ctx);
  const hides = hidesEmptyDescription(s, ctx.hideEmptyDescription);
  const { width, height, shapeType } = measureState(s, hides, ctx.theme, ctx.measurer, ctx.rankdir);
  return { width, height, shapeType };
}
