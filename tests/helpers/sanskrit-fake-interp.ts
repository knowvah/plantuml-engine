/**
 * Test doubles around the real `Interp` (T12).
 *
 * {@link newInterp} is a real `Interp` (its constructor runs `Builtins.install`)
 * with a test's own builtin names set over the installed ones. An
 * interpreter that records what the program counts is {@link fakeInterp}: a
 * real `Interp` whose `work`, `allocated` and `made` also keep their
 * arguments.
 */
import { Code, type CodeInit } from '../../src/core/sanskrit/Code.js';
import { Interp } from '../../src/core/sanskrit/Interp.js';
import type { PyException } from '../../src/core/sanskrit/PyException.js';
import type { PyModule } from '../../src/core/sanskrit/PyModule.js';
import { ARG_SHIFT } from '../../src/core/sanskrit/Op.js';

/** An interpreter with `out` as its output, and `builtins` set over the builtin names `Builtins.install` made. */
export function newInterp(out: (text: string) => void = () => {}, builtins: Record<string, unknown> = {}): Interp {
  const interp = new Interp(out);
  for (const [name, value] of Object.entries(builtins)) interp.builtins.set(name, value);
  return interp;
}

/** The fields of an empty `Code` (no instruction, no variable), with `parts` set over them. */
function codeInit(parts: Partial<CodeInit>): CodeInit {
  return {
    name: '<test>',
    filename: 'test.py',
    code: new Int32Array(0),
    lines: new Int32Array(0),
    consts: [],
    names: [],
    nslots: 0,
    maxStack: 0,
    argcount: 0,
    kwonlycount: 0,
    varargsSlot: -1,
    kwargsSlot: -1,
    paramNames: [],
    firstFree: 0,
    nfree: 0,
    isModule: false,
    excStart: new Int32Array(0),
    excEnd: new Int32Array(0),
    excHandler: new Int32Array(0),
    excDepth: new Int32Array(0),
    slotNames: [],
    ...parts,
  };
}

/** A `Code` that is nothing but a name, for a `PyFunction` a test never runs. */
export function namedCode(name: string): Code {
  return new Code(codeInit({ name }));
}

export interface FakeInterp extends Interp {
  workCount: number;
  allocatedUnits: number;
  madeValues: unknown[];
}

export function fakeInterp(
  parts: {
    globals?: Map<string, unknown>;
    modules?: Map<string, PyModule>;
    frames?: unknown[][];
    handled?: PyException[];
  } = {},
): FakeInterp {
  const interp = newInterp() as FakeInterp;
  // The maps are the test's own, by identity (`Memory.live` marks a map as seen); the constructor's
  // `__name__` global does not belong in a fake.
  Object.defineProperty(interp, 'globals', { value: parts.globals ?? new Map<string, unknown>() });
  Object.defineProperty(interp, 'modules', { value: parts.modules ?? new Map<string, PyModule>() });
  interp.frames.push(...(parts.frames ?? []));
  interp.handled.push(...(parts.handled ?? []));
  interp.workCount = 0;
  interp.allocatedUnits = 0;
  interp.madeValues = [];
  interp.work = (n: number): void => {
    interp.workCount += n;
  };
  interp.allocated = (units: number): void => {
    interp.allocatedUnits += units;
  };
  interp.made = <T>(v: T): T => {
    interp.madeValues.push(v);
    return v;
  };
  return interp;
}

/** One instruction: an opcode and its argument (0 when omitted). */
export type Ins = readonly [op: number, arg?: number];

/**
 * A module-level `Code` made of the instructions `ops`, for a test that wants
 * one opcode on a stack it set up by hand (`op | arg << ARG_SHIFT`, as `CodeGen`
 * encodes). `maxStack` slots follow the `nslots` variables.
 */
export function assemble(
  ops: readonly Ins[],
  parts: { consts?: unknown[]; names?: string[]; nslots?: number; maxStack?: number } = {},
): Code {
  return new Code(
    codeInit({
      code: Int32Array.from(ops, ([op, arg]) => op | ((arg ?? 0) << ARG_SHIFT)),
      lines: Int32Array.from(ops, () => 1),
      consts: parts.consts ?? [],
      names: parts.names ?? [],
      nslots: parts.nslots ?? 0,
      maxStack: parts.maxStack ?? 8,
      isModule: true,
    }),
  );
}

/** Runs module-level `code` in `interp`'s globals and returns what its `RETURN` returns. */
export function execute(interp: Interp, code: Code): unknown {
  const frame: unknown[] = new Array<unknown>(code.nslots + code.maxStack).fill(undefined);
  return interp.execute(code, frame, interp.globals);
}
