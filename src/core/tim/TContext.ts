/**
 * The TIM interpreter: owns the function registry (`FunctionsSet`), builds the
 * `CodeIterator` decorator chain, executes one line at a time, and performs
 * inline `$variable` / `%function()` substitution.
 *
 * Batch SI5a-4 REPLACEMENT: this file previously held `expandProcedureCalls`,
 * a recursive text expander written for the pre-TIM flat-line-loop
 * `preprocessor.ts`. It is replaced by the real upstream class; the old
 * expander is deleted, not kept alongside (its only caller was that loop,
 * which this batch also replaces).
 *
 * Divergences from `TContext.java` -- all deliberate, all pinned by an existing
 * test, each marked `PLANTUML-TS DIVERGENCE <n>` at its site (and catalogued in
 * `DIVERGENCES.md`):
 *   1. `!include` / `!includesub` / `!includedef` / `!import` resolve DURING
 *      interpretation (upstream's own architecture) but from a pre-populated,
 *      SYNCHRONOUS `IncludeStore` rather than the filesystem -- `renderSync` is
 *      public API and `src/` must stay browser-safe. `render()` prefetches the
 *      store asynchronously first (`include-resolver.ts#prefetchIncludes`); a
 *      miss is a typed error naming the path, never a silent skip. See
 *      `IncludeStore.ts` and `IncludeExecutor.ts`.
 *   2. RETIRED (cdd4-T7b): `!theme` withheld the executed theme's skinparam /
 *      style output; it now reaches the result list at the directive's
 *      position, as upstream's does (`TContext.java:1006-1010`).
 *   3. Ambient I/O and non-determinism reach the builtins only through the
 *      injected `TimEnvironment` seam.
 *   4/5. RETIRED (unwind-U3): `!undefine` was accepted as an `!undef` alias
 *      that also dropped a like-named macro. Upstream has `!undef` only
 *      (`TLineType.java:87`) and it removes a variable only (`TContext.java:
 *      679-682` -> `EaterUndef.java:48-54`).
 *
 * (SI6 RETIRED the former divergence 3 -- "a call to a known function name that
 * no overload's arity can cover passes through as literal text". It cited the
 * absence of an error-diagram path as its only justification; that path now
 * exists (`src/core/error/`), so `applyOneFunction` throws `Function not found`
 * exactly as upstream does and the document still renders -- as the error
 * diagram, which is what the jar produces.)
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java
 */

import { javaTrim } from '../java-number-format.js';
import { EaterAffectationDefine } from './EaterAffectationDefine.js';
import { EaterAssert } from './EaterAssert.js';
import { EaterDumpMemory } from './EaterDumpMemory.js';
import { EaterException } from './EaterException.js';
import { EaterLog } from './EaterLog.js';
import { EaterOption } from './EaterOption.js';
import { EaterReturn } from './EaterReturn.js';
import { EaterUndef } from './EaterUndef.js';
import { FunctionsSet } from './FunctionsSet.js';
import { IncludeExecutor } from './IncludeExecutor.js';
import { IncludeError } from './IncludeStore.js';
import { PreprocessingArtifact } from './PreprocessingArtifact.js';
import { StringLocated, type LineLocation, type TLineType } from './StringLocated.js';
import { TopLineTracker } from './TopLineLocation.js';
import { ThemeExecutor, type ThemeMetadata } from './ThemeExecutor.js';
import type { TContext as TContextInterface, TFunction, TPreprocessingArtifact } from './TFunction.js';
import { TContextPython } from './TContextPython.js';
import {
  applyFunctionsAndVariablesImpl,
  extractFromResultListImpl,
  isLegacyDefineImpl,
  isUnquotedImpl,
  withStoredSpelling,
} from './TContextSubstitution.js';
import type { TFunctionSignature } from './TFunctionSignature.js';
import { TFunctionType } from './TFunctionType.js';
import type { TContextOptions } from './TContextOptions.js';
import type { TMemory } from './TMemory.js';
import { createStandardFunctions } from './builtin/index.js';
import { createDefaultTimEnvironment, type TimEnvironment } from './builtin/TimEnvironment.js';
import type { Knowledge } from './expression/Knowledge.js';
import type { JsonValue } from './expression/Token.js';
import { TValue } from './expression/TValue.js';
import { buildCodeIterator } from './iterator/buildCodeIterator.js';
import type { CodeIterator } from './iterator/CodeIterator.js';
import type { Sub } from './iterator/Sub.js';

export type { TContextOptions } from './TContextOptions.js';

/** @see ~/git/plantuml/.../tim/TContext.java#ONLY_WHITESPACE_NON_EMPTY */
const ONLY_WHITESPACE_NON_EMPTY = /^\s+$/u;

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java */
export class TContext implements TContextInterface {
  private readonly resultList: StringLocated[] = [];
  private readonly debug: StringLocated[] = [];
  /** Port-only: which line of the document each result line comes from (`TopLineLocation.ts`). */
  readonly topLines = new TopLineTracker(this.debug);

  readonly functionsSet = new FunctionsSet();

  private readonly subs = new Map<string, Sub>();

  /** The Python half: upstream's `python`, `bodies`, `pythonSources` and `legacyLines`. @see TContextPython */
  private readonly python: TContextPython;
  private readonly preprocessingArtifact = new PreprocessingArtifact();

  /** Upstream's `PathSystem` + `filesUsedCurrent` + `DefinitionsContainer`, behind the sync seam. */
  private readonly includeExecutor: IncludeExecutor;

  /** Upstream's `executeTheme` + `themeMetadata`. */
  private readonly themeExecutor: ThemeExecutor;

  private pendingAdd: string | undefined;

  constructor(options: TContextOptions = {}) {
    const env = options.env ?? createDefaultTimEnvironment();
    this.includeExecutor = new IncludeExecutor(this.subs, options.includeStore);
    this.themeExecutor = new ThemeExecutor(options.includeStore, () => this.includeExecutor.pathSystem);
    this.addStandardFunctions(env);
    this.python = new TContextPython({
      context: this,
      functionsSet: this.functionsSet,
      env,
      addPlain: (memory, line) => {
        this.addPlain(memory, line);
      },
      simulatePlain: (memory, line) => {
        this.simulatePlain(memory, line);
      },
      debug: this.debug,
      addToResultList: (line) => {
        this.resultList.push(this.topLines.located(line));
      },
      getXargs: () => this.getXargs(),
      themeMetadataAsStrings: () => this.themeExecutor.getThemeMetadataAsStrings(),
      readResource: (name) => this.includeExecutor.readResource(name),
      addWarning: (warning) => this.preprocessingArtifact.addWarning(warning),
    });
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#addStandardFunctions */
  private addStandardFunctions(env: TimEnvironment): void {
    for (const func of createStandardFunctions(env)) this.functionsSet.addFunction(func);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#asKnowledge */
  asKnowledge(memory: TMemory, location: LineLocation | undefined): Knowledge {
    return {
      getVariable: (name: string): TValue => {
        if (name.includes('.') || name.includes('['))
          return this.fromJson(memory, withStoredSpelling(memory, name), location);

        // Upstream returns `memory.getVariable(name)` directly -- null for an
        // unknown name, which `ReversePolishInterpretor` relies on to decide
        // the identifier is not a variable.
        return memory.getVariable(name) as TValue;
      },
      getFunction: (name: TFunctionSignature): TFunction | undefined => this.functionsSet.getFunctionSmart(name),
    };
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#fromJson */
  private fromJson(memory: TMemory, name: string, location: LineLocation | undefined): TValue {
    const result = this.applyFunctionsAndVariables(memory, new StringLocated(name, location)) ?? '';
    try {
      return TValue.fromJson(JSON.parse(result) as JsonValue);
    } catch {
      return TValue.fromString(result);
    }
  }

  /** @throws EaterException (thrown, not returned) on evaluation failure.
   * @see ~/git/plantuml/.../tim/TContext.java#executeLines */
  executeLines(
    memory: TMemory,
    body: readonly StringLocated[],
    ftype: TFunctionType | undefined,
    modeSpecial: boolean,
  ): TValue | undefined {
    this.topLines.enter();
    try {
      // upstream: `buildCodeIterator(memory, body, ftype)` iterates `collapsePython(body, ftype)` (TContext.java:224-226)
      // @see `iterator/buildCodeIterator.ts` -- the chain, and why its order matters.
      const it: CodeIterator = buildCodeIterator(this.python.collapsePython(body, ftype), {
        context: this,
        memory,
        functionsSet: this.functionsSet,
        subs: this.subs,
        debug: this.debug,
      });

      let s: StringLocated | null;
      while ((s = it.peek()) !== null) {
        const result = this.executeOneLineSafe(memory, s, ftype, modeSpecial);
        if (result !== undefined) return result;

        it.next();
      }
      return undefined;
    } catch (e) {
      this.topLines.failed();
      // TContext.java:259-261
      throw e instanceof EaterException ? this.python.withPythonHint(e) : e;
    } finally {
      this.topLines.leave();
    }
  }

  /** The variables defined from outside: `puml.args` of Python. @see TContext.java:393-395 `setArguments` */
  setArguments(args: ReadonlyMap<string, string>): void {
    this.python.setArguments(args);
  }

  /** The lines of the YAML header of the diagram: `puml.metadata` of Python. @see TContext.java:400-402 `setYamlHeader` */
  setYamlHeader(yamlHeader: readonly StringLocated[]): void {
    this.python.setYamlHeader(yamlHeader);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#executeOneLineSafe */
  private executeOneLineSafe(
    memory: TMemory,
    s: StringLocated,
    ftype: TFunctionType | undefined,
    modeSpecial: boolean,
  ): TValue | undefined {
    try {
      this.debug.push(s);
      this.topLines.running(s);
      return this.executeOneLineNotSafe(memory, s, ftype, modeSpecial);
    } catch (e) {
      if (e instanceof EaterException) throw e;

      // PLANTUML-TS DIVERGENCE 1 (see file header): an unresolved include is
      // reported as itself, not flattened into "Fatal parsing error". Naming the
      // path (or the stdlib bundle) the caller must supply IS the seam's
      // contract; upstream never lands here because it just opens the file.
      if (e instanceof IncludeError) throw e;

      // upstream: Logme.error(e), the project's console.error (EmbeddedDiagram.ts, Cluster.ts); the cause is kept on
      // the error so a host can still inspect it
      console.error('TContext.executeOneLineSafe: Fatal parsing error', e);
      throw new EaterException('Fatal parsing error', s, { cause: e });
    }
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#executeOneLineNotSafe */
  private executeOneLineNotSafe(
    memory: TMemory,
    s: StringLocated,
    ftype: TFunctionType | undefined,
    modeSpecial: boolean,
  ): TValue | undefined {
    const type = s.getType();

    if (this.executeSideEffectDirective(memory, s, type)) return undefined;

    if (ftype !== TFunctionType.RETURN_FUNCTION && type === 'PLAIN') {
      this.addPlain(memory, s);
      return undefined;
    }
    if (ftype === TFunctionType.RETURN_FUNCTION && type === 'RETURN') {
      if (!modeSpecial) return undefined; // Actually, ignore because we are in a if.

      const eaterReturn = new EaterReturn(s);
      eaterReturn.analyze(this, memory);
      return eaterReturn.getValue2();
    }
    if (ftype === TFunctionType.RETURN_FUNCTION && type === 'PLAIN') {
      this.simulatePlain(memory, s);
      return undefined;
    }
    if (type === 'PYTHON') {
      this.python.executePythonChunk(memory, s, ftype);
      return undefined;
    }
    if (type === 'AFFECTATION_DEFINE') {
      new EaterAffectationDefine(s).analyze(this, memory);
      return undefined;
    }
    // Upstream builds a `CommandExecutionResult.error("error endfunc")` here
    // and drops it on the floor: a stray `!endfunction` is silently ignored.
    if (ftype === undefined && type === 'END_FUNCTION') return undefined;

    if (ONLY_WHITESPACE_NON_EMPTY.test(s.getString())) return undefined;

    // #lizard forgives -- faithful port of upstream's own dispatch switch
    // (`TContext.java#executeOneLineNotSafe`); already split once
    // (`executeSideEffectDirective` below) and further splitting would
    // fragment one upstream method across more than two functions for no
    // behavioral gain. Surfaced only now: the file-length gate previously
    // short-circuited before this per-function check ever ran.
    throw new EaterException(`Compile Error ${String(ftype)} ${type}`, s);
  }

  /**
   * The leading half of `executeOneLineNotSafe`'s dispatch: the directives that
   * are pure side effects and always yield `null` upstream. Split out (same
   * branches, same order) only to satisfy this repo's complexity gate.
   */
  private executeSideEffectDirective(memory: TMemory, s: StringLocated, type: TLineType): boolean {
    if (this.executeIncludeDirective(memory, s, type)) return true;

    if (type === 'THEME') {
      this.themeExecutor.executeTheme(this, memory, s);
      return true;
    }
    if (type === 'DUMP_MEMORY') {
      new EaterDumpMemory(s.getTrimmed()).analyze(this, memory);
      return true;
    }
    if (type === 'ASSERT') {
      new EaterAssert(s.getTrimmed()).analyze(this, memory);
      return true;
    }
    if (type === 'OPTION') {
      new EaterOption(s.getTrimmed()).analyze(this, memory);
      return true;
    }
    if (type === 'UNDEF') {
      this.executeUndef(memory, s);
      return true;
    }
    if (type === 'LOG') {
      new EaterLog(s.getTrimmed()).analyze(this, memory);
      return true;
    }
    return false;
  }

  /**
   * PLANTUML-TS DIVERGENCE 1 (see file header): the four directives that reach
   * outside the source resolve through the sync `IncludeStore` seam, not the
   * filesystem. `IncludeExecutor` holds the state upstream keeps on `TContext`
   * for them (`includedCurrent`, the path system); the dispatch order below is
   * upstream's own (`executeOneLineNotSafe`).
   */
  private executeIncludeDirective(memory: TMemory, s: StringLocated, type: TLineType): boolean {
    if (type === 'INCLUDESUB') this.includeExecutor.executeIncludesub(this, memory, s);
    else if (type === 'INCLUDE') this.includeExecutor.executeInclude(this, memory, s);
    else if (type === 'INCLUDE_DEF') this.includeExecutor.executeIncludeDef(this, memory, s);
    else if (type === 'IMPORT') this.includeExecutor.executeImport(this, memory, s);
    else return false;

    return true;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java:588-603 `addPlain` */
  private addPlain(memory: TMemory, s: StringLocated): void {
    // "!!text" is the text "!text" (section 8 of PYTHON_PREPROCESSOR.md)
    const tmp = this.applyFunctionsAndVariablesInternal(memory, this.python.withBangUnescaped(s));
    if (tmp === undefined) return;

    if (this.pendingAdd !== undefined) {
      tmp[0] = new StringLocated(this.pendingAdd + tmp[0]!.getString(), tmp[0]!.getLocation());
      this.pendingAdd = undefined;
    }
    for (const line of tmp) this.python.addExpandingMacros(this.python.interpolatePython(line));
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#simulatePlain */
  private simulatePlain(memory: TMemory, s: StringLocated): void {
    this.applyFunctionsAndVariablesInternal(memory, s);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java:679-682 */
  private executeUndef(memory: TMemory, s: StringLocated): void {
    new EaterUndef(s).analyze(this, memory);
  }

  /** The document's `!theme` name, if any -- `PreprocessorResult.theme`. */
  getThemeName(): string | undefined {
    return this.themeExecutor.getThemeName();
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#getThemeMetadata */
  getThemeMetadata(): ThemeMetadata {
    return this.themeExecutor.getThemeMetadata();
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#applyFunctionsAndVariablesInternal */
  private applyFunctionsAndVariablesInternal(memory: TMemory, located: StringLocated): StringLocated[] | undefined {
    if (memory.isEmpty() && this.functionsSet.size() === 0) return [located];

    const result = this.applyFunctionsAndVariables(memory, located);
    if (result === undefined) return undefined;

    // Upstream gates this split on `Pragma.legacyReplaceBackslashNByNewline()`.
    // plantuml-engine always splits: `PreprocessorResult.lines` is a flat list of
    // single lines with no Jaws/Creole layer downstream, and the pre-TIM
    // preprocessor split substituted newlines the same way.
    if (!result.includes('\n')) return [new StringLocated(result, located.getLocation())];

    return result.split('\n').map((part) => new StringLocated(part, located.getLocation()));
  }

  /**
   * Inline substitution of every `%function(...)` call and `$variable` in one
   * line. Returns `undefined` when the line contained a PROCEDURE (or
   * LEGACY_DEFINELONG) call: that call already appended its own output lines to
   * `resultList`, so nothing is left to emit for this line. Text BEFORE the
   * call is stashed in `pendingAdd` (the next `addPlain` prepends it); text
   * AFTER it is appended to the last produced line.
   *
   * Body extracted to `TContextSubstitution.ts` (mechanical, this repo's
   * 500-line file cap) -- `this` satisfies `TContextSubstitutionHost`
   * structurally.
   * @throws EaterException (thrown, not returned) on evaluation failure.
   * @see ~/git/plantuml/.../tim/TContext.java#applyFunctionsAndVariables
   */
  applyFunctionsAndVariables(memory: TMemory, str: StringLocated): string | undefined {
    return applyFunctionsAndVariablesImpl(this, memory, str);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#appendToLastResult */
  appendToLastResult(remaining: string): void {
    const idx = this.resultList.length - 1;
    if (idx < 0) {
      // Upstream would throw IndexOutOfBounds: a procedure whose body emitted
      // nothing has no last line to append to. Stash it for the next addPlain
      // instead of crashing -- the text is still emitted, in order.
      this.pendingAdd = (this.pendingAdd ?? '') + remaining;
      return;
    }
    this.resultList[idx] = this.resultList[idx]!.append(remaining);
  }

  /** Write half of the `pendingAdd` seam `TContextSubstitution.ts` needs
   *  (the read half stays internal to `addPlain`/`appendToLastResult`, both
   *  still on this class). */
  setPendingAdd(value: string | undefined): void {
    this.pendingAdd = value;
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#isLegacyDefine */
  isLegacyDefine(functionName: string): boolean {
    return isLegacyDefineImpl(this.functionsSet, functionName);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#isUnquoted */
  isUnquoted(functionName: string): boolean {
    return isUnquotedImpl(this.functionsSet, functionName);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#doesFunctionExist */
  doesFunctionExist(functionName: string): boolean {
    return this.functionsSet.doesFunctionExist(functionName);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#getResultList */
  getResultList(): readonly StringLocated[] {
    return this.resultList;
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#getDebug */
  getDebug(): readonly StringLocated[] {
    return this.debug;
  }

  /**
   * Removes every result line from index `n1` on and returns them joined --
   * `%retrieve_procedure`'s capture. Upstream joins with `Jaws.BLOCK_E1_NEWLINE`
   * (a private-use sentinel its Display/Creole layer decodes later); this port
   * has no such layer, so `preprocess()` decodes the sentinel into a line split
   * at the end of the pipeline, where the pre-TIM preprocessor did it too.
   * @see ~/git/plantuml/.../tim/TContext.java#extractFromResultList
   */
  extractFromResultList(n1: number): string {
    return extractFromResultListImpl(this.resultList, n1);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#appendEndOfLine */
  appendEndOfLine(endOfLine: string): void {
    if (endOfLine.length > 0) this.appendToLastResult(endOfLine);
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#getFunctionSmart */
  getFunctionSmart(signature: TFunctionSignature): TFunction | undefined {
    return this.functionsSet.getFunctionSmart(signature);
  }

  /**
   * The first line of the diagram, `@startuml` included. Upstream reads it as {@link StringLocated.toString}
   * writes it, after its "(SL) " prefix: the first blank is the one of the prefix, so the whole line is
   * returned. Java `Optional<String>` -> `string | undefined`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java:1265-1285 `getXargs` at b066ee08c
   */
  getXargs(): string | undefined {
    const first = this.resultList[0];
    if (first === undefined) return undefined;

    const text = first.toString();
    const idx = text.indexOf(' ');
    if (idx === -1) return undefined;

    return javaTrim(text.substring(idx + 1));
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#getPreprocessingArtifact */
  getPreprocessingArtifact(): TPreprocessingArtifact {
    return this.preprocessingArtifact;
  }
}
