/**
 * `ProtectedCommand`: every command's `execute` runs inside one (`AbstractDiagram#executeCommand`,
 * `core/AbstractDiagram.java:173-180`), so a throw (a Java `NullPointerException`, a `NumberFormatException`) is an
 * execution error at that command, not a crash. Only `execute` is wrapped here: `isValid` is a pass-through upstream
 * (`:84-86`), and `getCandidate` calls it on the bare command.
 *
 * Adaptations: the wrapped object is the factory's claim, whose lines are already bound (`PSystemCommandFactory.ts`);
 * `Logme`/`Log` have no sink here, so `MODE_VEGA`'s wording (no version) is not ported; the error itself stays on the
 * result (`getRootCause`) and on the refusal (`ParseRefusal#rootCause`). `t.toString()` is {@link javaToString}.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/ProtectedCommand.java:47-111
 */
import { versionString } from '../version.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import type { ParserPass } from './ParserPass.js';

/** What a `ProtectedCommand` wraps: `Command#execute` with its lines bound. */
export interface ExecutableCommand<S> {
  execute(system: S, currentPass: ParserPass): CommandExecutionResult;
}

/** The `java.lang` exceptions, whose simple name the port's messages start with. */
const JAVA_LANG_EXCEPTION =
  /^(?:(?:Illegal(?:State|Argument)|NumberFormat|UnsupportedOperation|NullPointer|ClassCast|Arithmetic|(?:String|Array)?IndexOutOfBounds)Exception)\b/;

/**
 * `Throwable#toString`: the class name, then the message. A port throws the Java exception as an `Error` whose message
 * is the class's simple name and the Java message (`IllegalStateException`, `NumberFormatException: For input …`), so
 * the package is what is missing. An error no Java class stands for is its message alone.
 * @see ProtectedCommand.java:74
 */
function javaToString(t: Error): string {
  return JAVA_LANG_EXCEPTION.test(t.message) ? `java.lang.${t.message}` : t.message;
}

export class ProtectedCommand<S> implements ExecutableCommand<S> {
  private readonly cmd: ExecutableCommand<S>;

  /** @see ProtectedCommand.java:51-53 */
  constructor(cmd: ExecutableCommand<S>) {
    this.cmd = cmd;
  }

  /** @see ProtectedCommand.java:55-77 */
  execute(system: S, currentPass: ParserPass): CommandExecutionResult {
    try {
      return this.cmd.execute(system, currentPass);
    } catch (t) {
      const msg = `You should send a mail to plantuml@gmail.com with this log (V${versionString()})`;
      if (t instanceof Error) return CommandExecutionResult.error(`${msg} ${javaToString(t)}`, t);
      return CommandExecutionResult.error(`${msg} ${String(t)}`);
    }
  }
}
