/**
 * The merged styles `EntityImageDescription` reads for one entity (D2 of description-divergence-drive):
 * the values the flat `theme.colors.elements` tiers have no surface for, per stereotype and per symbol. The sizer and
 * the renderer read the one result this stores on the node.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:142-160
 */
import { descriptionLeafUSymbol } from '../../core/decoration/symbol/usymbol-resolve.js';
import type { USymbol } from '../../core/decoration/symbol/USymbol.js';
import { ARCHIMATE } from '../../core/decoration/symbol/USymbols.js';
import { getDescriptionStyles } from '../../core/svek/image/EntityImageDescription.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { SName } from '../../core/style/SName.js';
import type { Style } from '../../core/style/Style.js';
import { checkedStyleBuilder } from '../../core/style/checked-style-builder.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import { linkStylesOf, styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { EntitySizing } from '../../core/svek/image/LeafSizingSubject.js';
import {
  JSON_HEADER_STYLE_SIGNATURE,
  JSON_STYLE_SIGNATURE,
  jsonStereotypeStyleQuery,
} from '../../core/svek/image/EntityImageJson.js';
import {
  MAP_HEADER_STYLE_SIGNATURE,
  MAP_STYLE_SIGNATURE,
  mapStereotypeStyleQuery,
} from '../../core/svek/image/EntityImageMap.js';
import { REQUIREMENT_STYLE_SIGNATURE } from '../../core/descdiagram/EntityImageRequirement.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptiveLink, DescriptiveNode } from './ast.js';
import { rawStereotypeLabels } from './parse-helpers.js';

/** Re-exported for this engine's own importers; the bodies live in `core/style/style-reads.ts`. */
export { linkStylesOf, styleFont, stylePaint };

/** `DiagramType#getStyleName` for a description diagram. @see core/DiagramType.java:250-251 */
const STYLE_NAME: SName = 'componentDiagram';

/** The styles one entity reads. Absent wherever the builder has no answer. A group's own cluster styles are core's,
 *  read where the cluster is built (`core/svek/svek-result-cluster.ts`, #302). */
export interface DescriptionEntityStyle {
  /** `styleTitle`, EntityImageDescription.java:152-153. */
  readonly title?: Style;
  /** `style`, EntityImageDescription.java:159-160. */
  readonly body?: Style;
  /** `styleStereo`, EntityImageDescription.java:155-157. */
  readonly stereo?: Style;
  /** `EntityImageNote#getStyleQuery`, EntityImageNote.java:187-190. */
  readonly note?: Style;
  /** `EntityImageJson#getStyle`, `root.element.objectDiagram.json` (`EntityImageJson.java:138-146`). */
  readonly json?: Style;
  /** `EntityImageJson#getStyleHeader` (`EntityImageJson.java:148-151`). */
  readonly jsonHeader?: Style;
  /** `EntityImageRequirement#getStyle` (`EntityImageRequirement.java:97-105`). */
  readonly requirement?: Style;
  /** `EntityImageMap#getStyle` / `#getStyleHeader` (`EntityImageMap.java:137-149`). */
  readonly map?: Style;
  readonly mapHeader?: Style;
  /** `EntityImageJson#getStereotypeFontConfiguration`'s / `EntityImageMap`'s style (`EntityImageJson.java:138-141`,
   *  `EntityImageMap.java:136-140`). */
  readonly jsonStereo?: Style;
  readonly mapStereo?: Style;
  /** `AbstractEntityImageBorder#getStyle`: `PORT` with the stereotype (`AbstractEntityImageBorder.java:61-64`,
   *  `EntityImagePort.java:72-73`). */
  readonly port?: Style;
}

/**
 * `entity.getStereotype()` (dsq D2); a node with no entity (a hand-built test AST) reads its record's labels.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:142-160
 */
function stereotypeOf(node: Pick<DescriptiveNode, 'entity' | 'stereotype'>): Stereotype | undefined {
  if (node.entity !== undefined) return node.entity.getStereotype();
  const labels = node.stereotype === undefined ? undefined : rawStereotypeLabels(node.stereotype);
  return labels === undefined || labels.length === 0 ? undefined : Stereotype.build(labels.join(''));
}

/**
 * The symbol `EntityImageDescription` queries with (`EntityImageDescription.java:142-147`): the entity's, or for a node
 * with no entity (a hand-built test AST) its record's keyword symbol (dsq D2).
 */
function symbolOf(node: DescriptiveNode, theme: Theme): USymbol | undefined {
  if (node.entity !== undefined) return node.entity.getUSymbol();
  return node.archimate === true ? ARCHIMATE : descriptionLeafUSymbol(node.symbol, theme);
}

/**
 * The styles of a leaf `GeneralImageBuilder` dispatches on its `LeafType` (decisions D2). Each signature names
 * `objectDiagram` whatever the diagram (`EntityImageJson.java:138-151`), merged with the entity's stereotype.
 */
function leafTypeStyle(builder: StyleBuilder, node: DescriptiveNode): DescriptionEntityStyle {
  const stereotype = stereotypeOf(node);
  const merged = (query: StyleQuery): Style | undefined => builder.getMergedStyle(query.withStereotype(stereotype));
  if (node.leafType === 'requirement') {
    const requirement = merged(REQUIREMENT_STYLE_SIGNATURE);
    return requirement === undefined ? {} : { requirement };
  }
  if (node.leafType === 'map') {
    const map = merged(MAP_STYLE_SIGNATURE);
    const mapHeader = merged(MAP_HEADER_STYLE_SIGNATURE);
    const mapStereo = builder.getMergedStyle(mapStereotypeStyleQuery(stereotype));
    return {
      ...(map === undefined ? {} : { map }),
      ...(mapHeader === undefined ? {} : { mapHeader }),
      ...(mapStereo === undefined ? {} : { mapStereo }),
    };
  }
  if (node.leafType !== 'json') return {};
  const json = merged(JSON_STYLE_SIGNATURE);
  const jsonHeader = merged(JSON_HEADER_STYLE_SIGNATURE);
  const jsonStereo = builder.getMergedStyle(jsonStereotypeStyleQuery(stereotype));
  return {
    ...(json === undefined ? {} : { json }),
    ...(jsonHeader === undefined ? {} : { jsonHeader }),
    ...(jsonStereo === undefined ? {} : { jsonStereo }),
  };
}

/**
 * `EntityImagePort#getStyleQuery` with the stereotype (`EntityImagePort.java:72-73`,
 * `AbstractEntityImageBorder.java:63`). Exported for its tests.
 */
export function portStyleQuery(node: Pick<DescriptiveNode, 'entity' | 'stereotype'>): StyleQuery {
  return StyleQueries.PORT.add(STYLE_NAME).withStereotype(stereotypeOf(node));
}

/**
 * A port's (`EntityImagePort.java:72-73`, `AbstractEntityImageBorder.java:61-64`) or a note's
 * (`EntityImageNote.java:102,188-191`) style, with its stereotype, on the diagram's builder; undefined for any other.
 */
function portOrNoteStyle(builder: StyleBuilder, node: DescriptiveNode): DescriptionEntityStyle | undefined {
  if (node.symbol === 'port') {
    const port = builder.getMergedStyle(portStyleQuery(node));
    return port === undefined ? {} : { port };
  }
  if (node.symbol !== 'note') return undefined;
  const note = builder.getMergedStyle(StyleQueries.NOTE.add(STYLE_NAME).withStereotype(stereotypeOf(node)));
  return note === undefined ? {} : { note };
}

/**
 * `EntityImageDescription`'s styles (`EntityImageDescription.java:142-157`, through core
 * `EntityImageDescriptionStyle.ts`) on `builder` (the entity's). A group with no symbol has none: its cluster is
 * core's.
 */
export function descriptionEntityStyle(
  builder: StyleBuilder,
  node: DescriptiveNode,
  theme: Theme,
): DescriptionEntityStyle {
  if (node.leafType !== undefined) return leafTypeStyle(builder, node);
  const own = portOrNoteStyle(builder, node);
  if (own !== undefined) return own;
  // A `domain`/`requirement` group has no symbol (`CommandCreateDomain.java`), so no `EntityImageDescription` style.
  if (node.groupType !== undefined) return {};
  const symbol = symbolOf(node, theme);
  if (symbol === undefined) return {};
  const { styleTitle, styleStereo, style } = getDescriptionStyles(
    builder,
    STYLE_NAME,
    symbol,
    stereotypeOf(node),
    node.entity?.getColors(),
  );
  return {
    ...(styleTitle === undefined ? {} : { title: styleTitle }),
    ...(style === undefined ? {} : { body: style }),
    ...(styleStereo === undefined ? {} : { stereo: styleStereo }),
  };
}

/** What the leaf sizer reads off {@link DescriptionEntityStyle}, narrowed to `LeafSizingSubject`. */
function entitySizing(style: DescriptionEntityStyle): EntitySizing {
  const stroke = style.title?.getStroke();
  const fontTitle = styleFont(style.title);
  const fontBody = styleFont(style.body);
  const fontStereo = styleFont(style.stereo);
  const titleAlignment = style.title?.getHorizontalAlignment();
  const stereotypeAlignment = style.stereo?.getHorizontalAlignment();
  return {
    ...(fontTitle === undefined ? {} : { fontTitle }),
    ...(fontBody === undefined ? {} : { fontBody }),
    ...(fontStereo === undefined ? {} : { fontStereo }),
    ...(titleAlignment === undefined ? {} : { titleAlignment }),
    ...(stereotypeAlignment === undefined ? {} : { stereotypeAlignment }),
    ...(stroke === undefined ? {} : { thickness: stroke.getThickness() }),
    ...(style.body === undefined
      ? {}
      : {
          wrapWidth: style.body.wrapWidth().getMaxWidth(),
          minimumWidth: style.body.value('MinimumWidth').asDouble(),
        }),
    ...(style.title === undefined
      ? {}
      : {
          minimumWidthTitle: style.title.value('MinimumWidth').asDouble(),
          wrapWidthTitle: style.title.wrapWidth().getMaxWidth(),
        }),
  };
}

/**
 * Whether the node's image reads the diagram's last builder (`getSkinParam().getCurrentStyleBuilder()`) rather than
 * its entity's: a note (`EntityImageNote.java:102`), a port (`AbstractEntityImageBorder.java:61-64`), json
 * (`EntityImageJson.java:144-150`), map (`EntityImageMap.java:142-148`) and requirement. `portOrNoteStyle` and
 * `leafTypeStyle` are the readers of these same five.
 */
export function readsDiagramBuilder(node: Pick<DescriptiveNode, 'symbol' | 'leafType'>): boolean {
  return (
    node.symbol === 'note' ||
    node.symbol === 'port' ||
    node.leafType === 'json' ||
    node.leafType === 'map' ||
    node.leafType === 'requirement'
  );
}

/**
 * The builder an entity's image reads (dsq D2). `EntityImageDescription` (a usecase included) reads
 * `getEntity().getCurrentStyleBuilder()` (`EntityImageDescription.java:152-160`): the entity's own, or the last when
 * `isSkinParamUsed()` (`Entity.java:760-773`). A note (`EntityImageNote.java:102`), json (`EntityImageJson.java:144-150`),
 * map (`EntityImageMap.java:142-148`) and requirement read `getSkinParam().getCurrentStyleBuilder()`, the diagram's last.
 * A node with no entity (a hand-built test AST) keeps the positional `builderAt(node.styleGeneration)`.
 */
function entityBuilder(
  node: DescriptiveNode,
  builderAt: (generation?: number) => StyleBuilder | undefined,
): StyleBuilder | undefined {
  const lastBuilder = readsDiagramBuilder(node);
  const entity = node.entity;
  if (entity === undefined) return builderAt(lastBuilder ? undefined : node.styleGeneration);
  return checkedStyleBuilder(
    lastBuilder ? entity.getSkinParam().getCurrentStyleBuilder() : entity.getCurrentStyleBuilder(),
  );
}

/** Stores {@link descriptionEntityStyle} on every node of the tree. The AST is this render's own. */
export function annotateEntityStyles(
  nodes: readonly DescriptiveNode[],
  builderAt: (generation?: number) => StyleBuilder | undefined,
  theme: Theme,
): void {
  for (const node of nodes) {
    // Code review: annotateEntityStyles recurses once per nesting level of the parsed description tree
    // (pre-existing). A pathologically deep package nesting from untrusted source would throw RangeError, though the
    // layout recursion overflows first. Revisit if a nesting-depth limit is added to the description parser, or if
    // the layout walk becomes iterative.
    annotateEntityStyles(node.children, builderAt, theme);
    const builder = entityBuilder(node, builderAt);
    // Code review: annotateEntityStyles and annotateLinkStyles only assign when a style merged and never clear, so
    // reusing one AST across layouts would leave stale styles. Revisit if an AST is ever laid out more than once
    // (different themes or a cached parse).
    if (builder === undefined) continue;
    const style = descriptionEntityStyle(builder, node, theme);
    node.entityStyle = style;
    node.entitySizing = entitySizing(style);
  }
}

/** The three styles an `EntityImageDescription` leaf reads (`EntityImageDescription.java:149-157`). */
export interface LeafStyles {
  readonly title: Style;
  readonly body: Style;
  readonly stereo: Style;
}

/** A leaf's three styles when all were stored: the one test by which the sizer and the renderer read a leaf as styled. */
export function leafStylesOf(style: DescriptionEntityStyle | undefined): LeafStyles | undefined {
  if (style?.title === undefined || style.body === undefined || style.stereo === undefined) return undefined;
  return { title: style.title, body: style.body, stereo: style.stereo };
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
