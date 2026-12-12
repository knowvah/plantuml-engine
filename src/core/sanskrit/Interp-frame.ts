/**
 * The frame record of the interpreter loop and the helpers `Interp.execute`
 * and `Interp.run` share (D4): the exception-table search, the "unbound"
 * errors and the `except` match.
 *
 * @see sanskrit/Interp.java:467-493 at b066ee08c
 */
import type { Code } from './Code.js';
import type { Interp } from './Interp.js';
import type { PyException } from './PyException.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';
import type { PyError } from './PyError.js';

/**
 * What Java's `run(code, f, globals, pc, sp, level)` keeps in local variables
 * (`Interp.java:507-514`), as one record so that the handler of each opcode
 * (D4) can be a function of its own.
 *
 * Mutation contract: `pc` and `sp` belong to the loop and its handlers. The
 * loop reads `pc` and increments it before it calls a handler; a handler reads
 * and writes `sp` (it loads `fr.sp` into a local first and stores it back
 * before it returns, as the Java arm uses the local `sp`) and writes `pc` only
 * to jump. When a handler throws, `sp` may be stale: `Interp.execute` then
 * recomputes it from the exception table (`Interp.java:451`) and takes `pc`
 * from `pcs[level]`, exactly as the Java does, so nothing reads the stale
 * value. `f` is the frame array of the call (locals, then the value stack),
 * shared with `Interp.frames`; `code`, `globals` and `level` never change.
 *
 * @see sanskrit/Interp.java:507-514 at b066ee08c
 */
export interface Frame {
  readonly code: Code;
  readonly f: unknown[];
  readonly globals: Map<string, unknown>;
  pc: number;
  sp: number;
  /** The call depth of the frame (`level` of Java's `run`): the index of its entry in `pcs` and `hbase`. */
  readonly level: number;
}

/**
 * The code of one opcode: one `case` of Java's `switch (ins & 0xff)`. It
 * returns `undefined` to go on with the next instruction, or the value the
 * frame returns (only `RETURN`: a value on the stack is never `undefined`,
 * which stands for Java `null`, an unbound slot).
 *
 * @see sanskrit/Interp.java:519-1081 at b066ee08c
 */
export type Handler = (interp: Interp, fr: Frame, arg: number) => unknown;

/**
 * The index of the exception-table entry that covers `pc`, or -1.
 *
 * @see sanskrit/Interp.java:467-472 at b066ee08c
 */
export function findHandler(code: Code, pc: number): number {
  for (let i = 0; i < code.excStart.length; i++)
    if (pc >= (code.excStart[i] as number) && pc < (code.excEnd[i] as number)) return i;
  return -1;
}

/**
 * The error of reading a local or free variable that has no value.
 *
 * @see sanskrit/Interp.java:474-481 at b066ee08c
 */
export function unbound(code: Code, slot: number): PyError {
  const name = code.slotNames[slot];
  if (slot >= code.firstFree && slot < code.firstFree + code.nfree) {
    return PyOps.err(
      Types.NAME_ERROR,
      `cannot access free variable '${name}' where it is not associated with a value in enclosing scope`,
    );
  }
  return PyOps.err(
    Types.UNBOUND_LOCAL,
    `cannot access local variable '${name}' where it is not associated with a value`,
  );
}

/**
 * Whether the `except` clause `t` (a class or a tuple of classes) catches `e`.
 *
 * @see sanskrit/Interp.java:483-493 at b066ee08c
 */
export function excMatches(e: PyException, t: unknown): boolean {
  if (t instanceof PyType && t.exception) return e.type.isSubtypeOf(t);
  if (t instanceof PyTuple) {
    for (const o of t.items) if (excMatches(e, o)) return true;
    return false;
  }
  throw PyOps.err(Types.TYPE_ERROR, 'catching classes that do not inherit from BaseException is not allowed');
}
