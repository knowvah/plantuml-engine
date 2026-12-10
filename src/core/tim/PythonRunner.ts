/**
 * The Python state of one diagram. Created at the first Python chunk only
 * (`TContext` keeps it undefined otherwise), so a diagram without Python pays
 * nothing.
 *
 * The text API lives in the builtin module `puml` (`PythonRunner-puml.ts`),
 * available without `import`: `puml.emit(line)` appends a line to the
 * generated text. `emit` is also a global alias. `math`, `json`, `time`,
 * `datetime` and `color` are bound as globals too (no import needed; `import
 * math` stays accepted). `puml.version` and `puml.edition` are strings, so are
 * `puml.filename`, `puml.dirpath`, `puml.filedate` and `puml.xargs`,
 * `puml.theme()` is a dict, `puml.args` a dict of the variables defined from
 * outside, `puml.metadata` a dict read from the YAML header of the diagram.
 *
 * Interface for `TContext` (T22): the package-private API of upstream as
 * exported members: `run`, `interpolate`, `expandMacros`, `isMacro`,
 * `hasMacros`, and {@link EaterExceptionMessage}. The constructor takes one
 * {@link PythonRunnerInit} where upstream takes eight positional arguments
 * (the port's limit is five), plus the render clock and the TIM environment
 * (D6).
 *
 * @see PythonRunner.java:35-388 at b066ee08c
 */
import type { Clock } from '../clock.js';
import { Builtin } from '../sanskrit/Builtin.js';
import { ExecutionLimitError } from '../sanskrit/ExecutionLimitError.js';
import type { Code } from '../sanskrit/Code.js';
import { Interp } from '../sanskrit/Interp.js';
import { PyError } from '../sanskrit/PyError.js';
import { PySyntaxError } from '../sanskrit/PySyntaxError.js';
import { create as createColorModule } from './PythonColorModule.js';
import {
  ESCAPE,
  OPEN,
  PUML_EMIT,
  PUML_MACRO,
  PUML_MODULE,
  closingBrace,
  interpolationCode,
} from './PythonChunks-text.js';
import { PythonMacros, type LegacyNames } from './PythonMacros.js';
import { createPumlModule, type PumlInit } from './PythonRunner-puml.js';
import type { StringLocated } from './StringLocated.js';

export type { DiagramStrings } from './PythonRunner-puml.js';

/** What `TContext.python()` gives the runner: the diagram's state, and the two seams of D6. */
export interface PythonRunnerInit extends PumlInit {
  /** Tells whether a name is already a legacy function, procedure or !define of the diagram. */
  readonly legacyNames: LegacyNames;
  /** The render clock (the one `%now` reads), for `time` and `datetime`. */
  readonly clock: Clock;
}

/**
 * A Python error as a message on a diagram line.
 * @see PythonRunner.java:377-387 `EaterExceptionMessage`
 */
export class EaterExceptionMessage extends Error {
  /** The diagram line the error comes from, or undefined (upstream's `null`) when unknown. */
  readonly at: StringLocated | undefined;

  constructor(message: string, at: StringLocated | undefined) {
    super(message);
    this.name = 'EaterExceptionMessage';
    this.at = at;
  }
}

/** The diagram line of the line number (1-based) of a chunk, or undefined.
 * @see PythonRunner.java:327-332 `locate` */
function locate(lines: readonly StringLocated[] | undefined, line: number): StringLocated | undefined {
  if (lines === undefined || line < 1 || line > lines.length) return undefined;
  return lines[line - 1];
}

/** The global an interpolation is assigned to, then read from (PythonRunner.java:373-374). */
const INTERPOLATED = '__interpolated';

// Code review: the 10M-step budget is cumulative for the whole diagram and there is no wall-clock limit. Revisit if a
// legitimate diagram with many `!{}` fields hits "instruction limit exceeded", or if the host needs a time bound.
/** upstream: `interp.setMaxSteps(10000000L)`. @see PythonRunner.java:99 */
const MAX_STEPS = 10_000_000;

/** The prefix of a Python failure's message (PythonRunner.java:273,306,324). */
const PYTHON_ERROR = 'Python error: ';
/** The prefix of a Python syntax error's message (PythonRunner.java:302). */
const PYTHON_SYNTAX_ERROR = 'Python syntax error: ';

/** The builtin modules a diagram reads without `import` (PythonRunner.java:188-192). */
const GLOBAL_MODULES = ['math', 'json', 'color', 'time', 'datetime'] as const;

/** An execution limit as a message on `at` (PythonRunner.java:273,306). */
function limitMessage(e: ExecutionLimitError, at: StringLocated | undefined): EaterExceptionMessage {
  return new EaterExceptionMessage(`${PYTHON_ERROR}${e.message}`, at);
}

export class PythonRunner {
  /** The lines emitted by the chunk being run. Cleared by `run`; `PythonMacros` takes back what a macro emitted. */
  private readonly emitted: string[] = [];
  private readonly interp: Interp;
  /** The message of the last `puml.error`, until the next run or macro expansion. @see PythonRunner.java:85 */
  private pumlError: string | undefined;
  /** The diagram lines of every chunk run so far, by chunk name. @see PythonRunner.java:87 */
  private readonly sources = new Map<string, readonly StringLocated[]>();
  private chunkCount = 0;
  /**
   * The compiled code of the `<diagram>` runs (`!{expr}` fields), by source text. `Interp.compile` is static and
   * pure (no step or memory charge, no state of this runner), so a field written twice is compiled once; a source
   * that fails to compile is not stored and fails again the same way.
   */
  // Code review: `<diagram>` code is compiled once per source text, which Java does not do (it recompiles per field);
  // this is safe only while `Code` holds no per-run mutable state. Revisit if Interp.compile output gains inline
  // caches or any other mutable state.
  private readonly diagramCode = new Map<string, Code>();
  private readonly macros: PythonMacros;

  /** @see PythonRunner.java:91-195 */
  constructor(init: PythonRunnerInit) {
    // What print() writes is dropped: whether print is an alias of emit is
    // still open (see PYTHON_PREPROCESSOR.md), it is not for now.
    this.interp = new Interp(() => undefined, init.clock);
    this.interp.setMaxSteps(MAX_STEPS);
    this.macros = new PythonMacros(this.interp, this.emitted, init.legacyNames);

    const puml = createPumlModule(init, {
      emit: (text) => this.emitLines(text),
      error: (message) => this.error(message),
      macro: (args) => this.macros.macro(args),
      expand: (text) => this.macros.expand(text),
    });
    this.interp.addModule(puml);
    this.interp.addModule(createColorModule());
    this.interp.setGlobal(PUML_MODULE, puml);
    // The builtin modules need no import in a diagram ("!import" is the legacy directive).
    for (const name of GLOBAL_MODULES) this.interp.setGlobal(name, this.interp.getModule(name));
    this.interp.setGlobal(PUML_EMIT, puml.get(PUML_EMIT));
    this.interp.setGlobal(PUML_MACRO, puml.get(PUML_MACRO));
  }

  /**
   * Charges no work for the text and caps no line count, as PythonRunner.java:244-249 does neither.
   * Maintainer ruling 2026-12-10 (#214 review): mirror the jar.
   *
   * @see PythonRunner.java:244-249 `emitLines`
   */
  private emitLines(text: string): unknown {
    // A string with several lines is several lines of PlantUML text.
    for (const line of text.split(/\r?\n/u)) this.emitted.push(line);
    return Builtin.none();
  }

  /** True if a macro of this name is declared. @see PythonRunner.java:251-254 */
  isMacro(name: string): boolean {
    return this.macros.contains(name);
  }

  /** True once a macro is declared: until then, text lines are not scanned for macros. @see PythonRunner.java:256-259 */
  hasMacros(): boolean {
    return !this.macros.isEmpty();
  }

  /**
   * Replaces the macro calls of a text line outside Python by their result
   * (several lines are separated by a newline). An error is reported on the
   * line of the macro that caused it, or on `at`.
   * @throws EaterExceptionMessage
   * @see PythonRunner.java:261-275 `expandMacros`
   */
  expandMacros(text: string, at: StringLocated): string {
    this.pumlError = undefined;
    try {
      return this.macros.expand(text);
    } catch (e) {
      if (e instanceof PyError) throw this.translate(e, at);
      if (e instanceof ExecutionLimitError) throw limitMessage(e, at);
      throw e;
    }
  }

  /**
   * `puml.error(msg)`: stops the diagram with msg, reported on the diagram
   * line. It is a RuntimeError, so a script may catch it like any exception.
   * @see PythonRunner.java:277-284 `error`
   */
  private error(message: string): never {
    this.pumlError = message;
    throw Builtin.runtimeError(message);
  }

  /**
   * Runs a chunk and returns the lines it emitted. `lines` gives, for each
   * line of the code, the diagram line it comes from (undefined: unknown), so
   * that an error is reported on the line that caused it, even when it happens
   * in a function defined by an earlier chunk.
   * @throws EaterExceptionMessage
   * @see PythonRunner.java:286-309 `run`
   */
  run(code: string, lines: readonly StringLocated[] | undefined): string[] {
    this.emitted.length = 0;
    this.pumlError = undefined;
    const name = lines === undefined ? '<diagram>' : `<python ${++this.chunkCount}>`;
    if (lines !== undefined) this.sources.set(name, lines);
    try {
      this.interp.run(lines === undefined ? this.compiledDiagramCode(code, name) : Interp.compile(code, name));
    } catch (e) {
      throw this.asMessage(e, lines);
    }
    return [...this.emitted];
  }

  /** `Interp.compile(code, name)` for a `<diagram>` run, compiled once per source text. */
  private compiledDiagramCode(code: string, name: string): Code {
    let compiled = this.diagramCode.get(code);
    if (compiled === undefined) {
      compiled = Interp.compile(code, name);
      this.diagramCode.set(code, compiled);
    }
    return compiled;
  }

  /** The `catch` clauses of `run`: a Python failure becomes an {@link EaterExceptionMessage}, anything else goes on.
   * @see PythonRunner.java:300-307 */
  private asMessage(e: unknown, lines: readonly StringLocated[] | undefined): unknown {
    if (e instanceof PySyntaxError)
      return new EaterExceptionMessage(
        `${PYTHON_SYNTAX_ERROR}${e.detail} (column ${e.col + 1})`,
        locate(lines, e.line),
      );
    if (e instanceof PyError) return this.translate(e, undefined);
    if (e instanceof ExecutionLimitError) return limitMessage(e, undefined);
    // Code review: non-Python JS errors escape PythonRunner.run unwrapped and surface as a generic fatal-parse error.
    // Revisit if an interpreter bug needs diagnosing from a user report (attach `cause` at the TContext boundary).
    return e;
  }

  /**
   * A Python exception as a message on the diagram line that caused it (found
   * through the chunk and line of the innermost frame), or on `fallback` when
   * it is not known.
   * @see PythonRunner.java:311-325 `translate`
   */
  private translate(e: PyError, fallback: StringLocated | undefined): EaterExceptionMessage {
    const file = e.getFile();
    const at = locate(file === undefined ? undefined : this.sources.get(file), e.getLine()) ?? fallback;
    // a puml.error is reported as the plain message
    if (this.pumlError !== undefined && e.typeName() === 'RuntimeError' && e.text() === this.pumlError)
      return new EaterExceptionMessage(this.pumlError, at);
    const text = e.text();
    return new EaterExceptionMessage(`${PYTHON_ERROR}${e.typeName()}${text === '' ? '' : `: ${text}`}`, at);
  }

  /**
   * Replaces each `!{expr}` of a text line by `str(expr)` (Python is
   * evaluated in the state of the diagram); as in an f-string, a field may
   * also be `!{expr!r}`, `!{expr!s}` or `!{expr:spec}` (see
   * `interpolationCode`). A doubled bang before the brace is the escape: it
   * gives a literal `!{`. With `keepOnError`, an expression that fails stays
   * as written in the text instead of being an error.
   * @throws EaterExceptionMessage
   * @see PythonRunner.java:334-369 `interpolate`
   */
  interpolate(text: string, keepOnError: boolean): string {
    let sb = '';
    let i = 0;
    while (i < text.length) {
      if (text.startsWith(ESCAPE, i)) {
        sb += OPEN;
        i += ESCAPE.length;
        continue;
      }
      const close = text.startsWith(OPEN, i) ? closingBrace(text, i + OPEN.length) : -1;
      if (close === -1) {
        sb += text.charAt(i);
        i++;
        continue;
      }
      sb += this.interpolated(text, i, close, keepOnError);
      i = close + 1;
    }
    return sb;
  }

  /** One field of `interpolate`: its value, or its own text when it fails and `keepOnError`.
   * @see PythonRunner.java:358-365 */
  private interpolated(text: string, open: number, close: number, keepOnError: boolean): string {
    try {
      return this.evaluate(text.substring(open + OPEN.length, close));
    } catch (e) {
      if (!(e instanceof EaterExceptionMessage) || !keepOnError) throw e;
      return text.substring(open, close + 1);
    }
  }

  /** The text of an interpolation: an expression, with an optional conversion and format spec.
   * @see PythonRunner.java:371-375 `evaluate` */
  private evaluate(expression: string): string {
    this.run(`${INTERPOLATED} = ${interpolationCode(expression)}\n`, undefined);
    // assigned by the line just run
    return this.interp.getGlobalAsString(INTERPOLATED)!;
  }
}
