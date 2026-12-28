/**
 * Mutable parse state + entity/note mutation helpers for the descriptive
 * diagram parser (component / use-case / deployment). Split out of
 * parser.ts (mission G0b/T6) purely to keep parser.ts under the project's
 * 500-line file cap — no behavior change; every export here is verbatim
 * code moved from parser.ts, still consumed by both `parser.ts` (the main
 * dispatch loop) and `command-table.ts` (the COMMANDS array).
 */

import type { Entity } from '../../core/abel/Entity.js';
import { createAnnotations } from '../../core/annotations/index.js';
import { INTERFACE } from '../../core/decoration/symbol/USymbols.js';
import { createSpriteRegistry } from '../../core/sprite-commands.js';
import type { SpriteRegistry } from '../../core/sprite-registry.js';
import type { InternalSpriteStore } from '../../core/internal-sprite-store.js';
import type { InternalEmojiStore } from '../../core/internal-emoji-store.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { descriptionAstFromDiagram } from './description-ast-from-diagram.js';
import { createLeafEntity, enterGroupEntity, type LeafOptions } from './parse-state-entities.js';
import type { NoteDecor, NotePosition, NoteTerminator } from './note-grammar.js';

// ---------------------------------------------------------------------------
// Mutable parse state (local to each parseDescription call)
// ---------------------------------------------------------------------------

export interface ParseState {
  ast: DescriptionDiagramAST;
  /** `<style>` blocks executed before the current line: what `Entity#currentStyleBuilder` captures. */
  styleGeneration: number;
  /** Inside a `sprite $name [WxH/16z] { ... }` block — every body line is
   *  consumed verbatim (base64 pixel data would otherwise misparse as link
   *  lines: bivira-53's `...b1t-R3xpD...` matched the arrow grammar). */
  inSpriteBlock: boolean;
  /** In-progress `CommandCreateElementMultilines` block — TYPE1 (`[ … ]`) or
   *  TYPE0 (`as "…`). `undefined` when no block is open. Replaces the former
   *  `inElementBlock`/`elementBlockNode`/`elementBlockBody` trio (S1L tail
   *  F1-b), which could not express WHICH terminator the open block is
   *  waiting for. Read and written only by `parser.ts`. */
  pendingElement: PendingElementState | undefined;
  /**
   * cmde D4/D7: the page's `DescriptionDiagram`, built by the factory; it owns the quark namespace, the group stack,
   * `cpt1`, `lastEntity`, the separator and the pragma. One per page, never module-scoped (a `{{ }}` embed re-enters
   * the parser).
   */
  diagram: DescriptionDiagram;
  /** The factory `newpage` calls for the next page's diagram (D7). */
  newDiagram: (sprites: SpriteRegistry | undefined) => DescriptionDiagram;
  /** In-progress `CommandMultilines2` note block (floating, on-entity, or a
   *  dropped note-on-link). Every subsequent raw line is consumed as note
   *  body text until its terminator — never re-dispatched through COMMANDS,
   *  mirroring upstream (CommandMultilines2 owns the lines outright). */
  pendingNote: PendingNoteState | undefined;
  /** Completed pages, in source order, accumulated by `newpage`
   *  (upstream `NewpagedDiagram`). Does NOT include the in-progress
   *  `state.ast` — that is appended once parsing finishes.
   *  @see class/parser.ts's `ParseState.pages` (identical mechanism, T7). */
  pages: DescriptionDiagramAST[];
  /**
   * T7 (dispatch-by-parse-attempt): a command whose regex MATCHED but whose
   * upstream execution semantics reject the line sets this before returning,
   * mirroring `CommandExecutionResult.error(...)` (`PSystemCommandFactory
   * .java:180-186`). `dispatchCommand` (parser.ts) checks it immediately
   * after every `execute()` call and turns it into a `kind: 'execution'`
   * `ParseRefusal` -- never read or written anywhere else, so it carries no
   * reset/lifecycle concern (parsing aborts the instant it is observed).
   * `undefined` (the default) means the command that just ran succeeded.
   */
  executionError: string | undefined;
  /** The failed result's `getScore()` beside {@link executionError} (`PSystemCommandFactory.java:183`); 0 if unset. */
  executionErrorScore?: number;
  /**
   * How many lines the failed command read, when it is a block: its refusal lands on the block's last line
   * (`PSystemCommandFactory.java:218-225`, ocr D4). 1 if unset. Only the `json` block sets it (#286 for `map`).
   */
  executionErrorSpan?: number;
  /** The line of the caller's document that made the line being executed, from 0 (`UmlSource.topLinePositions`). */
  line: number;
  /** `UmlSource.linePositions`: the document position of each line the parser walks (`refusedAt`). */
  linePositions?: readonly (number | undefined)[] | undefined;
  /** `UmlSource.traceIndexes`, parallel to {@link linePositions}. */
  traceIndexes?: readonly number[] | undefined;
}

/**
 * Which line closes an open `CommandCreateElementMultilines` block —
 * `'bracket'` is TYPE1's `END1 = ^([^\[\]]*)\]$`, `'quote'` is TYPE0's
 * `END0 = ^(.*)[%g]$` (CommandCreateElementMultilines.java:80-81), both
 * applied to the `Trim.BOTH`-trimmed last line.
 */
export type ElementBlockTerminator = 'bracket' | 'quote' | 'archimate';

/**
 * In-progress multi-line element block; see `ParseState.pendingElement`.
 * Mirrors `PendingNoteState` below — one record carrying its own terminator
 * discriminant, so the parser loop never has to re-derive which phase opened
 * it. Deliberately NOT a two-variant union keyed by a separate `kind`: here
 * `kind` and `terminator` would be 1:1, and a redundant tag is a state the
 * two writers can disagree about.
 */
export interface PendingElementState {
  /** Which end pattern closes this block (TYPE1 `]` vs TYPE0 quote). */
  terminator: ElementBlockTerminator;
  /** The node whose body is being accumulated — the body IS the element's
   *  display/label, assigned when the block closes (S1L-b). */
  node: DescriptiveNode;
  /** Display rows accumulated so far, in upstream's assembly order: the
   *  opener's `DESC` tail (when non-empty), then each body line, then the
   *  closing line's pre-terminator prefix (when non-empty)
   *  — `CommandCreateElementMultilines.java:191-199`. */
  lines: string[];
  /** `BlocLines#trimSmart(1)`'s reference indent: the leading space/tab run
   *  of the block's FIRST BODY LINE, stripped from that line and every line
   *  after it. `undefined` until that line arrives. */
  baseIndent: number | undefined;
}

/** Discriminated multi-line note block in progress; see `ParseState.pendingNote`. */
export type PendingNoteState =
  | {
      kind: 'on-link';
      terminator: NoteTerminator;
      lines: string[];
      position: NotePosition | undefined;
      color: string | undefined;
    }
  | { kind: 'floating'; terminator: NoteTerminator; lines: string[]; id: string; decor: NoteDecor }
  | {
      kind: 'on-entity';
      terminator: NoteTerminator;
      lines: string[];
      position: NotePosition;
      targetId: string | undefined;
      decor: NoteDecor;
    };

/** `internal` (F4-f piece 1): `SpriteImage.fromInternal`'s classpath bundle,
 *  reached through ADR-2's `RenderOptions.assetStore`. Threaded into the
 *  registry at CONSTRUCTION time because `SkinParam#getSprite`'s fallback
 *  tier is a property of the registry, not of any one lookup. */
export function makeDefaultAST(internal?: InternalSpriteStore, emoji?: InternalEmojiStore): DescriptionDiagramAST {
  return {
    nodes: [],
    links: [],
    annotations: createAnnotations(),
    sprites: createSpriteRegistry(internal, emoji),
  };
}

/** `CucaDiagram#cpt1.addAndGet(1)`: a tick the command burns without an entity or link yet (a link, `##`). */
export function nextCreationIndex(state: ParseState): number {
  return state.diagram.getUniqueSequenceValue();
}

/**
 * A declaration through the diagram (`parse-state-entities.ts`): a leaf, or a one-line container (`node X { [a] }`)
 * entered and left at once. Undefined, with `state.executionError` set, when the command refuses.
 */
export function declareNode(state: ParseState, node: DescriptiveNode, options?: LeafOptions): Entity | undefined {
  if (node.declaredAsGroup !== true) return createLeafEntity(state, node, options);
  const group = enterGroupEntity(state, node, options);
  if (group !== undefined) state.diagram.endGroup();
  return group;
}

/**
 * `makeDiagramReady` mutes each still-unknown leaf; its record takes the keyword of the `USymbol` it got (D3):
 * `INTERFACE`, else the actor style's symbol, which layout resolves from `actor`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/DescriptionDiagram.java:80-88
 */
function muteStillUnknownRecords(diagram: DescriptionDiagram): void {
  for (const entity of diagram.boundEntities()) {
    const node = diagram.getNode(entity);
    if (node?.stillUnknown !== true) continue;
    node.symbol = entity.getUSymbol() === INTERFACE ? 'interface' : 'actor';
    delete node.stillUnknown;
  }
}

/**
 * End-of-page work, in `DescriptionDiagram`'s order: `makeDiagramReady`, then `checkFinalError` (`packSomePackage`
 * under `!pragma useIntermediatePackages false`, `applySingleStrategy`), then the projection (D4), which hoists the
 * packed groups.
 */
export function finalizePage(state: ParseState): void {
  const diagram = state.diagram;
  diagram.makeDiagramReady();
  muteStillUnknownRecords(diagram);
  diagram.checkFinalError();
  descriptionAstFromDiagram(diagram, state.ast);
}

/**
 * `newpage` (`CommandNewpage`): finalize the page and start a fresh diagram from the factory, wrapped upstream in
 * `NewpagedDiagram`; its `cpt1`, group stack, separator and pragma start over (D7). Only `dpi` carries over upstream,
 * which this parser does not model.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandNewpage.java:82-93
 */
export function startNewPage(state: ParseState): void {
  finalizePage(state);
  state.pages.push(state.ast);
  // A `newpage` starts an independent diagram, but the classpath bundle is
  // process-wide upstream — carry it across the page boundary.
  state.ast = makeDefaultAST(state.ast.sprites?.internal);
  state.diagram = state.newDiagram(state.ast.sprites);
  state.inSpriteBlock = false;
  state.pendingElement = undefined;
  state.pendingNote = undefined;
}
