/**
 * The text-line half of `PythonChunks`: a PlantUML text line inside a Python
 * block, as the `puml._text(...)` statement that emits it, with its `!{expr}`
 * interpolations as f-string fields. Split from `PythonChunks.ts` along
 * upstream's group of text-line methods (PythonChunks.java:221-378), which it
 * keeps together; every function keeps upstream's name and body.
 *
 * @see PythonChunks.java:221-378 at b066ee08c
 */
import { javaTrim } from '../java-number-format.js';
import { unescapeBang } from '../text/PythonLine.js';

/** Opens an interpolation in a text line: `!{expr}`. @see PythonChunks.java:221-222 */
export const OPEN = '!{';

/**
 * The members of the module `puml` that the code built here calls and `PythonRunner-puml.ts` defines: the two sides
 * agree through these names.
 * @see PythonRunner.java:175-183
 */
export const PUML_MODULE = 'puml';
export const PUML_TEXT = '_text';
export const PUML_TEXT_IN_CLASS = '_text_in_class';
export const PUML_ERROR = 'error';
/** `puml.emit`, also a global (PythonRunner.java:175,193). */
export const PUML_EMIT = 'emit';
/** `puml.macro`, also a global (PythonRunner.java:177,194). */
export const PUML_MACRO = 'macro';

/** Gives a literal `!{` in a text line. @see PythonChunks.java:224-225 */
export const ESCAPE = '!!{';

/**
 * A PlantUML text line inside a Python block, as the Python statement that
 * emits it: `A -> !{b}` becomes `puml._text("A -> " + str(b))`. `!!{` gives a
 * literal `!{`, as in a text line outside a block. `puml._text` expands the
 * macros of the line, then emits it.
 * @see PythonChunks.java:227-258 `textToPython`
 */
export function textToPython(line: string): string {
  // "!!text" is the text "!text", as outside a block
  const text = unescapeBang(line);
  let sb = `${PUML_MODULE}.${PUML_TEXT}(""`;
  let literal = '';
  let i = 0;
  while (i < text.length) {
    if (text.startsWith(ESCAPE, i)) {
      literal += OPEN;
      i += ESCAPE.length;
      continue;
    }
    const close = text.startsWith(OPEN, i) ? closingBrace(text, i + OPEN.length) : -1;
    if (close === -1) {
      literal += text.charAt(i);
      i++;
      continue;
    }
    sb += appendLiteral(literal);
    literal = '';
    sb += ` + ${interpolationCode(text.substring(i + OPEN.length, close))}`;
    i = close + 1;
  }
  return `${sb}${appendLiteral(literal)})`;
}

/** @see PythonChunks.java:260-272 `appendLiteral` (the Java appends to the builder and clears `literal`) */
function appendLiteral(literal: string): string {
  if (literal.length === 0) return '';
  return ` + ${pythonString(literal)}`;
}

/**
 * The Python expression that gives the text of an interpolation, read as a
 * field of an f-string: `expr`, `expr!r`, `expr!s`, `expr:spec` or
 * `expr!r:spec`. The conversion and the colon are found at the top level
 * only, outside brackets and strings (`l[1:2]`, `d["a:b"]` and `a != b` are
 * expressions), as in CPython, where a lambda must be parenthesized for the
 * same reason. Nested format specs (`x:{width}`) are not supported. A mistake
 * gives a call of `puml.error`, reported on the line when it runs.
 * @see PythonChunks.java:274-334 `interpolationCode`
 */
export function interpolationCode(inside: string): string {
  const end = fieldEnd(inside);
  const expression = inside.substring(0, end);
  if (javaTrim(expression).length === 0) return interpolationError('empty expression in !{}');
  const field = conversionAndSpec(inside, end);
  if (typeof field === 'string') return field;
  const { conversion, spec } = field;
  let value = `(${expression})`;
  if (conversion === 'r') value = `repr(${value})`;
  else if (conversion === 's') value = `str(${value})`;
  if (spec !== undefined) return `format(${value}, ${pythonString(spec)})`;
  return conversion === '' ? `str(${value})` : value;
}

/** The conversion (`r`, `s` or none) and the format spec of a field, or the `puml.error` call that reports a mistake.
 * @see PythonChunks.java:310-325 */
function conversionAndSpec(
  inside: string,
  end: number,
): string | { readonly conversion: string; readonly spec: string | undefined } {
  let conversion = '';
  let spec: string | undefined;
  let rest = inside.substring(end);
  if (rest.startsWith('!')) {
    if (rest.length < 2 || (rest.charAt(1) !== 'r' && rest.charAt(1) !== 's')) return invalidConversion(inside);
    conversion = rest.charAt(1);
    rest = rest.substring(2);
    if (rest.length !== 0 && !rest.startsWith(':')) return invalidConversion(inside);
  }
  if (rest.startsWith(':')) {
    spec = rest.substring(1);
    if (spec.includes('{') || spec.includes('}'))
      return interpolationError(`nested format specs are not supported in !{${inside}}`);
  }
  return { conversion, spec };
}

/** The scan for the first top-level ":" or "!" (not "!="): where the conversion or the spec starts.
 * @see PythonChunks.java:286-306 */
function fieldEnd(inside: string): number {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < inside.length; i++) {
    const ch = inside.charAt(i);
    if (quote !== '') {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (depth + bracketDelta(ch) === 0 && isFieldDelimiter(inside, i)) return i;
    else depth += bracketDelta(ch);
  }
  return inside.length;
}

/** +1 for "(", "[" and "{", -1 for their closers, else 0. @see PythonChunks.java:298-301 */
function bracketDelta(ch: string): number {
  if (ch === '(' || ch === '[' || ch === '{') return 1;
  return ch === ')' || ch === ']' || ch === '}' ? -1 : 0;
}

/** ":" or a "!" that is not "!=". @see PythonChunks.java:302 */
function isFieldDelimiter(s: string, i: number): boolean {
  const ch = s.charAt(i);
  return ch === ':' || (ch === '!' && !isNotEqualOperator(s, i));
}

/** @see PythonChunks.java:314-315,319 (the one message of the three conversion mistakes) */
function invalidConversion(inside: string): string {
  return interpolationError(`invalid conversion in !{${inside}}: use !r or !s`);
}

/** @see PythonChunks.java:336-338 `isNotEqualOperator` */
function isNotEqualOperator(s: string, bang: number): boolean {
  return bang + 1 < s.length && s.charAt(bang + 1) === '=';
}

/** @see PythonChunks.java:340-342 `interpolationError` */
function interpolationError(message: string): string {
  return `${PUML_MODULE}.${PUML_ERROR}(${pythonString(message)})`;
}

/**
 * A Python string literal for a text: only `\` and `"` are escaped, so a
 * newline or any other control character stays raw, as in the Java.
 * @see PythonChunks.java:344-354 `pythonString`
 */
export function pythonString(text: string): string {
  let sb = '"';
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === '\\' || ch === '"') sb += '\\';
    sb += ch;
  }
  return `${sb}"`;
}

/**
 * Index of the "}" that closes a "!{", ignoring braces inside Python strings, or -1.
 * @see PythonChunks.java:356-378 `closingBrace`
 */
export function closingBrace(s: string, start: number): number {
  let depth = 0;
  let quote = '';
  for (let i = start; i < s.length; i++) {
    const ch = s.charAt(i);
    if (quote !== '') {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      if (depth === 0) return i;
      depth--;
    }
  }
  return -1;
}
