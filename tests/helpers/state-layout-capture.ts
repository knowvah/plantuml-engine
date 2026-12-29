/**
 * ssd: what state's layout receives for a source rendered end to end (its AST with the parsed `StateDiagram`, the
 * theme and the measurer), captured by wrapping `statePlugin.layoutSync` for one `renderSync` and restoring it.
 * Tests use it to feed core classes the inputs state's own copies see. The layout itself does not run: the core
 * driver's `CucaDiagramSimplifierState` overrides the diagram's autarkic groups in place (ssd T10), and a test
 * needs the diagram as parsed.
 */
import { renderSync } from '../../src/index.js';
import { withJarCompatibleStyleInput } from '../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { Theme } from '../../src/core/theme.js';
import type { Entity } from '../../src/core/abel/Entity.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import { getSpecialPointId } from '../../src/core/svek/Cluster.js';
import { SvekResult } from '../../src/core/svek/SvekResult.js';
import type { State, StateDiagramAST } from '../../src/diagrams/state/ast.js';
import type { StateDiagram } from '../../src/diagrams/state/StateDiagram.js';
import { layoutState as layoutStateOf, statePlugin, type StateLayout } from '../../src/diagrams/state/index.js';
import { scopeIdOf } from '../../src/diagrams/state/state-scopes.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../src/core/graph-layout.js';
import { graphRenamed } from './dot-graph-names.js';
import { fixtureIncludeStore } from './fixture-include-store.js';

export interface StateLayoutCapture {
  readonly ast: StateDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

type LayoutSync = NonNullable<typeof statePlugin.layoutSync>;

/** Ends the render once the layout's inputs are captured. */
const CAPTURED = 'state layout captured';

/**
 * The last state layout call of rendering `source`, or `undefined` when none ran (an error page). With `runLayout`
 * the layout runs (and its graphs reach a layout observer); a flat diagram's is left as parsed.
 */
export function captureStateLayout(source: string, runLayout = false): StateLayoutCapture | undefined {
  const plugin = statePlugin as { layoutSync?: LayoutSync };
  const orig = plugin.layoutSync!;
  let captured: StateLayoutCapture | undefined;
  plugin.layoutSync = (ast: StateDiagramAST, theme: Theme, measurer: StringMeasurer) => {
    captured = { ast, theme, measurer };
    if (runLayout) return orig(ast, theme, measurer);
    throw new Error(CAPTURED);
  };
  try {
    renderSync(
      source,
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
      }),
    );
  } catch {
    // Code review: `captureStateLayout` swallows all render errors and callers non-null-assert the result, so a bad source fails with a TypeError rather than its real error. Revisit if a capture-based test starts failing with "cannot read properties of undefined".
    // The capture's own stop, or an error page: the capture, if any, stands.
  } finally {
    plugin.layoutSync = orig;
  }
  return captured;
}

/** The id the tests name root's `[*]` start by. */
export const INITIAL_ID = '__initial__';
/** The id the tests name root's `[*]` end by. */
export const FINAL_ID = '__final__';

/** The id the tests name a group's special point by. */
export function zaentId(compositeId: string): string {
  return `__zaent_${compositeId}`;
}

/** The ids the tests name the `[*]` circles of one scope by. */
export function scopedPseudoIds(scopeId: string): { initialId: string; finalId: string } {
  return scopeId === ''
    ? { initialId: INITIAL_ID, finalId: FINAL_ID }
    : { initialId: `__init_${scopeId}`, finalId: `__final_${scopeId}` };
}

const PSEUDO_KIND: Partial<Record<LeafType, 'initialId' | 'finalId'>> = {
  [LeafType.CIRCLE_START]: 'initialId',
  [LeafType.CIRCLE_END]: 'finalId',
};

/** A `[*]` leaf's scoped pseudo id, or undefined for any other leaf. */
function pseudoIdOf(e: Entity): string | undefined {
  const leafType = e.getLeafType();
  const kind = leafType === undefined ? undefined : PSEUDO_KIND[leafType];
  return kind === undefined ? undefined : scopedPseudoIds(scopeIdOf(e.getParentContainer()!))[kind];
}

/** The names one non-root entity contributes: a group's node and special point, or a `[*]` leaf's pseudo id. */
function addEntityNames(names: Map<string, string>, e: Entity): void {
  if (e.isGroup()) {
    names.set(e.getUid(), scopeIdOf(e));
    names.set(getSpecialPointId(e), zaentId(scopeIdOf(e)));
    return;
  }
  const pseudoId = pseudoIdOf(e);
  if (pseudoId !== undefined) names.set(e.getUid(), pseudoId);
}

/** Every state record, depth first: a state, then its children, then its concurrent regions' states. */
function allStates(states: readonly State[]): State[] {
  return states.flatMap((s) => [s, ...allStates(s.children), ...s.concurrentRegions.flatMap(allStates)]);
}

/**
 * Each DOT id a core pass can name, by the readable id the tests assert on: a state's or a note's AST id, a group's
 * scope id, `__zaent_<scope>` for its special point and `__init_<scope>`/`__final_<scope>` for a `[*]` circle. Read
 * before the driver runs, which rewrites the diagram.
 */
export function entityNamesOf(diagram: StateDiagram, ast: StateDiagramAST): Map<string, string> {
  const names = new Map<string, string>();
  for (const quark of diagram.quarks()) {
    const e = quark.getData();
    if (e !== undefined && !e.isRoot()) addEntityNames(names, e);
  }
  const top = ast.rootRegions === undefined ? ast.states : [...ast.states, ...ast.rootRegions.flat()];
  for (const s of allStates(top)) if (s.entity !== undefined) names.set(s.entity.getUid(), s.id);
  for (const n of ast.notes ?? []) if (n.entity !== undefined) names.set(n.entity.getUid(), n.id);
  return names;
}

/** The parsed diagram an AST from `parseState` carries. */
function diagramOf(ast: StateDiagramAST): StateDiagram {
  if (ast.diagram === undefined) throw new Error('a state AST without its parsed StateDiagram');
  return ast.diagram;
}

/**
 * The passes the core driver lays out for `source` (ssd T10), in the order it lays them out, each with its node ids
 * in state ids (`entityNamesOf`, read before the driver rewrites the diagram).
 */
export function captureStatePasses(
  source: string,
  measurer: StringMeasurer = new DeterministicMeasurer(),
): DotInputGraph[] {
  const plugin = statePlugin as { layoutSync?: LayoutSync };
  const orig = plugin.layoutSync!;
  const graphs: DotInputGraph[] = [];
  let names: ReadonlyMap<string, string> = new Map();
  plugin.layoutSync = (ast: StateDiagramAST, theme: Theme, measurer: StringMeasurer) => {
    names = entityNamesOf(diagramOf(ast), ast);
    return orig(ast, theme, measurer);
  };
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    renderSync(source, { measurer });
  } finally {
    setLayoutInputObserver(undefined);
    plugin.layoutSync = orig;
  }
  return graphs.map((g) => graphRenamed(g, names));
}

/** The passes `layout` lays out for `ast` (already carrying its diagram), in state ids, as `captureStatePasses`. */
export function captureAstPasses(ast: StateDiagramAST, layout: () => void): DotInputGraph[] {
  const names = entityNamesOf(diagramOf(ast), ast);
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    layout();
  } finally {
    setLayoutInputObserver(undefined);
  }
  return graphs.map((g) => graphRenamed(g, names));
}

/** One core-drawn line of a pass (ssd T10): its link's uid, its two entities' names, and `Link#isHidden`. */
export interface CoreLineFacts {
  readonly uid: string;
  readonly from: string;
  readonly to: string;
  readonly hidden: boolean;
}

/** The root pass's lines as core `SvekEdge` draws them, in `Bibliotekon#allLines` order. */
export function rootLinesOf(layout: StateLayout): CoreLineFacts[] {
  if (!(layout.textBlock instanceof SvekResult)) throw new Error('a state layout whose text block is no SvekResult');
  return layout.textBlock
    .getDotStringFactory()
    .getBibliotekon()
    .allLines()
    .map((line) => {
      const link = line.getLink();
      return {
        uid: link.getUid(),
        from: link.getEntity1().getName(),
        to: link.getEntity2().getName(),
        hidden: link.isHidden(),
      };
    });
}

/** The plugin's layout with the theme a test already holds: the maker's text block for `ast`. */
export function layoutState(ast: StateDiagramAST, _theme: Theme, measurer: StringMeasurer): StateLayout {
  return layoutStateOf(ast, measurer);
}

/** The plugin's render of a layout: core's export of the text block. */
export function renderState(layout: StateLayout, theme: Theme): ReturnType<typeof statePlugin.render> {
  return statePlugin.render(layout, theme);
}
