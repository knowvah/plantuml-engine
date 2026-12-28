/**
 * The merged styles description's own renderers still read: a note's (#304 moves it) and a link's. Every other leaf's
 * image is core's and reads its styles itself (`GeneralImageBuilder`, #303).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageNote.java:102, 187-190
 */
import { StyleQueries } from '../../core/style/StyleQueries.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { SName } from '../../core/style/SName.js';
import type { Style } from '../../core/style/Style.js';
import { checkedStyleBuilder } from '../../core/style/checked-style-builder.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { linkStylesOf, styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { DescriptiveLink, DescriptiveNode } from './ast.js';
import { rawStereotypeLabels } from './parse-helpers.js';

/** Re-exported for this engine's own importers; the bodies live in `core/style/style-reads.ts`. */
export { linkStylesOf, styleFont, stylePaint };

/** `DiagramType#getStyleName` for a description diagram. @see core/DiagramType.java:250-251 */
const STYLE_NAME: SName = 'componentDiagram';

/** The style a note reads. Absent where the builder has no answer. */
export interface DescriptionEntityStyle {
  /** `EntityImageNote#getStyleQuery`, EntityImageNote.java:187-190. */
  readonly note?: Style;
}

/** `entity.getStereotype()` (dsq D2); a node with no entity (a hand-built test AST) reads its record's labels. */
function stereotypeOf(node: Pick<DescriptiveNode, 'entity' | 'stereotype'>): Stereotype | undefined {
  if (node.entity !== undefined) return node.entity.getStereotype();
  const labels = node.stereotype === undefined ? undefined : rawStereotypeLabels(node.stereotype);
  return labels === undefined || labels.length === 0 ? undefined : Stereotype.build(labels.join(''));
}

/**
 * Stores each note's style on its node: `NOTE` with the stereotype, on the diagram's last builder
 * (`getSkinParam().getCurrentStyleBuilder()`, `EntityImageNote.java:102, 187-190`). A node with no entity (a hand-built
 * test AST) reads `builderAt()`. The AST is this render's own.
 */
export function annotateEntityStyles(
  nodes: readonly DescriptiveNode[],
  builderAt: (generation?: number) => StyleBuilder | undefined,
): void {
  for (const node of nodes) {
    // Code review: annotateEntityStyles recurses once per nesting level of the parsed description tree
    // (pre-existing). A pathologically deep package nesting from untrusted source would throw RangeError, though the
    // layout recursion overflows first. Revisit if a nesting-depth limit is added to the description parser, or if
    // the layout walk becomes iterative.
    annotateEntityStyles(node.children, builderAt);
    if (node.symbol !== 'note') continue;
    const entity = node.entity;
    const builder =
      entity === undefined ? builderAt() : checkedStyleBuilder(entity.getSkinParam().getCurrentStyleBuilder());
    // Code review: annotateEntityStyles and annotateLinkStyles only assign when a style merged and never clear, so
    // reusing one AST across layouts would leave stale styles. Revisit if an AST is ever laid out more than once
    // (different themes or a cached parse).
    if (builder === undefined) continue;
    const note = builder.getMergedStyle(StyleQueries.NOTE.add(STYLE_NAME).withStereotype(stereotypeOf(node)));
    node.entityStyle = note === undefined ? {} : { note };
  }
}

/**
 * `getDefaultStyleDefinition(stereotype).getMergedStyle(link.getStyleBuilder())` (`SvekEdge.java:843-846,899-900`) and
 * stored on every link. `link.getStyleBuilder()` is the builder current at the link's command
 * (`CommandLinkElement.java:351`): no `isSkinParamUsed` gate, unlike an entity. Core reads the cardinality style and
 * the svek label's wrap width itself.
 * dsq D2: read off the core link the parse built (`link-entities.ts#addDescriptionLink`); a link record with none (a
 * hand-built test AST) keeps the positional builder.
 */
export function annotateLinkStyles(
  links: readonly DescriptiveLink[],
  builderAt: (generation?: number, positional?: boolean) => StyleBuilder | undefined,
): void {
  for (const link of links) {
    const core = link.link;
    const builder =
      core === undefined ? builderAt(link.styleGeneration, true) : checkedStyleBuilder(core.getStyleBuilder());
    if (builder === undefined) continue;
    const run = link.stereotypeRun ?? (link.stereotype === undefined ? undefined : `<<${link.stereotype}>>`);
    const stereotype = run === undefined ? undefined : Stereotype.build(run);
    const { arrowStyle } = linkStylesOf(builder, stereotype, STYLE_NAME);
    if (arrowStyle !== undefined) link.arrowStyle = arrowStyle;
  }
}
