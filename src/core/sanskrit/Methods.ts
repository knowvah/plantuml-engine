/**
 * Methods of str, list, dict and tuple (those of set are in `PySet`). The
 * receiver is `args[0]`. The tables and their bodies are in the `Methods-*.ts`
 * parts (D1, D4); this class holds the lookup, `need`, `noKw` and `update`.
 *
 * Java builds the five tables in `static final` fields at class load. Here
 * that would run `new Builtin(...)` while `Builtin` may still be loading:
 * `Builtin` reaches `PyOps`, which reaches `PyOps-attr`, which imports this
 * module (module-load-order test). So the tables are built by the first
 * `lookup` and kept: five constant maps, the same on every run and for every
 * interpreter, built from nothing but this module's own code.
 *
 * @see sanskrit/Methods.java:9-31 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import { dictMethods, update } from './Methods-dict.js';
import { listMethods, tupleMethods } from './Methods-list.js';
import { strMethods } from './Methods-str.js';
import { isSpace } from './Methods-strutil.js';
import { forStr } from './Methods-table.js';
import { PyDict } from './PyDict.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { arityExpectation } from './int-bounds.js';

/** The five method tables (Methods.java:13-17). */
interface Tables {
  readonly str: Map<string, Builtin>;
  readonly list: Map<string, Builtin>;
  readonly dict: Map<string, Builtin>;
  readonly tuple: Map<string, Builtin>;
  readonly set: Map<string, Builtin>;
}

export class Methods {
  private constructor() {}

  /** Built by the first `lookup`; see the class comment. */
  private static tables: Tables | undefined;

  private static getTables(): Tables {
    Methods.tables ??= {
      str: forStr(strMethods()),
      list: listMethods(),
      dict: dictMethods(),
      tuple: tupleMethods(),
      set: PySet.methods(),
    };
    return Methods.tables;
  }

  /**
   * The method `name` of a builtin type's value, `undefined` if it has none.
   *
   * @see sanskrit/Methods.java:19-31 at b066ee08c
   */
  static lookup(o: unknown, name: string): Builtin | undefined {
    const t = Methods.getTables();
    if (PyStr.is(o)) return t.str.get(name);
    if (o instanceof PyList) return t.list.get(name);
    if (o instanceof PyDict) return t.dict.get(name);
    if (o instanceof PyTuple) return t.tuple.get(name);
    if (o instanceof PySet) return t.set.get(name);
    return undefined;
  }

  /**
   * TypeError unless the call has `min` to `max` arguments besides `self`
   * (`a[0]`).
   *
   * @see sanskrit/Methods.java:100-109 at b066ee08c
   */
  static need(a: readonly unknown[], min: number, max: number, name: string): void {
    const n = a.length - 1;
    if (n < min || n > max) {
      const exp = arityExpectation(min, max);
      throw PyOps.err(
        Types.TYPE_ERROR,
        `${name}() takes ${exp} argument${max === 1 && min === 1 ? '' : 's'} (${n} given)`,
      );
    }
  }

  /**
   * TypeError for the first keyword argument not in `allowed`.
   *
   * @see sanskrit/Methods.java:111-120 at b066ee08c
   */
  static noKw(kw: ReadonlyMap<string, unknown>, name: string, ...allowed: string[]): void {
    for (const k of kw.keys()) {
      if (!allowed.includes(k))
        throw PyOps.err(Types.TYPE_ERROR, `${name}() got an unexpected keyword argument '${k}'`);
    }
  }

  /** @see sanskrit/Methods.java:128-132 at b066ee08c */
  static readonly isSpace: typeof isSpace = isSpace;

  /** @see sanskrit/Methods.java:849-880 at b066ee08c */
  static readonly update: typeof update = update;
}
