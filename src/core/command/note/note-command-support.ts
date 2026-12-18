/** What `CommandFactoryNote` and `CommandFactoryNoteOnEntity` share: their diagram type and the recording hook. */
import type { NoteColorsSkinParam } from '../../abel/Colors.js';
import type { Entity } from '../../abel/Entity.js';
import type { ISkinParamWithSimple } from '../../abel/ISkinParam.js';
import type { Position } from '../../abel/Position.js';
import type { AbstractEntityDiagram } from '../../classdiagram/AbstractEntityDiagram.js';
import type { Rankdir } from '../../klimt/geom/Rankdir.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { BlocLines } from '../../utils/BlocLines.js';

/** Upstream's `AbstractEntityDiagram`, whose skin param has the colour set and the note colours (see
 *  `CommandFactoryNoteOnLink.ts#NoteOnLinkDiagram`). */
export type NoteDiagram = Omit<AbstractEntityDiagram, 'getSkinParam'> & {
  getSkinParam(): ISkinParamWithSimple & NoteColorsSkinParam & { getRankdir(): Rankdir };
};

/** What a note command wrote, as written. */
export interface NoteRecord {
  readonly note: Entity;
  /** The entity the note is on; absent for `CommandFactoryNote`. */
  readonly host?: Entity;
  /** As written, before the rankdir turns it. */
  readonly position?: Position;
  /** True when `of X` was not written, so the host is the last entity. */
  readonly implicitHost?: boolean;
  /** The note's lines: the quoted or single-line text cut at its newline marks, else the block's lines. */
  readonly lines: readonly string[];
  /** The raw `COLOR` group. */
  readonly color?: string;
  /** The raw `[[...]]` of a block; a single line's is ignored. */
  readonly url?: string;
}

/**
 * PORT-ONLY, retires with the AST projections (#303): called once the note leaf (and its link) exists, so an engine
 * can keep the written tokens its layout still reads (clst D4). A `kermor` note on a group makes no leaf and no call.
 */
export interface NoteCommandHooks<S extends NoteDiagram = NoteDiagram> {
  readonly onNote?: (record: NoteRecord, diagram: S) => void;
}

/** ` with n line(s) of text`. @see CommandFactoryNote.java:162-164, CommandFactoryNoteOnEntity.java:236-238 */
export function textClause(lines: BlocLines): string {
  const bodyCount = lines.size() > 2 ? lines.size() - 2 : 0;
  return ` with ${bodyCount}${bodyCount === 1 ? ' line' : ' lines'} of text`;
}

/** `, stereotype …`, `, tagged …`, `, background color …`. @see CommandFactoryNote.java:190-199 */
export function noteDecorationClause(arg: RegexResult): string {
  const stereotype = arg.get('STEREO', 0);
  const tags = arg.getLazzy('TAGS', 0);
  const color = arg.get('COLOR', 0);
  return (
    (stereotype === undefined ? '' : `, stereotype ${stereotype}`) +
    (tags === undefined || tags === '' ? '' : `, tagged ${tags}`) +
    (color === undefined ? '' : `, background color ${color}`)
  );
}
