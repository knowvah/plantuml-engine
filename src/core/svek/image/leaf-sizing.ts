/**
 * Leaf-node box sizing for the description diagram engine.
 *
 * T6 (description-leaf-sizing-audit, ADR-6): `measureLeafNode` routes most
 * USymbols through the SAME faithful path the renderer already uses --
 * `EntityImageDescription.calculateDimensionSlow` -- superseding the flat
 * per-symbol tables that used to re-derive this geometry independently.
 *
 * Every leaf runs through `measureEntityLeaf`, the same `EntityImageDescription` the renderer draws, `<latex>` included
 * since ddd-T5e: a `<latex>` box is its image atom (`AtomMath.java:65-70`), and an ellipse's `Footprint` sees it as a
 * raster `UImage`, one less each way (`AtomMath.java:90-95`, `UImage.java:87-92`). `folder`/`package` route the shown
 * title through the real `create2`/`BodyEnhanced1` (see their `case` below). `measureUsecase` and
 * `measureUsecaseOrActorLeaf` are the entry points the class engine and the tests call.
 *
 * See `plans/description-leaf-sizing-audit/decisions.md` (ADR-6),
 * `plans/sizer-footprint-parity/decisions.md` (ADR-1/2/4),
 * `plans/svg-sprite-nanoparser/decisions.md` (ADR-3),
 * `plans/si10-usecase-actor-routing/decisions.md` (ADR-1/2), and
 * `plans/si14-usymbol-measurement-sharing/decisions.md` (ADR-3/4).
 */

import type { LeafSizingSubject } from './LeafSizingSubject.js';
import type { StringMeasurer, FontSpec } from '../../measurer.js';
import type { SpriteDimsLookup } from '../../creole-atoms.js';
import { measureEntityLeaf } from './leaf-sizing-entity.js';
import { type Dim } from './leaf-sizing-consts.js';

/** Re-exported so existing importers of these keep working unchanged. */
export {
  type BoxSizingOpts,
  type ComponentStyle,
  ACTOR_HEIGHT,
  ACTOR_WIDTH,
  INTERFACE_CIRCLE_SIZE,
  PORT_SIZE,
  USECASE_HEIGHT,
} from './leaf-sizing-consts.js';

/** SI10/ADR-2: the class engine's usecase/actor entry point, defined in
 *  `leaf-sizing-entity.ts` (a same-mission split, see that file's doc) and
 *  re-exported here so `leaf-sizing.ts` remains the ONE module that exports
 *  usecase/actor leaf sizing, per ADR-2. */
export { measureUsecaseOrActorLeaf, measureUsecaseOrActorLeafInk } from './leaf-sizing-entity.js';
export type { LeafSymbolInk } from './leaf-sizing-entity.js';

/** A usecase's box through `measureEntityLeaf`, the same `Footprint#getEllipse` `TextBlockInEllipse` uses. */
export function measureUsecase(
  display: string,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  sprites?: SpriteDimsLookup,
  stereotype?: readonly string[],
): Dim {
  const node: LeafSizingSubject = {
    id: '',
    display,
    symbol: 'usecase',
    ...(stereotype === undefined ? {} : { stereotype }),
  };
  return measureEntityLeaf(node, fontSpec, { opts: undefined, sprites, measurer }, false);
}

// ---------------------------------------------------------------------------
// T6 (ADR-6): route through EntityImageDescription -- see leaf-sizing-entity.ts
// ---------------------------------------------------------------------------
