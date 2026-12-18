import type { ParserPass } from './ParserPass.js';

/**
 * Generic command-dispatch-table entry, shared by every diagram engine's
 * line-oriented parser. Upstream declares one `Command<D extends Diagram>`
 * with `execute`, `isValid`, `isEligibleFor`, `explain`, and
 * `isCommandForbidden` (`command/Command.java:42-58`). This port keeps the
 * two members every engine's dispatch table actually uses today:
 *
 * - `pattern` — the compiled matcher tested against each line, replacing
 *   upstream's `getMatcher()`/`isValid(BlocLines)` machinery (line-level
 *   regex matching is this port's dispatch strategy — see each engine's
 *   parser for the match loop).
 * - `execute` — the side-effecting handler run on a match, ported from
 *   `execute(D diagram, BlocLines lines, ParserPass currentPass)`
 *   (`Command.java:44`), minus the diagram/pass argument — see the
 *   `passes` doc below for where pass-sensitivity lives instead.
 *
 * `passes` represents `isEligibleFor(ParserPass)` (`Command.java:52`) as a
 * declarative allowlist the dispatcher checks BEFORE calling `execute`,
 * rather than as a per-call method. Absent (`undefined`) means "eligible
 * on every pass" — exactly the behaviour of the `class`, `description`,
 * and `sequence` engines' dispatch tables today: none of them fork on
 * `ParserPass` at all, so none ever had an eligibility field to port.
 *
 * The state engine has no such table: its commands are the upstream classes, run by `PSystemCommandFactory`
 * (`StateDiagramFactory.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/Command.java:42-58
 */
export interface Command<S> {
  pattern: RegExp;
  execute(state: S, match: RegExpExecArray): void;
  passes?: readonly ParserPass[];
}
