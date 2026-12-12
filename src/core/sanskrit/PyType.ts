/**
 * A type that is a value: int, str, ..., the exception classes and the classes
 * defined by the program.
 *
 * @see sanskrit/PyType.java:6-99 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import type { Interp } from './Interp.js';

/**
 * The three optional constructor parameters of a class defined by the program
 * (PyType.java:44-50), grouped to keep the constructor at three parameters.
 *
 * @see sanskrit/PyType.java:38-50 at b066ee08c
 */
export interface PyTypeInit {
  /** The attributes of the class. */
  readonly dict: Map<string, unknown>;
  /** CPython's `__qualname__`. */
  readonly qualname: string;
  /** CPython's `__module__`. */
  readonly module: string;
}

export class PyType {
  /** Called when the type itself is called, e.g. `int("3")`. */
  ctor: Builtin | undefined;
  /**
   * The interpreter that ran the class statement: a class belongs to one
   * interpreter state and never appears in another one, so an instance can ask
   * its class to run a special method (`__str__`, `__repr__`, ...) from code
   * that has no interpreter at hand, such as the static methods of `PyOps`.
   * `undefined` for a builtin type.
   */
  interp: Interp | undefined;
  /**
   * True for a class written in the host (datetime.date and
   * datetime.datetime): its instances cannot be modified, it cannot be
   * subclassed or changed, and it is the only kind of class that may have
   * `__eq__` and `__hash__` (a class of the program may not: the Resolver
   * rejects them).
   */
  nativeClass = false;

  /**
   * Port-only: the `__init__` a builtin type provides, which Java's `lookup`
   * reads from `Builtins` (`EXCEPTION_INIT` for an exception type,
   * `OBJECT_INIT` for `object`, PyType.java:89-93). `Builtins.ts` imports
   * `Builtin`, which reaches this module through `Types`, so this module
   * cannot import `Builtins` without breaking module load when it is loaded
   * first. The two builtin types that hold one are `object` and
   * `BaseException`; every other builtin exception type reaches the second by
   * its parents, which gives the same answer as Java's `p.exception` test.
   * Set by `Builtins.EXCEPTION_INIT` / `Builtins.OBJECT_INIT`, which
   * `Builtins.install` reads.
   */
  initMethod: Builtin | undefined;

  readonly dict: Map<string, unknown> | undefined;
  readonly qualname: string | undefined;
  readonly module: string | undefined;

  /**
   * @param init the attributes (`dict`), CPython's `__qualname__` and
   *   `__module__` (the `__name__` of the globals the class was defined in,
   *   "__main__" for a diagram) of a class defined by the program; omitted for
   *   a builtin type.
   *
   * Java's two constructors (PyType.java:38-50) are one, the last three
   * parameters one optional init object.
   */
  constructor(
    readonly name: string,
    readonly parent: PyType | undefined,
    readonly exception: boolean,
    init?: PyTypeInit,
  ) {
    this.dict = init?.dict;
    this.qualname = init?.qualname;
    this.module = init?.module;
  }

  /**
   * The name used by repr: "int", or "palette.Box" for a class of the program.
   *
   * @see sanskrit/PyType.java:52-55 at b066ee08c
   */
  fullName(): string {
    return this.dict === undefined ? this.name : `${this.module}.${this.qualname}`;
  }

  /**
   * The name used in error reports, as CPython's traceback prints it: the
   * module is left out for a builtin type and for a class of "__main__".
   *
   * @see sanskrit/PyType.java:57-65 at b066ee08c
   */
  reportName(): string {
    if (this.dict === undefined) return this.name;
    return this.module === '__main__' ? String(this.qualname) : `${this.module}.${this.qualname}`;
  }

  /** @see sanskrit/PyType.java:67-72 at b066ee08c */
  isSubtypeOf(t: PyType): boolean {
    if (this === t) return true;
    for (let p = this.parent; p !== undefined; p = p.parent) if (p === t) return true;
    return false;
  }

  /**
   * True for a class defined by the program.
   *
   * @see sanskrit/PyType.java:74-77 at b066ee08c
   */
  isClass(): boolean {
    return this.dict !== undefined;
  }

  /**
   * Looks a name up in the class and its bases, as CPython's MRO does for
   * single inheritance. Builtin bases only provide `__init__` (object and the
   * exception classes). Returns `undefined` when the name is not found.
   *
   * Java returns `Builtins.EXCEPTION_INIT` for an exception type and
   * `Builtins.OBJECT_INIT` for `Types.OBJECT` (:89-93); both are the
   * `initMethod` of the type (see that field for why).
   *
   * @see sanskrit/PyType.java:79-98 at b066ee08c
   */
  lookup(n: string): unknown {
    const own = this.lookupHere(n);
    if (own !== undefined) return own;
    for (let p = this.parent; p !== undefined; p = p.parent) {
      const here = p.lookupHere(n);
      if (here !== undefined) return here;
    }
    return undefined;
  }

  /** One step of the walk in {@link PyType.lookup}: this type alone (PyType.java:86-95). */
  private lookupHere(n: string): unknown {
    if (this.dict !== undefined) return this.dict.get(n);
    return n === '__init__' ? this.initMethod : undefined;
  }
}
