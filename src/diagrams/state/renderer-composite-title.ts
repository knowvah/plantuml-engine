/**
 * stdd T5a: an autonom composite title's placement by the `state.name` style's `HorizontalAlignment`
 * (`InnerStateAutonom.java:91`, `HorizontalAlignment.java:79-90`), split out of `renderer-composite-box.ts` (500-line
 * cap). A cluster's title is core's (`core/svek/cluster-draw-state.ts`, #302).
 */
import type { StateNodeGeo, StateTextLine } from './state-geo-types.js';

/** The creole block's width: the widest line (`XDimension2D#mergeTB`). */
export function textBlockWidth(lines: readonly StateTextLine[]): number {
  let out = 0;
  for (const ln of lines) if (ln.width > out) out = ln.width;
  return out;
}

/** `state.name { HorizontalAlignment }` (`plantuml.skin:284` center), read by `state-cluster-style.ts`; the skin's
 *  default for a hand-built geometry. */
export function stateNameAlignment(node: StateNodeGeo): 'left' | 'center' | 'right' {
  return node.clusterStyle?.alignment ?? 'center';
}

/** Each line inside the block, by the `name` style's alignment (`SheetBlock1`'s per-stripe placement). */
export function titleLineX(
  node: StateNodeGeo,
  lines: readonly StateTextLine[],
  blockX: number,
): (ln: StateTextLine) => number {
  const align = stateNameAlignment(node);
  const blockWidth = textBlockWidth(lines);
  return (ln) => {
    if (align === 'left') return node.x + blockX;
    if (align === 'right') return node.x + blockX + blockWidth - ln.width;
    return node.x + blockX + (blockWidth - ln.width) / 2;
  };
}
