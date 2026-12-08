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
import type { StateGeometry, StateNodeGeo } from '../../src/diagrams/state/state-geo-types.js';
import type { FlatSvekLines } from '../../src/diagrams/state/state-svek-lines.js';
import type { StateDiagramAST } from '../../src/diagrams/state/ast.js';
import type { StateDiagram } from '../../src/diagrams/state/StateDiagram.js';
import { statePlugin } from '../../src/diagrams/state/index.js';
import { entityNamesOf } from '../../src/diagrams/state/state-svek-composite.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../src/core/graph-layout.js';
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

/** A graph with every DOT id that names a state, `[*]`, note or special point renamed to its state id. */
function renamed(g: DotInputGraph, names: ReadonlyMap<string, string>): DotInputGraph {
  const id = (x: string): string => names.get(x) ?? x;
  return {
    ...g,
    nodes: g.nodes.map((n) => ({ ...n, id: id(n.id) })),
    edges: g.edges.map((e) => ({ ...e, from: id(e.from), to: id(e.to) })),
    ...(g.clusters === undefined
      ? {}
      : {
          clusters: g.clusters.map((c) => ({
            ...c,
            nodeIds: c.nodeIds.map(id),
            ...(c.portRanks === undefined
              ? {}
              : { portRanks: c.portRanks.map((r) => ({ ...r, nodeIds: r.nodeIds.map(id) })) }),
          })),
        }),
  };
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
  return graphs.map((g) => renamed(g, names));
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
  return graphs.map((g) => renamed(g, names));
}

/** One core-drawn line of a pass (ssd T10): its link's uid, its two entities' names, and `Link#isHidden`. */
export interface CoreLineFacts {
  readonly uid: string;
  readonly from: string;
  readonly to: string;
  readonly hidden: boolean;
}

/** The root pass's lines as core `SvekEdge` draws them (`StateGeometry.flatLines`), in `Bibliotekon#allLines` order. */
export function rootLinesOf(geo: StateGeometry): CoreLineFacts[] {
  return linesOf(geo.flatLines);
}

/** A nested pass's lines, hung on the node that draws them (`StateNodeGeo.svekLines`). */
export function nodeLinesOf(node: StateNodeGeo): CoreLineFacts[] {
  return linesOf(node.svekLines);
}

function linesOf(lines: FlatSvekLines | undefined): CoreLineFacts[] {
  return (lines?.bibliotekon.allLines() ?? []).map((line) => {
    const link = line.getLink();
    return {
      uid: link.getUid(),
      from: link.getEntity1().getName(),
      to: link.getEntity2().getName(),
      hidden: link.isHidden(),
    };
  });
}
