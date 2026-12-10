/**
 * A builtin module such as math.
 *
 * `members` is a Java `HashMap` that only `Memory.live` iterates, as an
 * order-free sum over an identity set (Memory.java:75-87), so a JS `Map` is
 * the same (journal row 11).
 *
 * @see sanskrit/PyModule.java:9-79 at b066ee08c
 */
import { Builtin, type BuiltinFn } from './Builtin.js';
import { PyDict } from './PyDict.js';
import { PyList } from './PyList.js';
import { PyStr } from './PyStr.js';

export class PyModule {
  readonly members = new Map<string, unknown>();

  constructor(readonly name: string) {}

  /**
   * Adds a function written in the host, callable as `name.fn(...)` from Python.
   *
   * @see sanskrit/PyModule.java:17-21 at b066ee08c
   */
  put(fn: string, body: BuiltinFn): this {
    this.members.set(fn, new Builtin(fn, Builtin.forHost(body)));
    return this;
  }

  /**
   * Adds a constant string, readable as `name.constant`.
   *
   * @see sanskrit/PyModule.java:23-27 at b066ee08c
   */
  putString(constant: string, value: string): this {
    this.members.set(constant, PyStr.of(value));
    return this;
  }

  /**
   * Adds a constant `dict` of strings, in the order of the map.
   *
   * @see sanskrit/PyModule.java:29-33 at b066ee08c
   */
  putStringMap(constant: string, values: ReadonlyMap<string, string>): this {
    this.members.set(constant, PyModule.stringDict(values));
    return this;
  }

  /**
   * A new `dict` of strings, in the order of the map: the value a function
   * returns.
   *
   * @see sanskrit/PyModule.java:35-41 at b066ee08c
   */
  static stringDict(values: ReadonlyMap<string, string>): PyDict {
    const dict = new PyDict();
    for (const [key, value] of values) dict.put(key, PyStr.of(value));
    return dict;
  }

  /**
   * Adds a constant built from plain host values: a `Map` with string keys
   * becomes a `dict` (in the order of the map), an array a `list`, a string a
   * `str`. Nothing else is accepted: no host object is ever exposed to a
   * script. Java's `IllegalArgumentException` is an `Error` with its message;
   * the class name in "unsupported value" is the JS constructor name.
   *
   * @see sanskrit/PyModule.java:43-52 at b066ee08c
   */
  putPlain(constant: string, value: unknown): this {
    this.members.set(constant, PyModule.plain(value));
    return this;
  }

  /** @see sanskrit/PyModule.java:54-73 at b066ee08c */
  private static plain(value: unknown): unknown {
    if (PyStr.is(value)) return value;
    if (value instanceof Map) {
      const dict = new PyDict();
      for (const [key, item] of value as Map<unknown, unknown>) {
        if (typeof key !== 'string') throw new Error('dict keys must be strings');
        dict.put(key, PyModule.plain(item));
      }
      return dict;
    }
    if (Array.isArray(value)) return new PyList((value as unknown[]).map((item) => PyModule.plain(item)));
    throw new Error(`unsupported value: ${PyModule.describe(value)}`);
  }

  /** The text of Java's `value == null ? "null" : value.getClass()`. */
  private static describe(value: unknown): string {
    if (value === undefined || value === null) return 'null';
    return typeof value === 'object' ? value.constructor.name : typeof value;
  }

  /**
   * The member called `fn` (a function, for instance), or `undefined`.
   *
   * @see sanskrit/PyModule.java:75-78 at b066ee08c
   */
  get(fn: string): unknown {
    return this.members.get(fn);
  }
}
