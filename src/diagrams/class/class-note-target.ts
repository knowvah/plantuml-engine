/**
 * Whether a note command's target exists when the command runs. Split from `class-notes.ts` (500-line cap).
 */
import { existingEntityOf } from './class-ensure-classifier.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';
import { splitEndpointPort, stripQuotes } from './class-relationship-parser.js';

/** `CommandFactoryNoteOnEntity.java:313-316`: no `of X`, and no last entity. An execution error, not a silent no-op
 *  that leaves an empty diagram (T2 M8, unknown-bucket-routing-repair). */
const NOTHING_TO_NOTE_TO = 'Nothing to note to';

/**
 * `CommandFactoryNoteOnEntity#executeInternal` (`:319-322`): `quark.getData() == null` is `error("Not known: " + idShort)`,
 * at the command's line, so a target declared later is no target. Only a multi-line form can name a member (`C::x`,
 * `CommandFactoryTipOnEntity`), whose host is what must exist; a single-line form looks the whole text up.
 */
export function refuseUnknownNoteTarget(
  state: ParseState,
  target: string | undefined,
  implicit: boolean,
  singleLine = false,
): boolean {
  if (implicit || target === undefined) {
    if (state.diagram.getLastEntity() !== undefined) return false;
    refuseExecution(state, NOTHING_TO_NOTE_TO);
    return true;
  }
  const name = stripQuotes(target);
  const split = splitEndpointPort(name);
  const isTip = !singleLine && split.port !== undefined;
  const host = isTip ? split.id : name;
  if (existingEntityOf(state, host) !== undefined) return false;
  // `CommandFactoryTipOnEntity.java:216-219`: the tip's own wording.
  refuseExecution(state, isTip ? NOTHING_TO_NOTE_TO : `Not known: ${host}`);
  return true;
}
