/**
 * The merged styles `EntityImageDescription` and `Cluster` read for one entity (D2 of description-divergence-drive):
 * the values the flat `theme.colors.elements` tiers have no surface for, per stereotype and per symbol. The sizer and
 * the renderer read the one result this stores on the node.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:142-160
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:288-298,387-392
 */
import { descriptionLeafUSymbol } from '../../core/decoration/symbol/usymbol-resolve.js';
import { ARCHIMATE } from '../../core/decoration/symbol/USymbols.js';
import { Stereostyles } from '../../core/abel/Stereostyles.js';
import { Cluster } from '../../core/svek/Cluster.js';
import {
  getStereoStyle as getClusterHeaderStereoStyle,
  getStyle as getClusterHeaderStyle,
  type ClusterHeaderGroup,
} from '../../core/svek/ClusterHeader.js';
import { getDescriptionStyles } from '../../core/svek/image/EntityImageDescription.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import type { Paint } from '../../core/paint.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { SName } from '../../core/style/SName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import { ValueNull } from '../../core/style/ValueNull.js';
import { linkArrowStyleOf, linkStylesOf, styleFont, stylePaint } from '../../core/style/style-reads.js';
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

/** The styles one entity reads; a `group` also has `cluster`. Absent wherever the builder has no answer. */
export interface DescriptionEntityStyle {
  /** `styleTitle`, EntityImageDescription.java:152-153. */
  readonly title?: Style;
  /** `style`, EntityImageDescription.java:159-160. */
  readonly body?: Style;
  /** `styleStereo`, EntityImageDescription.java:155-157. */
  readonly stereo?: Style;
  /** `Cluster#getStyle`, Cluster.java:387-392, with its query (the D4 caller tier's untouched-default comparison). */
  readonly cluster?: { readonly style: Style; readonly query: StyleQuery };
  /** `EntityImageNote#getStyleQuery`, EntityImageNote.java:187-190. */
  readonly note?: Style;
  /** `ClusterHeader#getStyle`, ClusterHeader.java:145-150: the title. */
  readonly clusterTitle?: Style;
  /** `ClusterHeader.java:226-228`: the group's stereotype labels. */
  readonly clusterStereo?: Style;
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

/** `Rainbow.build`'s `HeadColor` (`Rainbow.java:85-90`): absent on a `ValueNull`, which keeps the line colour. */
export function headPaint(style: Style): Paint | undefined {
  const head = style.value('HeadColor');
  return head instanceof ValueNull ? undefined : stylePaint(style, 'HeadColor');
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
 * The group parts the core queries read (`ClusterHeader.ts#ClusterHeaderGroup`): the entity itself, or for a node with
 * no entity (a hand-built test AST) its record's keyword symbol and labels (dsq D2).
 */
function groupOf(node: DescriptiveNode, theme: Theme): ClusterHeaderGroup {
  const entity = node.entity;
  // A leaf's `getGroupType` throws (`EntityBase.java#checkGroup`). The port stores the group styles on every node, as
  // before dsq, so a leaf answers no group type.
  if (entity !== undefined)
    return entity.isGroup()
      ? entity
      : {
          getGroupType: () => undefined,
          getUSymbol: () => entity.getUSymbol(),
          getStereotype: () => entity.getStereotype(),
          getStereostyles: () => entity.getStereostyles(),
        };
  // A `domain`/`requirement` group has no symbol (`CommandCreateDomain.java`): `Cluster#getStyle` reads PACKAGE's.
  const symbol =
    node.groupType !== undefined
      ? undefined
      : node.archimate === true
        ? ARCHIMATE
        : descriptionLeafUSymbol(node.symbol, theme);
  const stereotype = stereotypeOf(node);
  return {
    getGroupType: () => undefined,
    getUSymbol: () => symbol,
    getStereotype: () => stereotype,
    getStereostyles: () => Stereostyles.NONE,
  };
}

/**
 * A group's styles: `Cluster#getStyle` (`Cluster.java:387-392`, `USymbols.PACKAGE` for a group with no symbol, as a
 * `domain`/`requirement` group), `ClusterHeader#getStyle` (`ClusterHeader.java:145-165`) and its stereotype style
 * (`ClusterHeader.java:209-213`).
 */
function clusterStyles(builder: StyleBuilder, group: ClusterHeaderGroup): DescriptionEntityStyle {
  const skinParam = { getCurrentStyleBuilder: (): StyleBuilder => builder };
  const clusterQuery = Cluster.getStyleQuery(
    STYLE_NAME,
    group.getUSymbol(),
    group.getGroupType(),
    group.getStereotype(),
  );
  const cluster = builder.getMergedStyle(clusterQuery);
  const clusterTitle = getClusterHeaderStyle(STYLE_NAME, group, skinParam);
  const clusterStereo = getClusterHeaderStereoStyle(STYLE_NAME, group, skinParam);
  return {
    ...(cluster === undefined ? {} : { cluster: { style: cluster, query: clusterQuery } }),
    clusterTitle,
    clusterStereo,
  };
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

/** `EntityImagePort#getStyleQuery` with the stereotype (`EntityImagePort.java:72-73`, `AbstractEntityImageBorder.java:63`). */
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
 * `EntityImageDescriptionStyle.ts`) on `builder` (the entity's), and the group's (`clusterStyles`) on `diagramBuilder`:
 * `Cluster#getStyle` and `ClusterHeader` read `skinParam.getCurrentStyleBuilder()` (`Cluster.java:389`,
 * `ClusterHeader.java:143,209`), the diagram's last builder.
 */
export function descriptionEntityStyle(
  builder: StyleBuilder,
  node: DescriptiveNode,
  theme: Theme,
  diagramBuilder: StyleBuilder = builder,
): DescriptionEntityStyle {
  if (node.leafType !== undefined) return leafTypeStyle(builder, node);
  const own = portOrNoteStyle(builder, node);
  if (own !== undefined) return own;
  const group = groupOf(node, theme);
  if (node.groupType !== undefined) return clusterStyles(diagramBuilder, group);
  const symbol = group.getUSymbol();
  if (symbol === undefined) return {};
  const { styleTitle, styleStereo, style } = getDescriptionStyles(
    builder,
    STYLE_NAME,
    symbol,
    group.getStereotype(),
    node.entity?.getColors(),
  );
  return {
    // Code review: clusterStyles runs for every non-group leaf with a USymbol, and the core getters throw
    // NullPointerException if the builder merges nothing. Revisit if a StyleBuilder that can return undefined for the
    // cluster-header queries (an empty or non-default skin) is ever passed to descriptionEntityStyle.
    ...clusterStyles(diagramBuilder, group),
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
 * `abel/ISkinParam.ts:30-37` types the builder as an opaque `object` stand-in for `style/StyleBuilder.java`; the one it
 * holds is the style `StyleBuilder` (the state readers' cast). The single cast of that seam for this engine.
 */
function styleBuilderOf(opaque: object): StyleBuilder {
  return opaque as StyleBuilder;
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
  return styleBuilderOf(lastBuilder ? entity.getSkinParam().getCurrentStyleBuilder() : entity.getCurrentStyleBuilder());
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
    // Code review: annotateEntityStyles and annotateLinkStyles only assign when a style merged and never clear, and
    // layoutSync skips them under a caller theme with no builder, so reusing one AST across layouts would leave stale
    // styles. Revisit if an AST is ever laid out more than once (different themes or a cached parse).
    if (builder === undefined) continue;
    const entity = node.entity;
    const diagramBuilder =
      (entity === undefined ? undefined : styleBuilderOf(entity.getSkinParam().getCurrentStyleBuilder())) ??
      builderAt(undefined) ??
      builder;
    const style = descriptionEntityStyle(builder, node, theme, diagramBuilder);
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
 * The svek label's wrap width (`SvekEdge.java:289-294`): the diagram builder's arrow `MaximumWidth` when set
 * ({@link DescriptiveLink.labelArrowStyle}), else `skinParam.maxMessageSize()`; the DOT reservation and the drawing read it.
 */
export function svekLabelWrapWidth(labelArrowStyle: Style | undefined, maxMessageSize: number | undefined): number {
  const styleWidth = labelArrowStyle?.wrapWidth().getMaxWidth() ?? 0;
  return styleWidth > 0 ? styleWidth : (maxMessageSize ?? 0);
}

/**
 * `getDefaultStyleDefinition(stereotype).getMergedStyle(link.getStyleBuilder())` (`SvekEdge.java:843-846,899-900`) and
 * `getStyleArrowCardinality` (`GraphvizImageBuilder.java:124-130,237`), stored on every link. `link.getStyleBuilder()` is
 * the builder current at the link's command (`CommandLinkElement.java:351`): no `isSkinParamUsed` gate, unlike an entity.
 * The svek label wraps at the same query on the diagram's last builder instead (`SvekEdge.java:289-294`).
 * dsq D2: read off the core link the parse built (`link-entities.ts#addDescriptionLink`); a link record with none (a
 * hand-built test AST) keeps the positional builder.
 */
export function annotateLinkStyles(
  links: readonly DescriptiveLink[],
  builderAt: (generation?: number, positional?: boolean) => StyleBuilder | undefined,
): void {
  for (const link of links) {
    const core = link.link;
    const builder = core === undefined ? builderAt(link.styleGeneration, true) : styleBuilderOf(core.getStyleBuilder());
    if (builder === undefined) continue;
    const run = link.stereotypeRun ?? (link.stereotype === undefined ? undefined : `<<${link.stereotype}>>`);
    const stereotype = run === undefined ? undefined : Stereotype.build(run);
    const { arrowStyle, cardinalityStyle } = linkStylesOf(builder, stereotype, STYLE_NAME);
    if (arrowStyle !== undefined) link.arrowStyle = arrowStyle;
    if (cardinalityStyle !== undefined) link.cardinalityStyle = cardinalityStyle;
    // `SvekEdge.java:289-290`: `skinParam.getCurrentStyleBuilder()`, the diagram's skin param every entity shares.
    const diagramBuilder =
      core === undefined
        ? builderAt(undefined)
        : styleBuilderOf(core.getEntity1().getSkinParam().getCurrentStyleBuilder());
    const labelArrowStyle =
      diagramBuilder === undefined ? undefined : linkArrowStyleOf(diagramBuilder, stereotype, STYLE_NAME);
    if (labelArrowStyle !== undefined) link.labelArrowStyle = labelArrowStyle;
  }
}
