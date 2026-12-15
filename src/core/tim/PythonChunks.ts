/**
 * Groups the Python lines of a body into chunks, as upstream does before the
 * legacy preprocessor looks at them.
 *
 * - A `!python` ... `!endpy` block is one chunk.
 * - A run of consecutive `!` lines of type `PYTHON` is one chunk; a text line
 *   deeper than a block such a run opened (a line ending with a colon)
 *   belongs to it, as the `puml._text(...)` call `textToPython` builds (or
 *   `puml._text_in_class()` directly in a class body).
 *
 * A chunk is one {@link StringLocated} whose text is {@link PYTHON_MARKER}
 * followed by its code, and `sources` maps it to the diagram lines it comes
 * from (upstream's `pythonSources`). `textToPython`, `interpolationCode`,
 * `closingBrace` and `pythonString` live in `PythonChunks-text.ts` (the
 * 500-line limit) and are re-exported here.
 *
 * `TContext` runs the chunks in place of the body (D7, T22). The plantuml/plantuml#3032
 * routing (`TContextPython.ts`) reads which lines share a chunk, the text lines
 * left outside every chunk, and the chunk's own text where
 * `CodeIteratorInnerComment` would rebuild it.
 *
 * Line numbers are upstream's at b066ee08c (the oracle pin).
 *
 * @see PythonChunks.java:35-429
 */
import { javaTrim } from '../java-number-format.js';
import { startsWithEscapedBang, startsWithInterpolation } from '../text/PythonLine.js';
import { PUML_ERROR, PUML_MODULE, PUML_TEXT_IN_CLASS, textToPython } from './PythonChunks-text.js';
import { StringLocated } from './StringLocated.js';
import { PYTHON_MARKER, PYTHON_START } from './TLineType.js';

export { closingBrace, interpolationCode, pythonString, textToPython } from './PythonChunks-text.js';

/** The directive that closes a Python block. @see PythonChunks.java:63 */
const PYTHON_END = '!endpy';
/** Java's `\s`. @see PythonChunks.java:62-63 */
const JAVA_SPACE = '[ \\t\\n\\x0B\\f\\r]';
/** A line that is only the directive, between Java spaces. @see PythonChunks.java:62-63 */
const directiveLine = (directive: string): RegExp => new RegExp(`^${JAVA_SPACE}*${directive}${JAVA_SPACE}*$`, 'u');
const START = directiveLine(PYTHON_START);
const END = directiveLine(PYTHON_END);

/** For each chunk, the diagram line of each of its code lines (upstream's `pythonSources`). */
export type PythonSources = Map<StringLocated, readonly StringLocated[]>;

/** A line that opened a block: its indentation, and whether it is a class statement.
 * @see PythonChunks.java:208-217 `Header` */
interface Header {
  readonly indent: number;
  readonly isClass: boolean;
}

/**
 * Replaces the Python lines of a body by chunks.
 * @see PythonChunks.java:78-178 `collapse`
 */
export function collapse(body: readonly StringLocated[], sources: PythonSources): readonly StringLocated[] {
  // Fast path: a diagram without Python pays nothing.
  if (!body.some((sl) => sl.getString().includes('!'))) return body;

  const result: StringLocated[] = [];
  let i = 0;
  while (i < body.length) {
    const first = body[i]!;
    const s = first.getString();
    if (START.test(s)) i = pythonBlock(body, i, result, sources);
    else if (END.test(s)) {
      result.push(error(first, `${PYTHON_END} without ${PYTHON_START}`, sources));
      i++;
    } else if (isGutterLine(first)) i = gutterRun(body, i, result, sources);
    else {
      result.push(first);
      i++;
    }
  }
  return result;
}

/** `!python` ... `!endpy`, taken as it is. Returns the index after the block.
 * @see PythonChunks.java:94-111 */
function pythonBlock(body: readonly StringLocated[], start: number, result: StringLocated[], sources: PythonSources) {
  const first = body[start]!;
  const lines: StringLocated[] = [];
  let source = '';
  // an indented "!python" indents its block: that indentation is removed from each line
  const indent = leadingSpaces(first.getString());
  let i = start + 1;
  while (i < body.length && !END.test(body[i]!.getString())) {
    source += `${removeIndent(body[i]!.getString(), indent)}\n`;
    lines.push(body[i]!);
    i++;
  }
  if (i >= body.length) {
    result.push(error(first, `${PYTHON_START} without ${PYTHON_END}`, sources));
    return i;
  }
  result.push(chunk(first, source, lines, sources));
  return i + 1; // skips !endpy
}

/** A run of gutter lines, with the text lines deeper than a block it opened. Returns the index after the run.
 * @see PythonChunks.java:115-171 */
function gutterRun(body: readonly StringLocated[], start: number, result: StringLocated[], sources: PythonSources) {
  const run: GutterRun = { code: '', lines: [], headers: [] };
  let i = start;
  while (i < body.length) {
    const sl = body[i]!;
    if (isGutterLine(sl) || isIndentedGutterLine(sl)) {
      const python = gutter(sl.getString());
      addCode(run, sl, python);
      trackHeaders(run.headers, python);
      i++;
      continue;
    }
    const next = run.headers.length === 0 ? undefined : absorbedText(body, i, run);
    if (next === undefined) break;
    i = next;
  }
  result.push(chunk(body[start]!, run.code, run.lines, sources));
  return i;
}

/**
 * A text line deeper than the open block belongs to it (blank lines are
 * ignored): the index after it, or undefined when the run ends here.
 * @see PythonChunks.java:136-167
 */
function absorbedText(body: readonly StringLocated[], from: number, run: GutterRun): number | undefined {
  const j = skipBlankLines(body, from);
  if (j >= body.length) return undefined;
  const text = body[j]!.getString();
  // The gutter takes one column: a text line is Python code indented by one column less.
  const indent = leadingSpaces(text) - 1;
  if (text.charAt(0) === '\t' && !isBangLine(text)) {
    // tabs are not allowed in the indentation: the Python lexer reports it
    addCode(run, body[j]!, `\t${textToPython(javaTrim(text))}`);
    return j + 1;
  }
  popHeaders(run.headers, indent);
  if (run.headers.length === 0 || isBangLine(text)) return undefined;
  if (body[j]!.getType() !== 'COMMENT_SIMPLE') {
    // directly in the body of a class, a text line would emit when the class is defined
    const python = run.headers[run.headers.length - 1]!.isClass
      ? `${PUML_MODULE}.${PUML_TEXT_IN_CLASS}()`
      : textToPython(javaTrim(text));
    addCode(run, body[j]!, `${' '.repeat(indent)}${python}`);
  }
  return j + 1;
}

/** The chunk a gutter run builds, and the blocks it has opened. */
interface GutterRun {
  code: string;
  readonly lines: StringLocated[];
  readonly headers: Header[];
}

function skipBlankLines(body: readonly StringLocated[], from: number): number {
  let j = from;
  while (j < body.length && javaTrim(body[j]!.getString()).length === 0) j++;
  return j;
}

/** Closes the blocks opened at `indent` or deeper. */
function popHeaders(headers: Header[], indent: number): void {
  while (headers.length > 0 && headers[headers.length - 1]!.indent >= indent) headers.pop();
}

function addCode(run: GutterRun, sl: StringLocated, code: string): void {
  run.code += `${code}\n`;
  run.lines.push(sl);
}

/** Removes up to `indent` leading spaces or tabs: the indentation of the "!python" line.
 * @see PythonChunks.java:180-186 `removeIndent` */
function removeIndent(line: string, indent: number): string {
  let n = 0;
  while (n < indent && n < line.length && (line.charAt(n) === ' ' || line.charAt(n) === '\t')) n++;
  return line.substring(n);
}

/** A chunk that only reports an error on its line, when it runs: a misplaced `!python` or `!endpy`.
 * @see PythonChunks.java:188-206 `error` */
function error(at: StringLocated, message: string, sources: PythonSources): StringLocated {
  return chunk(at, `${PUML_MODULE}.${PUML_ERROR}("${message}")\n`, [at], sources);
}

/** Remembers the blocks opened so far: a line that ends with a colon opens one.
 * @see PythonChunks.java:219-229 `trackHeaders` */
function trackHeaders(headers: Header[], python: string): void {
  if (javaTrim(python).length === 0) return;
  const indent = leadingSpaces(python);
  popHeaders(headers, indent);
  const trimmed = javaTrim(python);
  if (trimmed.endsWith(':')) headers.push({ indent, isClass: trimmed.startsWith('class ') });
}

/** @see PythonChunks.java:231-236 `leadingSpaces` */
function leadingSpaces(s: string): number {
  let n = 0;
  while (n < s.length && (s.charAt(n) === ' ' || s.charAt(n) === '\t')) n++;
  return n;
}

/** A chunk built by {@link collapse}: its text starts with {@link PYTHON_MARKER}.
 * @see PythonChunks.java `isChunk` */
function isChunk(sl: StringLocated): boolean {
  return sl.getString().startsWith(PYTHON_MARKER);
}

/** A raw "!" line of type Python (a chunk is not one). @see PythonChunks.java `isGutterLine` */
function isGutterLine(sl: StringLocated): boolean {
  return !isChunk(sl) && sl.getType() === 'PYTHON';
}

/** "!    return x": inside a run, an indented line after the gutter continues the block.
 * @see PythonChunks.java `isIndentedGutterLine` */
function isIndentedGutterLine(sl: StringLocated): boolean {
  const s = sl.getString();
  if (isChunk(sl) || s.length < 2 || s.charAt(0) !== '!' || s.charAt(1) !== ' ') return false;
  return sl.getType() === 'PLAIN';
}

/**
 * A line whose first non-blank character is a `!`: a Python line or a
 * directive, which ends the text lines of a block. A line that starts with an
 * interpolation or with the escape `!!` is a text line.
 * @see PythonChunks.java:398-407 `isBangLine`
 */
function isBangLine(text: string): boolean {
  return javaTrim(text).startsWith('!') && !startsWithInterpolation(text) && !startsWithEscapedBang(text);
}

/** Removes the one-column gutter: the text after the first `!`. @see PythonChunks.java:409-412 `gutter` */
function gutter(s: string): string {
  return s.substring(s.indexOf('!') + 1);
}

/** @see PythonChunks.java:414-420 `chunk` */
function chunk(first: StringLocated, code: string, lines: readonly StringLocated[], sources: PythonSources) {
  const result = new StringLocated(PYTHON_MARKER + code, first.getLocation(), undefined, first.getPreprocessorError());
  sources.set(result, lines);
  return result;
}

/**
 * The Python code of a chunk.
 * @see PythonChunks.java:422-428 `code`
 */
export function code(chunk: StringLocated): string {
  const s = chunk.getString();
  if (s.startsWith(PYTHON_MARKER)) return s.substring(PYTHON_MARKER.length);
  return `${gutter(s)}\n`;
}
