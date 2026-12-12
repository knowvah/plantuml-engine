/**
 * The dispatch loop of `Interp.run` (D4): a table of handlers indexed by
 * opcode, one handler per `case Op.X` of Java's `switch (ins & 0xff)`. The
 * handlers are in `Interp-ops-stack.ts`, `Interp-ops-data.ts`,
 * `Interp-ops-build.ts` and `Interp-ops-flow.ts`.
 *
 * @see sanskrit/Interp.java:507-1085 at b066ee08c
 */
import type { Frame, Handler } from './Interp-frame.js';
import type { Interp } from './Interp.js';
import { BUILD_HANDLERS } from './Interp-ops-build.js';
import { DATA_HANDLERS } from './Interp-ops-data.js';
import { FLOW_HANDLERS } from './Interp-ops-flow.js';
import { STACK_HANDLERS } from './Interp-ops-stack.js';
import { ARG_SHIFT, OPCODE_MASK } from './Op.js';

/** The number of distinct values of `ins & 0xff` (Interp.java:519). */
const OPCODES = 256;

/**
 * Indexes `(opcode, handler)` pairs by opcode. An opcode with no handler
 * stays `undefined`: Java's `default` arm.
 */
function indexByOpcode(groups: readonly (readonly (readonly [number, Handler])[])[]): (Handler | undefined)[] {
  const table: (Handler | undefined)[] = new Array<Handler | undefined>(OPCODES).fill(undefined);
  for (const group of groups) for (const [op, handler] of group) table[op] = handler;
  return table;
}

/**
 * The handler of each opcode, indexed by `Op` constant: `HANDLERS[Op.NOP]` is
 * the `case Op.NOP` arm.
 *
 * @see sanskrit/Interp.java:519-1081 at b066ee08c
 */
export const HANDLERS: readonly (Handler | undefined)[] = indexByOpcode([
  STACK_HANDLERS,
  DATA_HANDLERS,
  BUILD_HANDLERS,
  FLOW_HANDLERS,
]);

/**
 * Runs the frame `fr` from its `pc` and `sp` until it returns: the loop of
 * Java's `run` (Interp.java:507-518). `pcs[level]` is updated before each
 * instruction, for `execute` to find the handler of an exception.
 *
 * @see sanskrit/Interp.java:507-518,1082-1085 at b066ee08c
 */
export function run(interp: Interp, fr: Frame): unknown {
  const pcs = interp.pcs;
  const c = fr.code.code;
  for (;;) {
    const ins = c[fr.pc++] as number;
    pcs[fr.level] = fr.pc;
    const arg = ins >>> ARG_SHIFT;
    const handler = HANDLERS[ins & OPCODE_MASK];
    if (handler === undefined) throw new Error(`bad opcode ${ins & OPCODE_MASK}`);
    const r = handler(interp, fr, arg);
    if (r !== undefined) return r;
  }
}
