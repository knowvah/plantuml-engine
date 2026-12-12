/**
 * The builtin module `puml` of `PythonRunner`: the part of upstream's
 * `PythonRunner` constructor that fills it (`PythonRunner.java:102-183`),
 * split into one function per statement group (D4) and the helpers it calls
 * (`putConstant`, `string`, `random`). The state the functions read and write
 * (`emitted`, `pumlError`, the macros) stays in the runner, behind
 * {@link PumlHooks}.
 *
 * Security-sensitive members go through the seams of the legacy builtins they
 * mirror: `getenv` and `file_exists` through the injected `TimEnvironment`
 * (`Getenv.ts`, `FileExists.ts`: the browser has no environment, and the host
 * decides what a diagram may read), `read` through the host's resource finder
 * (the one `!include` uses), `random` through the environment's seeded random
 * (`RandomFunction.ts`).
 *
 * @see PythonRunner.java:102-183,197-238 at b066ee08c
 */
import { Builtin } from '../sanskrit/Builtin.js';
import { INT_MAX } from '../sanskrit/int-bounds.js';
import { PyModule } from '../sanskrit/PyModule.js';
import { Feature } from './builtin/Feature.js';
import {
  BLOCK_E1_BREAKLINE,
  BLOCK_E1_NEWLINE,
  BLOCK_E1_NEWLINE_LEFT_ALIGN,
  BLOCK_E1_NEWLINE_RIGHT_ALIGN,
  BLOCK_E1_REAL_BACKSLASH,
  BLOCK_E1_REAL_TABULATION,
  USE_BLOCK_E1_IN_NEWLINE_FUNCTION,
} from './builtin/jaws-constants.js';
import type { TimEnvironment } from './builtin/TimEnvironment.js';
import { EaterLog } from './EaterLog.js';
import { PUML_EMIT, PUML_ERROR, PUML_MACRO, PUML_MODULE, PUML_TEXT, PUML_TEXT_IN_CLASS } from './PythonChunks-text.js';
import type { TWarning } from './TFunction.js';

/** What the module `puml` reads from the diagram, as `TContext.python()` gives it (`TContext.java:414-428`). */
export interface PumlInit {
  /**
   * Upstream's `getEnvironmentValue("PLANTUML_VERSION")` (TContext.java:422), null when the environment has no such
   * key (TContext.java:155-160); undefined gives "" (PythonRunner.java:103). `TContextPython` passes
   * `TimEnvironment.getVersionString()`, what `%version()` prints, which is always a string.
   */
  readonly version: string | undefined;
  /** The variables defined from outside (`puml.args`). */
  readonly arguments: ReadonlyMap<string, string>;
  /** The YAML header as plain values: strings, lists and maps with string keys (`puml.metadata`). */
  readonly metadata: ReadonlyMap<string, unknown>;
  /** `filename`, `dirpath`, `filedate` ("" when unknown) and `xargs` (the first line of the diagram). */
  readonly diagram: DiagramStrings;
  /** The metadata of the current theme, read when `puml.theme()` is called (a `!theme` line may come later). */
  readonly theme: () => ReadonlyMap<string, string>;
  /** The text of a file found like an included one, or undefined (`puml.read`). */
  readonly resources: (name: string) => string | undefined;
  readonly warnings: (warning: TWarning) => void;
  /** The seams `%getenv`, `%file_exists` and `%random` use. */
  readonly env: TimEnvironment;
}

/** The four strings of `PythonRunner`'s `diagram` map. @see TContext.java:416-421 */
export interface DiagramStrings {
  readonly filename: string;
  readonly dirpath: string;
  readonly filedate: string;
  readonly xargs: string;
}

/** What a `puml` function needs from the runner. */
export interface PumlHooks {
  /** `emitLines`: appends each line of the text to what the chunk emits. */
  readonly emit: (text: string) => unknown;
  /** `error`: records the message and throws the RuntimeError. */
  readonly error: (message: string) => unknown;
  /** `macros.macro(args)`. */
  readonly macro: (args: readonly unknown[]) => unknown;
  /** `macros.expand(text)`. */
  readonly expand: (text: string) => string;
}

/** The only argument of a puml function, which must be a str.
 * @see PythonRunner.java:207-213 `string` */
function string(fn: string, args: readonly unknown[]): string {
  if (args.length !== 1) throw Builtin.typeError(`${fn}() takes exactly 1 argument (${args.length} given)`);
  if (typeof args[0] !== 'string') throw Builtin.typeError(`${fn}() argument must be str`);
  return args[0];
}

/** `puml.<name>()`: a function without argument that returns the same string every time.
 * @see PythonRunner.java:198-205 `putConstant` */
function putConstant(puml: PyModule, name: string, value: string): void {
  puml.put(name, (_in, args) => {
    if (args.length !== 0) throw Builtin.typeError(`${name}() takes no argument (${args.length} given)`);
    return value;
  });
}

/**
 * The same numbers as `%random`: `puml.random()` is 0 or 1, `puml.random(n)` is in [0, n), `puml.random(a, b)` is in
 * [a, b). The draw is the environment's, as `%random`'s (D6).
 * @see PythonRunner.java:215-238 `random`
 */
function random(env: TimEnvironment, args: readonly unknown[]): unknown {
  if (args.length > 2) throw Builtin.typeError(`random() takes at most 2 arguments (${args.length} given)`);
  const n: number[] = [];
  for (const arg of args) {
    if (typeof arg !== 'number') throw Builtin.typeError('random() arguments must be int');
    n.push(arg);
  }
  const [a, b] = n;
  if (a === undefined) return env.random.nextInt(2);
  if (b === undefined) {
    if (a <= 0) throw Builtin.valueError('random(n) needs n > 0');
    return env.random.nextInt(a);
  }
  if (b <= a) throw Builtin.valueError('random(a, b) needs a < b');
  // the range may not fit in an int: (b - a) would overflow (exact here: both are int32, D5)
  const range = b - a;
  if (range > INT_MAX) throw Builtin.valueError('random(a, b): the range is too large');
  return env.random.nextInt(range) + a;
}

/**
 * `puml.getenv(name[, default])`: the same rules as `%getenv`, read through the environment seam; "" (or the default)
 * when there is none.
 * @see PythonRunner.java:114-125
 */
function getenv(env: TimEnvironment, args: readonly unknown[]): unknown {
  if (args.length !== 1 && args.length !== 2)
    throw Builtin.typeError(`getenv() takes 1 or 2 arguments (${args.length} given)`);
  if (typeof args[0] !== 'string' || (args.length === 2 && typeof args[1] !== 'string'))
    throw Builtin.typeError('getenv() arguments must be str');
  const value = env.getenv(args[0]);
  if (value !== undefined) return value;
  return args.length === 2 ? args[1] : '';
}

/** `puml.warning(line, ...)`: a warning of the diagram, one line per argument. @see PythonRunner.java:133-146 */
function warning(warnings: (w: TWarning) => void, args: readonly unknown[]): unknown {
  if (args.length === 0) throw Builtin.typeError('warning() takes at least 1 argument (0 given)');
  const lines: string[] = [];
  for (const arg of args) {
    if (typeof arg !== 'string') throw Builtin.typeError('warning() arguments must be str');
    lines.push(arg);
  }
  warnings({ message: lines });
  return Builtin.none();
}

/** The constants of the diagram: `version`, `edition`, `args`, `metadata`, `filename`, ... @see PythonRunner.java:103-112 */
function putDiagramConstants(puml: PyModule, init: PumlInit): void {
  puml.putString('version', init.version ?? '');
  // upstream: `TeaVM.isC() ? "c" : TeaVM.isJavaScript() ? "js" : "jar"`; the oracle is the jar (D9)
  puml.putString('edition', 'jar');
  puml.putStringMap('args', init.arguments);
  puml.putPlain('metadata', init.metadata);
  // where the diagram comes from: "" when unknown (stdin), as %filename() and the others
  puml.putString('filename', init.diagram.filename);
  puml.putString('dirpath', init.diagram.dirpath);
  puml.putString('filedate', init.diagram.filedate);
  // the first line of the diagram, @startuml included ("@startuml foo bar"): what %xargs() gives
  puml.putString('xargs', init.diagram.xargs);
}

/** The functions that read the host: `feature`, `getenv`, `file_exists`, `log`, `warning`, `random`, `read`, `theme`.
 * @see PythonRunner.java:113-174 */
function putHostFunctions(puml: PyModule, init: PumlInit): void {
  puml.put('feature', (_in, args) => Feature.isAvailable(string('feature', args)));
  // the same rules as %getenv, and the security profile decides what can be read
  puml.put('getenv', (_in, args) => getenv(init.env, args));
  // the same rules as %file_exists
  puml.put('file_exists', (_in, args) => init.env.fileExists(string('file_exists', args)));
  // what !log does (`EaterLog.write`, Log.userLog -> System.err): a line on the standard error through
  // `console.error`, "[Log] " in front of it. No size or count cap and no embedder channel, as upstream has none.
  // Maintainer ruling 2026-12-10 (#214 review): mirror the jar.
  puml.put('log', (_in, args) => {
    EaterLog.write(string('log', args));
    return Builtin.none();
  });
  puml.put('warning', (_in, args) => warning(init.warnings, args));
}

/** `random`, `read` and `theme`, declared after the special characters. @see PythonRunner.java:158-174 */
function putResourceFunctions(puml: PyModule, init: PumlInit): void {
  puml.put('random', (_in, args) => random(init.env, args));
  // the text of a file found like an included one (same finder, same security profile)
  puml.put('read', (_in, args) => {
    const name = string('read', args);
    const text = init.resources(name);
    if (text === undefined) throw Builtin.runtimeError(`cannot read '${name}'`);
    return text;
  });
  // a function, not a constant: a !theme line may come after the interpreter is created
  puml.put('theme', (_in, args) => {
    if (args.length !== 0) throw Builtin.typeError(`theme() takes no argument (${args.length} given)`);
    return PyModule.stringDict(init.theme());
  });
}

/** `newline`, `n`, `breakline`, `tab`, `left_align`, `right_align`, `backslash`, with the values of the legacy functions.
 * @see PythonRunner.java:147-157 */
function putSpecialCharacters(puml: PyModule): void {
  const newline = USE_BLOCK_E1_IN_NEWLINE_FUNCTION ? BLOCK_E1_NEWLINE : '\n';
  const breakline = USE_BLOCK_E1_IN_NEWLINE_FUNCTION ? BLOCK_E1_BREAKLINE : '\n';
  putConstant(puml, 'newline', newline);
  putConstant(puml, 'n', newline);
  putConstant(puml, 'breakline', breakline);
  putConstant(puml, 'tab', BLOCK_E1_REAL_TABULATION);
  putConstant(puml, 'left_align', BLOCK_E1_NEWLINE_LEFT_ALIGN);
  putConstant(puml, 'right_align', BLOCK_E1_NEWLINE_RIGHT_ALIGN);
  putConstant(puml, 'backslash', BLOCK_E1_REAL_BACKSLASH);
}

/** `emit`, `error`, `macro`, `_text` and `_text_in_class`. @see PythonRunner.java:175-183 */
function putTextFunctions(puml: PyModule, hooks: PumlHooks): void {
  puml.put(PUML_EMIT, (_in, args) => hooks.emit(string(PUML_EMIT, args)));
  puml.put(PUML_ERROR, (_in, args) => hooks.error(string(PUML_ERROR, args)));
  puml.put(PUML_MACRO, (_in, args) => hooks.macro(args));
  // a text line of a Python block (PythonChunks): its macros are expanded, then it is emitted
  puml.put(PUML_TEXT, (_in, args) => hooks.emit(hooks.expand(string(PUML_TEXT, args))));
  // a text line directly in the body of a class (PythonChunks): section 4 of PYTHON_PREPROCESSOR.md
  puml.put(PUML_TEXT_IN_CLASS, () => {
    throw Builtin.runtimeError('a text line cannot be directly in the body of a class: put it in a method');
  });
}

/**
 * The module `puml`, in upstream's order of declaration.
 * @see PythonRunner.java:102-183
 */
export function createPumlModule(init: PumlInit, hooks: PumlHooks): PyModule {
  const puml = new PyModule(PUML_MODULE);
  putDiagramConstants(puml, init);
  putHostFunctions(puml, init);
  putSpecialCharacters(puml);
  putResourceFunctions(puml, init);
  putTextFunctions(puml, hooks);
  return puml;
}
