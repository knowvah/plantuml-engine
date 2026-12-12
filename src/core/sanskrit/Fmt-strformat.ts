/**
 * `str.format(*args, **kw)`.
 *
 * @see sanskrit/Fmt.java:854-1017 at b066ee08c
 */
import { format } from './Fmt-format.js';
import { asciiStr } from './Fmt-repr.js';
import { INT_MAX } from './int-bounds.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/**
 * The numbering of the fields of one call of str.format, shared with the fields nested in the format specs:
 * "{:>{}}" is the field 0 whose spec is the field 1, as CPython numbers them. Mutated as the Java's.
 *
 * @see sanskrit/Fmt.java:856-864 at b066ee08c
 */
class FieldNumbering {
  next = 0;
  manual = false;
  automatic = false;
}

/** What every field of one call reads. */
interface FormatCall {
  readonly args: readonly unknown[];
  readonly firstArg: number;
  readonly kw: ReadonlyMap<string, unknown> | undefined;
  readonly numbering: FieldNumbering;
}

/** @see sanskrit/Fmt.java:964-971 at b066ee08c */
function isDigits(s: string): boolean {
  return s.length > 0 && /^[0-9]+$/.test(s);
}

/**
 * `Integer.parseInt` of a run of ASCII digits: a value over `Integer.MAX_VALUE` is the JDK's
 * `NumberFormatException`, a Java exception that is not a `PyError` (Fmt.java:986,1003).
 */
function parseIntDigits(s: string): number {
  const n = Number(s);
  // Code review: these java.* host errors are plain Error values that Python try/except cannot catch, matching
  // Java's uncaught host exceptions. Revisit if the engine needs untrusted Python to fail with a catchable Python
  // error instead of aborting the diagram.
  if (n > INT_MAX) throw new Error(`java.lang.NumberFormatException: For input string: "${s}"`);
  return n;
}

/** The index after the `}` that closes the field starting at `i` (Fmt.java:883-894). */
function fieldEnd(fmt: string, i: number): number {
  let depth = 1;
  let j = i;
  while (j < fmt.length && depth > 0) {
    if (fmt.charAt(j) === '{') depth++;
    else if (fmt.charAt(j) === '}') depth--;
    j++;
  }
  if (depth > 0) throw PyOps.err(Types.VALUE_ERROR, "expected '}' before end of string");
  return j;
}

/** The index of the `:` that starts the spec; `-1` if none. A `[...]` hides a colon (Fmt.java:898-910). */
function colonOf(field: string): number {
  for (let k = 0; k < field.length; k++) {
    const fc = field.charAt(k);
    if (fc === '[') {
      const close = field.indexOf(']', k);
      if (close < 0) throw PyOps.err(Types.VALUE_ERROR, "Missing ']' in format string");
      k = close;
    } else if (fc === ':') return k;
  }
  return -1;
}

interface FieldParts {
  readonly head: string;
  readonly spec: string;
  /** Java `null` is `undefined`. */
  readonly conv: string | undefined;
}

/** The name, the conversion and the spec of a field (Fmt.java:896-918). */
function splitField(field: string): FieldParts {
  const colon = colonOf(field);
  const before = colon >= 0 ? field.slice(0, colon) : field;
  const spec = colon >= 0 ? field.slice(colon + 1) : '';
  const bang = before.indexOf('!');
  if (bang < 0) return { head: before, spec, conv: undefined };
  return { head: before.slice(0, bang), spec, conv: before.slice(bang + 1) };
}

/** The `!r`, `!s`, `!a` conversions (Fmt.java:938-947). */
function convert(value: unknown, conv: string): string {
  if (conv === 'r') return PyOps.repr(value);
  if (conv === 's') return PyOps.str(value);
  if (conv === 'a') return asciiStr(PyOps.repr(value));
  throw PyOps.err(Types.VALUE_ERROR, `Unknown conversion specifier ${conv}`);
}

/** The first part of a field name, up to the first `.` or `[` (Fmt.java:975-978). */
function firstOf(head: string): string {
  let end = 0;
  while (end < head.length && head.charAt(end) !== '.' && head.charAt(end) !== '[') end++;
  return head.slice(0, end);
}

/** The positional argument or keyword a field names (Fmt.java:980-995). */
function baseValue(first: string, call: FormatCall, auto: number): unknown {
  if (first.length === 0) {
    const idx = call.firstArg + auto;
    if (idx >= call.args.length) {
      throw PyOps.err(Types.INDEX_ERROR, `Replacement index ${auto} out of range for positional args tuple`);
    }
    return call.args[idx];
  }
  if (isDigits(first)) {
    // Java `int` addition wraps: `{2147483647}` indexes `args[-2147483648]` (Fmt.java:986-990)
    const idx = (call.firstArg + parseIntDigits(first)) | 0;
    if (idx < 0) {
      throw new Error(
        `java.lang.ArrayIndexOutOfBoundsException: Index ${idx} out of bounds for length ${call.args.length}`,
      );
    }
    if (idx >= call.args.length) {
      throw PyOps.err(Types.INDEX_ERROR, `Replacement index ${first} out of range for positional args tuple`);
    }
    return call.args[idx];
  }
  const value = call.kw === undefined ? undefined : call.kw.get(first);
  if (value === undefined) throw PyOps.err(Types.KEY_ERROR, PyOps.repr(first));
  return value;
}

/** The `[key]` and `.attr` parts after the first (Fmt.java:996-1015); an attribute is always refused. */
function subscripts(start: unknown, head: string, from: number): unknown {
  let value = start;
  let i = from;
  while (i < head.length) {
    if (head.charAt(i) === '[') {
      const close = head.indexOf(']', i);
      if (close < 0) throw PyOps.err(Types.VALUE_ERROR, "Missing ']' in format string");
      const key = head.slice(i + 1, close);
      value = PyOps.getitem(value, isDigits(key) ? parseIntDigits(key) : key);
      i = close + 1;
    } else if (head.charAt(i) === '.') {
      let j = i + 1;
      while (j < head.length && head.charAt(j) !== '.' && head.charAt(j) !== '[') j++;
      throw PyOps.err(
        Types.ATTRIBUTE_ERROR,
        `'${PyOps.typeName(value)}' object has no attribute '${head.slice(i + 1, j)}'`,
      );
    } else throw PyOps.err(Types.VALUE_ERROR, "Only '.' or '[' may follow ']' in format field specifier");
  }
  return value;
}

/**
 * @see sanskrit/Fmt.java:973-1017 at b066ee08c
 */
function resolveField(head: string, call: FormatCall, auto: number): unknown {
  const first = firstOf(head);
  return subscripts(baseValue(first, call, auto), head, first.length);
}

/**
 * The automatic or manual numbering a field name uses (Fmt.java:920-931). `firstOf(head)` is Java's
 * `head.split("[.\\[]")[0]` for every head that gets here: `resolveField` has already thrown for a head made of
 * delimiters only, the one shape where `split` returns an empty array (Fmt.java:975-1015).
 */
function noteNumbering(head: string, numbering: FieldNumbering): void {
  if (head.length === 0) {
    if (numbering.manual) {
      throw PyOps.err(Types.VALUE_ERROR, 'cannot switch from manual field specification to automatic field numbering');
    }
    numbering.automatic = true;
    numbering.next++;
  } else if (isDigits(firstOf(head))) {
    if (numbering.automatic) {
      throw PyOps.err(Types.VALUE_ERROR, 'cannot switch from automatic field numbering to manual field specification');
    }
    numbering.manual = true;
  }
}

/** One field, the text between its braces: the text it makes (Fmt.java:894-948). */
function replacement(field: string, call: FormatCall, level: number): string {
  const parts = splitField(field);
  let value = resolveField(parts.head, call, call.numbering.next);
  noteNumbering(parts.head, call.numbering);
  let spec = parts.spec;
  // the fields nested in the spec come after the field that holds them
  if (spec.includes('{')) {
    if (level > 0) throw PyOps.err(Types.VALUE_ERROR, 'Max string recursion exceeded');
    spec = strFormatLevel(spec, call, level + 1);
  }
  if (parts.conv !== undefined) value = convert(value, parts.conv);
  return format(value, spec);
}

/** The output being built and the cursor of the format. */
interface Scan {
  readonly out: string[];
  length: number;
  i: number;
}

function append(st: Scan, text: string): void {
  st.out.push(text);
  st.length += text.length;
}

/** After a `{`: `{{` or a field (Fmt.java:877-949). */
function openBrace(fmt: string, call: FormatCall, level: number, st: Scan): void {
  if (st.i < fmt.length && fmt.charAt(st.i) === '{') {
    append(st, '{');
    st.i++;
    return;
  }
  const j = fieldEnd(fmt, st.i);
  const field = fmt.slice(st.i, j - 1);
  st.i = j;
  append(st, replacement(field, call, level));
  PyOps.checkString(st.length);
}

/** After a `}`: `}}`, or the refusal of a single one (Fmt.java:950-956). */
function closeBrace(fmt: string, st: Scan): void {
  if (!(st.i < fmt.length && fmt.charAt(st.i) === '}')) {
    throw PyOps.err(Types.VALUE_ERROR, "Single '}' encountered in format string");
  }
  append(st, '}');
  st.i++;
}

/**
 * `level`: 0 for the format, 1 for the spec of one of its fields; a spec has no field with a spec.
 *
 * @see sanskrit/Fmt.java:870-962 at b066ee08c
 */
function strFormatLevel(fmt: string, call: FormatCall, level: number): string {
  const st: Scan = { out: [], length: 0, i: 0 };
  while (st.i < fmt.length) {
    const c = fmt.charAt(st.i++);
    if (c === '{') openBrace(fmt, call, level, st);
    else if (c === '}') closeBrace(fmt, st);
    else append(st, c);
  }
  return st.out.join('');
}

/**
 * `str.format`: `args[firstArg]` onward are the arguments.
 *
 * @see sanskrit/Fmt.java:866-868 at b066ee08c
 */
export function strFormat(
  fmt: string,
  args: readonly unknown[],
  firstArg: number,
  kw: ReadonlyMap<string, unknown> | undefined,
): string {
  return strFormatLevel(fmt, { args, firstArg, kw, numbering: new FieldNumbering() }, 0);
}
