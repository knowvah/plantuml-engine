/**
 * Note nodes of the state-diagram AST -- split out of ./ast.ts (which re-exports them, keeping every import
 * path) when that file passed the repo's 500-line cap (stdd T6c).
 */

// ---------------------------------------------------------------------------

import type { Entity } from '../../core/abel/Entity.js';
import type { StateUrl } from './state-geo-types.js';

export type NotePosition = 'left' | 'right' | 'top' | 'bottom';

/**
 * A note attached to a state (`note <pos> of <State> : text`, or the
 * bracketed/`end note` multi-line forms) or freestanding (`note as N1 ...
 * end note`). State diagrams have no relationship syntax, so a freestanding
 * note's alias has no later reference site — it exists purely so the note
 * text is captured under a stable id.
 * Made by core `CommandFactoryNoteOnEntity`.
 * Made by core `CommandFactoryNote`.
 */
export interface StateNote {
  /** Generated layout id (e.g. `__note_0`) for attached notes; the
   *  user-declared alias for freestanding notes. */
  id: string;
  /** Host state id the note is attached to (attached notes only). */
  target?: string;
  /**
   * True when `target` came from falling back to the last-created state
   * rather than an explicit `of <State>` clause — mirrors the
   * `CommandFactoryNote`(bare)/`CommandFactoryNoteOnEntity`(`of`) split in
   * the class engine's note handling (see class ast.ts's `ClassNote`).
   */
  implicitTarget?: true;
  position?: NotePosition;
  /** Note body (may contain newlines for multi-line notes). */
  text: string;
  /**
   * The composite scope active when the `note` command was parsed (`''` at
   * the diagram's top level, else the owning composite's `State.id`) --
   * mission A4 Phase L iter 9. Mirrors upstream's leaf placement: a note is
   * `diagram.reallyCreateLeaf`d under `quarkInContext(...)`, which resolves
   * relative to `getCurrentGroup()` -- the SAME "current parsing scope"
   * convention `FlatLink.scopeId` (state-composite-detect.ts) already uses
   * for `'[*]'` pseudostates. Drives which svek pass
   * (state-composite-pass.ts) the note's own DOT node is emitted into.
   * Made by core `CommandFactoryNoteOnEntity` (`CommandFactoryNoteOnEntity.java:342-344`).
   * Made by core `CommandFactoryNote` (`CommandFactoryNote.java:206-212`).
   */
  scopeId: string;
  /**
   * The note leaf's own `cpt1` tick (cms T8: its entity uid). An attached note's
   * `getUniqueSequence("GMN")` name burns one tick before it (`CommandFactoryNoteOnEntity.java:342`) and its link one
   * after (gedude-95-subi666/xodazu-26-cube992: `id="ent0005"` after start, state1, the link and GMN); a free note
   * (`CommandFactoryNote`) takes its alias as its quark name, one tick. `undefined` only on a hand-built test literal.
   */
  creationIndex?: number;
  /**
   * The note's raw `#color` / `#back:color;...` token as written. Core's `EntityImageNote` reads the entity's own
   * `Colors` (`EntityImageNote.java:102-105`, `:122-123`), so nothing draws from this field.
   */
  color?: string;
  /** The note's url (`State.link`). */
  link?: StateUrl;
  /** cms T8: the note's NOTE leaf. Optional: hand-built test ASTs carry none. */
  entity?: Entity;
}
