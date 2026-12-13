/**
 * A hand-built or parsed description AST laid out, with what core draws of its lines read back by entity name. The
 * geometry carries the solved pass (`DescriptionGeometry.lines`, dsd T13), whose lines core `SvekEdge` draws.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { DotInputGraph } from '../../src/core/graph-layout.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { SvekEdgeInput } from '../../src/core/svek/SvekEdge.js';
import type { SvekEdgeLine } from '../../src/core/svek/svek-edge-line.js';
import type { Theme } from '../../src/core/theme.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../src/diagrams/description/ast.js';
import { layoutDescription, type DescriptionGeometry } from '../../src/diagrams/description/layout.js';
import { renderSync, type RenderOptions } from '../../src/index.js';
import { captureGraphs } from './capture-graphs.js';
import { withDescriptionModel } from './description-model.js';
import { graphRenamed } from './dot-graph-names.js';

/** One line of the pass, where it is drawn. */
export interface LaidOutEdge {
  readonly uid: string;
  readonly from: string;
  readonly to: string;
  readonly points: readonly { readonly x: number; readonly y: number }[];
  /** `LinkType#getStyle()`'s name, in lower case. */
  readonly style: string;
  /** The decor at `to`, then the one at `from` (`LinkType#getDecor1/2`). */
  readonly headDecor: string | undefined;
  readonly tailDecor: string | undefined;
  readonly label?: { readonly text: string; readonly x: number; readonly y: number };
  readonly stereotype?: string;
  readonly note?: { readonly text: string; readonly position: string };
  readonly hidden?: true;
  /** Core folded the link into its note (`Link#isOpale`): the note's connector stands for it. */
  readonly opale?: true;
  readonly input: SvekEdgeInput;
}

function labelOf(line: SvekEdgeLine, input: SvekEdgeInput): Pick<LaidOutEdge, 'label'> {
  const { label } = input;
  if (label === undefined) return {};
  const text = [...line.getLink().getLabel()].join('\n');
  return { label: { text, x: label.x + line.getDelta().x, y: label.y + line.getDelta().y } };
}

/** The AST's names for the entities: a scoped id keeps the written one. */
function namesOf(nodes: readonly DescriptiveNode[], out = new Map<Entity, string>()): Map<Entity, string> {
  for (const node of nodes) {
    if (node.entity !== undefined) out.set(node.entity, node.id);
    namesOf(node.children, out);
  }
  return out;
}

/** The lines of `geo`'s pass, in `Bibliotekon#allLines` order. */
export function edgesOf(geo: DescriptionGeometry): LaidOutEdge[] {
  const { lines } = geo;
  if (lines === undefined) return [];
  return lines.bibliotekon.allLines().map((line) => {
    const link = line.getLink();
    const input = lines.inputs.get(line)!;
    const delta = line.getDelta();
    const stereotype = link.getStereotype()?.getMultipleLabels().join('\n');
    const note = link.getNote();
    return {
      uid: link.getUid(),
      from: link.getEntity1().getName(),
      to: link.getEntity2().getName(),
      points: input.points.map((p) => ({ x: p.x + delta.x, y: p.y + delta.y })),
      style: String(link.getType().getStyle()).split('(')[0]!.toLowerCase(),
      headDecor: input.headDecor,
      tailDecor: input.tailDecor,
      ...labelOf(line, input),
      ...(stereotype === undefined ? {} : { stereotype }),
      ...(note === undefined
        ? {}
        : { note: { text: [...note.getDisplay()].join('\n'), position: note.getPosition() } }),
      ...(link.isHidden() ? { hidden: true as const } : {}),
      ...(line.isOpale() ? { opale: true as const } : {}),
      input,
    };
  });
}

export type LaidOutDescription = DescriptionGeometry & { readonly edges: LaidOutEdge[] };

/** `ast` laid out, its core model built first when it has none. */
export function layOut(ast: DescriptionDiagramAST, theme: Theme, measurer: StringMeasurer): LaidOutDescription {
  const geo = layoutDescription(ast.diagram === undefined ? withDescriptionModel(ast) : ast, theme, measurer);
  return { ...geo, edges: edgesOf(geo) };
}

/** The DOT names of every entity (its uid, and a group's special point `za<uid>`) by the written id. */
function dotNames(ast: DescriptionDiagramAST): Map<string, string> {
  const out = new Map<string, string>();
  for (const [entity, name] of namesOf(ast.nodes)) {
    out.set(entity.getUid(), name);
    out.set(`za${entity.getUid()}`, `za${name}`);
  }
  return out;
}

/** The graph `ast`'s layout hands `layoutGraph`, its nodes named by the AST; undefined when none is laid out. */
export function graphOf(ast: DescriptionDiagramAST, theme: Theme, measurer: StringMeasurer): DotInputGraph | undefined {
  const withModel = ast.diagram === undefined ? withDescriptionModel(ast) : ast;
  const names = dotNames(withModel);
  const captured = captureGraphs(() => {
    layoutDescription(withModel, theme, measurer);
  }).at(-1);
  return captured === undefined ? undefined : graphRenamed(captured, names);
}

/** Every graph rendering `source` hands `layoutGraph`, in order, its nodes named as the DOT names them (by uid). */
export function graphsOfSource(source: string, options: RenderOptions = {}): DotInputGraph[] {
  return captureGraphs(() => {
    renderSync(source, { measurer: new DeterministicMeasurer(), ...options });
  });
}

/** The title table of each cluster, parents first in declaration order; undefined for `label=""`. */
export function titleTablesOf(
  ast: DescriptionDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): ({ readonly width: number; readonly height: number } | undefined)[] {
  return (graphOf(ast, theme, measurer)?.clusters ?? []).map((c) =>
    c.titleTableWidth === undefined ? undefined : { width: c.titleTableWidth, height: c.titleTableHeight! },
  );
}
