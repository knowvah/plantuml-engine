/**
 * PyOps part 7: attributes. `getattr`, `setattr` and `delattr` of modules,
 * instances, exceptions, classes and the objects that have methods. Free
 * functions; `PyOps` holds them as statics.
 *
 * @see sanskrit/PyOps.java:1295-1405 at b066ee08c
 */
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { Builtins } from './Builtins.js';
import { Methods } from './Methods.js';
import { PyException } from './PyException.js';
import { PyFunction } from './PyFunction.js';
import { PyInstance } from './PyInstance.js';
import { PyModule } from './PyModule.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';

/** The attribute that names a function, class, builtin or method (PyOps.java:1334). */
const NAME_ATTR = '__name__';

/** The dict of a class of the program; `isClass()` is true when it is `defined`. */
function classDict(t: PyType): Map<string, unknown> {
  return t.dict as Map<string, unknown>;
}

/** @see sanskrit/PyOps.java:1297-1354 at b066ee08c */
export function getattr(o: unknown, name: string): unknown {
  if (o instanceof PyModule) return getattr_module(o, name);
  if (o instanceof PyInstance) {
    const v = o.attrs.get(name);
    return v !== undefined ? v : classAttr(o, o.type, name);
  }
  if (o instanceof PyException) {
    const v = getattr_exception(o, name);
    if (v !== undefined) return v;
  }
  if (o instanceof PyType && o.isClass() && name !== NAME_ATTR) return getattr_class(o, name);
  return getattr_other(o, name);
}

/** The module arm of `getattr` (PyOps.java:1298-1304). */
function getattr_module(o: PyModule, name: string): unknown {
  const v = o.members.get(name);
  if (v === undefined) throw PyOps.err(Types.ATTRIBUTE_ERROR, `module '${o.name}' has no attribute '${name}'`);
  return v;
}

/** The exception arm of `getattr`: an attribute set on it, `args`, else its class (PyOps.java:1313-1325). */
function getattr_exception(e: PyException, name: string): unknown {
  if (e.attrs !== undefined) {
    const v = e.attrs.get(name);
    if (v !== undefined) return v;
  }
  if (name === 'args') return new PyTuple(e.args);
  return e.type.isClass() ? classAttr(e, e.type, name) : undefined;
}

/** The class arm of `getattr`, for a name other than `__name__` (PyOps.java:1326-1337). */
function getattr_class(t: PyType, name: string): unknown {
  if (name === '__qualname__') return PyStr.of(t.qualname as string);
  const v = t.lookup(name);
  if (v === undefined) throw PyOps.err(Types.ATTRIBUTE_ERROR, `type object '${t.name}' has no attribute '${name}'`);
  return v;
}

/** `__name__`, a class's `__init__` and the methods of builtin types (PyOps.java:1338-1354). */
function getattr_other(o: unknown, name: string): unknown {
  if (name === NAME_ATTR) {
    const text = nameOf(o);
    if (text !== undefined) return PyStr.of(text);
  }
  if (o instanceof PyType && name === '__init__') {
    // Exception.__init__(self, ...) or object.__init__(self), called by a class
    const v = o.lookup(name);
    if (v !== undefined) return v;
  }
  const m = Methods.lookup(o, name);
  if (m !== undefined) return new BoundMethod(o, m);
  throw PyOps.err(Types.ATTRIBUTE_ERROR, `'${PyOps.typeName(o)}' object has no attribute '${name}'`);
}

/** The `__name__` of a type, function, builtin or method; `undefined` for anything else (PyOps.java:1334-1343). */
function nameOf(o: unknown): string | undefined {
  if (o instanceof PyType) return o.name;
  if (o instanceof PyFunction) return o.code.name;
  if (o instanceof Builtin) return o.name;
  if (o instanceof BoundMethod) return o.name();
  return undefined;
}

/**
 * An attribute found on the class of an instance: a function becomes a method
 * bound to the instance.
 *
 * @see sanskrit/PyOps.java:1357-1368 at b066ee08c
 */
function classAttr(self: unknown, type: PyType, name: string): unknown {
  const v = type.lookup(name);
  if (v === undefined) throw PyOps.err(Types.ATTRIBUTE_ERROR, `'${type.name}' object has no attribute '${name}'`);
  if (v instanceof PyFunction) return new BoundMethod(self, v);
  if (v === Builtins.EXCEPTION_INIT || v === Builtins.OBJECT_INIT) return new BoundMethod(self, v as Builtin);
  if (v instanceof Builtin && v.isMethod) return new BoundMethod(self, v); // a method of a native class
  return v; // as in CPython, a builtin function stored in a class is not bound
}

/**
 * The instances and the classes written in Java cannot be changed, as in CPython.
 *
 * @see sanskrit/PyOps.java:1371-1378 at b066ee08c
 */
function refuseNative(o: unknown, name: string): void {
  if (o instanceof PyInstance && o.type.nativeClass) {
    throw PyOps.err(Types.ATTRIBUTE_ERROR, `attribute '${name}' of '${o.type.fullName()}' objects is not writable`);
  }
  if (o instanceof PyType && o.nativeClass) {
    throw PyOps.err(Types.TYPE_ERROR, `cannot set '${name}' attribute of immutable type '${o.fullName()}'`);
  }
}

/**
 * Attributes can be set on instances and classes of the program, and on exceptions.
 *
 * @see sanskrit/PyOps.java:1381-1393 at b066ee08c
 */
export function setattr(o: unknown, name: string, v: unknown): void {
  refuseNative(o, name);
  if (o instanceof PyInstance && o.type.isClass()) {
    o.attrs.set(name, v);
  } else if (o instanceof PyException) {
    o.getAttrs().set(name, v);
  } else if (o instanceof PyType && o.isClass()) {
    classDict(o).set(name, v);
  } else {
    throw PyOps.err(
      Types.ATTRIBUTE_ERROR,
      `'${PyOps.typeName(o)}' object has no attribute '${name}' and no __dict__ for setting new attributes`,
    );
  }
}

/** The map an attribute of `o` lives in, `undefined` when it has none (PyOps.java:1397-1403). */
function attrsOf(o: unknown): Map<string, unknown> | undefined {
  if (o instanceof PyInstance && o.type.isClass()) return o.attrs;
  if (o instanceof PyException) return o.attrs;
  if (o instanceof PyType && o.isClass()) return classDict(o);
  return undefined;
}

/** @see sanskrit/PyOps.java:1395-1406 at b066ee08c */
export function delattr(o: unknown, name: string): void {
  refuseNative(o, name);
  const attrs = attrsOf(o);
  if (attrs === undefined || !attrs.delete(name)) {
    throw PyOps.err(Types.ATTRIBUTE_ERROR, `'${PyOps.typeName(o)}' object has no attribute '${name}'`);
  }
}
