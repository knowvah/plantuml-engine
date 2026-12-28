/**
 * ssd T10 (D3, D4): a composite state diagram laid out through the core svek driver.
 *
 * `CucaDiagramFileMakerSvek#getTextBlock` runs every pass upstream runs: `CucaDiagramSimplifierState` gives each
 * autarkic composite (and each concurrent region) its own `GroupMakerState` pass, the rest are clusters of whichever
 * pass reaches them. A nested pass's dimension is asked of the `minMaxOf` seam once, when its parent prints it
 * (`InnerStateAutonom.java:186-197`, `SvekResult.java:126-135`). State answers there: it builds that composite's
 * geometry with its existing builders (`buildPlainAutonomPass`, `buildConcurrentRegionPass`), each reading the core
 * pass back in state ids instead of laying anything out (`DiagramCtx.layoutPass`), and returns the extent of what it
 * built (D4). The root pass is read back the same way once the driver returns.
 *
 * The read-back renames the core pass's DOT ids into the ids state's builders key by:
 * - a node: its entity's state id (`scopeIdOf` for a group, a region's `concurrentRegionScopeId`), a `[*]` circle's
 *   scoped pseudo id, a note's id, a group's special point (`Cluster#getSpecialPointId`) its `zaentId`;
 * - a cluster: the DOT id state's cluster builder gave the group (`PassAccumulator.clusterIds`);
 * - an edge: the id state's builder gave the line's transition (`edgeSources`) or note link (`noteLinks`), its
 *   points reversed when the core line runs the other way.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:59-88 (core runs
 *   `GroupMakerState.java:96-170` for each pass; this module only reads them back)
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { DotLayoutResult } from '../../core/graph-layout.js';
import { MinMax } from '../../core/klimt/geom/MinMax.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { DiagramType as UpstreamDiagramType } from '../../core/diagram-type-set.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { getSpecialPointId } from '../../core/svek/Cluster.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import type { SvekEdgeInput } from '../../core/svek/SvekEdge.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { edgeInputsOf } from '../../core/svek/svek-result-edges.js';
import { SvekResult } from '../../core/svek/SvekResult.js';
import type { Theme } from '../../core/theme.js';
import type { State, StateDiagramAST } from './ast.js';
import type { StateDiagram } from './StateDiagram.js';
import type { InkBox } from './layout-ink-transition.js';
import { buildAutonomSpec, buildPlainAutonomPass } from './state-composite-autonom.js';
import { zaentId } from './state-composite-classify.js';
import {
  buildConcurrentOwnPass,
  buildConcurrentRegionPass,
  concurrentOwnPassKey,
  regionInk,
  regionsResolved,
} from './state-composite-concurrent.js';
import { buildTopLevelPass, newDiagramCtx, type DiagramCtx, type PassAccumulator } from './state-composite-pass.js';
import { drawnClustersOf, renamePass } from './state-svek-pass-read.js';
import type { CorePassLinesOf } from './state-composite-pass-types.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { scopedPseudoIds } from './state-composite-pseudo.js';
import { stateLeafImageOf } from './state-leaf-image.js';
import {
  flatLinesOf,
  isCoreLeafImage,
  shiftFlatLines,
  type FlatSvekLines,
  type PassLinesOf,
} from './state-svek-lines.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import type { StateGeometry, StateNodeGeo } from './state-geo-types.js';
import { isConcurrentRegion, regionNumberOf, scopeIdOf } from './state-scopes.js';
import { allStates, rootOwnerOf, statesByEntity, topStates } from './state-ast-walk.js';

/** A group's DOT ids: its node (an autonom composite or a region) and its special point. */
function addGroupNames(names: Map<string, string>, group: Entity): void {
  names.set(group.getUid(), scopeIdOf(group));
  names.set(getSpecialPointId(group), zaentId(scopeIdOf(group)));
}

/** The scoped pseudo id of a `[*]` circle with no state record. */
const PSEUDO_KIND: Partial<Record<LeafType, 'initialId' | 'finalId'>> = {
  [LeafType.CIRCLE_START]: 'initialId',
  [LeafType.CIRCLE_END]: 'finalId',
};

/** `e`'s parent group; every non-root entity has one. */
function parentOf(e: Entity): Entity {
  const parent = e.getParentContainer();
  if (parent === undefined) throw new IllegalStateException(`the entity ${e.getName()} has no parent group`);
  return parent;
}

/** A `[*]` leaf's scoped pseudo id, or undefined for any other leaf. */
function pseudoIdOf(e: Entity): string | undefined {
  const leafType = e.getLeafType();
  const kind = leafType === undefined ? undefined : PSEUDO_KIND[leafType];
  return kind === undefined ? undefined : scopedPseudoIds(scopeIdOf(parentOf(e)))[kind];
}

/** The DOT ids one non-root entity contributes: a group's node and special point, or a `[*]` leaf's pseudo id. */
function addEntityNames(names: Map<string, string>, e: Entity): void {
  if (e.isGroup()) {
    addGroupNames(names, e);
    return;
  }
  const pseudoId = pseudoIdOf(e);
  if (pseudoId !== undefined) names.set(e.getUid(), pseudoId);
}

/** Each DOT id a core pass can name, by the state id the builders key it by. Read before the driver runs. */
export function entityNamesOf(diagram: StateDiagram, ast: StateDiagramAST): Map<string, string> {
  const names = new Map<string, string>();
  for (const quark of diagram.quarks()) {
    const e = quark.getData();
    if (e !== undefined && !e.isRoot()) addEntityNames(names, e);
  }
  for (const s of allStates(topStates(ast))) if (s.entity !== undefined) names.set(s.entity.getUid(), s.id);
  for (const n of ast.notes ?? []) if (n.entity !== undefined) names.set(n.entity.getUid(), n.id);
  return names;
}

/** `LimitFinder#getMinMax` of the extent state built: `(0,0,0,0)` when nothing was drawn (`LimitFinder.java:217-221`). */
function minMaxOfInk(ink: InkBox): MinMax {
  if (ink.minX === Infinity) return MinMax.getEmpty(true);
  return MinMax.getEmpty(false).addPoint(ink.minX, ink.minY).addPoint(ink.maxX, ink.maxY);
}

/** The state record of a composite's group. */
function stateOfGroup(states: ReadonlyMap<Entity, State>, group: Entity): State {
  const s = states.get(group);
  if (s === undefined) throw new IllegalStateException(`no state record for the group ${group.getName()}`);
  return s;
}

/** A concurrent region, identified before the driver's `overrideImage` turns its group into a leaf. */
interface RegionInfo {
  readonly owner: State;
  readonly index: number;
  readonly scopeId: string;
}

/** Each region group's owner record, 0-based index and scope id, read while the groups are still groups. */
function regionsOf(
  diagram: StateDiagram,
  states: ReadonlyMap<Entity, State>,
  rootOwner: State,
): Map<Entity, RegionInfo> {
  const regions = new Map<Entity, RegionInfo>();
  for (const e of diagram.groups()) {
    if (!isConcurrentRegion(e)) continue;
    const parent = parentOf(e);
    const owner = parent.isRoot() ? rootOwner : stateOfGroup(states, parent);
    regions.set(e, { owner, index: regionNumberOf(e) - 1, scopeId: scopeIdOf(e) });
  }
  return regions;
}

/** The spec of an autonom owner whose last region was just resolved. */
function resolveOwnerWhenReady(ctx: DiagramCtx, owner: State): void {
  if (ctx.classify.kindOf.get(owner.id) === 'autonom' && regionsResolved(owner, ctx))
    ctx.resolvedAutonom.set(owner.id, buildAutonomSpec(owner, ctx));
}

/** A region's pass, then its owner's spec once every region of an autonom owner is resolved. */
function resolveRegion(ctx: DiagramCtx, region: RegionInfo): InkBox {
  const { owner, index } = region;
  // Code review: resolveRegion falls back to an empty region when the CONCn-derived index is outside
  // owner.concurrentRegions. Revisit if the AST can drop or reorder empty regions relative to the core diagram's
  // concurrent groups.
  const pass = buildConcurrentRegionPass(owner, index, owner.concurrentRegions[index] ?? [], ctx);
  ctx.resolvedRegions.set(region.scopeId, pass);
  resolveOwnerWhenReady(ctx, owner);
  return regionInk(pass, ctx.theme.shadowing ?? 0);
}

/** A concurrent owner's own pass (`GroupMakerState.java:121-125`), asked before its regions'. */
function resolveOwnPass(ctx: DiagramCtx, owner: State): InkBox {
  const pass = buildConcurrentOwnPass(owner, ctx);
  ctx.resolvedRegions.set(concurrentOwnPassKey(owner.id), pass);
  resolveOwnerWhenReady(ctx, owner);
  return regionInk(pass, ctx.theme.shadowing ?? 0);
}

/**
 * Each core pass's lines, for core `SvekEdge` to draw: the edge inputs are built once, from the unmoved pass, as
 * `SvekResult#drawAll` builds them on its first walk (the ink walk); every line then carries its pass's `moveDelta`
 * (`SvekEdgeLine#getDelta`), which `drawEdges` applies.
 */
class CorePassLines {
  private readonly inputs = new Map<SvekResult, ReadonlyMap<SvekEdgeLine, SvekEdgeInput>>();

  constructor(
    private readonly measurer: StringMeasurer,
    private readonly edgeCtx: Parameters<typeof edgeInputsOf>[1],
    private readonly pass: Pick<FlatSvekLines, 'names' | 'skinParam'>,
  ) {}

  /** `result`'s lines as they stand when called (`PassLinesOf`). */
  of(result: SvekResult): PassLinesOf {
    const bibliotekon = result.getDotStringFactory().getBibliotekon();
    let inputs = this.inputs.get(result);
    if (inputs === undefined) {
      inputs = edgeInputsOf(bibliotekon, this.edgeCtx);
      this.inputs.set(result, inputs);
    }
    const built = inputs;
    return () => flatLinesOf(bibliotekon, built, this.measurer, this.pass, result.getFrameCorrection());
  }
}

/**
 * Every pass's lines where the drawing puts them, in the root pass's frame: the root's, each autonom composite's by
 * its state id, and each concurrent owner's by region index (`StateNodeGeo.concurrentRegions` order: its own pass
 * when it has one, then its regions).
 */
export interface CompositeLines {
  readonly root: FlatSvekLines | undefined;
  readonly byNode: ReadonlyMap<string, FlatSvekLines>;
  readonly byRegion: ReadonlyMap<string, readonly (FlatSvekLines | undefined)[]>;
  /** A childless region's image, by its scope id: the `EntityImageState` its group was given
   *  (`GroupMakerState.java:113-114`). */
  readonly regionImages: ReadonlyMap<string, SvekNodeImage>;
}

/** A concurrent owner's passes as the walk meets them: its own, and each region's by 0-based index. */
interface OwnerPasses {
  own?: FlatSvekLines;
  readonly regions: Map<number, FlatSvekLines>;
}

/** The owner's passes in `concurrentRegions` order, `undefined` for a region with nothing in it. */
function regionLines(owner: State, passes: OwnerPasses): (FlatSvekLines | undefined)[] {
  const regions = owner.concurrentRegions.map((_, i) => passes.regions.get(i));
  return passes.own === undefined ? regions : [passes.own, ...regions];
}

/**
 * Each pass core drew, at the corner `drawU` draws it (`SvekResult#walkPasses`: the node's corner, then
 * `InnerStateAutonom`'s `(MARGIN, getSpaceYforURL)`, then `ConcurrentStates`' `separator.move` walk), with its lines
 * as they stand after every `moveDelta`.
 */
function compositeLinesOf(
  root: SvekResult,
  stringBounder: Parameters<SvekResult['walkPasses']>[2],
  read: { lines: CorePassLines; states: ReadonlyMap<Entity, State>; regions: ReadonlyMap<Entity, RegionInfo> },
): CompositeLines {
  let rootLines: FlatSvekLines | undefined;
  const byNode = new Map<string, FlatSvekLines>();
  const owners = new Map<State, OwnerPasses>();
  const ownerOf = (s: State): OwnerPasses => {
    const known = owners.get(s) ?? { regions: new Map() };
    owners.set(s, known);
    return known;
  };
  root.walkPasses(0, 0, stringBounder, (pass, x, y) => {
    if (!(pass instanceof SvekResult)) return;
    const group = pass.getTopParent();
    const placed = shiftFlatLines(read.lines.of(pass)(), x, y);
    const region = read.regions.get(group);
    if (group.isRoot()) rootLines = placed;
    else if (region !== undefined) {
      ownerOf(region.owner).regions.set(region.index, placed);
      // A region of a cluster owner is a leaf of the cluster's pass, drawn as its bare result (`regionLeaf`).
      byNode.set(region.scopeId, placed);
    } else {
      const s = stateOfGroup(read.states, group);
      if (s.concurrentRegions.length > 0) ownerOf(s).own = placed;
      else byNode.set(s.id, placed);
    }
  });
  const byRegion = new Map([...owners].map(([owner, passes]) => [owner.id, regionLines(owner, passes)] as const));
  return { root: rootLines, byNode, byRegion, regionImages: regionImagesOf(read.regions) };
}

/** Each region whose group core gave a leaf image and no pass. */
function regionImagesOf(regions: ReadonlyMap<Entity, RegionInfo>): Map<string, SvekNodeImage> {
  const images = new Map<string, SvekNodeImage>();
  for (const [group, region] of regions) {
    const image = group.getSvekImage();
    if (image !== undefined && isCoreLeafImage(image as SvekNodeImage))
      images.set(region.scopeId, image as SvekNodeImage);
  }
  return images;
}

/** `node` with its pass's lines, and its children's. */
function nodeWithLines(node: StateNodeGeo, lines: CompositeLines): StateNodeGeo {
  const own = lines.byNode.get(node.id);
  const leafImage = lines.regionImages.get(node.id);
  const regions = lines.byRegion.get(node.id);
  const children = node.children.map((c) => nodeWithLines(c, lines));
  const byId = new Map(children.map((c) => [c.id, c]));
  return {
    ...node,
    children,
    ...(own === undefined ? {} : { svekLines: own }),
    ...(leafImage === undefined ? {} : { leafImage }),
    ...(node.concurrentRegions === undefined
      ? {}
      : {
          concurrentRegions: node.concurrentRegions.map((r, i) => {
            const l = regions?.[i];
            return {
              ...r,
              children: r.children.map((c) => byId.get(c.id) ?? c),
              ...(l === undefined ? {} : { svekLines: l }),
            };
          }),
        }),
  };
}

/** The composite geometry with every pass's lines on the node or region that draws them (`CompositeLines`). */
export function withCompositeLines(geo: StateGeometry, lines: CompositeLines): StateGeometry {
  return {
    ...geo,
    states: geo.states.map((n) => nodeWithLines(n, lines)),
    ...(lines.root === undefined ? {} : { flatLines: lines.root }),
  };
}

/** What the composite driver hands `layoutComposite`: the root pass in state ids, as `buildTopLevelPass` returned. */
export type CompositePass = ReturnType<typeof buildTopLevelPass> & {
  readonly ctx: DiagramCtx;
  readonly lines: CompositeLines;
  /** The root pass core laid out (`getTextBlock`). */
  readonly root: SvekResult;
};

/** What the composite's passes share while core lays them out: the read-back inputs and the pass being read. */
interface CompositeRead {
  readonly names: ReadonlyMap<string, string>;
  readonly states: ReadonlyMap<Entity, State>;
  readonly regions: ReadonlyMap<Entity, RegionInfo>;
  readonly lines: CorePassLines;
  readonly stringBounder: StringBounder;
  // Code review: `current` is shared by minMaxOf and layoutPass and is correct only while layoutPass runs
  // synchronously inside the minMaxOf that set it. Revisit if a state builder calls calculateDimension on another pass
  // during resolveRegion/resolveOwnPass, or layoutPass becomes deferred.
  current: SvekResult | undefined;
}

/** The read-back of one pass: its lines, then the pass in state ids with its clusters' drawn boxes. */
function readCurrentPass(
  read: CompositeRead,
  passOf: WeakMap<PassAccumulator, CorePassLinesOf>,
  acc: PassAccumulator,
): DotLayoutResult {
  const current = read.current;
  if (current === undefined) throw new IllegalStateException('a state pass with no core pass');
  const of = read.lines.of(current);
  passOf.set(acc, { lines: of, unmovedInk: of().ink });
  const renamed = renamePass(current, acc, read.names);
  acc.drawnClusters = drawnClustersOf(current, acc, renamed, read.stringBounder);
  return renamed;
}

/** The `minMaxOf` seam: build the nested pass's composite with state's builders and answer its extent (D4). */
function minMaxSeamOf(read: CompositeRead, ctx: DiagramCtx): (result: SvekResult) => MinMax {
  return (result) => {
    const group = result.getTopParent();
    if (group.isRoot()) throw new IllegalStateException('the root pass has no extent of its own here');
    read.current = result;
    const region = read.regions.get(group);
    if (region !== undefined) return minMaxOfInk(resolveRegion(ctx, region));
    const s = stateOfGroup(read.states, group);
    if (s.concurrentRegions.length > 0) return minMaxOfInk(resolveOwnPass(ctx, s));
    const { spec, ink } = buildPlainAutonomPass(s, ctx);
    ctx.resolvedAutonom.set(s.id, spec);
    return minMaxOfInk(ink);
  };
}

/** The read-back inputs, taken before the driver's `overrideImage` rewrites the diagram's groups. */
function compositeReadOf(diagram: StateDiagram, ast: StateDiagramAST, measurer: StringMeasurer) {
  const names = entityNamesOf(diagram, ast);
  const states = statesByEntity(topStates(ast));
  const seams = svekDriverSeamsOf(measurer);
  const skinParam = diagram.getSkinParam();
  const lines = new CorePassLines(
    measurer,
    { diagramType: UpstreamDiagramType.STATE, skinParam, stringBounder: seams.stringBounder },
    { names, skinParam },
  );
  const regions = regionsOf(diagram, states, rootOwnerOf(ast));
  const read: CompositeRead = { names, states, regions, lines, stringBounder: seams.stringBounder, current: undefined };
  return { read, seams };
}

/**
 * Every pass of `ast.diagram` through the core driver; state's builders read each one back (module comment).
 * @see CucaDiagramFileMakerSvek.java:59-88
 */
export function layoutCompositeThroughCore(
  ast: StateDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): CompositePass {
  const diagram = ast.diagram;
  if (diagram === undefined) throw new IllegalStateException('a state layout without its parsed StateDiagram');
  // Code review: layoutState consumes ast.diagram (core overrideImage mutates it), so re-laying out the same AST is
  // unsupported. Revisit if a caller lays out one parsed AST twice (re-render, scale retry).
  const { read, seams: seams0 } = compositeReadOf(diagram, ast, measurer);
  const passOf = new WeakMap<PassAccumulator, CorePassLinesOf>();
  const ctx = newDiagramCtx(ast, theme, measurer, {
    layoutPass: (acc) => readCurrentPass(read, passOf, acc),
    passLines: (acc) => passOf.get(acc),
  });
  const seams = {
    ...seams0,
    leafImageOf: stateLeafImageOf(ast, { theme, measurer, skinParam: diagram.getSkinParam() }),
    minMaxOf: minMaxSeamOf(read, ctx),
  };
  const image = new CucaDiagramFileMakerSvek(diagram).getTextBlock(seams);
  if (!(image instanceof SvekResult)) throw new IllegalStateException('a composite state diagram with no svek pass');
  read.current = image;
  const top = buildTopLevelPass(ast, ctx);
  return { ...top, ctx, lines: compositeLinesOf(image, seams.stringBounder, read), root: image };
}
