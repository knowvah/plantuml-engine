/**
 * cdd-T16/T16b (M7/E11): `skinparam groupInheritance` decor/dashed/
 * stroke-override resolution + the `allButSametails` contact-point
 * computation. Split out of `class-edge-geo.ts` (500-line hook cap) --
 * a pure move, `class-edge-geo.ts` imports every symbol below.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { ClassDiagramAST, Relationship } from './ast.js';
import type { LinkDecor } from './class-relationship-ast.js';
import { EDGE_DECORATION_MAP, type EdgeDecoration } from './class-dot-edges.js';
import { strokeForStyle, type SvekLinkStyle } from '../../core/svek/svek-edge-stroke.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { SametailGeo } from './class-geo-edge-extras.js';
import type { EdgeGeo } from './layout.js';

export { EDGE_DECORATION_MAP };

/** The ids of a page's bound records by entity: what `link.getEntity1()`/`getEntity2()` name in layout (cmc T10). */
export function recordIdsByEntity(ast: ClassDiagramAST): ReadonlyMap<Entity, string> {
  const ids = new Map<Entity, string>();
  for (const r of [...ast.classifiers, ...ast.namespaces]) if (r.entity !== undefined) ids.set(r.entity, r.id);
  return ids;
}

/** A link's two ends as record ids, in the core link's own order (`getEntity1()`, `getEntity2()`). */
export type LinkEndIds = readonly [string | undefined, string | undefined];

/** {@link LinkEndIds} of a record: none on a record built without a diagram. */
export function linkEndIds(rel: Relationship, ids: ReadonlyMap<Entity, string>): LinkEndIds {
  const link = rel.link;
  if (link === undefined) return [undefined, undefined];
  return [ids.get(link.getEntity1()), ids.get(link.getEntity2())];
}

/** The link's own `<<tag>>` labels, which a hand-built geometry's paints are looked up by. */
function strokeTags(rel: Relationship): Pick<EdgeGeo, 'stereotypeTags'> {
  return rel.stereotypeTags !== undefined && rel.stereotypeTags.length > 0
    ? { stereotypeTags: rel.stereotypeTags }
    : {};
}

/** `link.getColors()`, which wins over the style on a grouped link too (`SvekEdge.java:935-944`). */
function ownColor(rel: Relationship): Pick<EdgeGeo, 'colorOverride'> {
  return rel.colorOverride === undefined ? {} : { colorOverride: rel.colorOverride };
}

/** The two strokes a line falls back on (`SvekEdge.java:947-955`). */
export interface LineStroke {
  /** `styleLine.getStroke()`, a normal line's. */
  readonly suggested: UStroke;
  /** `skinParam.getThickness(LineParam.arrow, null)` (`skinparam arrowThickness`), any other line's. */
  readonly defaultThickness: number | undefined;
}

/** `linkType.getStroke3(isNormal() ? suggestedStroke : defaultThickness)`; the link's own thickness wins
 *  (`LinkType.java:245-256`). */
function strokeOf(style: SvekLinkStyle, ownThickness: number | undefined, line: LineStroke): UStroke {
  if (style === 'solid' && ownThickness === undefined) return line.suggested;
  return strokeForStyle(style, ownThickness ?? line.defaultThickness);
}

function strokeFields(stroke: UStroke): Pick<EdgeGeo, 'strokeWidth' | 'strokeDasharray'> {
  const dasharray = stroke.getDasharraySvg();
  return {
    strokeWidth: stroke.getThickness(),
    ...(dasharray === undefined ? {} : { strokeDasharray: dasharray }),
  };
}

/** The stroke a link draws with, and its own bracket colour and labels. */
export function buildStrokeOverride(
  rel: Relationship,
  dashed: boolean,
  line: LineStroke,
): Pick<EdgeGeo, 'strokeWidth' | 'strokeDasharray' | 'colorOverride' | 'stereotypeTags'> {
  const style = rel.lineStyleOverride ?? (dashed ? 'dashed' : 'solid');
  const stroke = strokeOf(style, rel.thicknessOverride, line);
  return {
    ...strokeFields(stroke),
    ...ownColor(rel),
    ...strokeTags(rel),
  };
}

/**
 * A grouped (`skinparam groupInheritance`) link whose graphviz edge was lost
 * has no start contact point; upstream NPEs there
 * (`dot/Neighborhood.java:72-80,151`), so the port fails the render too.
 *
 * @see dot/Neighborhood.java#drawU
 */
export class MissingSametailContactError extends Error {
  constructor(from: string, to: string) {
    super(`Cannot draw grouped inheritance: no route was found for the link ${from} -> ${to}`);
    this.name = 'MissingSametailContactError';
  }
}

/**
 * cdd-T16 (M7): `Link.java:238-239`'s `getSametail() != null` guard --
 * forces BOTH decors to `LinkDecor.NONE` and the style to
 * `LinkStyle.NORMAL()` (`decoration/LinkType.java:71-72`'s 2-arg ctor,
 * always solid); the link's `<<tag>>` and own colour survive (upstream reads
 * neither from `getType()`). `sametail` carries
 * the protected parent's classifier id (`ends[0]`,
 * upstream's `link.getEntity1()` -- `dot/DotData.java:126`) and its RAW
 * spline contact point (`normalizedPts[0]`, entity1's end -- mirrors
 * `SvekEdge#getStartContactPoint()`, `dot/Neighborhood.java:74-76`) for
 * `renderer-group.ts#renderGroupInheritanceNeighborhood`. `undefined`
 * when relationship index `i` is not grouped.
 */
export function groupInheritanceOverride(
  rel: Relationship,
  i: number,
  sametailByRelIndex: ReadonlyMap<number, string> | undefined,
  normalizedPts: ReadonlyArray<{ x: number; y: number }>,
  ends: LinkEndIds,
):
  | {
      dashed: false;
      decor: 'none';
      strokeExtra: Pick<EdgeGeo, 'stereotypeTags' | 'colorOverride'>;
      sametail?: SametailGeo;
    }
  | undefined {
  if (sametailByRelIndex?.has(i) !== true) return undefined;
  const strokeExtra = { ...strokeTags(rel), ...ownColor(rel) };
  const contact = normalizedPts[0];
  // aepp-T1g: `Neighborhood.drawU` (`dot/Neighborhood.java:72-80`) adds
  // `line.getStartContactPoint()` to `contactPoints` with NO null guard
  // (the `allButSametails` loop at `:95-98` has one). A sametail link graphviz
  // lost ("Pshortestpath failed") never gets a `dotPath`
  // (`svek/SvekEdge.java:618-626`, `solveLine` returns at `idx == -1`), so
  // `getStartContactPoint()` (`:1314-1316`) is null and `intersection(rect,
  // center, null)` throws (`Neighborhood.java:151`) -- the jar's crash page.
  // The port's lost edge is an empty point list (`dot-engine` result).
  if (contact === undefined) throw new MissingSametailContactError(rel.from, rel.to);
  const sametail = ends[0] !== undefined ? { parentId: ends[0], contact } : undefined;
  return { dashed: false, decor: 'none', strokeExtra, ...(sametail !== undefined ? { sametail } : {}) };
}

/**
 * cdd-T16b (E11, `Neighborhood.java:97-113`'s `allButSametails` loop):
 * for every OTHER link touching a protected leaf, upstream draws a plain
 * (non-triangle) stub from `rect ∩ (center, contact)` to `contact`, where
 * `contact = link.getEntity1() == leaf ? line.getStartContactPoint() :
 * line.getEndContactPoint()`. The caller passes the DRAWN path
 * (`class-ink-dot-path.ts#drawnEdgePoints`, cdd3-T32 E2-5): those getters
 * read `dotPath` after the decoration trim (`svek/SvekEdge.java:560-563`),
 * entity1 -> entity2 (`normalizeEdgePoints`). entity1's own
 * leaf is skipped when it's ALSO this edge's `grouped` parent -- Java's
 * `allButSametails.removeAll(sametailLinks)` already excludes that exact
 * pairing (drawn as the shared triangle instead); entity2's leaf carries
 * no such exclusion (a DIFFERENT leaf's own sametail set, if any).
 */
/** One end of {@link computeLeafContacts} -- `skip` is the "already
 *  consumed by this edge's OWN sametail group" exclusion, true only for
 *  the entity1 end (see the caller's own doc comment). */
function leafContactAt(
  leafId: string | undefined,
  point: { x: number; y: number } | undefined,
  protectedIds: ReadonlySet<string>,
  skip: boolean,
): SametailGeo | undefined {
  if (skip || leafId === undefined || point === undefined || !protectedIds.has(leafId)) return undefined;
  return { parentId: leafId, contact: point };
}

export function computeLeafContacts(
  ends: LinkEndIds,
  protectedIds: ReadonlySet<string> | undefined,
  grouped: ReturnType<typeof groupInheritanceOverride>,
  drawnPts: ReadonlyArray<{ x: number; y: number }>,
): SametailGeo[] | undefined {
  if (protectedIds === undefined || protectedIds.size === 0) return undefined;
  const start = leafContactAt(ends[0], drawnPts[0], protectedIds, grouped !== undefined);
  const end = leafContactAt(ends[1], drawnPts[drawnPts.length - 1], protectedIds, false);
  const out = [start, end].filter((c): c is SametailGeo => c !== undefined);
  return out.length > 0 ? out : undefined;
}

/**
 * The decor/dashed/stroke-override resolution `buildEdgeGeos` needs per
 * relationship, folded into one call so that function's own NLOC/CCN does
 * not grow with each new override this port adds. G2 N8/cdd-T6 A2a/M4's
 * dashed formula and G2 N30's decor swap (paired with `points[0]`/
 * `points[last]`, flipped together with `pts` when `normalizeEdgePoints`
 * reversed the array) move here verbatim; cdd-T16 (M7) adds the `grouped`
 * branch -- see {@link groupInheritanceOverride}.
 */
export interface ResolvedEdgeDecor {
  sourceDecor: LinkDecor;
  targetDecor: LinkDecor;
  dashed: boolean;
  strokeExtra: Pick<EdgeGeo, 'stereotypeTags' | 'strokeWidth' | 'strokeDasharray' | 'colorOverride'>;
}

/** G2 N8/cdd-T6 A2a/M4's dashed formula, split to its own one-liner --
 *  see {@link resolveEdgeDecor}'s own doc comment for the jar citation. */
function resolveDashed(rel: Relationship, decor: EdgeDecoration): boolean {
  return rel.dashed ?? rel.dashedBody ?? decor.dashed;
}

/** The pre-existing (pre-cdd-T16) resolution, unchanged -- split out so
 *  {@link resolveEdgeDecor}'s own `grouped` branch stays cheap to read. */
function resolveNormalEdgeDecor(
  rel: Relationship,
  decor: EdgeDecoration,
  matchesFromTo: boolean,
  line: LineStroke,
): ResolvedEdgeDecor {
  const dashed = resolveDashed(rel, decor);
  const fromDecor = rel.sourceDecor ?? decor.sourceDecor;
  const toDecor = rel.targetDecor ?? decor.targetDecor;
  return {
    sourceDecor: matchesFromTo ? fromDecor : toDecor,
    targetDecor: matchesFromTo ? toDecor : fromDecor,
    dashed,
    strokeExtra: buildStrokeOverride(rel, dashed, line),
  };
}

export function resolveEdgeDecor(
  rel: Relationship,
  decor: EdgeDecoration,
  matchesFromTo: boolean,
  grouped: ReturnType<typeof groupInheritanceOverride>,
  line: LineStroke,
): ResolvedEdgeDecor {
  if (grouped !== undefined) {
    const strokeExtra = { ...strokeFields(line.suggested), ...grouped.strokeExtra };
    return { sourceDecor: 'none', targetDecor: 'none', dashed: false, strokeExtra };
  }
  return resolveNormalEdgeDecor(rel, decor, matchesFromTo, line);
}
