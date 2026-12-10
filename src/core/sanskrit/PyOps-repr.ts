/**
 * PyOps part 6: `repr`, `str` and the text of an exception. The Java builds
 * the repr in a `StringBuilder` whose length it reads; `ReprBuf` is the
 * port's, a string that the arms append to.
 *
 * @see sanskrit/PyOps.java:1114-1293 at b066ee08c
 */
import { checkString, MAX_NESTING } from './PyOps-numbers.js';
import { toArrayList } from './PyOps-iter.js';
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { Fmt } from './Fmt.js';
import { PyDict } from './PyDict.js';
import { PyException } from './PyException.js';
import { PyFloat } from './PyFloat.js';
import { PyFunction } from './PyFunction.js';
import { PyInstance } from './PyInstance.js';
import { PyList } from './PyList.js';
import { PyModule } from './PyModule.js';
import { PyNone } from './PyNone.js';
import { PyNotImplemented } from './PyNotImplemented.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PySet } from './PySet.js';
import { PySlice } from './PySlice.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';
import { RECURSION_EXCEEDED_IN_REPR } from './limit-messages.js';

/** The text built so far (Java `StringBuilder`). */
interface ReprBuf {
  text: string;
}

/** @see sanskrit/PyOps.java:1114-1118 at b066ee08c */
export function repr(o: unknown): string {
  const sb: ReprBuf = { text: '' };
  reprInto(o, sb, 0);
  return sb.text;
}

/**
 * A container that holds itself many times (`a = [a, a]` repeated) is walked once per path, with no work or length
 * bound, as PyOps.java:1120-1249 does; json.dumps and == share the same shape. Maintainer ruling 2026-12-10 (#214 review):
 * mirror the jar.
 *
 * @see sanskrit/PyOps.java:1120-1249 at b066ee08c
 */
function reprInto(o: unknown, sb: ReprBuf, depth: number): void {
  if (depth > MAX_NESTING) {
    throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_REPR);
  }
  if (!reprScalar(o, sb) && !reprSequence(o, sb, depth) && !reprMapping(o, sb, depth) && !reprCallable(o, sb, depth)) {
    reprObject(o, sb, depth);
  }
}

/** str, int, float, bool, None and NotImplemented (PyOps.java:1123-1134, 1235-1236); false when `o` is none. */
function reprScalar(o: unknown, sb: ReprBuf): boolean {
  if (PyStr.is(o)) {
    // the repr of a list of large strs is not built above the largest str
    checkString(sb.text.length + PyStr.text(o).length);
    sb.text += Fmt.reprStr(PyStr.text(o));
  } else if (typeof o === 'number') {
    sb.text += String(o);
  } else if (o instanceof PyFloat) {
    sb.text += Fmt.repr(o.v);
  } else if (typeof o === 'boolean') {
    sb.text += o ? 'True' : 'False';
  } else if (o === PyNone.NONE) {
    sb.text += 'None';
  } else if (o instanceof PyNotImplemented) {
    sb.text += 'NotImplemented';
  } else {
    return false;
  }
  return true;
}

/** `a, b, c` of the reprs of `items`. */
function reprItems(items: readonly unknown[], sb: ReprBuf, depth: number): void {
  for (let i = 0; i < items.length; i++) {
    if (i > 0) sb.text += ', ';
    reprInto(items[i], sb, depth + 1);
  }
}

/** list, tuple, range and the dict views (PyOps.java:1135-1154, 1182-1193); false when `o` is none. */
function reprSequence(o: unknown, sb: ReprBuf, depth: number): boolean {
  if (o instanceof PyList) {
    sb.text += '[';
    reprItems(o.items, sb, depth);
    sb.text += ']';
  } else if (o instanceof PyTuple) {
    sb.text += '(';
    reprItems(o.items, sb, depth);
    if (o.items.length === 1) sb.text += ',';
    sb.text += ')';
  } else if (o instanceof PyView) {
    sb.text += `${o.type().name}(`;
    reprInto(new PyList(toArrayList(o)), sb, depth + 1);
    sb.text += ')';
  } else if (o instanceof PyRange) {
    sb.text += `range(${o.start}, ${o.stop}`;
    if (o.step !== 1) sb.text += `, ${o.step}`;
    sb.text += ')';
  } else {
    return false;
  }
  return true;
}

/** set and dict (PyOps.java:1155-1181); false when `o` is neither. */
function reprMapping(o: unknown, sb: ReprBuf, depth: number): boolean {
  if (o instanceof PySet) {
    if (o.size() === 0) {
      sb.text += 'set()';
    } else {
      sb.text += '{';
      reprItems([...o.map.values()], sb, depth);
      sb.text += '}';
    }
  } else if (o instanceof PyDict) {
    sb.text += '{';
    let first = true;
    for (const e of o.map.values()) {
      if (!first) sb.text += ', ';
      first = false;
      reprInto(e.key, sb, depth + 1);
      sb.text += ': ';
      reprInto(e.value, sb, depth + 1);
    }
    sb.text += '}';
  } else {
    return false;
  }
  return true;
}

/** function, builtin and bound method (PyOps.java:1219-1232); false when `o` is none. */
function reprCallable(o: unknown, sb: ReprBuf, depth: number): boolean {
  if (o instanceof PyFunction) {
    sb.text += `<function ${o.code.name}>`;
  } else if (o instanceof Builtin) {
    sb.text += `<built-in function ${o.name}>`;
  } else if (o instanceof BoundMethod) {
    if (o.function !== undefined) {
      sb.text += `<bound method ${PyOps.typeName(o.self)}.${o.name()} of `;
      reprInto(o.self, sb, depth + 1);
      sb.text += '>';
    } else {
      sb.text += `<built-in method ${(o.method as Builtin).name} of ${PyOps.typeName(o.self)} object>`;
    }
  } else {
    return false;
  }
  return true;
}

/** exception, type, instance, module and slice, then any other object (PyOps.java:1194-1218, 1233-1234, 1237-1248). */
function reprObject(o: unknown, sb: ReprBuf, depth: number): void {
  if (o instanceof PyException) {
    reprException(o, sb, depth);
  } else if (o instanceof PyType) {
    sb.text += `<class '${o.fullName()}'>`;
  } else if (o instanceof PyInstance) {
    const text = userText(o.type, o, '__repr__');
    // CPython adds the address, which is not deterministic
    sb.text += text !== undefined ? text : `<${o.type.fullName()} object>`;
  } else if (o instanceof PyModule) {
    sb.text += `<module '${o.name}'>`;
  } else if (o instanceof PySlice) {
    sb.text += 'slice(';
    reprItems([o.lower, o.upper, o.step], sb, depth);
    sb.text += ')';
  } else {
    sb.text += `<${PyOps.typeName(o)} object>`;
  }
}

/** The exception arm of `repr` (PyOps.java:1194-1207). */
function reprException(e: PyException, sb: ReprBuf, depth: number): void {
  const text = e.type.isClass() ? userText(e.type, e, '__repr__') : undefined;
  if (text !== undefined) {
    sb.text += text;
    return;
  }
  sb.text += `${e.type.name}(`;
  reprItems(e.args, sb, depth);
  sb.text += ')';
}

/** @see sanskrit/PyOps.java:1251-1266 at b066ee08c */
export function str(o: unknown): string {
  if (PyStr.is(o)) return PyStr.text(o);
  if (o instanceof PyException) {
    const text = o.type.isClass() ? userText(o.type, o, '__str__') : undefined;
    return text !== undefined ? text : excText(o);
  }
  if (o instanceof PyInstance) {
    // as object.__str__, which is repr(self) when the class has no __str__
    const text = userText(o.type, o, '__str__');
    if (text !== undefined) return text;
  }
  return repr(o);
}

/**
 * The text a special method of the class of the program gives (`__str__` or
 * `__repr__`), or `undefined` if the class has none. The method is run by the
 * interpreter of the class; what it returns must be a str.
 *
 * @see sanskrit/PyOps.java:1273-1285 at b066ee08c
 */
function userText(type: PyType, o: unknown, method: string): string | undefined {
  const fn = type.lookup(method);
  if (fn === undefined) return undefined;
  // a class of the program has its interpreter from the moment it is made
  const result = (type.interp as NonNullable<PyType['interp']>).call(fn, o);
  if (!PyStr.is(result)) {
    throw PyOps.err(Types.TYPE_ERROR, `${method} returned non-string (type ${PyOps.typeName(result)})`);
  }
  return PyStr.text(result);
}

/**
 * The text of an exception, as `str(e)` gives it.
 *
 * @see sanskrit/PyOps.java:1287-1293 at b066ee08c
 */
export function excText(e: PyException): string {
  if (e.args.length === 0) return '';
  if (e.args.length === 1) return e.type.isSubtypeOf(Types.KEY_ERROR) ? repr(e.args[0]) : str(e.args[0]);
  return repr(new PyTuple(e.args));
}
