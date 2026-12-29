/**
 * Class-diagram Note AST types (NotePosition, ClassNote). Split out of
 * `ast.ts` (line cap); re-exported from `ast.ts` for existing import sites.
 */

import type { Entity } from '../../core/abel/Entity.js';

export type NotePosition = 'left' | 'right' | 'top' | 'bottom';

/**
 * A note. Two forms:
 *  - `note <pos> of <Entity>` — attached to a classifier; PlantUML lays this
 *    out as its own graphviz node connected to the host by a plain
 *    connector edge. `target` and `position` are set.
 *  - `note as <alias> ... end note` — freestanding/unattached; still becomes
 *    its own graph node (inside its enclosing package, if any), but has no
 *    host classifier and no position until/unless a later relationship
 *    line connects it to something. `target` and `position` are undefined;
 *    `id` is the user-declared alias so relationship endpoints can resolve
 *    to it.
 */
export interface ClassNote {
  /** Generated layout id (e.g. `__note_0`) for attached notes; the
   *  user-declared alias (e.g. `N3`) for freestanding notes. */
  id: string;
  /**
   * cmc D4: the core entity this record projects; absent only on a hand-built AST. Retired with the projection
   * (#301/#303).
   */
  entity?: Entity;
  /**
   * Transitional (cmc D6), removed with D4's projection: a tip after the first on its (host, side) has no entity of its
   * own; this is the shared `TIPS` leaf it was put on (`putTip`, `CommandFactoryTipOnEntity.java:212-232`).
   */
  tipsEntity?: Entity;
}
