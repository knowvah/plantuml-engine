/**
 * The messages of the interpreter's limits, written once; upstream repeats each literal at every site.
 *
 * @see sanskrit/Interp.java:101,113,123,366,422,439,837,853 at b066ee08c
 * @see sanskrit/PyOps.java:100,106,318,391,473,545,686,994,999,1122 at b066ee08c
 * @see sanskrit/PyDict.java:58 at b066ee08c
 * @see sanskrit/JsonLib.java:49,202 at b066ee08c
 */

/** The message of the `ExecutionLimitError` of the step budget (Interp.java:101,113,878,886,896). */
export const INSTRUCTION_LIMIT_EXCEEDED = 'instruction limit exceeded';
/** The `MemoryError` of the live-memory bound (Interp.java:123, Memory.java:59). */
export const OUT_OF_MEMORY = 'out of memory';
/** The `MemoryError` of a str over `MAX_STRING` (PyOps.java:106,291,369, Methods.java:303,669, Interp.java:799). */
export const STRING_TOO_LARGE = 'string too large';
/** The `MemoryError` of a list over `MAX_LIST` (PyOps.java:100,304,354,380). */
export const LIST_TOO_LARGE = 'list too large';
/** The `MemoryError` of a tuple over `MAX_LIST` (PyOps.java:318,391). */
export const TUPLE_TOO_LARGE = 'tuple too large';
/** The `MemoryError` of a range materialised over `MAX_LIST` (PyOps.java:994). */
export const RANGE_TOO_LARGE = 'range too large';
/** The `MemoryError` of a sequence materialised over `MAX_LIST` (PyOps.java:999). */
export const SEQUENCE_TOO_LARGE = 'sequence too large';
/** The `RecursionError` of the call depth and the key depth (Interp.java:422,439, PyDict.java:58). */
export const RECURSION_EXCEEDED = 'maximum recursion depth exceeded';
/** The `RecursionError` of a nested comparison (PyOps.java:473,545,686). */
export const RECURSION_EXCEEDED_IN_COMPARISON = `${RECURSION_EXCEEDED} in comparison`;
/** The `RecursionError` of a nested repr (PyOps.java:1122). */
export const RECURSION_EXCEEDED_IN_REPR = `${RECURSION_EXCEEDED} while getting the repr of an object`;
/** The `RecursionError` of `json.dumps` (JsonLib.java:49). */
export const RECURSION_EXCEEDED_IN_JSON_ENCODE = `${RECURSION_EXCEEDED} while encoding a JSON object`;
/** The `RecursionError` of `json.loads` (JsonLib.java:202). */
export const RECURSION_EXCEEDED_IN_JSON_DECODE = `${RECURSION_EXCEEDED} while decoding a JSON document`;

/** The `TypeError` of a keyword given twice, without the callee's name (Interp.java:366,837,853). */
export function multipleValuesForKeyword(name: string): string {
  return `got multiple values for keyword argument '${name}'`;
}
