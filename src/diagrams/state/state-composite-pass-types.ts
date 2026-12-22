/**
 * Shared types for the composite (non-flat) svek-pass pipeline -- split out
 * of ./state-composite-pass.ts (G5 C3, 500-line file-cap compliance; pure
 * move, no behavior change) mirroring this file's OWN established split
 * precedent (state-composite-cluster.ts/state-composite-concurrent.ts/
 * state-composite-autonom.ts/state-composite-pseudo.ts were all split out of
 * state-composite-pass.ts earlier for the identical reason) and
 * state-geo-types.ts's identical "types-only sibling file" shape.
 * Re-exported verbatim from state-composite-pass.ts so every pre-existing
 * importer of `DiagramCtx`/`GeoSpec` FROM that module keeps working
 * unchanged.
 *
 * `PassAccumulator` joined this leaf in a later split (state-composite-pass
 * .ts's own 500-line cap was hit again once ./state-composite-pass-edges.ts
 * was carved out): both `state-composite-pass.ts` (orchestration) and
 * `state-composite-pass-edges.ts` (edge/note accumulation) need the type, so
 * it has to live below both in the import DAG, not in either -- same
 * "types-leaf-first" rationale as `DiagramCtx`/`GeoSpec` above.
 */

import type { StateKind } from './ast.js';
import type { AnchorPseudoStyles } from './state-pseudo-style.js';
import type { PassLinesOf } from './state-svek-lines.js';
import type { InkBox } from './layout-ink-transition.js';
import type { StateColors } from './state-colors.js';
import type { StateClusterStyle, StateFrameStyle } from './state-cluster-style.js';
import type { JsonLeafLayout } from './state-json-layout.js';
import type { StateCreoleBlock } from './state-sizing-creole.js';
import type { StateUrl } from './state-geo-types.js';
import type { LabelStyle } from './state-label-style.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { DotLayoutResult, DotInputNode, DotInputEdge, DotInputCluster } from '../../core/graph-layout.js';
import type { AutonomOffset } from './state-composite-sizing.js';
import type { ClassifyResult } from './state-composite-classify.js';
import type { ConcurrentRegionPassResult } from './state-composite-concurrent.js';
import type { StateTextLine } from './state-geo-types.js';
import type { NoteEdgeCandidate, NoteSpec, ScopeNoteParts } from './state-note-layout.js';
import type { Box } from './state-composite-frontier.js';

export interface PassAccumulator {
  nodes: DotInputNode[];
  edges: DotInputEdge[];
  clusters: DotInputCluster[];
  /** dss T3f: the note connectors attached to THIS pass
   *  (`state-note-layout.ts#sweepOrphanNoteEdges`); absent until one is. */
  noteLinks?: NoteEdgeCandidate[];
  /** stdd T2c: `labelStyleOf(theme)`, the label block's alignment, wrap width and icon size. */
  labelStyle?: LabelStyle;
  /** ssq T9: the theme the pass's transitions read their arrow look and label font with (`state-arrow-style.ts`). */
  theme?: Theme;
  /** ssd T10a: each cluster's DOT id by its composite's state id, for the core pass's read-back. */
  clusterIds: Map<string, string>;
  /** ssd T10a: each border-point cluster's boxes off the core pass (`state-svek-pass-read.ts#drawnClustersOf`), by
   *  cluster DOT id; set when core lays the pass out. */
  drawnClusters?: ReadonlyMap<string, DrawnClusterRect>;
}

/** A border-point cluster's rectangle after each of the jar's two `drawU` walks (`SvekResult.java:71-74`). */
export interface DrawnClusterRect {
  /** After the walk inside `SvekResult#calculateDimension`'s `getMinMax` (the ink pass, `SvekResult.java:130-136`). */
  readonly ink: Box;
  /** After the walk of the real render. */
  readonly drawn: Box;
  /** Graphviz's box of the cluster in the same frame: a moved pass (`DotStringFactory#moveDelta`) moves the other two
   *  by the move of this one. */
  readonly solved: Box;
}

/** A core pass's lines and their unmoved ink (`DiagramCtx.passLines`). */
export interface CorePassLinesOf {
  readonly lines: PassLinesOf;
  readonly unmovedInk: InkBox | undefined;
}

export interface DiagramCtx {
  /** ssd T10: the core pass this accumulator's graph was laid out by, read back in state ids
   *  (`state-svek-composite.ts`). State lays nothing out itself. */
  layoutPass: (acc: PassAccumulator) => DotLayoutResult;
  /**
   * ssd T10: the lines of the core pass `acc` was laid out by, for core `SvekEdge` to draw (`PassLinesOf`), and their
   * ink as `SvekResult#calculateDimension` walks it, before the pass's `moveDelta` (measured when `layoutPass` ran).
   */
  passLines: (acc: PassAccumulator) => CorePassLinesOf | undefined;
  theme: Theme;
  measurer: StringMeasurer;
  rankdir: 'TB' | 'LR';
  classify: ClassifyResult;
  /** Note DOT nodes + connector-edge candidates, keyed by declaring scope --
   *  see `state-note-layout.ts`'s doc (mission A4 Phase L iter 9). */
  noteParts: ReadonlyMap<string, ScopeNoteParts>;
  /** Every attached note's connector-edge candidate, diagram-wide: each pass
   *  attempts the ones not yet consumed (`sweepOrphanNoteEdges`). */
  notePool: readonly NoteEdgeCandidate[];
  consumedNotes: Set<NoteEdgeCandidate>;
  /** Every 'autonom' composite's fully-built `GeoSpec`, keyed by id --
   *  populated through the core driver's `minMaxOf` seam
   *  (state-svek-composite.ts#minMaxSeamOf), in upstream's order, before the
   *  `resolveMember` walk reads it. Progressively
   *  filled the same way `consumed`/`consumedNotes` are (mutated in place as
   *  a shared, single-owner accumulator), not a snapshot. */
  resolvedAutonom: Map<string, ExtractAutonomSpec>;
  /** Every `--`-delimited concurrent region's raw pass result, keyed by
   *  `concurrentRegionScopeId` -- populated the SAME way `resolvedAutonom`
   *  is, by the SAME driver-ordered `minMaxOf` seam (mission
   *  A4 Phase L iteration 19: a region is its own unconditionally-autarkic
   *  `Entity` upstream, `ClassifyResult.firingOrder`'s doc,
   *  state-composite-classify.ts, has the full mechanism).
   *  `buildConcurrentAutonomSpec` (./state-composite-concurrent.ts) reads
   *  from this map instead of building a region's pass inline. */
  resolvedRegions: Map<string, ConcurrentRegionPassResult>;
  /** mission G4 S5: `ast.hideEmptyDescription`, threaded onto `ctx` so
   *  `resolveMember`'s LEAF branch can pass it to `buildStateGeoTextFields`
   *  (`StateNodeGeo.emptyDescription`'s own doc comment) -- a composite's
   *  own title (`buildPlainAutonomPass`/`combineConcurrentPasses`) never
   *  reads this field, since composites are never eligible for the
   *  EmptyDescription shape upstream (leaf-only branch). */
  hideEmptyDescription: boolean;
  /** mission G4 S7: `ast.pseudoCreationIndex`, threaded onto `ctx` so
   *  `addLocalPseudoNodes` can attach the lazily-assigned pseudostate
   *  creation tick to its `GeoSpec`s -- see `StateDiagramAST
   *  .pseudoCreationIndex`'s own doc comment (ast.ts). */
  pseudoCreationIndex: ReadonlyMap<string, number>;
  /** The `[*]` circles' style, set as each spec is built, so that a pass's ink counts their shadow. */
  anchorStyles?: AnchorPseudoStyles;
  /**
   * G5 C3, mechanism 16 shape half: `true` while resolving a SEPARATELY-
   * FIRED pass boundary's own content -- an autonom composite's child pass
   * (`state-composite-autonom.ts#buildPlainAutonomPass`) or a concurrent
   * region/branch's own pass (`state-composite-concurrent.ts
   * #buildConcurrentBranchAcc`, covers both region-0 and a real `--` region
   * via `buildConcurrentRegionPass`). `undefined`/falsy at the TOP-LEVEL
   * diagram pass (`buildTopLevelPass` below).
   *
   * `state-composite-cluster.ts#resolveClusterComposite` gates its
   * `titleTableWidth`/`titleTableHeight`/render-shape eligibility on THIS
   * being falsy -- jar-verified diagnosis (ledger.md §C3): a nested
   * cluster's real HTML title-table reservation changes that SPECIFIC
   * pass's own dot-computed `result.width`/`height` (not just
   * its OWN bbox), which feeds `buildPlainAutonomPass`'s `Math.max
   * (geometry.width, result.width)` floor (the ALREADY-PARKED "Queued for
   * S5" gap, `state-composite-autonom.ts`'s own doc comment) -- confirmed
   * on `fotuje-06-fifa085`/`rovese-43-tadu368` (both regress `state-dot-
   * parity.test.ts`'s size-backlog ratchet past their pinned tolerance when
   * a nested cluster inside an autonom composite's own child pass is made
   * title-table-eligible; `bajelo-54-dixe684`'s `Track_FSM.Run` -- ALSO
   * nested inside an autonom pass -- happens NOT to flip that Math.max on
   * ITS specific geometry, so exclusion is a real behavior change only for
   * a minority of nested-cluster fixtures, not a no-op, but the SAFE
   * default given the floor formula itself is PARKED and this iteration's
   * write-set forbids touching it). The TOP-LEVEL pass has no equivalent
   * `Math.max` floor (`buildTopLevelPass`'s own dot result
   * becomes the diagram's own total canvas size directly), so top-level
   * clusters are unconditionally safe and stay eligible.
   */
  insideAutonomPass?: true;
}

/** Geometry-tree spec — mirrors visual nesting (unlike the flat
 *  `DotInputCluster.nodeIds`/`parentId` scheme the emitter/layout consume).
 *  ./state-composite-geo.ts materializes this into `StateNodeGeo[]` once a
 *  pass's `DotLayoutResult` (real positions) is available. */
export type GeoSpec =
  | NoteSpec
  | {
      kind: 'state';
      id: string;
      stateKind: StateKind;
      display: string;
      /** mission G4 S2 -- see `StateNodeGeo.headerLines` doc (state-geo-types.ts). */
      headerLines?: readonly StateTextLine[];
      /** G9/T7 -- see `StateNodeGeo.borderPointLabelHeight`'s own doc comment. */
      borderPointLabelHeight?: number;
      /** mission G4 S5 -- see `StateNodeGeo.emptyDescription`; carried into the pass geometry since stdd T6c. */
      emptyDescription?: true;
      bodyLines?: readonly StateTextLine[];
      color?: string;
      /** stdd T3a -- see `StateNodeGeo.stateColors`. */
      stateColors?: StateColors;
      /** stdd T3d -- see `StateNodeGeo.url`. */
      url?: StateUrl;
      /** stdd T5a -- see `StateNodeGeo.jsonLayout`. */
      jsonLayout?: JsonLeafLayout;
      /** snl T4 -- see `StateNodeGeo.transitionLabel`. */
      transitionLabel?: StateCreoleBlock;
      /** mission G4 S9 -- see `StateNodeGeo.stereotype`'s own doc comment. */
      stereotype?: string;
      /** mission G4 S7 -- see `StateNodeGeo.creationIndex`'s own doc comment. */
      creationIndex?: number;
      /** dss T3c -- see `StateNodeGeo.southCapInk`'s own doc comment (a zoned leaf's south path). */
      southCapInk?: boolean;
    }
  | {
      kind: 'autonom';
      id: string;
      display: string;
      offset: AutonomOffset;
      width: number;
      height: number;
      localStates: readonly GeoSpec[];
      localPositions: DotLayoutResult;
      /** mission G4 S3 (mechanism 6) -- the composite box's OWN title
       *  (`headerLines`, from `state.display`) and optional entry/exit
       *  action-zone text (`bodyLines`, from `state.description`), measured
       *  the SAME way a leaf `'state'` spec is (`state-sizing.ts
       *  #buildStateGeoTextFields`) -- see `state-composite-autonom.ts
       *  #buildPlainAutonomPass`'s own doc comment for the jar-verified
       *  fixtures. `undefined` for a concurrent-region LEAF (`state-
       *  composite-cluster.ts#buildConcurrentRegionLeaf`), which upstream
       *  never wraps in `InnerStateAutonom`'s own title/border box at all
       *  (`GroupMakerState.getImage()` returns a region's raw graph image
       *  DIRECTLY) -- see `regionLeaf`. */
      headerLines?: readonly StateTextLine[];
      /** stdd T6a: a `--` region re-entering a cluster's pass as a leaf. Its image is the raw
       *  `SvekResult` (`GroupMakerState.java:116-117`), whose `drawU` opens no group and draws no
       *  box of its own (`SvekResult.java:69-95`): `renderer.ts#renderNodeWrapped` draws the
       *  content alone. */
      regionLeaf?: true;
      bodyLines?: readonly StateTextLine[];
      color?: string;
      /** stdd T3d -- see `StateNodeGeo.url`. */
      url?: StateUrl;
      /** stdd T3a -- see `StateNodeGeo.stateColors`. */
      stateColors?: StateColors;
      /** ssq T8 -- see `StateNodeGeo.clusterStyle`. */
      clusterStyle?: StateClusterStyle;
      /** mission G4 S9 -- see `StateNodeGeo.stereotype`'s own doc comment. */
      stereotype?: string;
      /** mission G4 S6, mechanism 13: for a CONCURRENT-region-owning
       *  composite ONLY -- `localStates` above stays a flat, region-order
       *  concatenation (still consumed whenever `regions` is `undefined`),
       *  but this field groups the SAME specs per stacked region so
       *  `state-composite-geo.ts#materializeAutonom` can build BOTH the flat
       *  array (by concatenating these) AND the interleaved
       *  `StateNodeGeo.concurrentRegions` the renderer needs.
       *  See `state-composite-concurrent.ts#combineConcurrentPasses`. */
      regions?: readonly { specs: readonly GeoSpec[] }[];
      /** mission G4 S6, mechanism 13: LOCAL (pre dx/dy-shift) dashed
       *  separator-line coordinates between stacked regions -- see
       *  `StateNodeGeo.separators`'s own doc comment (state-geo-types.ts). */
      separators?: readonly { x1: number; y1: number; x2: number; y2: number }[];
      /** SI31 T4 (G5) -- see `StateNodeGeo.southCapInk`'s own doc comment
       *  (state-geo-types.ts) for the full jar derivation. Attached in
       *  `state-composite-pass.ts#resolveMember`, copied straight through by
       *  `state-composite-geo.ts`. */
      southCapInk?: boolean;
      /** mission G4 S7 -- see `StateNodeGeo.creationIndex`'s own doc comment. */
      creationIndex?: number;
    }
  | {
      kind: 'cluster';
      id: string;
      display: string;
      children: readonly GeoSpec[];
      creationIndex?: number;
      /** stdd T3a -- `Cluster.java:452-456,480-484` reads the group's `Colors`. */
      stateColors?: StateColors;
      /** ssq T8 -- see `StateNodeGeo.clusterStyle` and `frameStyle`. */
      clusterStyle?: StateClusterStyle;
      frameStyle?: StateFrameStyle;
      /** stdd T1d: a `GroupType.PACKAGE` group (`State.autoPhantom`), whose title
       *  `ClusterHeader.java:161-162` styles `package { title }` -- bold. */
      packageTitle?: true;
      /** stdd T6c -- see `StateNodeGeo.usymbol`: `frame X {` draws through `ClusterDecoration`. */
      usymbol?: 'frame';
      /** `Cluster#drawU` draws nothing for a hidden group (`Cluster.java:311-313`). See `StateNodeGeo.hidden`. */
      hidden?: true;
      /** G5 C3, mechanism 16 shape half: `DotInputCluster.id` this
       *  composite's own subgraph was assigned (`state-composite-cluster.ts
       *  #resolveClusterComposite`'s `clusterId`) -- lets `state-composite-
       *  geo.ts#materializeCluster` look up THIS pass's own real graphviz
       *  cluster bbox (`DotLayoutResult.clusters`) by the SAME id the
       *  emitter/layout seam used, rather than `id` above (which multiple
       *  nesting scopes can share -- `nextClusterId`'s own doc comment).
       *  Always set (every 'cluster' GeoSpec comes from
       *  `resolveClusterComposite`); optional only for a hand-built test
       *  geometry predating this mission. */
      clusterId?: string;
      /** stdd T3c: `ClusterHeader#getTitleBlock` (`ClusterHeader.java:151-170`), the title's
       *  creole lines; set together with `clusterHeaderHeight`. */
      headerLines?: readonly StateTextLine[];
      /** stdd T3c: `Entity#getStateDescription` (`Entity.java:610-632`), the group's own
       *  `comp1: text` lines -- the `RoundedContainer`'s centre zone (`Cluster.java:486-487`). */
      bodyLines?: readonly StateTextLine[];
      /** stdd T3c: the group's `ColorType.BACK` (`Cluster.java:459-461`): north, centre and south. */
      color?: string;
      /** stdd T3d: `group.getUrl99()` (`Cluster.java:338-342`). */
      url?: StateUrl;
      /** stdd T3c: `group.getStereotype()` -- `withStereotype` on every zone style and `isWithOOSymbol`
       *  (`Cluster.java:464-470,505-507`). */
      stereotype?: string;
      /** stdd T3c: `Cluster.java:489-490` `nameHeight` = the title block's height + `MARGIN`.
       *  `state-composite-geo.ts#materializeCluster` reads the pass's real `DotLayoutResult.clusters`
       *  bbox and renders the jar-native cluster shape (`renderer-composite-box.ts
       *  #renderClusterMeasured`) when this is set, instead of the `boundingBox(children)`
       *  approximation + dashed-rect fallback. */
      clusterHeaderHeight?: number;
      /** G5 C3: title baseline vertical margin for the border-point
       *  family ONLY (`BORDER_POINT_TITLE_BASELINE_MARGIN`); plain clusters
       *  read graphviz's title table instead (gtc T8). */
      titleBaselineMargin?: number;
      /** G7 T14b (`plans/g6-cluster-geometry/batch-4/withlabel-derivation.md`
       *  §2c/§5, `Cluster#manageEntryExitPoint`): direct border-point
       *  (entry/exit-point) member ids -- `state-composite-cluster.ts
       *  #resolveClusterComposite`'s own `borderPointMemberIds` local, the
       *  SAME set `applyBorderPointRanks` partitions into `cluster.portRanks`.
       *  `state-composite-geo.ts#materializeCluster` uses this to split its
       *  own already-materialized `children` into `frontierCalculator`'s
       *  `insides` (every OTHER child -- normal members, nested clusters) and
       *  `points` (these ids' own centers) terms. Set ONLY when non-empty
       *  (mirrors `hasBorderPointChildren`); absent means the plain
       *  `real`-bbox-direct shape applies unchanged. */
      borderPointMemberIds?: readonly string[];
      /** lgm-T1d: the pass accumulator this composite was resolved into --
       *  what core's `ClusterLayout` refits (solve-loop
       *  `manageEntryExitPoint` calls + the two draw passes), read back as
       *  `drawnClusters` (state-svek-pass-read.ts#drawnClustersOf) -- the
       *  rectangle the jar draws. Set together with
       *  `borderPointMemberIds`; absent on a hand-built test geometry, which
       *  then keeps the single-call frontier. */
      solveAcc?: PassAccumulator;
      /** SI31 T4 (G5) -- see `StateNodeGeo.southCapInk`'s own doc comment
       *  (state-geo-types.ts) for the full jar derivation. Attached in
       *  `state-composite-pass.ts#resolveMember`, copied straight through by
       *  `state-composite-geo.ts`. */
      southCapInk?: boolean;
    };

/** `DiagramCtx.resolvedAutonom`'s own value type -- exported so callers
 *  outside this module (state-composite-autonom.ts, state-composite-
 *  concurrent.ts) don't each redeclare an identical local alias. */
export type ExtractAutonomSpec = Extract<GeoSpec, { kind: 'autonom' }>;
