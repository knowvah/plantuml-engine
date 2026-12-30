/**
 * csd: what the class engine solved, for tests that assert on the graph, a line or a leaf by its name. The core model
 * keys everything by uid, and layout runs on that model alone, so a hand-built `ClassDiagramAST` is written out as the
 * source it stands for and parsed.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { DotInputCluster, DotInputGraph } from '../../src/core/graph-layout.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { SvekEdgeInput } from '../../src/core/svek/svek-edge-drawing-input.js';
import type { Point2D } from '../../src/core/klimt/UTranslate.js';
import { defaultTheme, type Theme } from '../../src/core/theme.js';
import {
  type ClassDiagramAST,
  type Classifier,
  type ClassNote,
  type MapRow,
  type Member,
  type Namespace,
  type NotePosition,
  type Relationship,
  type Visibility,
} from '../../src/diagrams/class/ast.js';
import type { ClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import type { UnboundAST } from '../../src/diagrams/class/class-page-finish.js';
import { layoutClass, type ClassGeometry } from './class-layout.js';
import { captureGraphs } from './capture-graphs.js';
import { parseClassLines } from './class-parse.js';

/** The value `BodierMap` keeps for a `key *-> dest` row (`map.put(..., "\0")`, `BodierMap.java:79`). */
export const MAP_POINT_SENTINEL = '\0';

/** A hand-written member line: the record plus the visibility character, modifiers and type separator of the line. */
export interface WrittenMember extends Member {
  visibility?: Visibility;
  isStatic?: boolean;
  isAbstract?: boolean;
  /** The line starts with {@link visibility}. */
  visibilityExplicit?: boolean;
  typeSeparator?: string;
}

/** A hand-written map row: `key => value`, or `key *-> linkedCode` when the value is the point sentinel. */
export interface WrittenMapRow extends MapRow {
  value?: string;
  linkedCode?: string;
}

/** A hand-written declaration: the record plus what a parsed one keeps only on its core entity. */
export interface WrittenClassifier extends Omit<Classifier, 'members' | 'rows'> {
  members: WrittenMember[];
  rows?: WrittenMapRow[];
  /** A descriptive element's keyword (`allowmixing`). */
  usymbol?: string;
  typeParams?: string[];
  stereotype?: string;
  color?: string;
  /** Written with an empty body. */
  collapsedGroup?: boolean;
}

/** A hand-written note: `note <position> of <target>` when it has a target, else `note as <id>`. */
export interface WrittenNote extends ClassNote {
  target?: string;
  position?: NotePosition;
  text?: string;
}

/** A hand-built page before a diagram backs it (`withClassModel`). */
export type WrittenUnboundAST = Omit<UnboundAST, 'classifiers'> & { classifiers: WrittenClassifier[] };

/**
 * The arrows these helpers write and read back, by what they mean: a triangle is an extension (dashed: an
 * implementation), then a composition, then an aggregation; with none of those a solid line is an association, a dashed
 * one a dependency when it has an arrow and a usage when it has none.
 */
export type RelationshipType =
  | 'extension' // <|--
  | 'implementation' // <|..
  | 'composition' // *--
  | 'aggregation' // o--
  | 'dependency' // ..>
  | 'association' // -->
  | 'usage'; // ..

/** A hand-written relationship line: the record plus what only the source and the core `Link` hold. */
export interface WrittenRelationship extends Relationship {
  /** The arrow written; an association when absent. */
  type?: RelationshipType;
  readonly label?: string;
  readonly fromMultiplicity?: string;
  readonly toMultiplicity?: string;
  /** The body is dotted, whatever `type` implies. */
  readonly dashed?: boolean;
  readonly invis?: boolean;
  /** `to` is written first, so it is the link's entity 1. */
  readonly reversed?: boolean;
}

/** A hand-built AST, standing for the source {@link sourceOf} writes it as. */
export interface WrittenAST extends Omit<
  ClassDiagramAST,
  'classifiers' | 'notes' | 'relationships' | 'pages' | 'diagram'
> {
  classifiers: WrittenClassifier[];
  notes: WrittenNote[];
  /** Set on what the parser returned, which is taken as it is. */
  diagram?: ClassDiagram;
  relationships: WrittenRelationship[];
  pages?: WrittenAST[];
}

const ARROWS: Readonly<Record<RelationshipType, readonly [forward: string, backward: string]>> = {
  extension: ['--|>', '<|--'],
  implementation: ['..|>', '<|..'],
  composition: ['*--', '--*'],
  aggregation: ['o--', '--o'],
  dependency: ['..>', '<..'],
  association: ['-->', '<--'],
  usage: ['..', '..'],
};

function memberLine(m: WrittenMember): string {
  const modifiers = `${m.isStatic === true ? '{static} ' : ''}${m.isAbstract === true ? '{abstract} ' : ''}`;
  const visibility = `${modifiers}${m.visibilityExplicit === true ? m.visibility : ''}`;
  if (m.rawDisplay !== undefined) return `${visibility}${m.rawDisplay}`;
  const params = m.params === undefined ? '' : `(${m.params.join(', ')})`;
  const type = m.type === undefined ? '' : `${m.typeSeparator ?? ': '}${m.type}`;
  return `${visibility}${m.name}${params}${type}`;
}

function mapRowLine({ key, value, linkedCode }: WrittenMapRow): string {
  return value === MAP_POINT_SENTINEL ? `${key} *-> ${linkedCode ?? key}` : `${key} => ${value}`;
}

/** An object's `name = value` field, whose record splits it as a class member's name and type. */
function fieldLine(m: WrittenMember): string {
  return m.rawDisplay === undefined && m.type !== undefined
    ? memberLine({ ...m, typeSeparator: ' = ' })
    : memberLine(m);
}

function classifierLines(c: WrittenClassifier): string[] {
  const keyword = c.usymbol ?? (c.kind === 'association' ? '<>' : c.kind);
  const typeParams = c.typeParams ?? [];
  const generic = typeParams.length === 0 ? '' : `<${typeParams.join(', ')}>`;
  const plain = c.display === c.id || c.kind === 'association';
  const name = plain ? `${c.id}${generic}` : `"${c.display}${generic}" as ${c.id}`;
  const stereotype = c.stereotype === undefined ? '' : ` <<${c.stereotype}>>`;
  const head = `${keyword} ${name}${stereotype}${c.color === undefined ? '' : ` ${c.color}`}`;
  const body = [...c.members.map(c.kind === 'object' ? fieldLine : memberLine), ...(c.rows ?? []).map(mapRowLine)];
  return body.length === 0 && c.kind !== 'map' && c.collapsedGroup !== true ? [head] : [`${head} {`, ...body, '}'];
}

function namespaceLines(ns: Namespace, ast: WrittenAST): string[] {
  const name = ns.display === ns.id ? ns.id : `"${ns.display}" as ${ns.id}`;
  return [
    `package ${name} {`,
    ...ast.namespaces.filter((n) => n.parentId === ns.id).flatMap((n) => namespaceLines(n, ast)),
    ...ast.classifiers.filter((c) => ns.classifiers.includes(c.id)).flatMap(classifierLines),
    '}',
  ];
}

function relationshipLine(r: WrittenRelationship): string {
  const [forward, backward] = ARROWS[r.type ?? 'association'];
  const reversed = r.reversed === true;
  const undashed = reversed ? backward : forward;
  const styled = r.dashed === undefined ? undashed : undashed.replace(/[-.]{2}/, r.dashed ? '..' : '--');
  const arrow = r.invis === true ? styled.replace(/([-.])/, '$1[hidden]') : styled;
  const end = (id: string, port?: string): string => (port === undefined ? id : `${id}::${port}`);
  const quoted = (text?: string): string => (text === undefined ? '' : `"${text}" `);
  const qualifier = (text?: string): string => (text === undefined ? '' : `[${text}] `);
  const from = [end(r.from, r.fromPort), `${quoted(r.fromMultiplicity)}${qualifier(r.fromQualifier)}`] as const;
  const to = [end(r.to, r.toPort), `${quoted(r.toMultiplicity)}${qualifier(r.toQualifier)}`] as const;
  const [tail, head] = reversed ? [to, from] : [from, to];
  const label = r.label === undefined ? '' : ` : ${r.label}`;
  return `${tail[0]} ${tail[1]}${arrow} ${head[1]}${head[0]}${label}`;
}

function noteLines(n: WrittenNote): string[] {
  const where = n.target === undefined ? `note as ${n.id}` : `note ${n.position ?? 'right'} of ${n.target}`;
  return [where, ...(n.text ?? '').split('\n'), 'end note'];
}

/** The class source `ast` stands for, `commands` last. */
export function sourceOf(ast: WrittenAST, commands: readonly string[] = []): string[] {
  const [, ...later] = ast.pages ?? [ast];
  return [...pageLines(ast), ...later.flatMap((page) => ['newpage', ...pageLines(page)]), ...commands];
}

/** A map's linked row wrote this relationship itself. */
function isRowLink(r: Relationship, ast: WrittenAST): boolean {
  const map = ast.classifiers.find((c) => c.id === r.from);
  return map?.rows?.some((row) => row.value === MAP_POINT_SENTINEL && row.linkedCode === r.to) === true;
}

function pageLines(ast: WrittenAST): string[] {
  const grouped = new Set(ast.namespaces.flatMap((ns) => ns.classifiers));
  const isGroup = (id: string): boolean => ast.namespaces.some((ns) => ns.id === id);
  return [
    ...(ast.classifiers.some((c) => c.usymbol !== undefined) ? ['allowmixing'] : []),
    ...ast.classifiers.filter((c) => !grouped.has(c.id) && !isGroup(c.id)).flatMap(classifierLines),
    ...ast.namespaces.filter((ns) => ns.parentId === undefined).flatMap((ns) => namespaceLines(ns, ast)),
    ...ast.notes.flatMap(noteLines),
    ...ast.relationships.filter((r) => !isRowLink(r, ast)).map(relationshipLine),
  ];
}

const isParsed = (ast: WrittenAST): ast is ClassDiagramAST => ast.diagram !== undefined;

/** `ast` as the parser builds it, with its core diagram; `commands` are further source lines. */
export function asParsed(ast: WrittenAST, commands: readonly string[] = []): ClassDiagramAST {
  if (isParsed(ast)) return ast;
  const { scale, sprites, annotations, layoutEngine } = ast;
  const kept = Object.fromEntries(
    Object.entries({ scale, sprites, annotations, layoutEngine }).filter(([, value]) => value !== undefined),
  );
  const parsed = Object.assign(parseClassLines(...sourceOf(ast, commands)), kept);
  // The export reads the diagram's own (`class-page-finish.ts`), which the parse set from the lines alone.
  if (scale !== undefined) parsed.diagram.scale = scale;
  if (annotations !== undefined) parsed.diagram.annotations = annotations;
  return parsed;
}

type LayoutRest = Parameters<typeof layoutClass> extends [unknown, ...infer Rest] ? Rest : never;

/** `layoutClass` on what `ast` parses to. */
export const layoutAst = (ast: WrittenAST, ...rest: LayoutRest): ClassGeometry => layoutClass(asParsed(ast), ...rest);

/** A line of a solved page, by the names its `Link` holds. */
export interface SolvedLink {
  readonly from: string;
  readonly to: string;
  readonly uid: string;
  readonly label: string | undefined;
  readonly dashed: boolean;
  /** `isInvis()` or `isHidden()`: only its empty group is written, or nothing at all. */
  readonly hidden: boolean;
  /** The line is a note's own outline and draws nothing itself (`SvekEdge.java:882-883`). */
  readonly opale: boolean;
  readonly points: readonly Point2D[];
  readonly input: SvekEdgeInput;
}

/** The lines of `geo` that core draws, page by page, in link order. */
export function solvedLinks(geo: ClassGeometry): SolvedLink[] {
  return (geo.passes ?? []).flatMap((pass) =>
    [...(pass?.inputs ?? [])].map(([line, input]) => {
      const link = line.getLink();
      const label = link.getLabel();
      return {
        from: input.from,
        to: input.to,
        uid: input.uid,
        label: label.size() === 0 ? undefined : [...label].map(String).join('\n'),
        dashed: !link.getType().getStyle().isNormal(),
        hidden: link.isInvis() || link.isHidden(),
        opale: line.isOpale(),
        points: input.points,
        input,
      };
    }),
  );
}

/** The record id of each entity: what the retired layout named its nodes after. */
export function idsByUid(ast: ClassDiagramAST): ReadonlyMap<string, string> {
  const { diagram } = ast;
  const all: readonly Entity[] = [...diagram.leafs(), ...diagram.groups()];
  const records = [...ast.classifiers, ...ast.namespaces, ...ast.notes].flatMap((r) =>
    r.entity === undefined ? [] : [[r.entity.getUid(), r.id] as const],
  );
  return new Map([...all.map((e) => [e.getUid(), e.getName()] as const), ...records]);
}

/** `graph` with each node an entity drew named after its record, in the nodes, the edges and the clusters. */
export function namedGraph(ast: ClassDiagramAST, graph: DotInputGraph): DotInputGraph {
  const ids = idsByUid(ast);
  const name = (uid: string): string => {
    const anchored = uid.startsWith('za') ? ids.get(uid.slice(2)) : undefined;
    return anchored === undefined ? (ids.get(uid) ?? uid) : `zaent-${anchored}`;
  };
  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({ ...n, id: name(n.id) })),
    edges: graph.edges.map((e) => ({ ...e, from: name(e.from), to: name(e.to) })),
    ...(graph.clusters === undefined ? {} : { clusters: graph.clusters.map((c) => namedCluster(c, name)) }),
  };
}

function namedCluster(c: DotInputCluster, name: (uid: string) => string): DotInputCluster {
  const ranks = c.portRanks?.map((rank) => ({
    ...rank,
    nodeIds: rank.nodeIds.map(name),
    ...(rank.below === undefined
      ? {}
      : { below: { contentIds: rank.below.contentIds.map(name), portoutIds: rank.below.portoutIds.map(name) } }),
  }));
  return {
    ...c,
    nodeIds: c.nodeIds.map(name),
    ...(ranks === undefined ? {} : { portRanks: ranks }),
    ...(c.portAnchorId === undefined ? {} : { portAnchorId: name(c.portAnchorId) }),
  };
}

/** The title table of the first cluster `lines` open (`ClusterHeader.java:78-94`), as the DOT holds it. */
export function titleTableOf(
  lines: readonly string[],
  theme?: Theme,
  measurer?: StringMeasurer,
): { readonly width: number; readonly height: number } {
  const [cluster] = classGraphOf(parseClassLines(...lines), theme, measurer).clusters ?? [];
  if (cluster?.titleTableWidth === undefined) throw new Error('no cluster with a title table');
  return { width: cluster.titleTableWidth, height: cluster.titleTableHeight! };
}

/** The first graph `ast` is laid out as, its nodes named; `ast` may be hand-built. */
export function classGraphOf(
  ast: WrittenAST,
  theme: Theme = defaultTheme,
  measurer: StringMeasurer = new DeterministicMeasurer(),
): DotInputGraph {
  const parsed = asParsed(ast);
  const [graph] = captureGraphs(() => layoutClass(parsed, theme, measurer));
  if (graph === undefined) throw new Error('no graph was laid out');
  return namedGraph(parsed, graph);
}
