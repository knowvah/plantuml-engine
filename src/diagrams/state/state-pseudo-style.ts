/**
 * Style reads state's composite styles share (`state-cluster-style.ts`, `state-box-style.ts`): the document builder
 * through the entity, a style's shadow, a stroke's dash as the SVG driver prints it.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Style } from '../../core/style/Style.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';

/** `entity.getSkinParam().getCurrentStyleBuilder()`: the document builder the state skin param holds (ssq D2). */
export function stateStyleBuilder(entity: Entity): StyleBuilder {
  return entity.getSkinParam().getCurrentStyleBuilder() as StyleBuilder;
}

/** `style.getShadowing()`; a shape that casts none has no field. */
export function shadowingOf(style: Style): { shadowing?: number } {
  const shadowing = style.getShadowing();
  return shadowing > 0 ? { shadowing } : {};
}

/** A dashed stroke's `stroke-dasharray`, as the SVG driver prints `UStroke`'s dash (`SvgGraphics.java`). */
export function dashOf(stroke: UStroke): { strokeDasharray?: string } {
  const visible = stroke.getDashVisible();
  return visible === 0 ? {} : { strokeDasharray: `${visible},${stroke.getDashSpace()}` };
}
