/**
 * The type and attribute builtins: `isinstance`, `issubclass`, `hasattr`,
 * `getattr`, `setattr`, `delattr`. Split from `Builtins.ts` (D1, D4).
 *
 * @see sanskrit/Builtins.java:366-408 at b066ee08c
 */
import { PyError } from './PyError.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';

/**
 * `isinstance`.
 *
 * @see sanskrit/Builtins.java:366-376 at b066ee08c
 */
export function isInstance(x: unknown, t: unknown): boolean {
  if (t instanceof PyType) return PyOps.typeOf(x).isSubtypeOf(t);
  if (t instanceof PyTuple) return t.items.some((o) => isInstance(x, o));
  throw PyOps.err(Types.TYPE_ERROR, 'isinstance() arg 2 must be a type or tuple of types');
}

/**
 * `issubclass`.
 *
 * @see sanskrit/Builtins.java:378-390 at b066ee08c
 */
export function isSubclass(c: unknown, t: unknown): boolean {
  if (!(c instanceof PyType)) throw PyOps.err(Types.TYPE_ERROR, 'issubclass() arg 1 must be a class');
  if (t instanceof PyType) return c.isSubtypeOf(t);
  if (t instanceof PyTuple) return t.items.some((o) => isSubclass(c, o));
  throw PyOps.err(Types.TYPE_ERROR, 'issubclass() arg 2 must be a class or tuple of classes');
}

/**
 * The name of an attribute, the second argument of getattr, hasattr, setattr
 * and delattr.
 *
 * @see sanskrit/Builtins.java:392-397 at b066ee08c
 */
export function attrName(name: unknown): string {
  if (!PyStr.is(name)) {
    throw PyOps.err(Types.TYPE_ERROR, `attribute name must be string, not '${PyOps.typeName(name)}'`);
  }
  return PyStr.text(name);
}

/**
 * The attribute, or `undefined` if reading it raises an AttributeError.
 *
 * @see sanskrit/Builtins.java:399-408 at b066ee08c
 */
export function attrOrNull(o: unknown, name: string): unknown {
  try {
    return PyOps.getattr(o, name);
  } catch (e) {
    if (e instanceof PyError && e.exc.type.isSubtypeOf(Types.ATTRIBUTE_ERROR)) return undefined;
    throw e;
  }
}
