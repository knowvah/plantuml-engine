/**
 * The merged style description's ELK link label still reads: a link's. Every leaf's image, a note's included, is
 * core's and reads its styles itself (`GeneralImageBuilder`, #303, #304).
 */
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { SName } from '../../core/style/SName.js';
import { checkedStyleBuilder } from '../../core/style/checked-style-builder.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { linkStylesOf, styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { DescriptiveLink } from './ast.js';

/** Re-exported for this engine's own importers; the bodies live in `core/style/style-reads.ts`. */
export { linkStylesOf, styleFont, stylePaint };

/** `DiagramType#getStyleName` for a description diagram. @see core/DiagramType.java:250-251 */
const STYLE_NAME: SName = 'componentDiagram';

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
