/**
 * The `json` module: `loads(s)` and `dumps(obj)`, written by hand (no regex, no reflection) so that the result is
 * the same on every edition. `dumps` gives CPython's default output: separators `", "` and `": "`, non-ASCII
 * characters escaped, dict keys in insertion order. Integers are 32-bit like everywhere else.
 *
 * @see sanskrit/JsonLib.java:5-401 at b066ee08c
 */
import { dumps } from './JsonLib-dump.js';
import { JsonParser } from './JsonLib-parse.js';
import { PyModule } from './PyModule.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';

/** @see sanskrit/JsonLib.java:40-43 at b066ee08c */
function one(name: string, a: readonly unknown[]): void {
  if (a.length !== 1) throw PyOps.err(Types.TYPE_ERROR, `${name}() takes exactly 1 argument (${a.length} given)`);
}

/** @see sanskrit/JsonLib.java:20-30 at b066ee08c */
function create(): PyModule {
  const m = new PyModule('json');
  m.put('loads', (interp, a) => {
    one('loads', a);
    if (!PyStr.is(a[0])) {
      throw PyOps.err(Types.TYPE_ERROR, `the JSON object must be str, not '${PyOps.typeName(a[0])}'`);
    }
    // the work of reading the text; the memory of the values is counted as they are built
    interp.work(PyOps.size(a[0]));
    const parser = new JsonParser(PyStr.text(a[0]));
    const result = parser.parse();
    interp.allocated(parser.units);
    return result;
  });
  m.put('dumps', (_interp, a) => {
    one('dumps', a);
    return dumps(a[0]);
  });
  return m;
}

export class JsonLib {
  private constructor() {}

  /**
   * The `json` module.
   *
   * @see sanskrit/JsonLib.java:18-38 at b066ee08c
   */
  static readonly create: () => PyModule = create;
}
