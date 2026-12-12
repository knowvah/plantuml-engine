/**
 * The builtin types and exception classes.
 *
 * Each constant is `Types.<NAME>`, as in Java; `@see` lines are the Java line
 * of the constant at b066ee08c.
 *
 * @see sanskrit/Types.java:4-58 at b066ee08c
 */
import { PyType } from './PyType.js';

/** The name of `AssertionError`, which `assert` loads as a global (Types.java:43, CodeGen.java:767). */
export const ASSERTION_ERROR_NAME = 'AssertionError';

export class Types {
  private constructor() {}

  /**
   * The root of every type, so that isinstance(x, object) is true and a class may name it as its base.
   *
   * @see sanskrit/Types.java:9 at b066ee08c
   */
  static readonly OBJECT: PyType = new PyType('object', undefined, false);

  /** @see sanskrit/Types.java:10 at b066ee08c */
  static readonly NONE_TYPE: PyType = new PyType('NoneType', Types.OBJECT, false);

  /** @see sanskrit/Types.java:11 at b066ee08c */
  static readonly INT: PyType = new PyType('int', Types.OBJECT, false);

  /** @see sanskrit/Types.java:12 at b066ee08c */
  static readonly BOOL: PyType = new PyType('bool', Types.INT, false);

  /** @see sanskrit/Types.java:13 at b066ee08c */
  static readonly FLOAT: PyType = new PyType('float', Types.OBJECT, false);

  /** @see sanskrit/Types.java:14 at b066ee08c */
  static readonly STR: PyType = new PyType('str', Types.OBJECT, false);

  /** @see sanskrit/Types.java:15 at b066ee08c */
  static readonly LIST: PyType = new PyType('list', Types.OBJECT, false);

  /** @see sanskrit/Types.java:16 at b066ee08c */
  static readonly TUPLE: PyType = new PyType('tuple', Types.OBJECT, false);

  /** @see sanskrit/Types.java:17 at b066ee08c */
  static readonly DICT: PyType = new PyType('dict', Types.OBJECT, false);

  /** @see sanskrit/Types.java:18 at b066ee08c */
  static readonly SET: PyType = new PyType('set', Types.OBJECT, false);

  /** @see sanskrit/Types.java:19 at b066ee08c */
  static readonly RANGE: PyType = new PyType('range', Types.OBJECT, false);

  /** @see sanskrit/Types.java:20 at b066ee08c */
  static readonly SLICE: PyType = new PyType('slice', Types.OBJECT, false);

  /** @see sanskrit/Types.java:21 at b066ee08c */
  static readonly FUNCTION: PyType = new PyType('function', Types.OBJECT, false);

  /** @see sanskrit/Types.java:22 at b066ee08c */
  static readonly BUILTIN: PyType = new PyType('builtin_function_or_method', Types.OBJECT, false);

  /** @see sanskrit/Types.java:23 at b066ee08c */
  static readonly METHOD: PyType = new PyType('method', Types.OBJECT, false);

  /** @see sanskrit/Types.java:24 at b066ee08c */
  static readonly MODULE: PyType = new PyType('module', Types.OBJECT, false);

  /** @see sanskrit/Types.java:25 at b066ee08c */
  static readonly TYPE: PyType = new PyType('type', Types.OBJECT, false);

  /** @see sanskrit/Types.java:26 at b066ee08c */
  static readonly DICT_KEYS: PyType = new PyType('dict_keys', Types.OBJECT, false);

  /** @see sanskrit/Types.java:27 at b066ee08c */
  static readonly DICT_VALUES: PyType = new PyType('dict_values', Types.OBJECT, false);

  /** @see sanskrit/Types.java:28 at b066ee08c */
  static readonly DICT_ITEMS: PyType = new PyType('dict_items', Types.OBJECT, false);

  /** @see sanskrit/Types.java:29 at b066ee08c */
  static readonly ITERATOR: PyType = new PyType('iterator', Types.OBJECT, false);

  /**
   * The type of NotImplemented: not in ALL, CPython has no builtin name for it.
   *
   * @see sanskrit/Types.java:31 at b066ee08c
   */
  static readonly NOT_IMPLEMENTED_TYPE: PyType = new PyType('NotImplementedType', Types.OBJECT, false);

  /** @see sanskrit/Types.java:33 at b066ee08c */
  static readonly BASE_EXCEPTION: PyType = new PyType('BaseException', Types.OBJECT, true);

  /** @see sanskrit/Types.java:34 at b066ee08c */
  static readonly EXCEPTION: PyType = new PyType('Exception', Types.BASE_EXCEPTION, true);

  /** @see sanskrit/Types.java:35 at b066ee08c */
  static readonly ARITHMETIC_ERROR: PyType = new PyType('ArithmeticError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:36 at b066ee08c */
  static readonly ZERO_DIVISION: PyType = new PyType('ZeroDivisionError', Types.ARITHMETIC_ERROR, true);

  /** @see sanskrit/Types.java:37 at b066ee08c */
  static readonly OVERFLOW: PyType = new PyType('OverflowError', Types.ARITHMETIC_ERROR, true);

  /** @see sanskrit/Types.java:38 at b066ee08c */
  static readonly LOOKUP_ERROR: PyType = new PyType('LookupError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:39 at b066ee08c */
  static readonly KEY_ERROR: PyType = new PyType('KeyError', Types.LOOKUP_ERROR, true);

  /** @see sanskrit/Types.java:40 at b066ee08c */
  static readonly INDEX_ERROR: PyType = new PyType('IndexError', Types.LOOKUP_ERROR, true);

  /** @see sanskrit/Types.java:41 at b066ee08c */
  static readonly VALUE_ERROR: PyType = new PyType('ValueError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:42 at b066ee08c */
  static readonly TYPE_ERROR: PyType = new PyType('TypeError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:43 at b066ee08c */
  static readonly ASSERTION_ERROR: PyType = new PyType(ASSERTION_ERROR_NAME, Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:44 at b066ee08c */
  static readonly ATTRIBUTE_ERROR: PyType = new PyType('AttributeError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:45 at b066ee08c */
  static readonly NAME_ERROR: PyType = new PyType('NameError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:46 at b066ee08c */
  static readonly UNBOUND_LOCAL: PyType = new PyType('UnboundLocalError', Types.NAME_ERROR, true);

  /** @see sanskrit/Types.java:47 at b066ee08c */
  static readonly RUNTIME_ERROR: PyType = new PyType('RuntimeError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:48 at b066ee08c */
  static readonly RECURSION_ERROR: PyType = new PyType('RecursionError', Types.RUNTIME_ERROR, true);

  /** @see sanskrit/Types.java:49 at b066ee08c */
  static readonly NOT_IMPLEMENTED: PyType = new PyType('NotImplementedError', Types.RUNTIME_ERROR, true);

  /** @see sanskrit/Types.java:50 at b066ee08c */
  static readonly MEMORY_ERROR: PyType = new PyType('MemoryError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:51 at b066ee08c */
  static readonly IMPORT_ERROR: PyType = new PyType('ImportError', Types.EXCEPTION, true);

  /** @see sanskrit/Types.java:52 at b066ee08c */
  static readonly MODULE_NOT_FOUND: PyType = new PyType('ModuleNotFoundError', Types.IMPORT_ERROR, true);

  /** @see sanskrit/Types.java:54-57 at b066ee08c */
  static readonly ALL: readonly PyType[] = [
    Types.OBJECT,
    Types.NONE_TYPE,
    Types.INT,
    Types.BOOL,
    Types.FLOAT,
    Types.STR,
    Types.LIST,
    Types.TUPLE,
    Types.DICT,
    Types.SET,
    Types.RANGE,
    Types.BASE_EXCEPTION,
    Types.EXCEPTION,
    Types.ARITHMETIC_ERROR,
    Types.ZERO_DIVISION,
    Types.OVERFLOW,
    Types.LOOKUP_ERROR,
    Types.KEY_ERROR,
    Types.INDEX_ERROR,
    Types.VALUE_ERROR,
    Types.TYPE_ERROR,
    Types.ASSERTION_ERROR,
    Types.ATTRIBUTE_ERROR,
    Types.NAME_ERROR,
    Types.UNBOUND_LOCAL,
    Types.RUNTIME_ERROR,
    Types.RECURSION_ERROR,
    Types.NOT_IMPLEMENTED,
    Types.MEMORY_ERROR,
    Types.IMPORT_ERROR,
    Types.MODULE_NOT_FOUND,
  ];
}
