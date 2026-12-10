/**
 * The writer of `json.dumps`.
 *
 * @see sanskrit/JsonLib.java:45-156 at b066ee08c
 */
import { repr } from './Fmt-float.js';
import { MAX_DEPTH } from './JsonLib-limits.js';
import { PyDict } from './PyDict.js';
import { PyFloat } from './PyFloat.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { RECURSION_EXCEEDED_IN_JSON_ENCODE } from './limit-messages.js';

/** The output being built: Java's `StringBuilder`, whose `length()` the memory check reads. */
interface Sink {
  readonly parts: string[];
  length: number;
}

function append(sb: Sink, text: string): void {
  sb.parts.push(text);
  sb.length += text.length;
}

/** @see sanskrit/JsonLib.java:106-112 at b066ee08c */
function number(d: number): string {
  if (Number.isNaN(d)) return 'NaN';
  if (Math.abs(d) === Infinity) return d > 0 ? 'Infinity' : '-Infinity';
  return repr(d);
}

/** The escape of one UTF-16 unit that is not printable ASCII (JsonLib.java:143-153). */
function unitEscape(ch: number): string {
  return `\\u${ch.toString(16).padStart(4, '0')}`;
}

const NAMED_ESCAPES: ReadonlyMap<number, string> = new Map([
  [0x22, '\\"'],
  [0x5c, '\\\\'],
  [0x0a, '\\n'],
  [0x0d, '\\r'],
  [0x09, '\\t'],
  [0x08, '\\b'],
  [0x0c, '\\f'],
]);

/** @see sanskrit/JsonLib.java:114-156 at b066ee08c */
function string(s: string, sb: Sink): void {
  PyOps.checkString(sb.length + s.length);
  append(sb, '"');
  for (let i = 0; i < s.length; i++) {
    let ch = s.charCodeAt(i);
    if (PyStr.loneAt(s, i)) ch = PyStr.cpAt(s, i++); // a lone surrogate: one escape
    const named = NAMED_ESCAPES.get(ch);
    if (named !== undefined) append(sb, named);
    else if (ch < 0x20 || ch > 0x7e) append(sb, unitEscape(ch));
    else append(sb, String.fromCharCode(ch));
  }
  append(sb, '"');
}

/** A dict key as JSON wants it: always a string, as json.dumps converts it (JsonLib.java:91-104). */
function key(k: unknown): string {
  if (PyStr.is(k)) return PyStr.text(k);
  if (typeof k === 'boolean') return k ? 'true' : 'false';
  if (typeof k === 'number') return String(k);
  if (k instanceof PyFloat) return number(k.v);
  if (k === PyNone.NONE) return 'null';
  throw PyOps.err(Types.TYPE_ERROR, `keys must be str, int, float, bool or None, not ${PyOps.typeName(k)}`);
}

/** @see sanskrit/JsonLib.java:81-89 at b066ee08c */
function array(items: readonly unknown[], sb: Sink, depth: number): void {
  append(sb, '[');
  for (let i = 0; i < items.length; i++) {
    if (i > 0) append(sb, ', ');
    dump(items[i], sb, depth + 1);
  }
  append(sb, ']');
}

/** The dict arm of `dump` (JsonLib.java:64-75). */
function object(o: PyDict, sb: Sink, depth: number): void {
  append(sb, '{');
  let first = true;
  for (const e of o.map.values()) {
    if (!first) append(sb, ', ');
    first = false;
    string(key(e.key), sb);
    append(sb, ': ');
    dump(e.value, sb, depth + 1);
  }
  append(sb, '}');
}

/** The scalar arms of `dump`; `false` when `o` is none of them (JsonLib.java:50-59). */
function dumpScalar(o: unknown, sb: Sink): boolean {
  if (PyStr.is(o)) string(PyStr.text(o), sb);
  else if (typeof o === 'boolean') append(sb, o ? 'true' : 'false');
  else if (typeof o === 'number') append(sb, String(o));
  else if (o instanceof PyFloat) append(sb, number(o.v));
  else if (o === PyNone.NONE) append(sb, 'null');
  else return false;
  return true;
}

/** @see sanskrit/JsonLib.java:47-79 at b066ee08c */
function dump(o: unknown, sb: Sink, depth: number): void {
  if (depth > MAX_DEPTH) {
    throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_JSON_ENCODE);
  }
  if (dumpScalar(o, sb)) return;
  if (o instanceof PyList) array(o.items.slice(), sb, depth);
  else if (o instanceof PyTuple) array(o.items, sb, depth);
  else if (o instanceof PyDict) object(o, sb, depth);
  else throw PyOps.err(Types.TYPE_ERROR, `Object of type ${PyOps.typeName(o)} is not JSON serializable`);
}

/**
 * The JSON text of a value (`dumps`).
 *
 * @see sanskrit/JsonLib.java:31-36 at b066ee08c
 */
export function dumps(o: unknown): string {
  const sb: Sink = { parts: [], length: 0 };
  dump(o, sb, 0);
  return sb.parts.join('');
}
