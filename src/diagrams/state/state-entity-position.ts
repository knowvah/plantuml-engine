/**
 * EntityPosition classification (border-point leafs) — a property orthogonal
 * to `StateKind`, faithfully mirroring upstream's TWO independent
 * classification systems that both read the SAME `<<stereotype>>` text:
 *   - `Stereogroup#getLeafType` picks a pseudostate `StateKind`
 *     (choice/fork/join/…) — see `./state-parse-state.ts`'s
 *     `stereogroupKind`.
 *   - `Entity#getEntityPosition` (Entity.java:327-347) independently derives
 *     an `EntityPosition` (NORMAL/ENTRY_POINT/EXIT_POINT/…) via
 *     `EntityPosition.fromStereotype`, regardless of what Stereogroup says.
 *     `Stereogroup.java` in this checkout recognizes only
 *     choice/fork/join/start/end/history/history* — it has NO
 *     `entrypoint`/`exitpoint` case, so a `state d <<entrypoint>>`
 *     declaration keeps `StateKind:'normal'` (mission A4/T4 fact-4:
 *     resolved the T1/T2 contradiction — entry/exit points are created by
 *     the ORDINARY state-declaration path, not a dedicated command; only
 *     the EntityPosition read of the same stereotype text distinguishes
 *     them at layout time).
 * cms T9: both reads are core's now, `Entity#getEntityPosition` (`Entity.java:327-347`) on a state's entity and
 * `EntityPosition.fromStereotype` on a geometry's stereotype text.
 */

import type { EntityPosition } from '../../core/abel/EntityPosition.js';
import { fromStereotype } from '../../core/abel/EntityPosition.js';
import type { State } from './ast.js';

export type EntityPositionKind =
  'normal' | 'entrypoint' | 'exitpoint' | 'inputpin' | 'outputpin' | 'expansioninput' | 'expansionoutput';

/** Core `EntityPosition` to this port's lower-case kinds. State never makes a port (PORTIN/PORTOUT come from the
 *  description diagram's own port syntax), so those read as normal. */
const KIND_OF: Readonly<Record<EntityPosition, EntityPositionKind>> = {
  NORMAL: 'normal',
  ENTRY_POINT: 'entrypoint',
  EXIT_POINT: 'exitpoint',
  INPUT_PIN: 'inputpin',
  OUTPUT_PIN: 'outputpin',
  EXPANSION_INPUT: 'expansioninput',
  EXPANSION_OUTPUT: 'expansionoutput',
  PORTIN: 'normal',
  PORTOUT: 'normal',
};

/** Core `EntityPosition.fromStereotype` over a geometry's stereotype text (`StateNodeGeo.stereotype`, which carries no
 *  entity). */
export function positionFromStereotype(stereotype: string | undefined): EntityPositionKind {
  return stereotype === undefined ? 'normal' : KIND_OF[fromStereotype(`<<${stereotype}>>`)];
}

/** Core `Entity#getEntityPosition` through `State.entity` (cms T9); a state with no entity (a hand-built test AST) is
 *  normal. */
export function getEntityPosition(state: State): EntityPositionKind {
  return state.entity === undefined ? 'normal' : KIND_OF[state.entity.getEntityPosition()];
}

export function isBorderPoint(state: State): boolean {
  return getEntityPosition(state) !== 'normal';
}

/** EntityPosition.getShapeType() (EntityPosition.java) — `RECTANGLE_PORT`
 *  only for ENTRY_POINT/EXIT_POINT; INPUT_PIN/OUTPUT_PIN/EXPANSION_* stay
 *  plain `RECTANGLE` (`SvekNode#appendShape` only special-cases
 *  `RECTANGLE_PORT`, so those kinds never get the `:P` HTML-port
 *  treatment — and `usePortP()` is false for them too, since state
 *  diagrams never produce PORTIN/PORTOUT via `<<stereotype>>`, only via
 *  the description-diagram's own dedicated port syntax). */
export function usesPortShape(pos: EntityPositionKind): boolean {
  return pos === 'entrypoint' || pos === 'exitpoint';
}

/** EntityPosition.getInputs() — rank=source in the enclosing cluster's port
 *  chain (ClusterDotString.printRanks). */
const INPUT_POSITIONS: ReadonlySet<EntityPositionKind> = new Set(['entrypoint', 'inputpin', 'expansioninput']);

/** EntityPosition.getOutputs() — rank=sink. */
const OUTPUT_POSITIONS: ReadonlySet<EntityPositionKind> = new Set(['exitpoint', 'outputpin', 'expansionoutput']);

export function isInputPosition(pos: EntityPositionKind): boolean {
  return INPUT_POSITIONS.has(pos);
}

export function isOutputPosition(pos: EntityPositionKind): boolean {
  return OUTPUT_POSITIONS.has(pos);
}
