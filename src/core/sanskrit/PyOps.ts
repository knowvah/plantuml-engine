/**
 * PyOps — the statics of `PyOps.java` (1407 lines). The bodies are free
 * functions in the `PyOps-*.ts` parts (numbers, compare, subscript, iter,
 * sort, repr, attr); each is held here as a `static readonly`, so that the
 * class stays spy-able with `vi.spyOn(PyOps, ...)` as the Java is mocked.
 *
 * @see sanskrit/PyOps.java at b066ee08c
 */
import { delattr, getattr, setattr } from './PyOps-attr.js';
import { extend, getIter, isIterable, toArrayList } from './PyOps-iter.js';
import { excText, repr, str } from './PyOps-repr.js';
import { sortList } from './PyOps-sort.js';
import { delitem, getitem, len, normIndex, setitem, sliceRange } from './PyOps-subscript.js';
import { compare, callNative, compareStrings, contains, eq, eqItem, order, sameObject } from './PyOps-compare.js';
import {
  asDouble,
  asIndex,
  asInt,
  binary,
  checkList,
  checkString,
  cPow,
  floatFloorDiv,
  floatMod,
  floatPow,
  inplace,
  invert,
  isIntLike,
  isNum,
  isTrue,
  negate,
  plus,
  size,
} from './PyOps-numbers.js';
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { PyDict } from './PyDict.js';
import { PyError } from './PyError.js';
import { PyException } from './PyException.js';
import { PyFloat } from './PyFloat.js';
import { PyFunction } from './PyFunction.js';
import { PyInstance } from './PyInstance.js';
import { PyList } from './PyList.js';
import { PyModule } from './PyModule.js';
import { PyNone } from './PyNone.js';
import { PyNotImplemented } from './PyNotImplemented.js';
import { PyRange } from './PyRange.js';
import { PyStr } from './PyStr.js';
import { PySet } from './PySet.js';
import { PySlice } from './PySlice.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';

export class PyOps {
  /** The most items of a list (PyOps.java:13). */
  static readonly MAX_LIST = 1 << 24;
  /** The most characters of a str (PyOps.java:14). */
  static readonly MAX_STRING = 1 << 26;
  /**
   * A Python error of `type` with the single argument `message` (a bare
   * string, not a `PyStr`).
   *
   * @see sanskrit/PyOps.java:19-21 at b066ee08c
   */
  static err(type: PyType, message: string): PyError {
    return new PyError(new PyException(type, [message]));
  }

  /**
   * The `TypeError` of a value given where an int is needed. Port-only: upstream builds this message at each site
   * (Builtins.java, MathLib.java, TimeLib.java, DatetimeLib.java).
   */
  static notAnInteger(o: unknown): PyError {
    return PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(o)}' object cannot be interpreted as an integer`);
  }

  /**
   * The type of a value.
   *
   * @see sanskrit/PyOps.java:23-65 at b066ee08c
   */
  static typeOf(o: unknown): PyType {
    return PyOps.typeOfScalar(o) ?? PyOps.typeOfObject(o);
  }

  /** The scalar half of `typeOf` (PyOps.java:24-33); `undefined` when it does not apply. */
  private static typeOfScalar(o: unknown): PyType | undefined {
    if (typeof o === 'number') return Types.INT;
    if (PyStr.is(o)) return Types.STR;
    if (o instanceof PyFloat) return Types.FLOAT;
    if (typeof o === 'boolean') return Types.BOOL;
    if (o === PyNone.NONE) return Types.NONE_TYPE;
    return undefined;
  }

  /** The object half of `typeOf` (PyOps.java:34-64); an unknown object is an iterator. */
  private static typeOfObject(o: unknown): PyType {
    return PyOps.typeOfObject_values(o) ?? PyOps.typeOfObject_rest(o);
  }

  /** The first eight tests of the chain of `typeOfObject` (PyOps.java:34-64); `undefined` when none matches. */
  private static typeOfObject_values(o: unknown): PyType | undefined {
    if (o instanceof PyList) return Types.LIST;
    if (o instanceof PyTuple) return Types.TUPLE;
    if (o instanceof PyDict) return Types.DICT;
    if (o instanceof PySet) return Types.SET;
    if (o instanceof PyRange) return Types.RANGE;
    if (o instanceof PyFunction) return Types.FUNCTION;
    if (o instanceof Builtin) return Types.BUILTIN;
    if (o instanceof BoundMethod) return Types.METHOD;
    return undefined;
  }

  /** The remaining tests of the chain of `typeOfObject` (PyOps.java:34-64), then the iterator default. */
  private static typeOfObject_rest(o: unknown): PyType {
    if (o instanceof PyInstance) return o.type;
    if (o instanceof PyException) return o.type;
    if (o instanceof PyType) return Types.TYPE;
    if (o instanceof PyModule) return Types.MODULE;
    if (o instanceof PySlice) return Types.SLICE;
    if (o instanceof PyView) return o.type();
    if (o instanceof PyNotImplemented) return Types.NOT_IMPLEMENTED_TYPE;
    return Types.ITERATOR;
  }

  /** @see sanskrit/PyOps.java:71-95 at b066ee08c */
  static readonly isTrue: typeof isTrue = isTrue;
  /** @see sanskrit/PyOps.java:98-101 at b066ee08c */
  static readonly checkList: typeof checkList = checkList;
  /** @see sanskrit/PyOps.java:104-107 at b066ee08c */
  static readonly checkString: typeof checkString = checkString;
  /** @see sanskrit/PyOps.java:110-124 at b066ee08c */
  static readonly size: typeof size = size;
  /** @see sanskrit/PyOps.java:137-139 at b066ee08c */
  static readonly isIntLike: typeof isIntLike = isIntLike;
  /** @see sanskrit/PyOps.java:141-143 at b066ee08c */
  static readonly isNum: typeof isNum = isNum;
  /** @see sanskrit/PyOps.java:145-151 at b066ee08c */
  static readonly asInt: typeof asInt = asInt;
  /** @see sanskrit/PyOps.java:153-161 at b066ee08c */
  static readonly asDouble: typeof asDouble = asDouble;
  /** @see sanskrit/PyOps.java:164-170 at b066ee08c */
  static readonly asIndex: typeof asIndex = asIndex;
  /** @see sanskrit/PyOps.java:172-181 at b066ee08c */
  static readonly floatMod: typeof floatMod = floatMod;
  /** @see sanskrit/PyOps.java:183-197 at b066ee08c */
  static readonly floatFloorDiv: typeof floatFloorDiv = floatFloorDiv;
  /** @see sanskrit/PyOps.java:200-204 at b066ee08c */
  static readonly cPow: typeof cPow = cPow;
  /** @see sanskrit/PyOps.java:206-219 at b066ee08c */
  static readonly floatPow: typeof floatPow = floatPow;
  /** @see sanskrit/PyOps.java:251-271 at b066ee08c */
  static readonly binary: typeof binary = binary;
  /** @see sanskrit/PyOps.java:337-363 at b066ee08c */
  static readonly inplace: typeof inplace = inplace;
  /** @see sanskrit/PyOps.java:398-407 at b066ee08c */
  static readonly negate: typeof negate = negate;
  /** @see sanskrit/PyOps.java:409-415 at b066ee08c */
  static readonly plus: typeof plus = plus;
  /** @see sanskrit/PyOps.java:417-421 at b066ee08c */
  static readonly invert: typeof invert = invert;
  /** @see sanskrit/PyOps.java:427-433 at b066ee08c */
  static readonly sameObject: typeof sameObject = sameObject;
  /** @see sanskrit/PyOps.java:435-437 at b066ee08c */
  static readonly eq: typeof eq = eq;
  /** @see sanskrit/PyOps.java:440-442 at b066ee08c */
  static readonly eqItem: typeof eqItem = eqItem;
  /** @see sanskrit/PyOps.java:527-539 at b066ee08c */
  static readonly callNative: typeof callNative = callNative;
  /** @see sanskrit/PyOps.java:553-564 at b066ee08c */
  static readonly compareStrings: typeof compareStrings = compareStrings;
  /** @see sanskrit/PyOps.java:596-598 at b066ee08c */
  static readonly compare: typeof compare = compare;
  /** @see sanskrit/PyOps.java:695-705 at b066ee08c */
  static readonly order: typeof order = order;
  /** @see sanskrit/PyOps.java:707-754 at b066ee08c */
  static readonly contains: typeof contains = contains;

  /** @see sanskrit/PyOps.java:127-133 at b066ee08c */
  static readonly extend: typeof extend = extend;
  /** @see sanskrit/PyOps.java:758-764 at b066ee08c */
  static readonly normIndex: typeof normIndex = normIndex;
  /** @see sanskrit/PyOps.java:766-790 at b066ee08c */
  static readonly sliceRange: typeof sliceRange = sliceRange;
  /** @see sanskrit/PyOps.java:803-863 at b066ee08c */
  static readonly getitem: typeof getitem = getitem;
  /** @see sanskrit/PyOps.java:872-901 at b066ee08c */
  static readonly setitem: typeof setitem = setitem;
  /** @see sanskrit/PyOps.java:903-933 at b066ee08c */
  static readonly delitem: typeof delitem = delitem;
  /** @see sanskrit/PyOps.java:935-953 at b066ee08c */
  static readonly len: typeof len = len;
  /** @see sanskrit/PyOps.java:957-961 at b066ee08c */
  static readonly isIterable: typeof isIterable = isIterable;
  /** @see sanskrit/PyOps.java:963-983 at b066ee08c */
  static readonly getIter: typeof getIter = getIter;
  /** @see sanskrit/PyOps.java:985-1002 at b066ee08c */
  static readonly toArrayList: typeof toArrayList = toArrayList;
  /** @see sanskrit/PyOps.java:1004-1019 at b066ee08c */
  static readonly sortList: typeof sortList = sortList;
  /** @see sanskrit/PyOps.java:1114-1118 at b066ee08c */
  static readonly repr: typeof repr = repr;
  /** @see sanskrit/PyOps.java:1251-1266 at b066ee08c */
  static readonly str: typeof str = str;
  /** @see sanskrit/PyOps.java:1287-1293 at b066ee08c */
  static readonly excText: typeof excText = excText;
  /** @see sanskrit/PyOps.java:1297-1354 at b066ee08c */
  static readonly getattr: typeof getattr = getattr;
  /** @see sanskrit/PyOps.java:1381-1393 at b066ee08c */
  static readonly setattr: typeof setattr = setattr;
  /** @see sanskrit/PyOps.java:1395-1406 at b066ee08c */
  static readonly delattr: typeof delattr = delattr;

  /** @see sanskrit/PyOps.java:67-69 at b066ee08c */
  static typeName(o: unknown): string {
    return PyOps.typeOf(o).name;
  }

  /**
   * True for an instance of a native class.
   *
   * @see sanskrit/PyOps.java:522-524 at b066ee08c
   */
  static isNative(o: unknown): o is PyInstance {
    return o instanceof PyInstance && o.type.nativeClass;
  }
}
