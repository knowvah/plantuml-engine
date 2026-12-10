/**
 * The macros of text Python (section 5 of PYTHON_PREPROCESSOR.md): Python
 * functions declared with `@macro` (or `@puml.macro`) and called by name from
 * the text lines of the diagram, the way the legacy `!define` and
 * `!unquoted procedure` are called.
 *
 * The arguments of a call are text, split as the legacy preprocessor does for
 * an unquoted procedure: on the commas outside double quotes and parentheses,
 * trimmed, without their double quotes. `name=value` and `$name=value` are
 * keyword arguments. The call is replaced by what the function emits, followed
 * by `str()` of its return value when it is not `None`; the result is not
 * scanned again.
 *
 * @see PythonMacros.java:35-273 at b066ee08c
 */
import { javaTrim } from '../java-number-format.js';
import { Builtin } from '../sanskrit/Builtin.js';
import { Interp } from '../sanskrit/Interp.js';
import { isLetter, isLetterOrDigit } from '../ubrex/CharClassRaw.js';

/**
 * Tells whether a name is already a legacy function, procedure or !define of the diagram.
 * @see PythonMacros.java:60-63 `LegacyNames`
 */
export interface LegacyNames {
  exists(name: string): boolean;
}

/** `Character.isLetter(ch) || ch == '_'`. @see PythonMacros.java:266-268 */
function isIdentifierStart(ch: string): boolean {
  return isLetter(ch) || ch === '_';
}

/** `Character.isLetterOrDigit(ch) || ch == '_'`. @see PythonMacros.java:270-272 */
function isIdentifierPart(ch: string): boolean {
  return isLetterOrDigit(ch) || ch === '_';
}

/** What one turn of `expand` appends, and where the scan goes on. */
interface ExpandStep {
  readonly text: string;
  readonly next: number;
}

/** A "$" or an identifier start, not inside an identifier. @see PythonMacros.java:145-146 */
function isWordStart(text: string, i: number): boolean {
  const ch = text.charAt(i);
  return (ch === '$' || isIdentifierStart(ch)) && (i === 0 || !isIdentifierPart(text.charAt(i - 1)));
}

export class PythonMacros {
  private readonly interp: Interp;
  /** The lines emitted by Python: what a macro emits is taken back from the end of it (mutated here and by the runner). */
  private readonly emitted: string[];
  private readonly legacy: LegacyNames;
  /**
   * The declared macros, in declaration order (a `LinkedHashMap` upstream).
   * @see PythonMacros.java:69
   */
  private readonly macros = new Map<string, unknown>();

  /** @see PythonMacros.java:71-75 */
  constructor(interp: Interp, emitted: string[], legacy: LegacyNames) {
    this.interp = interp;
    this.emitted = emitted;
    this.legacy = legacy;
  }

  /** @see PythonMacros.java:77-79 */
  isEmpty(): boolean {
    return this.macros.size === 0;
  }

  /** @see PythonMacros.java:81-83 */
  contains(name: string): boolean {
    return this.macros.has(name);
  }

  /**
   * The builtin `macro`: `@macro` declares the function under its own name,
   * `@macro("name")` returns the decorator that declares it under that name.
   * The function is returned unchanged.
   * @see PythonMacros.java:85-113 `macro`
   */
  macro(args: readonly unknown[]): unknown {
    if (args.length !== 1) throw Builtin.typeError(`macro() takes exactly 1 argument (${args.length} given)`);
    const arg = args[0];
    if (typeof arg === 'string') {
      const name = arg;
      PythonMacros.checkName(name);
      return Builtin.of('macro', (_in, f) => {
        if (f.length !== 1 || !Interp.isCallable(f[0]))
          throw Builtin.typeError(`macro("${name}") decorates a function`);
        this.declare(name, f[0]);
        return f[0];
      });
    }
    if (Interp.isCallable(arg)) {
      const name = Interp.functionName(arg);
      if (name === undefined) throw Builtin.typeError('macro() needs a name for this object: use @macro("name")');
      PythonMacros.checkName(name);
      this.declare(name, arg);
      return arg;
    }
    throw Builtin.typeError('macro() argument must be a function or a name');
  }

  /**
   * A macro name is an identifier, optionally preceded by `$`.
   * @see PythonMacros.java:115-123 `checkName`
   */
  private static checkName(name: string): void {
    let i = name.startsWith('$') ? 1 : 0;
    let ok = i < name.length && isIdentifierStart(name.charAt(i));
    for (i++; ok && i < name.length; i++) ok = isIdentifierPart(name.charAt(i));
    if (!ok)
      throw Builtin.valueError(`invalid macro name '${name}': a macro name is an identifier, optionally preceded by $`);
  }

  /** @see PythonMacros.java:125-132 `declare` */
  private declare(name: string, fn: unknown): void {
    if (this.macros.has(name)) throw Builtin.valueError(`macro '${name}' is already declared`);
    if (this.legacy.exists(name))
      throw Builtin.valueError(`macro '${name}' is also a legacy !define, !function or !procedure of the diagram`);
    this.macros.set(name, fn);
  }

  /**
   * Replaces the macro calls of a text line by their result, which may hold
   * several lines. Python exceptions are thrown as they are.
   * @see PythonMacros.java:134-169 `expand`
   */
  expand(text: string): string {
    if (this.macros.size === 0 || !text.includes('(')) return text;
    // Every closingParenthesis(text, open) of the line, from one pass: the
    // upstream rescan from each "(" is quadratic on a line of unclosed calls (review S4).
    const closes = closingParentheses(text);
    let sb = '';
    let i = 0;
    while (i < text.length) {
      // The characters that start no word, appended as one run (PythonMacros.java:147-152 appends them one by one)
      const start = i;
      while (i < text.length && !isWordStart(text, i)) i++;
      sb += text.substring(start, i);
      if (i === text.length) break;
      const step = this.expandAt(text, i, closes);
      sb += step.text;
      i = step.next;
    }
    return sb;
  }

  /**
   * One turn of the loop of `expand` at a word start `i`: the text to append
   * for what starts there, and where the scan goes on. `closes` is
   * `closingParentheses(text)`.
   * @see PythonMacros.java:153-167
   */
  private expandAt(text: string, i: number, closes: Int32Array): ExpandStep {
    const ch = text.charAt(i);
    let end = ch === '$' ? i + 1 : i;
    while (end < text.length && isIdentifierPart(text.charAt(end))) end++;
    const name = text.substring(i, end);
    const fn = this.macros.get(name);
    // end < text.length here, so closes[end] is defined
    const close = fn !== undefined && end < text.length && text.charAt(end) === '(' ? (closes[end] ?? -1) : -1;
    if (close === -1) return { text: name, next: Math.max(end, i + 1) };
    return { text: this.call(fn, text.substring(end + 1, close)), next: close + 1 };
  }

  /**
   * One call: the arguments are text; what the function emits comes back
   * from the end of `emitted`, then `str()` of its result when not None.
   * The keyword arguments keep the order of the call (a `LinkedHashMap`
   * upstream, `Interp.callFunction` iterates it: journal row 11), which an
   * error about two unexpected keywords makes observable.
   * @see PythonMacros.java:171-199 `call`
   */
  private call(fn: unknown, inside: string): string {
    const positional: unknown[] = [];
    const keywords = new Map<string, unknown>();
    for (const argument of splitArguments(inside)) {
      const equal = keywordEnd(argument);
      if (equal === -1) {
        positional.push(unquote(argument));
      } else {
        let key = javaTrim(argument.substring(0, equal));
        if (key.startsWith('$')) key = key.substring(1);
        keywords.set(key, unquote(javaTrim(argument.substring(equal + 1))));
      }
    }
    const before = this.emitted.length;
    const result = this.interp.callFunction(fn, positional, keywords);
    // One splice of the tail: the same lines in the same order as removing them one by one (which is O(n^2))
    let sb = '';
    for (const line of this.emitted.splice(before)) {
      if (sb.length > 0) sb += '\n';
      sb += line;
    }
    if (!Interp.isNone(result)) {
      if (sb.length > 0) sb += '\n';
      sb += Interp.str(result);
    }
    return sb;
  }
}

/**
 * The arguments of a call, trimmed: split on the commas outside double quotes and parentheses.
 * @see PythonMacros.java:201-224 `splitArguments`
 */
export function splitArguments(inside: string): string[] {
  const result: string[] = [];
  if (javaTrim(inside).length === 0) return result;
  let start = 0;
  for (const comma of topLevelCommas(inside)) {
    result.push(javaTrim(inside.substring(start, comma)));
    start = comma + 1;
  }
  result.push(javaTrim(inside.substring(start)));
  return result;
}

/** The commas outside double quotes and parentheses. @see PythonMacros.java:206-221 */
function topLevelCommas(inside: string): number[] {
  const commas: number[] = [];
  let depth = 0;
  let quoted = false;
  for (let i = 0; i < inside.length; i++) {
    const ch = inside.charAt(i);
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === '(') depth++;
    else if (!quoted && ch === ')') depth--;
    else if (!quoted && depth === 0 && ch === ',') commas.push(i);
  }
  return commas;
}

/**
 * The index of the "=" of "name=value" or "$name=value", or -1 for a positional argument.
 * @see PythonMacros.java:226-239 `keywordEnd`
 */
function keywordEnd(argument: string): number {
  let i = argument.startsWith('$') ? 1 : 0;
  if (i >= argument.length || !isIdentifierStart(argument.charAt(i))) return -1;
  while (i < argument.length && isIdentifierPart(argument.charAt(i))) i++;
  while (i < argument.length && argument.charAt(i) === ' ') i++;
  return isAssignmentAt(argument, i) ? i : -1;
}

/** A "=" that is not the start of "==". @see PythonMacros.java:235-236 */
function isAssignmentAt(argument: string, i: number): boolean {
  return (
    i < argument.length && argument.charAt(i) === '=' && (i + 1 >= argument.length || argument.charAt(i + 1) !== '=')
  );
}

/** @see PythonMacros.java:241-245 `unquote` */
function unquote(argument: string): string {
  if (argument.length >= 2 && argument.startsWith('"') && argument.endsWith('"'))
    return argument.substring(1, argument.length - 1);
  return argument;
}

/**
 * The index of the ")" that closes the "(" at open, ignoring the parentheses inside double quotes, or -1.
 * `expand` reads the same answers from `closingParentheses`; this scan is kept as the upstream
 * reference the tests compare that table with.
 * @see PythonMacros.java:247-264 `closingParenthesis`
 */
/**
 * `closingParenthesis(text, open)` for every `open` at once, in one pass: the
 * entry at the index of each "(" is what the upstream scan from it answers,
 * -1 elsewhere. A scan from `open` starts unquoted, so at index i it is
 * quoted exactly when an odd number of '"' lie between `open` and i: it sees
 * only the parentheses whose count of '"' before them has the parity of its
 * own. Within one parity, the scan is plain bracket matching, which a stack
 * answers for every "(" at once. Port-only (review S4); the answers are
 * upstream's, which `PythonMacros.test.ts` checks against `closingParenthesis`.
 * @see PythonMacros.java:247-264 `closingParenthesis`
 */
export function closingParentheses(text: string): Int32Array {
  const closes = new Int32Array(text.length).fill(-1);
  const even: number[] = [];
  const odd: number[] = [];
  let quotes = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    const pending = quotes % 2 === 0 ? even : odd;
    if (ch === '"') quotes++;
    else if (ch === '(') pending.push(i);
    else if (ch === ')') {
      const open = pending.pop();
      if (open !== undefined) closes[open] = i;
    }
  }
  return closes;
}

export function closingParenthesis(text: string, open: number): number {
  let depth = 0;
  let quoted = false;
  for (let i = open; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === '"') {
      quoted = !quoted;
    } else if (!quoted && ch === '(') {
      depth++;
    } else if (!quoted && ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
