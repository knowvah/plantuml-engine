/**
 * Parser for PlantUML state diagrams.
 *
 * Uses a command-dispatch table (`state-commands.ts`): an array of
 * { pattern, passes, execute } objects tested against each trimmed line in
 * priority order. First match wins; `passes` then gates whether `execute`
 * runs (see `state-commands.ts`'s `Command.passes` doc).
 *
 * TWO-PASS architecture (mission A4/Phase L, ParserPass port): the ENTIRE
 * source is walked three times, against ONE PERSISTENT `StateDiagram`
 * (`ParseState.diagram`, cms T3) — upstream's single entity/group tree
 * visited three times, not rebuilt each visit. Pass ONE runs
 * only declaration-family commands (composite/frame open+close, concurrent
 * regions, plain/pseudostate declarations, standalone description lines,
 * freestanding notes) and builds the COMPLETE state/composite tree, each
 * state in its true nested scope, for the WHOLE document. Pass TWO REOPENS
 * the same scopes (rather than rebuilding them) and additionally runs
 * transitions, `note on link`, and attached notes.
 *
 * This is a PREREQUISITE for `state-parse-state.ts`'s global by-name reuse:
 * a transition on pass TWO referencing a name declared LATER in the source
 * text still finds it already correctly placed, because pass ONE already
 * walked the whole document before any transition ever ran. A single-pass
 * implementation of global reuse is unsafe for exactly this
 * forward-reference case (verified against the oracle: it regressed the
 * bajelo-54-dixe684 and tuvugi-94-gapi519 goldens when tried without this
 * restructure). Rebuilding a FRESH scope tree per pass (an earlier draft of
 * this restructure) is ALSO unsafe: it silently drops any state created
 * only during pass ONE and never touched again on pass TWO (e.g. an
 * implicit create from a standalone `CODE : text` line — `CommandAddField`
 * is ParserPass.ONE-only upstream) — hence the persistent, reopened-not-
 * rebuilt scope tree.
 *
 * Composite states (state Foo { ... } / frame Foo { ... }) and concurrent
 * regions (separated by `--`/`||` inside a composite block) are handled via
 * a scope stack (`state-parse-state.ts`). Multi-line note bodies are
 * accumulated here, before dispatch, the same way the class parser handles
 * them (`class/parser.ts`'s `handlePendingNoteLine`) — with one addition:
 * the two multi-line note openers dispatch on BOTH passes (`state-commands.ts`
 * rules 10/13) purely so the block is always opened/swallowed regardless of
 * pass; `noteFinalizePass` below gates whether the accumulated text
 * actually gets pushed into `ast.notes`.
 * @see ~/git/plantuml/.../statediagram/StateDiagram.java#getRequiredPass
 */

import type { UmlSource } from '../../core/block-extractor.js';
import type { ParseOptions } from '../../core/dispatcher.js';
import { internalSpriteStoreFrom } from '../../core/internal-sprite-store.js';
import { internalEmojiStoreFrom } from '../../core/internal-emoji-store.js';
import type { StateDiagramAST } from './ast.js';
import { COMMANDS, executeCommand } from './state-commands.js';
import { finalizePendingNote, isNoteCloser, type PendingNote } from './state-notes.js';
import { stepPendingJson } from './state-json-commands.js';
import { noteOpenerAfter, pendingNoteRefusal, stepNoteLine, type NoteOpener } from './state-note-multiline.js';
import { createAnnotations, matchAnnotationCommand, type DiagramAnnotations } from '../../core/annotations/index.js';
import { createSpriteRegistry, matchSpriteCommand, type SpriteRegistry } from '../../core/sprite-commands.js';
import { type ParseState, type Pass, noteScopeId } from './state-parse-state.js';
import { createStateDiagram } from './StateDiagram.js';
import {
  createStyleDispatch,
  executeDeclarationsBefore,
  markDarkScheme,
  type StyleDispatch,
} from '../../core/style/style-dispatch.js';
import { stateAstFromDiagram } from './state-ast-from-diagram.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { refuse, syntaxErrorMessageOf, type ParseRefusal } from '../../core/parse-refusal.js';
import { initTransitionLabels } from './state-node-style.js';

/**
 * Which pass may FINALIZE (push into `ast.notes`) a given pending note
 * kind. Freestanding notes mirror upstream's `CommandFactoryNote` (default
 * `ParserPass.ONE`, no override); attached notes mirror
 * `CommandFactoryNoteOnEntity` (`ParserPass.THREE` for state diagrams,
 * `StateDiagramFactory.java:97-100`); a link note `CommandFactoryNoteOnLink`
 * (`ParserPass.TWO`, `StateDiagramFactory.java:105`).
 */
function noteFinalizePass(kind: PendingNote['kind']): Pass {
  if (kind === 'freestanding') return 'one';
  return kind === 'link' ? 'two' : 'three';
}

/**
 * Consume a line while inside a multi-line note block, accumulating text
 * until the closer (`end note`, or `}` for a bracket-opened note). Returns
 * true when the line was consumed (i.e. a note was open). Finalization
 * (pushing into `ast.notes`) only happens when `pass` matches the note
 * kind's real eligible pass (`noteFinalizePass`) — on the OTHER pass, the
 * block is still fully swallowed (so its `}`/`end note` closer never
 * reaches `dispatchCommand`), just discarded instead of built.
 */
function handlePendingNoteLine(ps: ParseState, line: string, raw: string, pass: Pass): boolean {
  if (ps.pendingNote === null) return false;
  if (isNoteCloser(ps.pendingNote, line)) {
    if (pass === noteFinalizePass(ps.pendingNote.kind)) {
      const scopeId = noteScopeId(ps);
      const id = finalizePendingNote(ps, ps.pendingNote, scopeId);
      if (id !== undefined) ps.lastEntity = id;
    }
    ps.pendingNote = null;
  } else {
    // dss T3f: the body line as written. `CommandFactoryNote.java:157-158` and
    // `CommandFactoryNoteOnEntity.java:236-237` strip only the columns common to
    // the block (`BlocLines#removeEmptyColumns`), so `finalizePendingNote` does.
    ps.pendingNote.textLines.push(raw);
  }
  return true;
}

/**
 * Consume a line inside an open multi-line note (`handlePendingNoteLine`) or json body (`handlePendingJsonLine`):
 * true when consumed, false when neither is open, else the refusal at that line. A multi-line note's command executes
 * at its closer, so its `badColor()` (`CommandMultilines2.java:121-122`) is refused there.
 */
function handlePendingLine(
  ps: ParseState,
  raw: string,
  pass: Pass,
  at: { line: string; position: number; origLine: number },
): boolean | ParseRefusal {
  if (handlePendingNoteLine(ps, at.line, raw, pass)) return executionRefusal(ps, at.position, at.origLine) ?? true;
  return handlePendingJsonLine(ps, at.line, pass, { position: at.position, origLine: at.origLine });
}

/**
 * Consume a line while inside a `json Name { ... }` multi-line body (`stepPendingJson`): true when consumed, false
 * when no body is open, and on the closing line of a refused block its refusal, at that line's position
 * (`PSystemCommandFactory.java:218-225`, ocr D4).
 */
function handlePendingJsonLine(
  ps: ParseState,
  line: string,
  pass: Pass,
  at: { readonly position: number; readonly origLine: number },
): boolean | ParseRefusal {
  const step = stepPendingJson(ps, line, pass);
  if (typeof step === 'boolean') return step;
  return refuse('execution', at.position, at.origLine + 1, step.message, step.score);
}

/** Dispatch a line to the first matching command, then apply it only if
 *  eligible for the current pass (see `Command.passes`'s doc). A `pattern`
 *  match is only a REAL match if the command has no `confirm` or `confirm`
 *  also returns true (T9: `Command.confirm`'s doc -- pass-independent,
 *  mirrors upstream's own anchored `getCandidate` search running every
 *  pass, strictly before `isEligibleFor`); a confirmed-false match keeps
 *  searching later commands instead of being treated as consumed. Returns
 *  `false` when NO command really matched (callers fall back to the
 *  annotation matcher -- see `runPass`'s doc: the state-specific
 *  `CODE : text` description-line rule, COMMANDS' rule 15, must win over a
 *  same-shaped `header: text`/`title: text` line, matching upstream's real
 *  per-factory registration order -- CommandAddField before
 *  CommonCommands.addCommonCommands1, StateDiagramFactory.java:94,118);
 *  `true` on an ordinary consumed match; or a {@link ParseRefusal} (T9b)
 *  when `execute` set `ps.executionError` -- mirrors upstream's
 *  EXECUTION_ERROR refusal point (`command/PSystemCommandFactory.java:
 *  180-186`), consulted immediately after `execute` returns, same as the
 *  syntax-refusal check `fallbackOrRefuse` performs on no-match. `origLine`
 *  is the line's real (untrimmed-array) index, for the refusal's `line`/
 *  `consumed` fields -- same convention `fallbackOrRefuse`'s `offending`
 *  uses. */
function dispatchCommand(
  ps: ParseState,
  line: string,
  pass: Pass,
  origLine: number,
  position: number = origLine,
): boolean | ParseRefusal {
  for (const cmd of COMMANDS) {
    const match = cmd.pattern.exec(line);
    if (match === null) continue;
    if (cmd.confirm !== undefined && !cmd.confirm(match)) continue;
    if (cmd.passes.includes(pass)) {
      executeCommand(ps, cmd, match, pass);
      const refusal = executionRefusal(ps, position, origLine);
      if (refusal !== undefined) return refusal;
    }
    return true;
  }
  return false;
}

/** The refusal for an `execute` that set `ps.executionError` (cleared here), else `undefined`. */
function executionRefusal(ps: ParseState, position: number, origLine: number): ParseRefusal | undefined {
  if (ps.executionError === undefined) return undefined;
  const message = ps.executionError;
  ps.executionError = undefined;
  // stdd T5b: the document position for the page, the block index for `consumed`.
  return refuse('execution', position, origLine + 1, message, ps.executionErrorScore);
}

/**
 * Trimmed, blank-filtered view of `block` (matchAnnotationCommand requires
 * already-trimmed lines -- see commands.ts's single-line matchers, which
 * test `^title...$` etc. with no internal trim), paired with each surviving
 * line's original `block.lines` position (T8, mission dispatch-by-parse-
 * attempt): blank lines are filtered out here the same way upstream's own
 * `CommandNope` (`command/CommonCommands.java:62`, a real registered Command
 * matching `^%s*$` and doing nothing) silently no-ops them, so dropping them
 * before the loop changes nothing observable -- but a refusal still needs to
 * name the offending line's real position in the source, not its position
 * in this filtered view. Rebuilt per pass (cheap, block-sized) rather than
 * shared on ParseState, so this stays within parser.ts's write-set (T5,
 * plans/g0b-annotations).
 */
function nonBlankLines(block: UmlSource): { lines: string[]; origIndex: number[] } {
  const lines: string[] = [];
  const origIndex: number[] = [];
  block.lines.forEach((raw, idx) => {
    const t = raw.trim();
    if (t === '') return;
    lines.push(t);
    origIndex.push(idx);
  });
  return { lines, origIndex };
}

/**
 * stdd T4b: the annotation matchers' view of the block -- the matched line `i` trimmed (the single-line
 * matchers test `^title...$`), every OTHER surviving line RAW. `CommandMultilinesTitle.java:75-77` takes the
 * body as `subExtract(1, 1).removeEmptyColumns()`, which keeps the lines' relative indentation, and
 * `StripeTree#computeLevel` (`StripeTree.java:68-82`) reads a `|_` item's level from exactly that
 * (guligu-53: `  \t|_ prop1` is level 3). The class and sequence parsers already hand over raw lines
 * (`class/parser.ts#annotationLines`).
 */
function annotationView(
  lines: readonly string[],
  origIndex: readonly number[],
  raw: readonly string[],
  i: number,
): readonly string[] {
  return lines.map((trimmed, k) => (k === i ? trimmed : (raw[origIndex[k]!] ?? trimmed)));
}

/**
 * `dispatchCommand` declined line `i` (in `lines`, matched pairwise with
 * `origIndex`); try the shared annotation/sprite fallback matchers, and
 * refuse if neither claims it either (T8, mission dispatch-by-parse-attempt)
 * -- see `runPass`'s own doc for why a fall-through here ends the whole
 * parse, not just this line. Returns the caller's extra loop-index advance
 * on a match (`0` when the matcher consumed just this one line), or the
 * refusal to return. Split out of `runPass` to stay under the complexity
 * hook's 30-NLOC cap.
 */
/** stdd T5b: the fallback matchers' targets plus the line's DOCUMENT position (`UmlSource.linePositions`), the
 *  frame `errorSvg` highlights in (`PSystemError.java:239` prints the `StringLocated`'s own location). */
interface FallbackCtx {
  readonly annotationTarget: DiagramAnnotations;
  readonly spriteTarget: SpriteRegistry;
  readonly position: number;
}

function fallbackOrRefuse(
  lines: readonly string[],
  origIndex: readonly number[],
  i: number,
  { annotationTarget, spriteTarget, position }: FallbackCtx,
): number | ParseRefusal {
  const annotationMatch = matchAnnotationCommand(lines, i, annotationTarget);
  if (annotationMatch !== null) return annotationMatch.consumed - 1;
  // `sprite $name [WxH/N[z]] { ... }` definitions (mission SI5b/T4): same
  // FALLBACK position as the annotation matcher (tried immediately after
  // it), mirroring upstream's title-then-sprite registration order.
  const spriteMatch = matchSpriteCommand(lines, i, spriteTarget);
  if (spriteMatch !== null) return spriteMatch.consumed - 1;
  // No command, annotation, or sprite matcher recognised this line --
  // upstream's `getCandidate` returns `null` and `executeFewLines` builds a
  // SYNTAX_ERROR immediately, worded by `getSyntaxErrorMessage` ("Syntax
  // Error?", or the unclosed-`<style>` message; PSystemCommandFactory.java:206). `consumed` is `origIndex[i] +
  // 1`: upstream's `it.next()` (called AFTER building the error, BEFORE
  // `it.getTrace()` is read) advances the trace past the offending line
  // itself, so `trace.size()` includes it, not just the lines before it.
  // @see ~/git/plantuml/.../command/PSystemCommandFactory.java:169-175
  // stdd T5b: `line` is the document position (the block starts after `@startuml`), `consumed` block-relative.
  const offending = origIndex[i]!;
  return refuse('syntax', position, offending + 1, syntaxErrorMessageOf(lines[i]!));
}

/** `runPass`'s walk-position reset: `pendingNote`/`pendingJson` never leak from one pass's walk into the next's, and
 *  `CucaDiagram#startingPass` (`CucaDiagram.java:160-166`) clears `lastEntity` and the scope cursor. */
function resetWalk(ps: ParseState, pass: Pass): void {
  ps.pendingNote = null;
  ps.pendingJson = null;
  ps.lastEntity = null;
  ps.diagram.startingPass(PARSER_PASS[pass]);
}

/** Line `origLine`'s document position (`UmlSource.linePositions`); a hand-built source reads its index. */
function linePositionOf(block: UmlSource, origLine: number): number {
  return block.linePositions?.[origLine] ?? origLine;
}

/** This port's pass names to upstream's `ParserPass`. */
const PARSER_PASS: Readonly<Record<Pass, ParserPass>> = {
  one: ParserPass.ONE,
  two: ParserPass.TWO,
  three: ParserPass.THREE,
};

/** Pass ONE commits annotations and sprites onto `ps.ast`; a later pass matches the same lines into throwaway
 *  targets (see the comment in {@link runPass}). */
function passTargets(
  ps: ParseState,
  pass: Pass,
): { annotationTarget: DiagramAnnotations; spriteTarget: SpriteRegistry } {
  if (pass !== 'one') return { annotationTarget: createAnnotations(), spriteTarget: createSpriteRegistry() };
  return { annotationTarget: ps.ast.annotations!, spriteTarget: ps.ast.sprites! };
}

/**
 * Run one full top-to-bottom walk of `block` against the SHARED `ps` for
 * the given pass. `pendingNote` resets to `null` first — it is a
 * walk-position construct (are we currently inside an unclosed block, in
 * THIS scan), not a diagram-level value, so it must not leak from one
 * pass's walk into the next's (see `ParseState.pendingNote`'s doc).
 * The diagram persists across passes; `CucaDiagram#startingPass` resets its
 * group stack, `lastEntity` and `cpt2` at the start of each (`CucaDiagram.java:160-166`).
 *
 * Returns a {@link ParseRefusal} the moment a line matches nothing (mission
 * dispatch-by-parse-attempt, T8) — mirrors upstream `PSystemCommandFactory
 * #executeFewLines`'s `getCandidate(it) == null` branch immediately
 * short-circuiting `createSystem`'s per-pass `while` loop (`if (sys
 * instanceof PSystemError) return sys;`, `PSystemCommandFactory.java:
 * 136-139`) — so a fall-through here stops the REST of this pass too, not
 * just the offending line. Line-pattern matching never depends on `pass`
 * (only whether a MATCHED command's `passes` gates its execution does, via
 * `dispatchCommand`/`Command.isEligibleFor`), so a line unmatched on pass
 * 'one' is guaranteed unmatched on pass 'two' as well — `parseState` never
 * needs to run pass 'two' once pass 'one' refuses, matching upstream never
 * reaching its own later passes past the same `return`.
 * @see ~/git/plantuml/.../command/PSystemCommandFactory.java:127-140
 */
function runPass(ps: ParseState, block: UmlSource, pass: Pass, dispatch?: StyleDispatch): ParseRefusal | null {
  resetWalk(ps, pass);

  const { lines, origIndex } = nonBlankLines(block);

  // Title/caption/legend/header/footer/mainframe are upstream `CommonCommand`s
  // registered by `StateDiagramFactory.initCommandsList` via
  // `CommonCommands.addCommonCommands1` -- called LAST (line 118 of ~120
  // registrations), AFTER `CommandAddField` (the `CODE : text`
  // description-line command, line 94) and every other state-specific
  // command. So a line like `HEADER: 0x00h ...` (a state literally named
  // "HEADER" with description lines) is claimed by the description-line
  // rule FIRST in real upstream output -- verified against the
  // desebo-47-maro096 oracle DOT (16 nodes incl. a degree-0 "HEADER" state;
  // consulting the matcher before `dispatchCommand` drops that node -- the
  // exact regression this ordering avoids). The matcher therefore
  // runs only as a FALLBACK, after `dispatchCommand` finds no match -- never
  // stealing a line the state grammar itself would have claimed. Consulted
  // on BOTH passes for swallow-symmetry with handlePendingNoteLine/
  // handlePendingJsonLine above (nothing else claims these lines on either
  // pass, so this never conflicts with real state-building); pass TWO's
  // match target is a throwaway object -- pass ONE already committed the
  // real annotations onto `ps.ast`.
  const { annotationTarget, spriteTarget } = passTargets(ps, pass);
  // Same pass-throwaway-target discipline as `annotationTarget` above:
  // pass ONE commits real sprites onto `ps.ast`, pass TWO's matches are
  // discarded (nothing else claims sprite lines on either pass, so this
  // never conflicts with real state-building).

  // sne T2b: the line whose command opened the note still being read (`state-note-multiline.ts`).
  let opener: NoteOpener | undefined;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const styleRefusal = dispatch && executeDeclarationsBefore(dispatch, linePositionOf(block, origIndex[i]!));
    if (styleRefusal) return styleRefusal;
    const embedLast = stepNoteLine(ps, block, { lines, origIndex }, i);
    if (embedLast !== undefined) {
      i = embedLast;
      continue;
    }
    const position = linePositionOf(block, origIndex[i]!);
    const at = { line, position, origLine: origIndex[i]! };
    const pending = handlePendingLine(ps, block.lines[at.origLine]!, pass, at);
    if (pending === true) continue;
    if (pending !== false) return pending;
    const dispatched = dispatchCommand(ps, line, pass, origIndex[i]!, position);
    opener = noteOpenerAfter(ps, opener, position, origIndex[i]!);
    if (dispatched === true) continue;
    if (dispatched !== false) return dispatched;
    const result = fallbackOrRefuse(annotationView(lines, origIndex, block.lines, i), origIndex, i, {
      annotationTarget,
      spriteTarget,
      position,
    });
    if (typeof result !== 'number') return result;
    i += result;
  }

  return pendingNoteRefusal(ps, opener);
}

// ---------------------------------------------------------------------------
// Main parser entry point
// ---------------------------------------------------------------------------

/** Fresh `ast`/`ps` pair for a brand-new parse -- split out of `parseState`
 *  to stay under the complexity hook's 30-NLOC cap (T8 added two early-return
 *  refusal checks to what was previously a straight-line function). D6
 *  (cdd6-T1c): `internalSprites`/`internalEmoji` resolved ONCE here, the SAME
 *  point `class/parser.ts#parseClass`/`description/index.ts`'s own plugin
 *  resolve their pair -- see `ParseOptions.assetStore`'s doc
 *  (`core/dispatcher.ts`). */
/** The block's skinparam assignments: the top-level copy, else the preprocessed style source's. */
function skinparamAssignmentsOf(block: UmlSource): UmlSource['skinparamAssignments'] {
  return block.skinparamAssignments ?? block.styleSource?.skinparamAssignments;
}

function initParseState(
  block: UmlSource,
  dispatch: StyleDispatch,
  options?: ParseOptions,
): { ast: StateDiagramAST; ps: ParseState } {
  const internalSprites = options?.assetStore === undefined ? undefined : internalSpriteStoreFrom(options.assetStore);
  const internalEmoji = options?.assetStore === undefined ? undefined : internalEmojiStoreFrom(options.assetStore);
  const ast: StateDiagramAST = {
    states: [],
    transitions: [],
    notes: [],
    annotations: createAnnotations(),
    sprites: createSpriteRegistry(internalSprites, internalEmoji),
  };
  const ps: ParseState = {
    diagram: createStateDiagram(block, new PreprocessingArtifact(), undefined, dispatch, ast.sprites),
    stateOf: new Map(),
    noteOf: new Map(),
    transitionOf: new Map(),
    ast,
    pendingNote: null,
    pendingJson: null,
    lastEntity: null,
    executionError: undefined,
    // snl D1: `SkinParam#getValue` over the block's skinparams, and the injected clock for the leaf ids.
    transitionLabels: initTransitionLabels(skinparamAssignmentsOf(block), options?.clock),
  };
  return { ast, ps };
}

/**
 * Parse a PlantUML state diagram block into a StateDiagramAST — or a
 * {@link ParseRefusal} (T8, mission dispatch-by-parse-attempt, D0/D1) when
 * some line matches no registered command, or the finished diagram fails
 * `StateDiagram#checkFinalError`. A successful (non-refused) parse is byte-identical
 * to what this function produced before T8 — refusal is strictly additive,
 * never changing what a fully-recognised source parses to. D6 (cdd6-T1c):
 * `options.assetStore` reaches `initParseState` the same way `parseClass`/
 * `parseDescription` thread it, mirroring `class/parser.ts:317-318`.
 */
export function parseState(block: UmlSource, options?: ParseOptions): StateDiagramAST | ParseRefusal {
  // ssq D2: upstream's `skinparam`/`<style>` commands mute the builder where they stand (`CommonCommands.java:78-81`).
  // Pass ONE executes them; muting again on later passes gives the same builder, so they run once.
  const dispatch = markDarkScheme(createStyleDispatch(block));
  const { ast, ps } = initParseState(block, dispatch, options);

  // PASS ONE: declaration-family commands only — builds the complete tree.
  // A refusal here means pass TWO never runs at all — matches upstream's
  // own `createSystem`, which never reaches a later `ParserPass` once an
  // earlier one's line loop returns a `PSystemError` (see `runPass`'s doc).
  const refusalOne = runPass(ps, block, 'one', dispatch) ?? executeDeclarationsBefore(dispatch, Infinity);
  if (refusalOne !== null) return refusalOne;

  // PASS TWO: structural commands REOPEN the same scopes (identical
  // nesting, enriched in place) plus transitions/note-on-link now fire.
  // PASS THREE: the same replay, for attached notes alone. Line-pattern
  // matching is pass-independent (`runPass`'s doc), so these can only refuse
  // if pass ONE's own walk somehow missed a line a later walk reaches -- it
  // does not, but the check is kept for the same reason upstream's own
  // per-pass loop re-checks on every pass rather than assuming the first
  // pass's clean run predicts the rest; a "Nothing to note to" refuses on
  // THREE (`state-commands-notes.ts`).
  const refusalTwo = runPass(ps, block, 'two');
  if (refusalTwo !== null) return refusalTwo;
  const refusalThree = runPass(ps, block, 'three');
  if (refusalThree !== null) return refusalThree;

  // cms D3: the AST layout reads, projected once from the finished diagram (phantom groups first, as upstream's
  // export does, `CucaDiagram#getTextBlock`, `CucaDiagram.java:464`).
  stateAstFromDiagram(ps.diagram, ast, ps);
  ast.diagram = ps.diagram;

  // Upstream's fourth refusal point, `finalizeDiagram`'s `checkFinalError`
  // call (`PSystemCommandFactory.java:150-153`) -- a whole-diagram validity
  // check over the now-finished tree (T8; see state-check-final.ts for the
  // full mechanism and its documented conservative limitation). `consumed`
  // is `1`: upstream's `it` is reset to a fresh iterator at every pass
  // boundary (`createSystem`'s `it = source.iterator2(); it.next();` reset
  // dance, `PSystemCommandFactory.java:131-133`), so by the time
  // `finalizeDiagram` reads `it.getTrace()` its size is always exactly 1,
  // regardless of source length or pass count -- not an invented value.
  const finalError = ps.diagram.checkFinalError();
  if (finalError !== undefined) return refuse('final', 0, 1, finalError);

  return ast;
}
