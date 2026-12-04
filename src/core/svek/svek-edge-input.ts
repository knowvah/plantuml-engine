/**
 * `SvekEdge.create`: a solved {@link SvekEdgeLine} becomes the `SvekEdgeInput` the shared klimt drawing half
 * (`SvekEdge.ts`) takes. Colour, stroke and the label font are read the way `SvekEdge#drawU` and
 * `GraphvizImageBuilder#buildImage` read them: the merged `arrow` style, then the link's own colours.
 *
 * Port-only substitutions: the label and quantifier are drawn from their plain text by `SvekEdge.ts`'s string-based
 * block builder, not from the `create0` block the DOT measured; a head or tail decor other than the plain arrow, or a
 * middle decor other than subset/superset, throws `unported:` (the drawing half's token set).
 *
 * Moved from `activity-legacy/renderer-edge.ts#edgeInputOf` and `cheneer/renderer-edge.ts#edgeInputOf` (sdc T5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:826-990, 1236-1249
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:228-234
 */
import { ColorType } from '../abel/ColorType.js';
import type { Link } from '../abel/Link.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { makeAtomImageResolverFor } from '../creole-atoms-image-resolver.js';
import { LinkDecor } from '../decoration/LinkDecor.js';
import { LinkMiddleDecor } from '../decoration/LinkMiddleDecor.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { HColorGradient } from '../klimt/color/HColorGradient.js';
import type { ResolvedColor } from '../klimt/color/HColorSet.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { PositionableImpl } from '../klimt/geom/PositionableImpl.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { Paint } from '../paint.js';
import type { Style } from '../style/Style.js';
import { ValueNull } from '../style/ValueNull.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { MiddleDecor } from './extremity/MiddleCircleDecor.js';
import { EntityImageNoteLink } from './image/EntityImageNoteLink.js';
import { manageCollision } from './quantifier-collision.js';
import type { SvekEdgeEndText, SvekEdgeInput, SvekEdgeLabelNote } from './SvekEdge.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SolvedLine } from './svek-edge-solve.js';
import {
  arrowSignature,
  cardinalityFontOf,
  labelFontOf,
  labelPlainText,
  notePositionOf,
  styleBuilderOf,
} from './svek-edge-texts.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { UnportedError } from './UnportedError.js';
import { ClassCastException, IllegalStateException, NullPointerException } from '../real/AbstractReal.js';

/** `LinkDecor.ARROW`'s head token (`decors2`), and its tail token (`decors1`). @see LinkDecor.java:112 */
const HEAD_ARROW_TOKEN = '>';
const TAIL_ARROW_TOKEN = '<';

/** `HColors.transparent()`'s paint spelling (`HColorSet.java:82-83`). */
const TRANSPARENT: Paint = 'none';

/** What an edge reads besides its own line. */
export interface SvekEdgeInputContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
  readonly stringBounder: StringBounder;
  /** Every node box, in `Bibliotekon#allNodes` order: `manageCollision` pushes the quantifiers clear of them. */
  readonly nodes: readonly {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  }[];
  /** `getSvekCluster1/2().getMagneticBorder()` of a cluster end, in the frame of the solved points. */
  readonly magnetOf: (cluster: ClusterLayout) => MagneticBorder;
}

/** `getDefaultStyleDefinition(stereotype).getMergedStyle(builder)`. @see SvekEdge.java:816-821 */
function arrowStyleOf(link: Link, diagramType: DiagramType): Style {
  const style = styleBuilderOf(link).getMergedStyle(arrowSignature(link, diagramType));
  if (style === undefined) throw new NullPointerException('NullPointerException: no arrow style merged for the link');
  return style;
}

/** `WithLinkType#applyStyle` stores the bare `ResolvedColor` its `parseSimpleColor` answers, not an `HColorSimple`. */
function isResolvedColor(color: object): color is ResolvedColor {
  return 'r' in color && 'g' in color && 'b' in color && 'a' in color;
}

/**
 * A klimt `HColor` as the value `Fore`/`Back` take. It stays an `HColorSimple`, never `asPaint()`'s light-only string:
 * the driver maps it (`HColor#toSvg(mapper)`), so a colour with a `@media dark` partner reaches `DARK_MODE` intact
 * (`ColorMapper.java:68-73`) and a reversing mapper is applied once.
 */
function paintOf(color: object): HColorOrPaint {
  if (isResolvedColor(color)) return HColorSimple.create(color);
  if (color instanceof HColorSimple) return color;
  if (color instanceof HColorGradient) return color;
  throw new ClassCastException('ClassCastException: colour is not an HColorSimple or HColorGradient');
}

/** `SvekEdgeInput#backgroundColor` is a `Paint`: the light colour only. */
export function lightPaintOf(color: object): Paint {
  const painted = paintOf(color);
  if (painted instanceof HColorSimple || painted instanceof HColorGradient) return painted.asPaint();
  return painted;
}

/**
 * `Rainbow.build(styleLine, set)` then the link's own colours: `LineColor`, `HeadColor` (the line colour when the
 * style has none, transparent when it is not a colour), replaced by `getColors().getColor(ARROW, LINE)`.
 * @see Rainbow.java:80-92, SvekEdge.java:874-893
 */
function colorsOf(
  link: Link,
  style: Style,
  skinParam: SvekSkinParam,
): { color: HColorOrPaint; headColor: HColorOrPaint } {
  const set = skinParam.getIHtmlColorSet();
  const line = style.value('LineColor').asColor(set);
  const head = style.value('HeadColor');
  const colorHead = head instanceof ValueNull ? line : head.asColor(set);
  const own = link.getColors().getColor(ColorType.ARROW, ColorType.LINE);
  if (own !== undefined) return { color: paintOf(own), headColor: paintOf(own) };
  return { color: paintOf(line), headColor: colorHead === undefined ? TRANSPARENT : paintOf(colorHead) };
}

/**
 * The stroke `drawU` applies: `suggestedStroke == null || !isNormal() ? getStroke3(defaultThickness)
 * : getStroke3(suggestedStroke)`, then the link's own specific stroke.
 * @see SvekEdge.java:895-905
 */
function strokeOf(link: Link, style: Style, defaultThickness: UStroke | null): UStroke {
  const linkType = link.getType();
  const stroke = linkType.getStyle().isNormal()
    ? linkType.getStroke3(style.getStroke())
    : linkType.getStroke3(defaultThickness);
  return link.getColors().getSpecificLineStroke() ?? stroke;
}

/** The decor a `LinkType` side carries as the token `SvekEdge.ts` resolves; only the plain arrow is drawn. */
function decorToken(decor: LinkDecor, arrow: string, link: Link): string | undefined {
  if (decor === LinkDecor.NONE) return undefined;
  if (decor === LinkDecor.ARROW) return arrow;
  throw new UnportedError(`link decor ${String(decor)} on ${link.getUid()}`);
}

function decorFields(link: Link): Partial<SvekEdgeInput> {
  const linkType = link.getType();
  const tailDecor = decorToken(linkType.getDecor2(), TAIL_ARROW_TOKEN, link);
  const headDecor = decorToken(linkType.getDecor1(), HEAD_ARROW_TOKEN, link);
  return { ...(tailDecor === undefined ? {} : { tailDecor }), ...(headDecor === undefined ? {} : { headDecor }) };
}

/** `LinkMiddleDecor` as the lowercase `MiddleDecor` `SvekEdgeInput` carries; `undefined` for `NONE`. */
function middleDecorOf(link: Link): MiddleDecor | undefined {
  const decor = link.getType().getMiddleDecor();
  if (decor === LinkMiddleDecor.NONE) return undefined;
  if (decor === LinkMiddleDecor.SUBSET) return 'subset';
  if (decor === LinkMiddleDecor.SUPERSET) return 'superset';
  throw new UnportedError(`link middle decor ${String(decor)}`);
}

/** The decor drawn at the path's middle (`MiddleFactorySubset` reads neither colour). @see SvekEdge.java:982-990 */
function middleDecorFields(link: Link, backgroundColor: Paint): Partial<SvekEdgeInput> {
  const decor = middleDecorOf(link);
  if (decor === undefined) return {};
  return { middleDecor: { decor, backColor: backgroundColor, diagramBackColor: backgroundColor } };
}

/** A cluster end is pulled to the cluster's magnetic border. @see SvekEdge.java:921-942, 796-802 */
function magnetFields(line: SvekEdgeLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  return {
    ...(line.ltail === undefined ? {} : { magnet1: ctx.magnetOf(line.ltail) }),
    ...(line.lhead === undefined ? {} : { magnet2: ctx.magnetOf(line.lhead) }),
  };
}

/**
 * A quantifier or role label: `startTailLabelXY`/`endHeadLabelXY` is the corner of the table graphviz placed (the
 * centre minus half the `(int)`-truncated table), moved clear of the nodes by `manageCollision`.
 * @see SvekEdge.java:750-767, 1236-1249
 */
function endText(
  block: TextBlock | undefined,
  centre: { x: number | undefined; y: number | undefined },
  font: FontConfiguration,
  ctx: SvekEdgeInputContext,
): SvekEdgeEndText | undefined {
  if (block === undefined || centre.x === undefined || centre.y === undefined) return undefined;
  const dim = block.calculateDimension(ctx.stringBounder);
  const corner = new PositionableImpl(
    centre.x - Math.trunc(dim.getWidth()) / 2,
    centre.y - Math.trunc(dim.getHeight()) / 2,
    dim,
  );
  const placed = manageCollision(corner, ctx.nodes).getPosition();
  return { text: '', block, x: placed.getX(), y: placed.getY(), font };
}

/** Both quantifiers (`if` conditions are the second one), else the roles. @see SvekEdge.java:330-340 */
function quantifierFields(line: SvekEdgeLine, solved: SolvedLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, texts } = line;
  const font = cardinalityFontOf(link, ctx.diagramType, ctx.skinParam);
  const tailBlock = texts.startTailText ?? texts.startTailRoleText;
  const headBlock = texts.endHeadText ?? texts.endHeadRoleText;
  const tail = endText(tailBlock, { x: solved.tailLabelX, y: solved.tailLabelY }, font, ctx);
  const head = endText(headBlock, { x: solved.headLabelX, y: solved.headLabelY }, font, ctx);
  return {
    ...(tail === undefined ? {} : { tailQuantifier: tail }),
    ...(head === undefined ? {} : { headQuantifier: head }),
  };
}

/** The `EntityImageNoteLink` merged beside the label. @see SvekEdge.java:310-312 */
function labelNoteOf(link: Link, skinParam: SvekSkinParam): SvekEdgeLabelNote | undefined {
  const note = link.getNote();
  if (note === undefined) return undefined;
  return {
    block: new EntityImageNoteLink(note.getDisplay(), note.getColors(), skinParam, styleBuilderOf(link)),
    position: notePositionOf(note.getPosition()),
  };
}

/** The main label, centred on its table; a `note on link` is merged beside it. @see SvekEdge.java:951-954 */
function labelFields(line: SvekEdgeLine, solved: SolvedLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, texts } = line;
  const { skinParam } = ctx;
  const note = labelNoteOf(link, skinParam);
  // A note with no label text still draws: `labelOnly` is `EMPTY_TEXT_BLOCK` (`SvekEdge.java:281-283`).
  const text = link.getLabel().isNull ? (note === undefined ? undefined : '') : labelPlainText(link);
  const { labelDim } = texts;
  if (text === undefined || labelDim === undefined || solved.labelX === undefined || solved.labelY === undefined)
    return {};
  return {
    label: {
      text,
      ...(note === undefined ? {} : { note }),
      x: solved.labelX,
      y: solved.labelY,
      w: Math.trunc(labelDim.width),
      h: Math.trunc(labelDim.height),
    },
    labelFont: labelFontOf(link, ctx.diagramType, skinParam),
    labelAlignment: skinParam.getDefaultTextAlignment(HorizontalAlignment.CENTER),
    // eea D2: the label's `create0` reads the diagram's `skinParam` (`SvekEdge.java:286-299`): its sprites, and the
    // emoji table the registry carries (`Emoji.java:111-118`).
    resolveAtomImage: makeAtomImageResolverFor(skinParam.getSprites()),
  };
}

/** The input of `SvekEdge.ts` for a solved `line`. */
export function createSvekEdgeInput(line: SvekEdgeLine, ctx: SvekEdgeInputContext): SvekEdgeInput {
  const solved = line.getSolved();
  if (solved === undefined) throw new IllegalStateException('IllegalStateException: the line is not solved');
  const { link } = line;
  const { skinParam } = ctx;
  const style = arrowStyleOf(link, ctx.diagramType);
  const { color, headColor } = colorsOf(link, style, skinParam);
  const backgroundColor = lightPaintOf(skinParam.getBackgroundColor());
  const sourceLine = link.getLocation()?.getPosition();
  const url = link.getUrl();
  return {
    uid: link.getUid(),
    points: solved.points,
    from: link.getEntity1().getName(),
    to: link.getEntity2().getName(),
    fromUid: link.getEntity1().getUid(),
    toUid: link.getEntity2().getUid(),
    ...(sourceLine === undefined ? {} : { sourceLine }),
    ...(url === undefined ? {} : { url: { url: url.getUrl(), tooltip: url.getTooltip() } }),
    // `stroke` is given, so `style` is not read (`SvekEdge.ts#drawU`).
    style: 'solid',
    stroke: strokeOf(link, style, skinParam.getThickness('arrow')),
    color,
    headColor,
    backgroundColor,
    ...decorFields(link),
    ...middleDecorFields(link, backgroundColor),
    ...magnetFields(line, ctx),
    ...quantifierFields(line, solved, ctx),
    ...labelFields(line, solved, ctx),
  };
}
