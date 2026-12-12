/**
 * The builtin functions, types and exception classes. The bodies are in the
 * `Builtins-*.ts` parts (D1, D4): conversions, numeric, iteration, attribute,
 * the constructors of the types and the table of functions.
 *
 * Java's `static final` fields and its static initializer (`init()`) run at
 * class load. Here none of them can run `new Builtin(...)` at module load:
 * `Builtin` reaches `PyOps`, which reaches `PyOps-attr`, which imports this
 * module (module-load-order test), so `Builtin` may still be loading. So:
 *
 * - the first `install` runs `init()`'s work once (`init` below: the two
 *   `__init__` objects, `installConstructors`, the function table), as the
 *   Java static initializer runs once per class load. The constructors and
 *   functions are stateless and the type objects that hold them are shared,
 *   so every interpreter uses the same ones, as in Java.
 * - `EXCEPTION_INIT` and `OBJECT_INIT` must be single objects (the call path
 *   compares them by identity), so the first read makes each and keeps it as
 *   the `initMethod` of its type (see `PyType.initMethod`).
 * - `BUILD_CLASS` is in `Builtins-build-class.ts`, where `CodeGen` imports it.
 *
 * `install` registers the modules `math`, `json`, `time` and `datetime`
 * (Builtins.java:21-24), a new set for each interpreter.
 *
 * @see sanskrit/Builtins.java:10-26 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import { count } from './Builtins-convert.js';
import { functions } from './Builtins-functions.js';
import { makeExceptionInit, makeObjectInit } from './Builtins-init.js';
import { installConstructors } from './Builtins-types.js';
import { DatetimeLib } from './DatetimeLib.js';
import type { Interp } from './Interp.js';
import { JsonLib } from './JsonLib.js';
import { MathLib } from './MathLib.js';
import { PyNotImplemented } from './PyNotImplemented.js';
import { TimeLib } from './TimeLib.js';
import { Types } from './Types.js';

/**
 * The builtin functions (Java's static `FUNCTIONS`, Builtins.java:27), made by
 * the first `install`. Module-scoped: written once by `init`, read-only after.
 */
let FUNCTIONS: readonly Builtin[] | undefined;

/**
 * Java's static initializer `init()` (Builtins.java:79-80,428), run once: the single `__init__` objects,
 * the constructors of the types and the table of functions.
 */
function init(): readonly Builtin[] {
  if (FUNCTIONS !== undefined) return FUNCTIONS;
  Types.BASE_EXCEPTION.initMethod ??= makeExceptionInit();
  Types.OBJECT.initMethod ??= makeObjectInit();
  installConstructors();
  FUNCTIONS = functions();
  return FUNCTIONS;
}

export class Builtins {
  private constructor() {}

  /**
   * Fills a new interpreter with the builtin functions and types.
   *
   * @see sanskrit/Builtins.java:14-26 at b066ee08c
   */
  static install(interp: Interp): void {
    const functionTable = init();
    for (const t of Types.ALL) interp.builtins.set(t.name, t);
    for (const b of functionTable) interp.builtins.set(b.name, b);
    interp.builtins.set('type', Types.TYPE);
    interp.builtins.set('NotImplemented', PyNotImplemented.INSTANCE);
    interp.modules.set('math', MathLib.create());
    interp.modules.set('json', JsonLib.create());
    interp.modules.set('time', TimeLib.create());
    interp.modules.set('datetime', DatetimeLib.create(interp));
  }

  /**
   * `BaseException.__init__(self, *args)`, for a class that calls it
   * explicitly.
   *
   * @see sanskrit/Builtins.java:61-69 at b066ee08c
   */
  static get EXCEPTION_INIT(): Builtin {
    Types.BASE_EXCEPTION.initMethod ??= makeExceptionInit();
    return Types.BASE_EXCEPTION.initMethod;
  }

  /**
   * `object.__init__(self)`.
   *
   * @see sanskrit/Builtins.java:71-76 at b066ee08c
   */
  static get OBJECT_INIT(): Builtin {
    Types.OBJECT.initMethod ??= makeObjectInit();
    return Types.OBJECT.initMethod;
  }

  /**
   * TypeError unless the call has `min` to `max` arguments.
   *
   * @see sanskrit/Builtins.java:91-98 at b066ee08c
   */
  static readonly count: typeof count = count;
}
