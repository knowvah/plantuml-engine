/**
 * The constructors of the builtin types (`Types.INT.ctor = ...`, the first
 * half of `Builtins.init()`). Split from `Builtins.ts` (D1, D4).
 *
 * Java runs `init()` once, from the static initializer of `Builtins`. Here
 * `installConstructors` runs on each `Builtins.install` but does its work
 * once: the constructors are closures over their arguments only (the `Interp`
 * is a parameter, never captured), so one set serves every interpreter and
 * the shared `Types.*` objects are not rebuilt per `new Interp`.
 *
 * @see sanskrit/Builtins.java:428-470,655-658 at b066ee08c
 */
import { Builtin } from './Builtin.js';
import { count, makeDict, makeRange, toFloat, toInt, toIntKw } from './Builtins-convert.js';
import { items } from './Builtins-iter.js';
import { PyException } from './PyException.js';
import { PyInstance } from './PyInstance.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';

/** True once the shared `Types.*` constructors are in place. */
let constructorsInstalled = false;

/**
 * Gives the builtin types their constructors.
 *
 * @see sanskrit/Builtins.java:429-470 at b066ee08c
 */
export function installConstructors(): void {
  if (constructorsInstalled) return;
  constructorsInstalled = true;
  Types.INT.ctor = new Builtin(
    'int',
    (interp, a) => toInt(interp, a),
    (interp, a, kw) => toIntKw(interp, a, kw),
  );
  Types.FLOAT.ctor = new Builtin('float', (interp, a) => toFloat(interp, a));
  Types.STR.ctor = new Builtin('str', (interp, a) => {
    count('str', a, 0, 1);
    return a.length === 0 ? '' : interp.made(PyOps.str(a[0]));
  });
  Types.BOOL.ctor = new Builtin('bool', (_in, a) => {
    count('bool', a, 0, 1);
    return a.length === 1 && PyOps.isTrue(a[0]);
  });
  installContainers();
  for (const t of Types.ALL) {
    if (t.exception) t.ctor = new Builtin(t.name, (_in, a) => new PyException(t, a));
  }
  Types.TYPE.ctor = new Builtin('type', (_in, a) => {
    count('type', a, 1, 1);
    return PyOps.typeOf(a[0]);
  });
}

/** list, tuple, dict, set, range, object (Builtins.java:448-466). */
function installContainers(): void {
  Types.LIST.ctor = new Builtin('list', (interp, a) => {
    count('list', a, 0, 1);
    return a.length === 0 ? new PyList() : new PyList(items(interp, a[0]));
  });
  Types.TUPLE.ctor = new Builtin('tuple', (interp, a) => {
    count('tuple', a, 0, 1);
    if (a.length === 0) return PyTuple.EMPTY;
    if (a[0] instanceof PyTuple) return a[0];
    return new PyTuple(items(interp, a[0]));
  });
  Types.DICT.ctor = new Builtin(
    'dict',
    (interp, a) => makeDict(interp, a, undefined),
    (interp, a, kw) => makeDict(interp, a, kw),
  );
  Types.SET.ctor = new Builtin('set', (interp, a) => PySet.make(interp, a));
  Types.RANGE.ctor = new Builtin('range', (_in, a) => makeRange(a));
  Types.OBJECT.ctor = new Builtin('object', (_in, a) => {
    count('object', a, 0, 0);
    return new PyInstance(Types.OBJECT);
  });
}
