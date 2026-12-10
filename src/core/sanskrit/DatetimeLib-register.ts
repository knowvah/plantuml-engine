/**
 * The registration helpers of `DatetimeLib` and the methods the two classes share: `__eq__`, `__hash__` and the
 * four ordering methods.
 *
 * @see sanskrit/DatetimeLib.java:295-345 at b066ee08c
 */
import { Builtin, type BuiltinFn, type BuiltinKwFn } from './Builtin.js';
import type { DatetimeLib } from './DatetimeLib.js';
import { PyInstance } from './PyInstance.js';
import { PyNotImplemented } from './PyNotImplemented.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/** @see sanskrit/DatetimeLib.java:297-299 at b066ee08c */
export function method(dict: Map<string, unknown>, name: string, fn: BuiltinFn): void {
  dict.set(name, Builtin.method(name, fn));
}

/** @see sanskrit/DatetimeLib.java:301-303 at b066ee08c */
export function methodKw(dict: Map<string, unknown>, name: string, fn: BuiltinKwFn): void {
  dict.set(name, Builtin.methodKw(name, fn));
}

/** @see sanskrit/DatetimeLib.java:305-307 at b066ee08c */
export function classFn(dict: Map<string, unknown>, name: string, fn: BuiltinFn): void {
  dict.set(name, new Builtin(name, fn));
}

/**
 * `x() takes exactly one argument (n given)` for a class function: each Java site writes the check inline
 * (DatetimeLib.java:405,413,418,510,525).
 */
export function exactlyOne(name: string, a: readonly unknown[]): void {
  if (a.length !== 1) {
    throw PyOps.err(Types.TYPE_ERROR, `${name}() takes exactly one argument (${a.length} given)`);
  }
}

/**
 * A method that takes no arguments but self.
 *
 * @see sanskrit/DatetimeLib.java:309-313 at b066ee08c
 */
export function count(name: string, a: readonly unknown[], n: number): void {
  if (a.length !== n) throw PyOps.err(Types.TYPE_ERROR, `${name}() takes no arguments (${a.length - 1} given)`);
}

/** The other operand when it is an instance of the very type of `x`; `undefined` for NotImplemented. */
function sameType(x: PyInstance, other: unknown): PyInstance | undefined {
  return other instanceof PyInstance && other.type === x.type ? other : undefined;
}

type Comparison = (p: bigint, q: bigint) => boolean;

const ORDERINGS: ReadonlyArray<readonly [string, Comparison]> = [
  ['__lt__', (p, q) => p < q],
  ['__le__', (p, q) => p <= q],
  ['__gt__', (p, q) => p > q],
  ['__ge__', (p, q) => p >= q],
];

/**
 * __eq__, __hash__ and the four ordering methods, on the key of the instance.
 *
 * @see sanskrit/DatetimeLib.java:315-345 at b066ee08c
 */
export function comparisons(lib: DatetimeLib, dict: Map<string, unknown>): void {
  method(dict, '__eq__', (_in, a) => {
    const x = lib.self(a[0]);
    const y = sameType(x, a[1]);
    return y === undefined ? PyNotImplemented.INSTANCE : lib.key(x) === lib.key(y);
  });
  method(dict, '__hash__', (_in, a) => {
    const k = lib.key(lib.self(a[0]));
    // `(int) (k ^ (k >>> 32))`; the key is positive, so `>>` is `>>>`
    return Number(BigInt.asIntN(32, k ^ (k >> 32n)));
  });
  for (const [op, cmp] of ORDERINGS) {
    method(dict, op, (_in, a) => {
      const x = lib.self(a[0]);
      const y = sameType(x, a[1]);
      return y === undefined ? PyNotImplemented.INSTANCE : cmp(lib.key(x), lib.key(y));
    });
  }
}
