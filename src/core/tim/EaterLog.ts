/**
 * `!log <text>` diagnostic directive.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/EaterLog.java
 */

import { Eater } from './Eater.js';
import { StringLocated } from './StringLocated.js';
import type { TContext } from './TFunction.js';
import type { TMemory } from './TMemory.js';

/**
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/EaterLog.java
 */
export class EaterLog extends Eater {
  constructor(s: StringLocated) {
    super(s);
  }

  /**
   * `!log` is a user-requested, directive-triggered diagnostic (like
   * `!dump_memory` -- see `TMemoryGlobal#dumpDebug`'s doc comment for the
   * established precedent), so it is ported faithfully via `console.error`
   * (upstream's `Log.userLog` writes `System.err`, Log.java:129-134) rather than dropped as incidental logging noise.
   * @throws EaterException (thrown, not returned) on a malformed directive.
   */
  analyze(context: TContext, memory: TMemory): void {
    this.skipSpaces();
    this.checkAndEatChar('!log');
    this.skipSpaces();
    const logData =
      context.applyFunctionsAndVariables(memory, new StringLocated(this.eatAllToEnd(), this.getLineLocation())) ?? '';
    EaterLog.write(logData);
  }

  /**
   * What `!log` does with its text; `puml.log` does the same.
   * @see EaterLog.java:56-59 `write` at b066ee08c
   */
  static write(text: string): void {
    // Code review: `!log` prints to console.error with no embedder opt-out. Revisit if this library is ever embedded in a context where arbitrary console output is undesirable (e.g. a CSP-audited host page).
    console.error(`[Log] ${text}`);
  }
}
