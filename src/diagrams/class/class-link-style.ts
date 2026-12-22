/**
 * The merged styles a class diagram's links read (csq T12), stored on the records before layout, so the DOT reservation,
 * the ink walk and the renderer read one answer (`class-link-looks.ts`).
 *
 * The line, the head, the label and the cardinality fonts come from the *link*'s builder, the one current at its command
 * (`Link.java:93,130`); a later `skinparam` never reaches them, unlike an entity's. The label's wrap width, the
 * neighbourhood stubs and the qualifier box read the *diagram*'s, the last one.
 *
 * Upstream: `svek/SvekEdge.java:289-294,869-873,925-926`, `svek/GraphvizImageBuilder.java:116-125,261-275`,
 * `svek/SvekResult.java:76-80`, `svek/Kal.java:93-95`, `elk/MyElkEdge.java:140-145`.
 */
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import { getStyle as kalStyleOf } from '../../core/svek/KalStyle.js';
import { getArrowStyle, getCardinalityStyle } from '../../core/svek/SvekEdgeStyle.js';
import type { ClassDiagramAST, Relationship } from './ast.js';
import { CLASS_STYLE_NAME } from './class-style-builders.js';

/** The styles of one link. */
export interface LinkStyles {
  /** `getDefaultStyleDefinition(link.getStereotype())` on the link's builder: line, head, stroke and label font. */
  readonly arrow: StyledQuery;
  /** `getStyleArrowCardinality(link.getStereotype())` on the link's builder. */
  readonly cardinality: StyledQuery;
  /** The arrow query on the diagram's builder: the label's wrap width (`SvekEdge.java:289-294`). */
  readonly wrap: StyledQuery;
  /** The arrow query with no stereotype, on the diagram's builder (`SvekResult.java:76-80`). */
  readonly plain: StyledQuery;
  /**
   * The link precedes a declaration of its document. Its line and label read their own style before csq, whatever the
   * caller's theme said, and keep doing so (D4).
   */
  readonly beforeDeclaration: boolean;
}

/** `Kal#style` of each qualified end, by the record's own ends. */
export interface QualifierStyles {
  readonly from?: StyledQuery;
  readonly to?: StyledQuery;
}

/** `link.getStereotype()`; a record no core link backs keeps the labels it was given. */
function stereotypeOf(rel: Relationship): Stereotype | undefined {
  if (rel.link !== undefined) return rel.link.getStereotype();
  const tags = rel.stereotypeTags ?? [];
  return tags.length === 0 ? undefined : Stereotype.build(tags.map((tag) => `<<${tag}>>`).join(''));
}

/** `MyElkEdge#getStyle` (`MyElkEdge.java:140-145`), with the link's own stereotype. */
export function annotateArrowStrokes(ast: ClassDiagramAST, builder: StyleBuilder): void {
  for (const rel of ast.relationships) {
    const stroke = getArrowStyle(builder, CLASS_STYLE_NAME, stereotypeOf(rel))?.style.getStroke();
    if (stroke !== undefined) rel.arrowStroke = stroke;
  }
}

function linkStyles(rel: Relationship, own: StyleBuilder, diagram: StyleBuilder): LinkStyles | undefined {
  const stereotype = stereotypeOf(rel);
  const arrow = getArrowStyle(own, CLASS_STYLE_NAME, stereotype);
  const cardinality = getCardinalityStyle(own, CLASS_STYLE_NAME, stereotype);
  const wrap = getArrowStyle(diagram, CLASS_STYLE_NAME, stereotype);
  const plain = getArrowStyle(diagram, CLASS_STYLE_NAME, undefined);
  if (arrow === undefined || cardinality === undefined || wrap === undefined || plain === undefined) return undefined;
  // `class A implements B` carries no source line, and read the flat tiers before csq.
  const beforeDeclaration = rel.sourceLine !== undefined && own !== diagram;
  return { arrow, cardinality, wrap, plain, beforeDeclaration };
}

/** Every link's {@link LinkStyles}; `ownBuilder` is `link.getStyleBuilder()`. */
export function annotateLinkStyles(
  ast: ClassDiagramAST,
  diagram: StyleBuilder,
  ownBuilder: (rel: Relationship) => StyleBuilder | undefined,
): void {
  for (const rel of ast.relationships) {
    const own = ownBuilder(rel);
    const styles = own === undefined ? undefined : linkStyles(rel, own, diagram);
    if (styles !== undefined) rel.styles = styles;
  }
}

/** `new Kal(...)`'s `style`, with the stereotype and stereostyles of the qualified entity (`Kal.java:93-95`). */
export function annotateQualifierStyles(ast: ClassDiagramAST, diagram: StyleBuilder): void {
  const entities = new Map([...ast.namespaces, ...ast.classifiers].map((node) => [node.id, node.entity]));
  const styleOf = (id: string, qualifier: string | undefined): StyledQuery | undefined => {
    const entity = qualifier === undefined ? undefined : entities.get(id);
    return entity === undefined
      ? undefined
      : kalStyleOf(diagram, entity.getStereotype() ?? undefined, entity.getStereostyles());
  };
  for (const rel of ast.relationships) {
    const from = styleOf(rel.from, rel.fromQualifier);
    const to = styleOf(rel.to, rel.toQualifier);
    if (from === undefined && to === undefined) continue;
    rel.qualifierStyles = { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) };
  }
}
