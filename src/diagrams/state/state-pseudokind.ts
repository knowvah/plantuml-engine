/**
 * Pseudostate marker constants + stereotype/compound-id → `StateKind`
 * classification — split out of `state-parse-state.ts` (mission G4 S7,
 * 500-line file-cap compliance; pure move, no behavior change). These are
 * pure, stateless lookup functions (no dependency on `ParseState`/`Scope`),
 * unlike the rest of `state-parse-state.ts`'s own scope-stack/mutable-parse-
 * state machinery — a clean SRP split, not an arbitrary line-count cut.
 */

import { LeafType } from '../../core/abel/LeafType.js';
import type { Stereogroup } from '../../core/stereo/Stereogroup.js';
import type { StateKind } from './ast.js';
import { isSyncBarId } from './state-transitions.js';

// ---------------------------------------------------------------------------
// Pseudostate markers
// ---------------------------------------------------------------------------

/** The reserved pseudostate id used for initial and final transitions. */
export const PSEUDOSTATE = '[*]';

/** The shallow history pseudostate id. */
const HISTORY_SHALLOW = '[H]';

/** The deep history pseudostate id. */
const HISTORY_DEEP = '[H*]';

// ---------------------------------------------------------------------------
// Stereotype → StateKind mapping
// ---------------------------------------------------------------------------

/**
 * `Stereogroup#getLeafType`'s answer as this port's `StateKind`: upstream reads the FIRST `<<label>>` of the group,
 * lower-cased, against `choice`/`fork`/`join`/`start`/`junction`/`end`/`history`/`history*`; anything else keeps
 * `LeafType.STATE` (our `'normal'`). `<<entrypoint>>`/`<<exitpoint>>` stay normal: the independent `EntityPosition`
 * axis (`./state-entity-position.ts`) classifies them. ssq T4: read through the core `Stereogroup`, so the port's
 * former `deephistory` key is gone (the jar draws `state x <<deepHistory>>` as a plain state, probe
 * `probe_deephistory_label`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java:113-138
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java:188-191
 */
const KIND_OF_LEAF_TYPE: ReadonlyMap<LeafType, StateKind> = new Map<LeafType, StateKind>([
  [LeafType.STATE_CHOICE, 'choice'],
  [LeafType.PSEUDO_STATE, 'history'],
  [LeafType.DEEP_HISTORY, 'deepHistory'],
  [LeafType.CIRCLE_START, 'initial'],
  [LeafType.CIRCLE_END, 'final'],
  [LeafType.JUNCTION, 'junction'],
]);

/** `fork` and `join` share `LeafType.STATE_FORK_JOIN`; the port's kinds keep the written word. */
const JOIN_LABEL = 'join';

export function stereogroupKind(stereogroup: Stereogroup): StateKind {
  const type = stereogroup.getLeafType();
  if (type === undefined) return 'normal';
  if (type === LeafType.STATE_FORK_JOIN)
    return stereogroup.getLabels()[0]!.toLowerCase() === JOIN_LABEL ? 'join' : 'fork';
  return KIND_OF_LEAF_TYPE.get(type) ?? 'normal';
}

/**
 * Resolve the kind for a pseudostate transition endpoint id: exact
 * shallow/deep history (`[H]`/`[H*]`), or a `=name=` synchronization bar
 * reference. Compound `StateId[H]`/`StateId[H*]` forms are NOT resolved
 * here — see `compoundHistoryKind` below.
 */
export function pseudoKindForId(id: string): StateKind | undefined {
  if (id === HISTORY_SHALLOW) return 'history';
  if (id === HISTORY_DEEP) return 'deepHistory';
  if (isSyncBarId(id)) return 'syncBar';
  return undefined;
}

/**
 * Compound `StateId[H]`/`StateId[H*]` endpoint — `CommandLinkStateCommon
 * #getEntity`'s `code.endsWith("[H]")`/`code.endsWith("[H*]")` branches
 * (case-SENSITIVE suffix match, unlike the bare form's `equalsIgnoreCase`
 * above — faithfully preserved, not an oversight). Checked in the SAME
 * order as upstream: the deep suffix is tested before the shallow one so a
 * deep reference is never mis-split as a shallow one with a literal `*]`
 * trailing the composite name. Returns the referenced composite's own id
 * (`idShort`) plus which history flavor, or `undefined` when `id` is not a
 * compound history reference at all.
 * @see ~/git/plantuml/.../statediagram/command/CommandLinkStateCommon.java#getEntity
 */
export function compoundHistoryKind(id: string): { idShort: string; kind: StateKind } | undefined {
  if (id.endsWith(HISTORY_DEEP)) return { idShort: id.slice(0, -HISTORY_DEEP.length), kind: 'deepHistory' };
  if (id.endsWith(HISTORY_SHALLOW)) return { idShort: id.slice(0, -HISTORY_SHALLOW.length), kind: 'history' };
  return undefined;
}
