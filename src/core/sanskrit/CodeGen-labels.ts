/**
 * The small records `CodeGen` keeps while it emits: jump labels, the loops
 * around the statement being compiled, and exception-table entries.
 *
 * @see sanskrit/CodeGen.java:19-41 at b066ee08c
 */

/**
 * A jump target. `pos` and `depth` are -1 until the label is bound or first
 * jumped to; `refs` holds the instructions waiting for the position.
 *
 * @see sanskrit/CodeGen.java:19-23 at b066ee08c
 */
export class Label {
  pos = -1;
  depth = -1;
  readonly refs: number[] = [];
}

/**
 * A loop being compiled: where `continue` and `break` go.
 *
 * @see sanskrit/CodeGen.java:25-36 at b066ee08c
 */
export class Loop {
  /**
   * @param iterator true for a "for" loop: the iterator is on the stack and
   *   must be popped by break.
   */
  constructor(
    readonly continueLabel: Label,
    readonly breakLabel: Label,
    readonly iterator: boolean,
  ) {}
}

/**
 * One row of the exception table, before its handler is bound.
 *
 * @see sanskrit/CodeGen.java:38-41 at b066ee08c
 */
export class Entry {
  start = 0;
  end = 0;
  depth = 0;
  /** Java sets it right after the constructor (CodeGen.java:807-811); a fresh label stands in until then. */
  handler = new Label();
}
