/**
 * AST type definitions for PlantUML state diagrams.
 */

// ---------------------------------------------------------------------------
// JSON leaf value type — ONE definition shared by class and state, under
// core/command/JsonNode.ts (mission shared-seam-extraction D7).
// ---------------------------------------------------------------------------

import type { StateUrl } from './state-geo-types.js';
import type { Separator } from '../../core/svek/ConcurrentStates.js';
import type { StateDiagram } from './StateDiagram.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import type { ScaleSpec } from '../../core/scale-command.js';
import type { JsonNode } from '../../core/command/JsonNode.js';
export type { JsonNode };

import type { DiagramAnnotations } from '../../core/annotations/index.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';

// ---------------------------------------------------------------------------
// State kinds
// ---------------------------------------------------------------------------

export type StateKind =
  | 'normal'
  | 'initial'
  | 'final'
  /**
   * `state X <<junction>>` (upstream `LeafType.JUNCTION`, `a0a410773aa` #2905): drawn by
   * `EntityImageCircleStart` like `<<start>>`, but at `CircleStart.JUNCTION_SIZE` (12, not 20).
   * Its own kind, not `'initial'`, because upstream keeps it its own LeafType
   * (`svek/image/EntityImageCircleStart.java:61-69`, which core draws it with).
   */
  | 'junction'
  | 'history'
  | 'deepHistory'
  | 'fork'
  | 'join'
  | 'choice'
  /**
   * A synchronization bar auto-created from a bare `=name=` transition
   * endpoint (no prior `<<fork>>`/`<<join>>` declaration needed).
   * @see ~/git/plantuml/.../statediagram/command/CommandLinkStateCommon.java#getEntity
   *      (LeafType.SYNCHRO_BAR)
   */
  | 'syncBar'
  /**
   * An embedded `json Name { ... }` / `json Name value` leaf (upstream
   * `LeafType.JSON`) — `CommandCreateJson`/`CommandCreateJsonSingleLine`,
   * registered verbatim by `StateDiagramFactory` from the shared
   * `objectdiagram.command` package (mission A4 Phase L iter 20). See
   * {@link State.jsonValue} for the parsed payload.
   * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:115-116
   */
  | 'json'
  | 'map'
  /**
   * snl (#235): a transition's label drawn as its own node (upstream `LeafType.STATE_TRANSITION_LABEL`), synthesised
   * by the transition command under `skinparam stateDiagramEdgeLabelStyle node` or a `node` arrow style; drawn by
   * `core/svek/image/EntityImageTransitionLabel.ts`.
   * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java:323-386
   */
  | 'transitionLabel';

// ---------------------------------------------------------------------------
// History pseudostate
// ---------------------------------------------------------------------------

/**
 * `--`/`||` separator orientation: core `ConcurrentStates`' `Separator`. `HORIZONTAL` (`--`, a horizontal LINE)
 * stacks regions top-to-bottom; `VERTICAL` (`||`, a vertical LINE) side by side.
 * @see ~/git/plantuml/.../svek/ConcurrentStates.java:62-100
 */
export type { Separator };

// ---------------------------------------------------------------------------
// State node
// ---------------------------------------------------------------------------

export interface State {
  id: string;
  display: string;
  kind: StateKind;
  /** Nested states for composite states. */
  children: State[];
  /**
   * Concurrent regions for states with `--` separators.
   * Each sub-array is one region. Empty unless `--` was present.
   */
  concurrentRegions: State[][];
  /** stdd T6a: the `cpt1` tick each `--`/`||` burnt on pass ONE, parallel to `concurrentRegions`
   *  (`StateDiagram#concurrentState` -> `gotoGroup` -> `new Entity`, `StateDiagram.java:197-211`).
   *  `Entity#leafs()` walks a composite's quark children in that order (`Entity.java:649-657`), so a
   *  region that became a leaf (`overrideImage`, `Entity.java:395-405`) is sorted among its siblings
   *  by this tick in the cluster's DOT (`state-composite-cluster.ts#resolveLeafsInCreationOrder`). */
  concurrentRegionCreationIndexes?: readonly number[];
  /** Orientation of the `--`/`||` line(s) that produced `concurrentRegions`
   *  (undefined until one is seen). Last-write-wins, mirroring upstream
   *  `Entity#setConcurrentSeparator`, called on every eligible visit.
   *  @see ~/git/plantuml/.../statediagram/StateDiagram.java:194-206 */
  concurrentSeparator?: Separator;
  /**
   * Transitions that belong to this composite state's inner scope.
   * Empty for leaf states. Inner transitions are NOT hoisted to the
   * parent scope — they are rendered within the composite's bounding box.
   */
  transitions: Transition[];
  color?: string;
  /** The entity's url, from its declaration or a `url of X is` line (`state-url.ts#linkOf`). */
  link?: StateUrl;
  /**
   * Raw `##[dotted|dashed|bold]colorname` line-color spec, stored
   * unparsed (matches `color`'s own precedent — neither field is
   * consumed downstream yet; the DOT-parity comparator never reads
   * colors, so the only parity-relevant effect of capturing this is
   * stopping the declaration line from being dropped entirely).
   * @see ~/git/plantuml/.../statediagram/command/CommandCreateState.java:108
   */
  lineColor?: string;
  /** The first `<<label>>` of {@link stereogroup}, as written (inner text, untrimmed). Read by the helpers that have
   *  not moved onto `entity.getStereotype()` yet (ssq T5-T9). */
  stereotype?: string;
  /**
   * Body/description lines added via `State : text` (either inline on the
   * `state X : text` declaration, or as a standalone line referencing an
   * already-declared or auto-created state). Multiple lines accumulate in
   * source order — mirrors `Bodier#addFieldOrMethod`, called once per line.
   * @see ~/git/plantuml/.../statediagram/command/CommandCreateState.java
   *      (inline ADDFIELD group)
   * @see ~/git/plantuml/.../statediagram/command/CommandAddField.java
   *      (standalone `CODE : text` form)
   */
  description?: string[];
  /**
   * Set to `'frame'` for a composite opened with the `frame X { ... }` /
   * `frame X begin` keyword instead of `state X { ... }`. Upstream models
   * this as a `GroupType.PACKAGE` entity decorated with `USymbols.FRAME`
   * (a visually distinct container), rather than `GroupType.STATE` — the
   * DOT/SVG layer (T3/T4) uses this to pick the frame envelope instead of
   * the composite-state cluster envelope. `undefined` means a regular
   * `state { }` composite.
   * @see ~/git/plantuml/.../statediagram/command/CommandCreatePackage2.java
   */
  container?: 'frame';
  /**
   * `$tag` names attached via a state declaration (`state Foo $a $b`, or
   * `state "A" as a $tagA { }` on a composite opener) — upstream
   * `Entity#stereotags()` (`Set<Stereotag>`). Consulted by `remove`/
   * `restore $tag` directives (state-directives.ts#computeRemovedIds) —
   * mirrors the class engine's `Classifier.tags` precedent exactly (the
   * SAME shared `CommandCreateClassMultilines#addTags`/`Stereotag`/
   * `HideOrShow` machinery upstream, reused verbatim by the state factory).
   * @see ~/git/plantuml/.../stereo/Stereotag.java
   * @see ~/git/plantuml/.../statediagram/command/CommandCreateState.java (TAGS1/TAGS2)
   * @see ~/git/plantuml/.../statediagram/command/CommandCreatePackageState.java (TAGS1/TAGS2)
   */
  tags?: string[];
  /**
   * mission G4 S7 (mechanism 10, id-numbering creation-index gap): the
   * parse-time tick this state's uid slot was assigned, drawn from a SINGLE
   * counter (core `CucaDiagram#cpt1`) shared across states, concurrent-
   * region phantom groups, pseudostates, AND transitions -- mirrors upstream
   * `net.atmp.CucaDiagram#cpt1` (`AtomicInteger`), the SAME shared counter
   * behind every `Entity`'s own `ent%04d` uid AND every `Link`'s own `lnkN`
   * uid (`Entity.java:173`, `Link.java:135`). Read off the entity's
   * uid, so in the order the factory's passes walk the source: PASS ONE
   * (declarations, nested source order), then PASS TWO/THREE (transitions +
   * their own newly-auto-created endpoints, transition source order). A `remove`d state still gets a
   * REAL `creationIndex` here (stamped during parsing, before
   * `state-directives.ts#filterRemovedEntities` excludes it from the
   * layout-input AST) -- its raw tick is simply never attached to any
   * surviving `StateNodeGeo`, which is what lets downstream numbering
   * (`renderer-uid.ts`) use RAW `creationIndex` values directly (no dense
   * re-packing) and still reproduce jar's real id GAP at that slot.
   * `undefined` for every hand-built AST literal predating this mission
   * (unit-test fixtures, `renderer-uid.ts`'s own dense-fallback path).
   * cms T3: projected from the entity's uid, the core `CucaDiagram#cpt1` tick its constructor took
   * (`Entity.java:173`).
   * @see plans/g4-state-svg/ledger.md (S7)
   */
  creationIndex?: number;
  /**
   * cms D3: the core entity this record was projected from (`state-ast-from-diagram.ts`), so a downstream helper
   * calls the `Entity` method instead of recomputing it. Optional: hand-built test ASTs carry none.
   */
  entity?: Entity;
}

// ---------------------------------------------------------------------------
// Transition
// ---------------------------------------------------------------------------

/** Compass-style forced routing direction on a transition arrow. */
export type TransitionDirection = 'left' | 'right' | 'up' | 'down';

export interface Transition {
  /** State id; '[*]' for initial/final pseudostates. */
  from: string;
  /** State id; '[*]' for initial/final pseudostates. */
  to: string;
  /**
   * Forced routing direction from an abbreviated arrow body
   * (`-right->`, `-r->`, …). Absent when the transition uses a plain `-->`.
   * Reverse-arrow transitions (`A <-- B`) default to `'left'` when no
   * explicit direction is written — mirrors `getDefaultDirection()`.
   * @see ~/git/plantuml/.../statediagram/command/CommandLinkStateCommon.java#getDirection
   */
  direction?: TransitionDirection;
  /**
   * cms D3: the core link this record belongs to, so a downstream helper calls the `Link`
   * method (`isInverted`, ...) instead of recomputing it. Absent on a note-alias transition (cms T8) and on
   * hand-built test ASTs.
   */
  link?: Link;
}

import type { StateNote } from './ast-notes.js';

export type { NotePosition, StateNote } from './ast-notes.js';

// ---------------------------------------------------------------------------
// Remove/restore directives
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Root AST
// ---------------------------------------------------------------------------

export interface StateDiagramAST {
  states: State[];
  transitions: Transition[];
  /** The states of each `--`/`||` region opened at root, one array per region. Upstream's region is a `CONCURRENT_STATE`
   *  group under root, drawn as its bare content beside the root states (`GroupMakerState.java:116-117`); root draws no
   *  separator, because only a composite's image is a `ConcurrentStates`. Absent when there is none. */
  rootRegions?: State[][];
  /** Each root region's tick, as {@link State.concurrentRegionCreationIndexes}. */
  rootRegionCreationIndexes?: readonly number[];
  /**
   * Optional so pre-existing literal `StateDiagramAST` construction (e.g. in
   * layout/renderer tests predating notes support) does not need updating —
   * `parseState` always sets this to `[]` at minimum; treat as `notes ?? []`
   * when reading.
   */
  notes?: StateNote[];
  /**
   * `hide empty description` / `show empty description` — states with no
   * description/body lines render as a simple one-compartment box when
   * true, instead of the default two-compartment shape.
   * Set by core `CommandHideEmptyDescription`.
   */
  hideEmptyDescription?: boolean;
  /** stdd T4a: the `scale` directive (`core/scale-command.ts`), resolved at export against the
   *  chrome-and-margin dimension (`TextBlockExporter.java:205-209`). */
  scale?: ScaleSpec;
  /**
   * `left to right direction` / `top to bottom direction` (default is
   * top-to-bottom when absent) — global graphviz rankdir override.
   * Set by core `CommandRankDir`.
   */
  rankdir?: 'top-to-bottom' | 'left-to-right';
  /**
   * title/caption/legend/header/footer/mainframe chrome, populated by
   * {@link matchAnnotationCommand} at the parser's command-dispatch position
   * (mission G0b, decisions.md D3). Optional (unlike `states`/`transitions`)
   * so pre-existing hand-authored AST literal fixtures compile unchanged; a
   * real `parseState()` call always sets it via `createAnnotations()` —
   * `isEmpty()` distinguishes "no chrome present" from "not yet populated".
   */
  annotations?: DiagramAnnotations;
  /**
   * `sprite $name [WxH/N[z]] { ... }` definitions (mission SI5b/T4),
   * populated by {@link matchSpriteCommand} at the SAME dispatch position
   * as {@link matchAnnotationCommand} (tried immediately after it, mirroring
   * upstream's `CommonCommands.addTitleCommands` then `addCommonCommands2`
   * registration order). Optional so hand-authored AST literal fixtures
   * compile unchanged; a real `parseState()` call always sets it via
   * `createSpriteRegistry()`.
   */
  sprites?: SpriteRegistry;
  /**
   * mission G4 S7 (mechanism 10, id-numbering creation-index gap): the
   * parse-time `creationIndex` lazily assigned to each scope's synthetic
   * `[*]`-derived pseudostate (`*start*`/`*end*`, upstream `StateDiagram
   * #getStart`/`#getEnd`) -- these are NOT `State` nodes in this port's AST
   * (unlike upstream's real, lazily-`reallyCreateLeaf`d `Entity`), so their
   * tick has nowhere else to live. Keyed by `pseudoTickKey(scopeId, which)`
   * (state-scopes.ts) -- `scopeId` is the SAME string
   * `scopeIdOf`/`concurrentRegionScopeId` already produce (top level `''`,
   * a composite's own `id`, or a concurrent region's `concurrentRegionScopeId`
   * form), matching the scope-id convention `state-composite-pass.ts
   * #scopedPseudoIds`/`addLocalPseudoNodes` already use at layout time so
   * both sides agree on the same key without re-deriving it independently.
   * Filled by the projection, from the start and end leaves (`state-ast-from-diagram.ts`).
   * `undefined` for every hand-built AST literal predating this mission.
   * @see ~/git/plantuml/.../statediagram/StateDiagram.java#getStart
   * @see ~/git/plantuml/.../statediagram/StateDiagram.java#getEnd
   * @see plans/g4-state-svg/ledger.md (S7)
   */
  pseudoCreationIndex?: ReadonlyMap<string, number>;
  /**
   * mission G4 S14 (CONC-region bare-name global numbering): maps this
   * port's own internal, owner-local `concurrentRegionScopeId` key (e.g.
   * `"State2::CONC1"`) to the GLOBAL region number jar's real
   * `net.atmp.CucaDiagram#cpt2` counter assigns -- one tick per `--`/`||`
   * separator, in document (parse) order, regardless of which composite
   * owns it (upstream `StateDiagram#concurrentState`'s
   * `getUniqueSequence2(CONCURRENT_PREFIX)`, StateDiagram.java:197-211).
   * Consumed only by `renderer.ts#localScopeName` to translate a RENDERED
   * bare `CONC<n>` pseudo-anchor path id (`*start*CONC<n>-to-X`) from this
   * port's own per-owner-local numbering to jar's diagram-global one --
   * the internal `concurrentRegionScopeId` dedup key ITSELF is unchanged
   * (still owner-local; every other internal lookup keeps using it as-is).
   * Populated once, at end-of-parse, by the projection (`state-ast-from-diagram.ts#regionNumbers`).
   * `undefined` for every hand-built AST literal predating this mission.
   * cms T3: projected from each region group's `CONC<n>` name, core `CucaDiagram#getUniqueSequence2` (`cpt2`).
   * @see ~/git/plantuml/.../statediagram/StateDiagram.java:197-211
   * @see plans/g4-state-svg/ledger.md (S14)
   */
  concurrentGlobalIds?: ReadonlyMap<string, number>;
  /**
   * ssd T3: the finished core diagram the AST was projected from (`parseState`), which the core svek driver lays out
   * (`CucaDiagramFileMakerSvek#getTextBlock`). `undefined` for a hand-built AST, which `layout.ts#layoutState` lays
   * out only when it is empty.
   */
  diagram?: StateDiagram;
}
