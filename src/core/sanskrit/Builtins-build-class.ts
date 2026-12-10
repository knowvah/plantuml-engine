/**
 * `Builtins.BUILD_CLASS`, the function the code of a class statement calls:
 * `BUILD_CLASS(body, name, qualname[, base])`. The body is a function that
 * returns the dict of the attributes.
 *
 * It lives here, not in `Builtins.ts`, because `Builtins.ts` is imported by
 * `PyOps-attr`, which `Builtin` reaches through `PyOps`: a `new Builtin(...)`
 * at the load of `Builtins.ts` would run before `Builtin` is defined
 * (module-load-order test). `CodeGen` imports it from here.
 *
 * @see sanskrit/Builtins.java:30-59 at b066ee08c
 */
import { Builtin } from './Builtin.js';
import type { PyDict } from './PyDict.js';
import type { PyFunction } from './PyFunction.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';

/**
 * The base of a class statement: `object` for none, else the class `a[3]`,
 * which must be a class of the program or an exception type (Builtins.java:37-46).
 */
function baseOf(a: readonly unknown[]): PyType {
  if (a.length <= 3) return Types.OBJECT;
  const b = a[3];
  if (!(b instanceof PyType)) {
    throw PyOps.err(Types.TYPE_ERROR, `a class base must be a class, not '${PyOps.typeName(b)}'`);
  }
  if (b.nativeClass) {
    throw PyOps.err(Types.TYPE_ERROR, `subclassing the native class '${b.fullName()}' is not supported`);
  }
  if (!b.isClass() && !b.exception && b !== Types.OBJECT) {
    throw PyOps.err(Types.TYPE_ERROR, `subclassing the builtin type '${b.name}' is not supported`);
  }
  return b;
}

/**
 * @see sanskrit/Builtins.java:36-59 at b066ee08c
 */
export const BUILD_CLASS: Builtin = new Builtin('__build_class__', (interp, a) => {
  const parent = baseOf(a);
  // as in CPython, __module__ is the __name__ of the globals the class is defined in
  const name = (a[0] as PyFunction).globals.get('__name__');
  const module = PyStr.is(name) ? PyStr.text(name) : '__main__';
  const body = interp.call(a[0]) as PyDict;
  const dict = new Map<string, unknown>();
  dict.set('__module__', module);
  for (const e of body.map.values()) dict.set(PyStr.text(e.key), e.value);
  const type = new PyType(PyStr.text(a[1]), parent, parent.exception, {
    dict,
    qualname: PyStr.text(a[2]),
    module,
  });
  type.interp = interp;
  return type;
});
