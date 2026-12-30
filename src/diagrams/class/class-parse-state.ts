/**
 * Mutable class-parser state (local to each `parseClass` call). Split out
 * of `parser.ts` (line cap); re-exported from it so every
 * `import { ..., type ParseState } from './parser.js'` site is unchanged.
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { LineLocation } from '../../core/tim/LineLocation.js';
import { LineLocationImpl } from '../../core/tim/LineLocationImpl.js';
import { refuse, syntaxErrorMessageOf, type ParseRefusal, type RefusedLine } from '../../core/parse-refusal.js';
import type { LineTrace } from './class-line-merge.js';
import type { InternalSpriteStore } from '../../core/internal-sprite-store.js';
import type { InternalEmojiStore } from '../../core/internal-emoji-store.js';
import type { ClassDiagramAST, Classifier } from './ast.js';
import type { PendingNote } from './class-notes.js';
import type { StyleDispatch } from '../../core/style/style-dispatch.js';
import type { ClassPageFactory } from './class-page-finish.js';
import type { ClassDiagram } from './ClassDiagram.js';

export interface ParseState {
  ast: ClassDiagramAST;
  /**
   * cmc D7: the current page's diagram, which owns the model -- the quark namespace, the entities, the group and
   * together stack, `cpt1`, `lastEntity`, the separator and the pragma. One per page (`newpage` builds a fresh one),
   * never module-scoped (a `{{ }}` embed re-enters the parser).
   */
  diagram: ClassDiagram;
  /** Builds the next page's diagram (`newpage`, `CommandNewpage.java:77-88`): the block's source, a fresh model. */
  newPage: ClassPageFactory;
  /** The page's declarations not yet executed (`core/style/parse-style.ts`, csq T2). */
  styleDispatch: StyleDispatch;
  /**
   * When non-null we are inside an open brace body for this classifier id.
   * Lines are parsed as member definitions until `}` closes it.
   */
  pendingBodyId: string | null;
  /**
   * Raw body lines accumulated for a pending `json Name { ... }` classifier
   * (kind `'json'` only — a map/object/class body is parsed line-by-line
   * instead, see handlePendingBodyLine). Parsed as ONE JSON blob by
   * `finalizeJsonBody` (class-json-commands.ts) when the closing `}` line is
   * reached — a single body line (e.g. `"name": "component c1",`) is not
   * independently valid JSON, unlike a map/object body line. Reset on every
   * body close and on `newpage`.
   */
  pendingJsonLines: string[];
  /**
   * `allowmixing` / `allow_mixing` seen in this block. Upstream's
   * `CommandAllowMixing` flips exactly this flag on `ClassDiagram`, and
   * `CommandCreateElementFull2` refuses a descriptive LEAF declaration
   * without it (`Mode.NORMAL_KEYWORD`, `ClassDiagramFactory` line 133) --
   * the `mix_` prefixed registration on line 134 is ungated.
   *
   * @see ~/git/plantuml/.../classdiagram/ClassDiagram.java#setAllowMixing
   */
  allowMixing: boolean;
  /**
   * A descriptive LEAF was declared without `allowmixing` and without the
   * `mix_` prefix. Recorded rather than erroring on the spot, because
   * upstream only reaches that gate when `ClassDiagramFactory` owned the
   * block — and this port's dispatcher is more eager than that factory.
   * `finalizeParse` promotes this to an error ONLY when the block also holds
   * a native class construct, which is the signal upstream's factory
   * selection actually turns on.
   */
  /**
   * Set by a command whose upstream counterpart returns
   * `CommandExecutionResult.error(...)`. `parseClass`'s loop returns it at
   * once, mirroring `executeFewLines` building the `ErrorUml` and
   * `createSystem` returning on `sys instanceof PSystemError`
   * (`PSystemCommandFactory.java:180-186`, `:136-139`) -- the parse ABORTS,
   * it does not record and continue.
   */
  executionRefusal?: ParseRefusal | undefined;
  /**
   * cdd5-T5e (redeclare-refusal-line, write-set push-forward -- this file
   * is outside T5e's write-set, a narrow additive field): set by
   * `class-declaration-parser.ts#refuseFailedMute` when a redeclared
   * classifier's body-opening command fails `Entity#muteToType`. Upstream
   * attributes the error to the multi-line block's LAST line
   * (`PSystemError#getLineLocation`, `error/PSystemError.java:102-104`),
   * which this port cannot know until it reaches the closing `}` --
   * `parser.ts#handlePendingBodyLine` silently consumes the intervening
   * body lines (no member is ever applied, matching upstream's own
   * before-execution abort) and turns this into `executionRefusal` at that
   * closing line. `undefined` in the overwhelming majority of parses.
   * `score` is the result's `getScore()` (`PSystemCommandFactory.java:183`), 0 when absent: `badColor()`'s 10 for a
   * colour refused in an `object`/`json` header (ocr D3). `jsonLines` is set for a refused `json` block: its body
   * is gathered so the block ends where the JSON completes (`CommandCreateJson.java:155-162`, ocr T3b).
   */
  pendingBodyRefusal?:
    | {
        readonly message: string;
        readonly score?: number;
        readonly jsonLines?: string[] | undefined;
        /** What the block's command threw, thrown again at the closing line. */
        readonly thrown?: Error;
      }
    | undefined;
  /**
   * dss T3b: how deep inside a `{{ ... }}` embedded diagram the open brace body is. While above 0 no line is the
   * body's closing `}`: `PSystemCommandFactory.addOneSingleLineManageEmbedded2` (`:288-307`) swallows the whole
   * region, opener to matching `}}`, before `CommandCreateClassMultilines` tests the `}` end (a `<style> note { }`
   * inside the embed would otherwise close the class). `undefined` is 0.
   */
  pendingBodyEmbedDepth?: number | undefined;
  /**
   * When non-null we are inside a multi-line note block (attached or
   * freestanding). Lines accumulate as note text until `end note`.
   */
  pendingNote: PendingNote | null;
  /**
   * `$tag` names captured by a multi-line freestanding note opener
   * (`note as N1 $z` … `end note`), attached to the note when the block
   * finalizes. Carried here rather than on `PendingNote` so the tag feature
   * stays within the command/parse seam. Reset together with `pendingNote`.
   * @see ~/git/plantuml/.../command/note/CommandFactoryNote.java:85 (TAGS)
   */
  pendingNoteTags: string[];
  /**
   * Namespace id → usymbol for *descriptive* containers (`rectangle`/`component`/
   * `stack`/… opened with a `{` body — not a plain `package`). Used on `}` close
   * to convert an EMPTY descriptive container into a rect leaf (upstream renders
   * an empty descriptive-element box as a rect, whereas an empty package vanishes).
   */
  descriptiveContainers: Map<string, string>;
  /** `$tag` runs captured on a container opener, applied to the leaf an EMPTY
   *  container collapses to — upstream's `addTags(p, ...)`
   *  (`CommandPackageWithUSymbol.java:214`). Keyed by the container's
   *  effective id; consumed and cleared by `closeContainer`. */
  pendingContainerTags: Map<string, string[]>;
  /**
   * Completed pages' projections, in source order, accumulated by `newpage`
   * (upstream `NewpagedDiagram`'s diagram list, cmc D7). Does NOT include the
   * in-progress page -- that is projected once parsing finishes.
   */
  pages: ClassDiagramAST[];
  /**
   * G2 N9: 0-indexed source line of the CURRENT line being dispatched
   * (`UmlSource.linePositions[i]`, minimal "command-dispatch level"
   * tracking -- see `preprocessor.ts#PreprocessorResult.linePositions`'s
   * doc comment). `undefined` when the block carries no position data
   * (a hand-built literal `UmlSource` fixture) or the line was merged by
   * `mergeStandaloneBraces` from a position-less source. Read by
   * {@link commandLocation}, whose answer the core entities and links keep
   * as their `getLocation()`, by the style commands that run before a line,
   * and by a refusal's line number.
   */
  currentLine?: number | undefined;
  /** The first line of the multi-line command whose body is being read (`BlocLines.java:406-410`), else undefined. */
  blockStart?: number | undefined;
  /** Where the current line stands in the block's source, for a refusal at it ({@link currentRefusedAt}). */
  currentTrace?: LineTrace | undefined;
  /**
   * G2 N42: the CURRENT line being dispatched, trailing-whitespace-only
   * trimmed (`MergedLines.rawLines`'s own doc comment) -- read by
   * `handlePendingBodyLine`'s `rawBodyLines` capture so a `|_` tree-list
   * line's leading indentation survives `mergeStandaloneBraces`'s own full
   * `.trim()` of `state.currentLine`'s sibling, the dispatched `line`
   * value. `undefined` only for a hand-built literal `UmlSource` fixture
   * that bypasses `parseClass`'s main loop.
   */
  currentRawLine?: string | undefined;
  /**
   * T7 Mechanism A (unknown-bucket-routing-repair): non-undefined while
   * inside an open `CommandCreateElementMultilines` TYPE0/TYPE1 block (see
   * `class-multiline-element.ts`). Lines accumulate as the classifier's
   * display text until the closing quote/`]` line is reached.
   */
  pendingMultilineElement?: PendingMultilineElement | undefined;
  /**
   * C-3 (cdd3-T23): `ParseOptions.assetStore`'s two per-diagram-parse
   * constant halves, resolved ONCE at `parseClass` entry (`index.ts#parse`'s
   * own doc comment -- `sprite $N jar:<path>` resolves during the COMMAND,
   * `CommandSpriteFile.java:108-112`). Carried on `state`, not passed as a
   * loop param, because `startNewPage` must rebuild `ast.sprites` with the
   * SAME store for every page of a `newpage` document -- these are an
   * ENVIRONMENT the whole parse runs in, not per-page AST data.
   */
  internalSprites?: InternalSpriteStore | undefined;
  internalEmoji?: InternalEmojiStore | undefined;
}

/** One open TYPE0 (`terminator: 'quote'`) or TYPE1 (`terminator: 'bracket'`)
 *  multi-line descriptive-leaf block — see `class-multiline-element.ts`. */
export interface PendingMultilineElement {
  classifierId: string;
  /** The entity this block creates, whose display is the body the close gathers (`CommandCreateElementMultilines.java:200-214`). */
  readonly created?: Entity;
  terminator: 'quote' | 'bracket';
  lines: string[];
  /** What the opener threw. The command runs once its closing line is read, so the error is that line's. */
  readonly thrown?: Error;
  /** The opener's colour is unknown: the refusal lands on the closing line. */
  badColor: boolean;
  /** TYPE1 only: the first body line's own leading-whitespace count, used to
   *  dedent every subsequent body line relative to it (`BlocLines#trimSmart(1)`). */
  baseIndent?: number | undefined;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * The record whose brace body is open (`pendingBodyId`), or undefined: a refused duplicate's `''` sentinel, or a
 * reference to a group or note, which holds no classifier record (D6).
 */
export function pendingBodyRecord(state: ParseState): Classifier | undefined {
  return state.pendingBodyId === null ? undefined : recordById(state, state.pendingBodyId);
}

/** The classifier record whose id is `id` (one per quark holding a leaf), or undefined. */
export function recordById(state: ParseState, id: string): Classifier | undefined {
  return state.diagram.classifierWithId(id);
}

/**
 * Where a refusal at the dispatched line stands. A block with no position data leaves `currentLine` undefined (see its
 * doc), and refuses at line 0.
 */
export function currentRefusedAt(state: ParseState, kind: 'syntax' | 'execution'): RefusedLine {
  const trace = state.currentTrace;
  return { line: state.currentLine ?? 0, traceIndex: kind === 'syntax' ? trace?.first : trace?.last };
}

/** The location description of a source string. @see LineLocation.getDescription */
const LOCATION_DESCRIPTION = 'string';

/**
 * Moves the parse to the source position `line`. A line inside an open body keeps the position of the line that opened
 * it, as the block's command runs once, on all its lines.
 */
export function advanceTo(state: ParseState, line: number | undefined): void {
  const open =
    state.pendingNote !== null || state.pendingBodyId !== null || state.pendingMultilineElement !== undefined;
  state.blockStart = open ? (state.blockStart ?? state.currentLine) : undefined;
  state.currentLine = line;
}

/**
 * The running command's `LineLocation`, which it hands to what it creates (`CommandLinkClass.java:363`): its line, or
 * its first line when it spans several (`lines.getLocation()`, `CommandFactoryNoteOnEntity.java:262`).
 */
export function commandLocation(state: ParseState): LineLocation | undefined {
  const line = state.blockStart ?? state.currentLine;
  return line === undefined ? undefined : new LineLocationImpl(LOCATION_DESCRIPTION, undefined, line);
}

/**
 * The command's `CommandExecutionResult.error(message)` at the dispatched line: score 0 unless the result carries one
 * (`CommandExecutionResult.java:89-91`). `rootCause` is what a command threw.
 */
export function refuseExecution(state: ParseState, message: string, score = 0, rootCause?: Error): void {
  const at = currentRefusedAt(state, 'execution');
  const refusal = refuse('execution', at, at.line, message, score);
  state.executionRefusal = rootCause === undefined ? refusal : { ...refusal, rootCause };
}

/**
 * A line the matched command's Java regex rejects: no command takes it, so `PSystemCommandFactory.java:169-175`
 * builds "Syntax Error?" at it, as `parser.ts#buildSyntaxRefusal` does for a line no pattern matched.
 */
export function refuseSyntax(state: ParseState): void {
  const at = currentRefusedAt(state, 'syntax');
  state.executionRefusal = refuse('syntax', at, at.line, syntaxErrorMessageOf(state.currentRawLine?.trim() ?? ''));
}
