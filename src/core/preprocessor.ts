/**
 * Preprocessor -- a thin wrapper over the TIM interpreter (`src/core/tim/`).
 *
 * Batch SI5a-4 CUTOVER (locked decision #1 of `plans/si5a-tim/README.md`): the
 * flat line-loop that used to live here is replaced by `TContext` + the
 * `CodeIterator` decorator chain, which is how upstream expresses nested
 * `!if` / `!foreach` / `!while` / `!procedure`. The old loop structurally could
 * not: it tracked a single conditional stack and had no execution-context
 * stack at all. The public surface is unchanged -- same `preprocess(source,
 * defines?)` signature, same `PreprocessorResult` shape -- so no caller moves.
 *
 * What stays here (and NOT in `TContext`, because none of it is a TIM concept
 * upstream): the `<style>` block collector, the `skinparam` line/block
 * collector, and `Jaws.mutateExpands1`'s `BLOCK_E1_BREAKLINE` split
 * (`BlockUml.java:153`). See `resultOf` below.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java
 */

import type { IncludeStore } from './tim/IncludeStore.js';
import type { TWarning } from './tim/TFunction.js';
import { readLines } from './tim/ReadLineReader.js';
import { foldStdlibSprites } from './tim/stdlib-sprite-compile.js';
import { StringLocated } from './tim/StringLocated.js';
import type { LineLocation } from './tim/LineLocation.js';
import { TContext } from './tim/TContext.js';
import type { Clock } from './clock.js';
import { createDefaultTimEnvironment } from './tim/builtin/TimEnvironment.js';
import type { TimEnvironment, TimRandomSource } from './tim/builtin/TimEnvironment.js';
import { TMemoryGlobal } from './tim/TMemoryGlobal.js';
import { TValue } from './tim/expression/TValue.js';
import { TVariableScope } from './tim/TVariableScope.js';
import { collectStylesAndSkinparams } from './preprocessor-collector.js';
import { stdlibJsonEnvironment } from './preprocessor-environment.js';
import { failureDataOf, markLastLine, messageOf, mutateExpands1 } from './preprocessor-failure.js';

/** One `skin <name>` line: its argument and document position. */
export interface SkinDirective {
  readonly name: string;
  readonly position: number | undefined;
}

export interface PreprocessorResult {
  readonly lines: readonly string[];
  readonly theme: string | null;
  /**
   * mission skin-file-loading Batch 1: the LAST `skin <name>` directive's
   * captured argument (`skin rose` -> `"rose"`), as written -- upstream
   * looks `<name>.skin` up case-sensitively (`TitledDiagram.java:161`). Upstream
   * grammar: `CommandSkin`/`SkinLoader` (`net/sourceforge/plantuml/
   * sequencediagram/command/CommandSkin.java`) -- `^skin\\s+([\\w.]+)$`,
   * a bare directive line like `skinparam`/`theme`, NOT a TIM `!` command.
   * `undefined` when the document has no `skin` line. `skin-loader.ts`
   * resolves the name against the embedded registry (`skins-builtin.ts`);
   * a name the jar cannot load is refused first (`skin-command.ts`) -- this
   * field only captures what the directive line SAID, unvalidated.
   */
  readonly skin?: string | undefined;
  /**
   * unwind2-S8: every `skin <name>` line in document order, with its
   * 0-indexed document position (the frame of {@link linePositions}).
   * `CommandSkin` executes each one where it stands, and the first whose
   * `TitledDiagram#loadSkin` fails is that line's command error
   * (`CommandSkin.java:75-81`). Absent on a hand-built result.
   */
  readonly skinDirectives?: readonly SkinDirective[];
  readonly styles: readonly string[];
  readonly skinparam: ReadonlyMap<string, string>;
  /**
   * G2 N9: 0-indexed source-file line position (`StringLocated#getLocation
   * ()#getPosition()`) for each entry in {@link lines}, parallel array --
   * jar's `<path codeLine="...">` attribute (`Link#getCodeLine()`) needs
   * the ORIGINAL line number, which the flat `string[]` above discards.
   * `undefined` for a line the reader never located (defensive; every
   * `StringLocated` this port constructs carries a location today).
   * Minimal "command-dispatch level" tracking, per `plans/g2-class-svg/
   * ledger.md` N8's own diagnosis note: NOT a full re-architecture of the
   * line representation (still no per-line objects deeper in the
   * pipeline) -- just enough to recover the number at the point a
   * diagram's per-line parse loop reads `lines[i]`.
   */
  readonly linePositions: readonly (number | undefined)[];
  /**
   * G2 N39: 0-indexed source-file line position of each `<style>` block's
   * OPENING `<style>` tag, parallel to {@link styles} (`styles[i]` opened
   * at `stylePositions[i]`). Upstream's `<style>` block is a real COMMAND
   * (`CommandStyleMultilinesCSS#executeNow`) that MUTATES the diagram's
   * live `StyleBuilder` in place at the point it is dispatched
   * (`ISkinParam#muteStyle`) -- a classifier/entity created via
   * `CucaDiagram#createLeaf` CAPTURES a snapshot of that builder AT ITS
   * OWN CREATION TIME (`Entity#currentStyleBuilder`, `net/atmp/
   * CucaDiagram.java:808-819`), so two `<style>` blocks overriding the
   * SAME selector are POSITION-SCOPED, not last-writer-wins across the
   * whole document (jar-verified `fexuta-62-piko653`: a `.a{BackGroundColor
   * pink}` block then `class red <<a>>` then a SECOND `.a{BackGroundColor
   * palegreen}` block then `class green <<a>>` -- `red` renders pink,
   * `green` renders palegreen, even though the SAME selector `.a` is
   * redefined). This field is the minimal data needed to reconstruct that
   * ordering: a diagram parser compares a classifier's own dispatch-time
   * `linePositions[i]` against this array to count how many style blocks
   * had already executed (see `class/parser.ts#ensureClassifier`'s
   * `styleGeneration` stamp). `undefined` for a block the reader never
   * located (same defensive fallback as {@link linePositions}).
   */
  readonly stylePositions: readonly (number | undefined)[];
  /**
   * sie T15: parallel to {@link styles}, the document position of each line of a multi-line `<style>` block's sheet
   * (`styles[i].split('\n')[k]` stood at `styleLinePositions[i][k]`), as the `StringLocated`s
   * `CommandStyleMultilinesCSS` hands the parser carry their own location (CommandStyleMultilinesCSS.java:88-98).
   * `undefined` for a single-line `<style>` or an imported sheet (they report no line of their own, 96380842043) and
   * on a hand-built result.
   */
  readonly styleLinePositions?: readonly (readonly (number | undefined)[] | undefined)[];
  /**
   * cdd3-T27: upstream's `BlockUml#data` before `Jaws.mutateExpands1` -- the
   * TIM result list with the lines the collector consumed kept in place,
   * substituted, un-trimmed, and a stdlib sprite compiled to the one line the
   * jar's stdlib holds it as (`tim/stdlib-sprite-compile.ts`). Only
   * `UmlSource#seed()` reads it (`uml-source-lines.ts`). Absent on a hand-built
   * result.
   */
  readonly dataLines?: readonly string[];
  /**
   * cdd4-T7b: where each `skinparam` key's last assignment and each `<style>`
   * block ({@link styles}, parallel) fell on ONE declaration counter -- see
   * `StyleAndSkinparamCollector#skinparamOrder`. Absent on a hand-built
   * result, which `style-skinparam-segments.ts` reads as every skinparam
   * before every `<style>` block.
   */
  readonly declarationOrder?: DeclarationOrder;
  /**
   * sdd1 T1e: every `skinparam` assignment in document order -- a key
   * assigned twice appears twice, which {@link skinparam} (last value wins)
   * cannot say -- with the document line of the command that executes it,
   * in the frame of {@link stylePositions}. A `skinparam NAME {` block is
   * one command (`CommandSkinParamMultilines.java:90-102`), so each of its
   * entries sits at the block's opening line. `order` is the key's place on
   * the {@link declarationOrder} counter, which breaks ties between entries
   * of one line. Absent on a hand-built result.
   */
  readonly skinparamAssignments?: readonly SkinparamAssignment[];
  /**
   * sdd3-T8f: the `!option <key> [<value>]` directives the run defined
   * (`EaterOption.java:61-70` -> `ConfigurationStore#define`), keyed by
   * `OptionKey` name (`HANDWRITTEN`, ...), last definition winning. Upstream
   * hands the store to `SkinParam.create(..., preprocessing.getOption())`
   * and `UgDiagram#isHandwritten` reads it back
   * (`UgDiagram.java:117-121`); `build-theme.ts` reads it here. Absent on a
   * hand-built result.
   */
  readonly options?: ReadonlyMap<string, string>;
  /**
   * The warnings the run added to the same `PreprocessingArtifact`
   * (`EaterOption.java:66-73`: `Unknown '!option <key>': this line is
   * ignored`, `'!option <key>' needs a value: ...`), in order. Upstream's `TitledDiagram#getWarnings` joins them with
   * the pragma's (`AbstractDiagram.java:259-261`), so a diagram that rebuilds
   * its artifact from {@link options} adds these too. Absent on a hand-built
   * result.
   */
  readonly warnings?: readonly TWarning[];
}

/** See {@link PreprocessorResult.skinparamAssignments}. */
export interface SkinparamAssignment {
  readonly key: string;
  readonly value: string;
  /** `undefined` for a line the reader never located (as {@link PreprocessorResult.stylePositions}). */
  readonly position: number | undefined;
  readonly order: number;
  /**
   * `line` for `skinparam name value` (`CommandSkinParam`, which warns,
   * CommandSkinParam.java:88-99), `block` for an entry of `skinparam [name] {`
   * (`CommandSkinParamMultilines` -> `SkinLoader`, which never does,
   * CommandSkinParamMultilines.java:90-102). Absent on a hand-built entry.
   */
  readonly form?: SkinparamForm;
}

/** See {@link SkinparamAssignment.form}. */
export type SkinparamForm = 'line' | 'block';

/** See {@link PreprocessorResult.declarationOrder}. */
export interface DeclarationOrder {
  readonly skinparam: ReadonlyMap<string, number>;
  readonly styles: readonly number[];
}

export interface PreprocessOptions {
  /**
   * Where `!include` / `!includesub` / `!includedef` / `!import` read their
   * content. Omitted -> the empty store, and any include is an unresolved-path
   * error. See `tim/IncludeStore.ts`.
   */
  readonly includeStore?: IncludeStore | undefined;
  /**
   * The source file name, upstream's `Defines#overrideFilename`
   * (`Defines.java:89-94`): feeds `%filename()` and `filenameNoExtension`.
   */
  readonly filename?: string | undefined;
  /**
   * The injected clock behind `%now()` / `%date(...)` (gantt-engine-port D3a,
   * `Now.java:56`, `DateFunction.java:76-79,90-92`). Omitted -> the default
   * environment (instant 0, host zone for a zone-less `%date`).
   */
  readonly clock?: Clock | undefined;
  /**
   * The injected RNG behind `%random(...)` and `puml.random` (`RandomFunction.java:62,65-67`). Omitted -> the
   * default environment's `nextInt: () => 0`. Internal: a conformance seam only
   * (`InternalRenderOptions#random`), never part of the published options.
   */
  readonly random?: TimRandomSource | undefined;
  /**
   * The description every source line carries (`readLines`), printed by the
   * error page as `[From <description> (line N) ]`. Omitted -> `"string"`;
   * an embed's nested render passes `"block"` (`BlockUml.java:119-127`).
   */
  readonly sourceDescription?: string | undefined;
  /**
   * The lines of the diagram's YAML header (`ReadLineWithYamlHeader#getYamlHeader`), which Python reads as
   * `puml.metadata`: upstream's `TimLoader#setYamlHeader` (`BlockUml.java:154`, `TimLoader.java:70-72`).
   */
  readonly yamlHeader?: readonly StringLocated[] | undefined;
}

/**
 * Interpreter result lines -> `PreprocessorResult.lines`.
 *
 * `Jaws.BLOCK_E1_NEWLINE` (from `%n()` / `%newline()`, and from
 * `TContext#extractFromResultList`'s `%retrieve_procedure` capture) is left IN
 * the line: upstream splits only at `BLOCK_E1_BREAKLINE` (`mutateExpands1`
 * below, `Jaws.java:65-120`) and decodes `BLOCK_E1_NEWLINE` later, in the
 * display layer (`Display#getWithNewlines`, `Display.java:316-341` ->
 * `DisplayNewlines.ts#parseWithNewlines`). Splitting it here turned a captured
 * class body inside a `note` into loose top-level lines (roputo-88-fuxo199).
 * `%N()` / `%NEWLINE()` (any case but lowercase) are not TIM calls at all --
 * `TrieImpl#getLonguestMatchStartingIn` is an exact-char walk
 * (`TrieImpl.java:91-111`) -- so they stay literal text, as the jar draws them
 * (tests/fixtures/unwind-U3/newline-uppercase-literal.svg).
 *
 * Trailing whitespace is KEPT (T6i): upstream's preprocessor never trims a
 * line (`ReadLineReader.java:89-115` reads it verbatim, `TimLoader` hands the
 * result list on); each command decides. `SingleLineCommand2#myTrim2`
 * (`SingleLineCommand2.java:74-79`) trims only when `doTrim`, and the
 * `super(false, …)` commands (`CommandMindMapOrgmode.java:55`,
 * `CommandMindMapPlus`, `CommandWBSItemNew/Old`, `CommandBoardPlus`, …) see
 * the trailing space: `* **1** ` draws bold `1` plus a ` ` atom
 * (kijaru-67-buco967).
 *
 * Blank lines are KEPT (A2s): upstream emits
 * blank lines and the command layer decides per-construct — a blank in a
 * `note`/class body is CONTENT (`CommandFactoryNoteOnEntity.java:236-238`;
 * `BodierLikeClassOrObject.java:114-172`). Dropping them here silently
 * deleted note/body lines before any parser ran (vivifa-42-mire839).
 */
function flatten(resultList: readonly StringLocated[]): { lines: string[]; positions: (number | undefined)[] } {
  const lines: string[] = [];
  const positions: (number | undefined)[] = [];
  for (const located of resultList) {
    lines.push(located.getString());
    positions.push(located.getLocation()?.getPosition());
  }
  return { lines, positions };
}

/**
 * Process raw PlantUML source.
 *
 * @param source  - Raw multi-line string (the full document, not pre-split).
 * @param defines - Optional pre-seeded defines (for testing and include chaining).
 *                  Seeded as global TIM variables, which is what a `!define
 *                  NAME value` line produces (`EaterAffectationDefine`).
 * @param options - Optional interpreter seams; today just the include store
 *                  (`render()` prefetches one; `renderSync` takes one from the
 *                  caller).
 * @throws EaterException on a malformed TIM directive.
 * @throws IncludeNotFoundError / StdlibNotBundledError on an include the store
 *         cannot serve.
 */
export function preprocess(
  source: string,
  defines?: ReadonlyMap<string, string>,
  options?: PreprocessOptions,
): PreprocessorResult {
  const outcome = preprocessOrError(source, defines, options);
  if (!outcome.ok) throw outcome.failure.cause;

  return outcome.result;
}

/**
 * What the interpreter left behind when it failed -- everything the error
 * diagram needs, and nothing it does not.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java#load
 */
export interface PreprocessorFailure {
  /** The document's own lines -- upstream's `BlockUml#data`, the `UmlSource`. */
  readonly input: readonly StringLocated[];
  /**
   * The lines the interpreter actually executed (upstream's `TContext#debug`),
   * the last of which carries the message via `withErrorPreprocessor` -- which
   * is exactly where `PSystemErrorPreprocessor` reads it back from.
   */
  readonly trace: readonly StringLocated[];
  /**
   * Upstream's `BlockUml#data` on failure: the interpreter's result list with
   * the error line `TimLoader#load` appends to it, through
   * `Jaws.mutateExpands1` -- what `PSystemErrorPreprocessor` wraps as its
   * `UmlSource` and counts for the Welcome block.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java:79-80
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUml.java:156-161,195-196
   */
  readonly data: readonly StringLocated[];
  /** The original thrown error, so `preprocess()` can rethrow it unchanged. */
  readonly cause: unknown;
}

export type PreprocessOutcome =
  | { readonly ok: true; readonly result: PreprocessorResult }
  | { readonly ok: false; readonly failure: PreprocessorFailure };

/**
 * Preprocess, CAPTURING a failure instead of throwing it -- upstream's
 * `TimLoader#load`, which catches the `EaterException`, marks the last line of
 * the debug trace with its message, and raises a `preprocessorError` flag that
 * `BlockUml#getDiagram` turns into a `PSystemErrorPreprocessor`. PlantUML never
 * throws at a caller: a malformed document still renders (as an error diagram).
 *
 * `render()` / `renderSync()` call this; `preprocess()` above is the throwing
 * facade over it, kept for every other caller (and because a thrown, typed
 * `IncludeNotFoundError` is this port's documented include-seam contract).
 *
 * Upstream catches `EaterException` only. This port also captures the typed
 * include errors and any other throw, because the alternative is not "upstream
 * behavior" but a stack trace escaping a render call -- and the trace is just
 * as accurate for them (it is the same debug list, marked with the same
 * mechanism).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java#load
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUml.java#getDiagram
 */
export function preprocessOrError(
  source: string,
  defines?: ReadonlyMap<string, string>,
  options?: PreprocessOptions,
): PreprocessOutcome {
  if (source === '')
    return {
      ok: true,
      result: { lines: [], linePositions: [], theme: null, styles: [], stylePositions: [], skinparam: new Map() },
    };

  return preprocessLinesOrError(readLines(source), defines, options);
}

/**
 * `Defines#nameNoExtension`: up to the LAST `.`, unchanged when there is none.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Defines.java:149-155
 */
function nameNoExtension(name: string): string {
  const x = name.lastIndexOf('.');
  return x === -1 ? name : name.substring(0, x);
}

/**
 * `Defines#overrideFilename`: `filename` and `filenameNoExtension` are set only
 * when the name is non-null; every other environment name stays `undefined`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Defines.java:89-94
 */
function filenameEnvironment(filename: string | undefined, clock?: Clock, random?: TimRandomSource): TimEnvironment {
  const seeded = createDefaultTimEnvironment();
  const clocked: TimEnvironment = clock === undefined ? seeded : { ...seeded, clock, zone: clock.zone };
  const base: TimEnvironment = random === undefined ? clocked : { ...clocked, random };
  if (filename === undefined) return base;
  return {
    ...base,
    getEnvironmentValue: (name) => {
      if (name === 'filename') return filename;
      if (name === 'filenameNoExtension') return nameNoExtension(filename);
      return base.getEnvironmentValue(name);
    },
  };
}

/**
 * The same, over lines that are ALREADY read and located -- upstream's
 * `TimLoader#load(List<StringLocated>)`, which is how `BlockUml` runs the
 * interpreter: over ONE `@start...@end` block, never over the document.
 * `BlockUmlBuilder.ts` is that caller; `preprocessOrError` above is the
 * whole-document facade over it (`readLines` + this), kept for every test and
 * script that preprocesses a bare string.
 *
 * The locations are the ones the reader already assigned, so a failure inside a
 * block still reports its DOCUMENT line number.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java#load
 */
export function preprocessLinesOrError(
  input: readonly StringLocated[],
  defines?: ReadonlyMap<string, string>,
  options?: PreprocessOptions,
): PreprocessOutcome {
  const context = new TContext({
    includeStore: options?.includeStore,
    env: stdlibJsonEnvironment(
      filenameEnvironment(options?.filename, options?.clock, options?.random),
      options?.includeStore,
    ),
  });
  const memory = new TMemoryGlobal();
  // upstream's `TimLoader` constructor: `context.setArguments(defines.asStrings())` (TimLoader.java:61)
  context.setArguments(defines ?? new Map());
  context.setYamlHeader(options?.yamlHeader ?? []);

  if (defines !== undefined)
    for (const [name, value] of defines)
      memory.putVariable(name, TValue.fromString(value), TVariableScope.GLOBAL, new StringLocated(name, undefined));

  try {
    context.executeLines(memory, input, undefined, false);
  } catch (e) {
    const trace = markLastLine(context.getDebug(), messageOf(e));
    return { ok: false, failure: { input, trace, data: failureDataOf(context, e, trace), cause: e } };
  }

  return { ok: true, result: resultOf(context) };
}

/**
 * The interpreter's output, read off a context that ran to completion.
 *
 * The `<style>` / `skinparam` / `skin` lines are hoisted out of the FINISHED
 * result list -- the same fully-substituted stream upstream's
 * `CommandSkinParam` / `CommandStyleMultilinesCSS` / `CommandSkin` dispatch
 * over, after `TimLoader` (cdd4-T7b). Collecting any earlier (the former
 * `PlainLineFilter` at `TContext#addPlain`, pre-substitution) saw a
 * procedure-call line before it ran: `skinparam class { $primary_scheme() }`
 * (`puml-theme-aws-orange.puml:158-166`) never emitted its entries, and a
 * mid-line call's `pendingAdd` prefix (`:645`) leaked into the diagram body.
 */
function resultOf(context: TContext): PreprocessorResult {
  const data = mutateExpands1(context.getResultList());
  const positions = documentPositions(data);
  const { collector, kept } = collectStylesAndSkinparams(data, positions);
  const flattened = flatten(kept);
  return {
    lines: flattened.lines,
    linePositions: flattened.positions,
    dataLines: foldStdlibSprites(context.getResultList()),
    theme: context.getThemeName() ?? null,
    skin: collector.skin,
    skinDirectives: collector.skinDirectives,
    styles: collector.styles,
    stylePositions: collector.stylePositions,
    styleLinePositions: collector.styleLinePositions,
    skinparam: collector.skinparam,
    declarationOrder: { skinparam: collector.skinparamOrder, styles: collector.styleOrder },
    skinparamAssignments: collector.skinparamAssignments,
    options: new Map(context.getPreprocessingArtifact().getOptions()),
    warnings: [...context.getPreprocessingArtifact().getWarnings()],
  };
}

/** The root of a line's location chain: an included line's `!include` line. */
function rootLocation(line: StringLocated): LineLocation | undefined {
  let location = line.getLocation();
  while (location?.getParent() !== undefined) location = location.getParent();
  return location;
}

/**
 * Each result line's place in the DOCUMENT (the block's own lines, which the
 * first line -- `@start...` -- belongs to): its own position; an included
 * line's `!include` position (the root of its chain); and for lines that have
 * no document root, the last document position before them. Those are a
 * `!theme`'s (`ThemeUtils` reads a theme parentless, `ThemeUtils.java:180-241`),
 * and those of an included block or stdlib file (`DiagramDetector.java`). That
 * is the directive's place in execution order, which is what a `<style>`
 * block's `stylePositions` entry is compared against (G2 N39).
 */
function documentPositions(lines: readonly StringLocated[]): (number | undefined)[] {
  const document = lines[0] === undefined ? undefined : rootLocation(lines[0])?.getDescription();
  let last: number | undefined;
  return lines.map((line) => {
    const root = rootLocation(line);
    if (root !== undefined && root.getDescription() === document) last = root.getPosition();
    return last;
  });
}
