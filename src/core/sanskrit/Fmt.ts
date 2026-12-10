/**
 * Number and string formatting: repr of floats, format specs, the `%` operator. One class as upstream's `Fmt`; the
 * bodies live in `Fmt-float.ts`, `Fmt-repr.ts`, `Fmt-spec.ts`, `Fmt-format.ts`, `Fmt-percent.ts` and
 * `Fmt-strformat.ts` (D1/D4: split along upstream's section comments).
 *
 * @see sanskrit/Fmt.java at b066ee08c
 */
import { parseFloat, repr } from './Fmt-float.js';
import { format } from './Fmt-format.js';
import { percent } from './Fmt-percent.js';
import { asciiStr, reprStr } from './Fmt-repr.js';
import { strFormat } from './Fmt-strformat.js';
import type { PyFloat } from './PyFloat.js';

export class Fmt {
  private constructor() {}

  /**
   * The repr of a float (`repr(1.5)`).
   *
   * @see sanskrit/Fmt.java:16-72 at b066ee08c
   */
  static readonly repr: (d: number) => string = repr;

  /**
   * The repr of a str: quoted, with escapes.
   *
   * @see sanskrit/Fmt.java:251-277 at b066ee08c
   */
  static readonly reprStr: (s: string) => string = reprStr;

  /**
   * The non-ASCII characters of `r`, which is already a repr, as escapes.
   *
   * @see sanskrit/Fmt.java:280-291 at b066ee08c
   */
  static readonly asciiStr: (r: string) => string = asciiStr;

  /**
   * `format(v, spec)`.
   *
   * @see sanskrit/Fmt.java:505-534 at b066ee08c
   */
  static readonly format: (v: unknown, spec: string) => string = format;

  /**
   * `fmt % arg`.
   *
   * @see sanskrit/Fmt.java:627-770 at b066ee08c
   */
  static readonly percent: (fmt: string, arg: unknown) => string = percent;

  /**
   * `str.format(*args, **kw)`: `args[firstArg]` onward are the arguments.
   *
   * @see sanskrit/Fmt.java:866-870 at b066ee08c
   */
  static readonly strFormat: (
    fmt: string,
    args: readonly unknown[],
    firstArg: number,
    kw: ReadonlyMap<string, unknown> | undefined,
  ) => string = strFormat;

  /**
   * `float(text)`: the float the text names, `undefined` if it names none.
   *
   * @see sanskrit/Fmt.java:177-247 at b066ee08c
   */
  static readonly parseFloat: (text: string) => PyFloat | undefined = parseFloat;
}
