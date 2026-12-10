/**
 * The Python half of upstream's `TContext` (D7): the chunks the body is
 * replaced by, the decision whether a chunk runs as Python or as before Python
 * existed, and the calls into {@link PythonRunner}.
 *
 * The decision is the fix for plantuml/plantuml#3032 (upstream 908fb9df265): a
 * `!name = value` line, without '$', stays the legacy assignment it was when
 * the diagram has no other Python and uses the name in its text.
 *
 * Line numbers are upstream's `TContext.java` at b066ee08c.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java
 */
import { YamlParser } from '../../diagrams/yaml/yaml-parser.js';
import { YamlSyntaxException } from '../../diagrams/yaml/yaml-syntax-exception.js';
import { monomorphToPlain, type PlainValue } from '../../diagrams/yaml/monomorph.js';
import { nameAssignedWithoutDollar, unescapeBang } from '../text/PythonLine.js';
import { DEFAULT_CLOCK, type Clock } from '../clock.js';
import { javaTrim } from '../java-number-format.js';
import type { TimEnvironment } from './builtin/TimEnvironment.js';
import { ParseException } from './Eater.js';
import { EaterAffectation } from './EaterAffectation.js';
import { EaterException } from './EaterException.js';
import type { FunctionsSet } from './FunctionsSet.js';
import { code, collapse, type PythonSources } from './PythonChunks.js';
import { hint } from './PythonHint.js';
import { EaterExceptionMessage, PythonRunner } from './PythonRunner.js';
import { StringLocated } from './StringLocated.js';
import type { TContext as TContextInterface, TWarning } from './TFunction.js';
import { TFunctionType } from './TFunctionType.js';
import { isLetterOrEmojiOrUnderscoreOrDigit } from './TLineType.js';
import type { TMemory } from './TMemory.js';
import { VariableManager } from './VariableManager.js';
import { isLetterOrDigit } from '../ubrex/CharClassRaw.js';

/** What `TContextPython` reads from, and writes to, the `TContext` it belongs to. */
export interface TContextPythonHost {
  /** The `TContext` itself: what a legacy assignment is analysed against. */
  readonly context: TContextInterface;
  readonly functionsSet: FunctionsSet;
  /** @see TContext.java:588-604 `addPlain` */
  addPlain(memory: TMemory, s: StringLocated): void;
  /** @see TContext.java:665-667 `simulatePlain` */
  simulatePlain(memory: TMemory, s: StringLocated): void;
  readonly env: TimEnvironment;
  /** `TContext.debug`: {@link TContextPython.executePython} replaces its last entry. */
  readonly debug: StringLocated[];
  /** @see TContext.java:650-654 `addToResultList` */
  addToResultList(line: StringLocated): void;
  /** @see TContext.java:1275 `getXargs` */
  getXargs(): string | undefined;
  /** @see TContext.java:969-975 `themeMetadataAsStrings` */
  themeMetadataAsStrings(): ReadonlyMap<string, string>;
  /** @see TContext.java:939-967 `readResource` */
  readResource(name: string): string | undefined;
  addWarning(warning: TWarning): void;
}

/** The render clock `PythonRunner` reads: the environment's instant and zone (D6). */
function clockOf(env: TimEnvironment): Clock {
  return { nowMillis: () => env.clock.nowMillis(), zone: env.zone ?? DEFAULT_CLOCK.zone };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java */
export class TContextPython {
  /** The variables defined from outside (the command line): puml.args of Python. @see TContext.java:390-395 */
  private arguments: ReadonlyMap<string, string> = new Map();

  /** The lines of the YAML header of the diagram: puml.metadata of Python. @see TContext.java:397-402 */
  private yamlHeader: readonly StringLocated[] = [];

  /** Created at the first Python chunk of the diagram. @see TContext.java:387-388 `python` */
  private runner: PythonRunner | undefined;

  /** True once the diagram is known to contain Python code (a chunk was found). @see TContext.java:404-405 `hasPython` */
  private hasPython = false;

  /** The bodies read so far, their Python lines collapsed: see legacyLines. @see TContext.java:407-408 `bodies` */
  private readonly bodies: (readonly StringLocated[])[] = [];

  /**
   * For each Python chunk, the diagram line of each of its code lines. Keyed by identity, as upstream's
   * `IdentityHashMap` (TContext.java:410-411): a chunk an iterator rebuilt is not found.
   */
  private readonly pythonSources: PythonSources = new Map();

  constructor(private readonly host: TContextPythonHost) {}

  /**
   * Groups the Python lines of a body in chunks, and notes that the diagram has
   * Python. The body of the diagram or of an included file is kept, not the body
   * of a legacy function or procedure, which is a part of one of them.
   *
   * @see TContext.java:209-222 `collapsePython`
   */
  collapsePython(body: readonly StringLocated[], ftype: TFunctionType | undefined): readonly StringLocated[] {
    const before = this.pythonSources.size;
    const result = collapse(body, this.pythonSources);
    if (this.pythonSources.size > before) this.hasPython = true;
    if (ftype === undefined) this.bodies.push(result);
    return result;
  }

  /** @see TContext.java:393-395 `setArguments` */
  setArguments(args: ReadonlyMap<string, string>): void {
    this.arguments = args;
  }

  /** @see TContext.java:400-402 `setYamlHeader` */
  setYamlHeader(yamlHeader: readonly StringLocated[]): void {
    this.yamlHeader = yamlHeader;
  }

  /**
   * The YAML header read as plain values (a map of strings, lists and maps), parsed
   * only when Python needs it. An invalid header is an error on its first line.
   * @throws EaterException
   * @see TContext.java:431-453 `parseYamlHeader`
   */
  private parseYamlHeader(): ReadonlyMap<string, PlainValue> {
    const first = this.yamlHeader[0];
    if (first === undefined) return new Map();
    try {
      const result = monomorphToPlain(new YamlParser().parse(this.yamlHeader.map((line) => line.getString())));
      if (!(result instanceof Map)) throw new EaterException('The YAML header must be a map of keys and values', first);
      return result;
    } catch (e) {
      if (e instanceof EaterException) throw e;
      // Code review: parseYamlHeader wraps only YamlSyntaxException; Java wraps every RuntimeException. Revisit if
      // YamlParser or MonomorphToPlain can throw another error class.
      if (e instanceof YamlSyntaxException) throw new EaterException(`Invalid YAML header: ${e.message}`, first);
      throw e;
    }
  }

  /**
   * The Python state of the diagram, created when first needed (a Python chunk or a !{expr}).
   * @throws EaterException
   * @see TContext.java:413-429 `python`
   */
  private python(): PythonRunner {
    if (this.runner === undefined) {
      const { host } = this;
      const environmentValue = (key: 'filename' | 'dirpath' | 'filedate'): string =>
        host.env.getEnvironmentValue(key) ?? '';
      const runner = new PythonRunner({
        version: host.env.getVersionString(),
        arguments: this.arguments,
        metadata: this.parseYamlHeader(),
        diagram: {
          filename: environmentValue('filename'),
          dirpath: environmentValue('dirpath'),
          filedate: environmentValue('filedate'),
          xargs: host.getXargs() ?? '',
        },
        theme: () => host.themeMetadataAsStrings(),
        resources: (name) => host.readResource(name),
        warnings: (warning) => host.addWarning(warning),
        legacyNames: { exists: (name) => host.functionsSet.doesFunctionExist(name) },
        env: host.env,
        clock: clockOf(host.env),
      });
      // and the other way round: a legacy function may not take the name of a macro
      host.functionsSet.setReservedNames((name) => runner.isMacro(name));
      this.runner = runner;
    }
    return this.runner;
  }

  /**
   * A chunk of Python lines: Python, or, when the diagram only uses them as it did before Python, the legacy
   * assignments and calls they are.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java:353-367 (the `PYTHON` arm)
   */
  executePythonChunk(memory: TMemory, s: StringLocated, ftype: TFunctionType | undefined): void {
    const legacyLines = this.legacyLines(s);
    if (legacyLines === undefined) {
      this.executePython(s);
      return;
    }
    // as before Python: legacy assignments, and plain lines in which the legacy preprocessor calls the function
    for (const line of legacyLines) {
      if (nameAssignedWithoutDollar(line.getString()) !== undefined) this.executeLegacyAffectation(memory, line);
      else if (ftype === TFunctionType.RETURN_FUNCTION) this.host.simulatePlain(memory, line);
      else this.host.addPlain(memory, line);
    }
  }

  /**
   * A legacy assignment, as CodeIteratorAffectation runs it. A JSON value cannot
   * continue on the next lines here: they are not part of the chunk.
   * @throws EaterException (thrown, not returned) on malformed JSON, or a malformed directive.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java:566-572 `executeLegacyAffectation`
   */
  private executeLegacyAffectation(memory: TMemory, s: StringLocated): void {
    try {
      new EaterAffectation(s).analyze(this.host.context, memory);
    } catch (e) {
      if (e instanceof ParseException) throw new EaterException('Error in JSON format', s);
      throw e;
    }
  }

  /**
   * In a diagram that has Python, an error on a line that would be Python with a
   * colon gets a hint about the colon. A legacy diagram is left alone.
   * @see TContext.java:264-273 `withPythonHint`
   */
  withPythonHint(e: EaterException): EaterException {
    const at = e.getLocation();
    // the location of an eater error is always the line it was raised on
    const text = this.runner === undefined || !(at instanceof StringLocated) ? undefined : hint(at);
    if (text === undefined || e.message.endsWith(text)) return e;
    return new EaterException(e.message + text, at);
  }

  /**
   * Runs a chunk. The output of Python is not sent back to the legacy preprocessor.
   * @throws EaterException
   * @see TContext.java:574-586 `executePython`
   */
  executePython(s: StringLocated): void {
    try {
      for (const line of this.python().run(code(s), this.pythonSources.get(s)))
        this.host.addToResultList(new StringLocated(line, s.getLocation()));
    } catch (e) {
      if (!(e instanceof EaterExceptionMessage)) throw e;
      if (e.at === undefined) throw new EaterException(e.message, s);
      // the debug list ends with the chunk: the error belongs to the line that caused it
      this.host.debug[this.host.debug.length - 1] = e.at;
      throw new EaterException(e.message, e.at);
    }
  }

  /**
   * "!!text" is the text "!text" (section 8 of PYTHON_PREPROCESSOR.md).
   * @see TContext.java:588-593 `addPlain` (the first lines)
   */
  withBangUnescaped(s: StringLocated): StringLocated {
    const unescaped = unescapeBang(s.getString());
    if (unescaped === s.getString()) return s;
    return new StringLocated(unescaped, s.getLocation(), undefined, s.getPreprocessorError());
  }

  /**
   * Replaces the !{expr} of a text line by the Python value. The interpreter is
   * created by the first !{ of the diagram, with or without Python lines. In a
   * diagram without Python code, an expression that fails is not an error: it is
   * kept as it is, !{expr}, so that a legacy text which contains one is unchanged.
   * A ${ is plain text.
   * @throws EaterException
   * @see TContext.java:605-626 `interpolatePython`
   */
  interpolatePython(line: StringLocated): StringLocated {
    // The signature only tells that !, { and } are somewhere in the line: the exact test follows.
    if (!line.mayContainInterpolation() || !line.getString().includes('!{')) return line;
    try {
      const result = this.python().interpolate(line.getString(), !this.hasPython);
      if (result === line.getString()) return line;
      return new StringLocated(result, line.getLocation(), undefined, line.getPreprocessorError());
    } catch (e) {
      if (e instanceof EaterExceptionMessage) throw new EaterException(e.message, line);
      throw e;
    }
  }

  /**
   * Adds a text line, its Python macros replaced by their result (section
   * 5 of PYTHON_PREPROCESSOR.md): a result with several lines gives several
   * lines. Nothing happens until a macro is declared.
   * @throws EaterException
   * @see TContext.java:626-648 `addExpandingMacros`
   */
  addExpandingMacros(line: StringLocated): void {
    if (this.runner === undefined || !this.runner.hasMacros() || !line.getString().includes('(')) {
      this.host.addToResultList(line);
      return;
    }
    let result: string;
    try {
      result = this.runner.expandMacros(line.getString(), line);
    } catch (e) {
      if (e instanceof EaterExceptionMessage) throw new EaterException(e.message, e.at ?? line);
      throw e;
    }
    if (result === line.getString()) {
      this.host.addToResultList(line);
      return;
    }
    // `split("\n", -1)` keeps the trailing empty strings, as JS `split` does
    for (const part of result.split('\n'))
      this.host.addToResultList(new StringLocated(part, line.getLocation(), undefined, line.getPreprocessorError()));
  }

  /**
   * The lines of a Python chunk when they are run as before Python existed, or
   * undefined. Every line must be one of:
   * - "!name(...)" where name is a legacy function or procedure declared in
   *   the diagram;
   * - "!name = value", without '$', when the diagram has no other Python (see
   *   {@link isPythonDiagram}) and one of the names so assigned is in a text
   *   line, where the legacy preprocessor replaces it.
   * The decision is taken when the chunk runs, because the chunk is built
   * before the legacy declarations of the file are read.
   * @see TContext.java:456-490 `legacyLines` (:473)
   */
  // Code review: legacyLines/isPythonDiagram/isInText rescan every chunk and body on each chunk run, so cost is
  // quadratic in the number of legacy assignment chunks (mirrors TContext.java:456-524; 1000 chunks measured ~236ms).
  // Revisit if diagrams with thousands of '!name = value' chunks show up, and then cache per-line results.
  legacyLines(chunk: StringLocated): readonly StringLocated[] | undefined {
    const lines = this.pythonSources.get(chunk);
    if (lines === undefined || lines.length === 0) return undefined;
    const names: string[] = [];
    for (const line of lines) {
      const name = nameAssignedWithoutDollar(line.getString());
      if (name !== undefined) names.push(name);
      else if (!this.isLegacyCall(line.getString())) return undefined;
    }
    if (names.length === 0) return lines;
    if (this.isPythonDiagram() || !this.isInText(names)) return undefined;
    return lines;
  }

  /**
   * True when the diagram, as far as it is read, uses Python for something
   * else than the lines of {@link legacyLines}: a chunk with any other line (a
   * Python statement, a !python block), or a !{expr} in a text line.
   * @see TContext.java:492-509 `isPythonDiagram` (:497)
   */
  private isPythonDiagram(): boolean {
    for (const lines of this.pythonSources.values())
      for (const line of lines)
        if (nameAssignedWithoutDollar(line.getString()) === undefined && !this.isLegacyCall(line.getString()))
          return true;
    for (const body of this.bodies)
      for (const line of body) if (line.mayContainInterpolation() && line.getString().includes('!{')) return true;
    return false;
  }

  /**
   * True when one of the names is a word of a text line of the diagram, as far
   * as it is read, or of a legacy call, which is read as a text line too.
   * @see TContext.java:510-524 `isInText` (:514)
   */
  private isInText(names: readonly string[]): boolean {
    for (const body of this.bodies)
      for (const line of body) if (line.getType() === 'PLAIN' && containsWords(line.getString(), names)) return true;
    for (const lines of this.pythonSources.values())
      for (const line of lines)
        if (this.isLegacyCall(line.getString()) && containsWords(line.getString(), names)) return true;
    return false;
  }

  /** @see TContext.java:550-560 `isLegacyCall` */
  private isLegacyCall(line: string): boolean {
    const s = javaTrim(line);
    if (!s.startsWith('!')) return false;
    let end = 1;
    while (end < s.length && (isLetterOrDigit(s.charAt(end)) || s.charAt(end) === '_')) end++;
    if (end === 1 || end >= s.length || s.charAt(end) !== '(') return false;
    return this.host.functionsSet.doesFunctionExist(s.substring(1, end));
  }
}

/** @see TContext.java:526-531 `containsWord(String, List)` */
function containsWords(s: string, words: readonly string[]): boolean {
  return words.some((word) => containsWord(s, word));
}

/**
 * "t" is a word of "is (t)" and of "a\\nt", not of "t1" or "AMS_t": where
 * VariableManager.getVarnameAt finds a variable.
 * @see TContext.java:533-548 `containsWord(String, String)` (:537)
 */
export function containsWord(s: string, word: string): boolean {
  let i = s.indexOf(word);
  while (i >= 0) {
    const end = i + word.length;
    const startsWord =
      i === 0 || !isLetterOrEmojiOrUnderscoreOrDigit(s.charAt(i - 1)) || VariableManager.justAfterBackslashN(s, i);
    if (startsWord && (end === s.length || !isLetterOrEmojiOrUnderscoreOrDigit(s.charAt(end)))) return true;
    i = s.indexOf(word, i + 1);
  }
  return false;
}
