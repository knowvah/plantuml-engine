/**
 * `SvekEdge.create`: a solved {@link SvekEdgeLine} becomes the `SvekEdgeInput` the shared klimt drawing half
 * (`SvekEdge.ts`) takes. Colour and stroke are read the way `SvekEdge#drawU` reads them: the merged `arrow` style, then
 * the link's own colours.
 *
 * The label and the quantifiers are the blocks the DOT measured (`labelText`, `startTailText`/`endHeadText`, ssd T9).
 * Port-only: a decor travels to the drawing half by its enum name (`link-decor.ts#lookupDecors1`).
 *
 * Moved from `activity-legacy/renderer-edge.ts#edgeInputOf` and `cheneer/renderer-edge.ts#edgeInputOf` (sdc T5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:826-990, 1236-1249
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:228-234
 */
import { asDrawable } from '../klimt/color/background-relative-color.js';
import { ColorType } from '../abel/ColorType.js';
import type { Entity } from '../abel/Entity.js';
import type { Link } from '../abel/Link.js';
import { NoteLinkStrategy } from '../abel/NoteLinkStrategy.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { LinkDecor } from '../decoration/LinkDecor.js';
import { LinkMiddleDecor } from '../decoration/LinkMiddleDecor.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { HColorGradient } from '../klimt/color/HColorGradient.js';
import type { ResolvedColor } from '../klimt/color/HColorSet.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { XPoint2D } from '../klimt/geom/XPoint2D.js';
import { PositionableImpl } from '../klimt/geom/PositionableImpl.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { parseJavaDouble } from '../klimt/sprite/sax/sax-gradient.js';
import type { Point2D } from '../klimt/UTranslate.js';
import type { UStroke } from '../klimt/UStroke.js';
import { PragmaKey } from '../skin/PragmaKey.js';
import type { Paint } from '../paint.js';
import type { Style } from '../style/Style.js';
import { ValueNull } from '../style/ValueNull.js';
import type { ClusterLayout } from './cluster-layout.js';
import { getClosestSide } from './extremity/closest-side.js';
import type { MiddleDecor } from './extremity/MiddleCircleDecor.js';
import type { Side } from './extremity/Side.js';
import { manageCollision } from './quantifier-collision.js';
import { skinParamHtmlColor } from './rose-html-color.js';
import type { RectangleArea } from './FrontierCalculator.js';
import type { SvekEdgeEndText, SvekEdgeInput } from './SvekEdge.js';
import { CONSTRAINT_SPOT, labelTableOf } from './svek-edge-dot-line.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SolvedLine } from './svek-edge-solve.js';
import { arrowSignature, styleBuilderOf } from './svek-edge-texts.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { IllegalStateException, NullPointerException } from '../real/AbstractReal.js';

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
  /** `DotStringFactory#getOriginShift`; absent is none. */
  readonly originShift?: Point2D | undefined;
  /** Every node box, in `Bibliotekon#allNodes` order: `manageCollision` pushes the quantifiers clear of them. */
  readonly nodes: readonly {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  }[];
  /** `getSvekNode1/2().getMagneticBorder()`, in the frame of the solved points; `undefined` for an end with no node. */
  readonly nodeMagnetOf: (entity: Entity) => MagneticBorder | undefined;
  /** `getSvekNode1/2().getRectangleArea()` as it stands when asked; `undefined` for an end with no node. */
  readonly nodeAreaOf: (entity: Entity) => RectangleArea | undefined;
  /** `getSvekCluster1/2().getMagneticBorder()` of a cluster end, in the frame of the solved points. */
  readonly magnetOf: (cluster: ClusterLayout) => MagneticBorder;
  /** {@link cornerRadiusOf} the pass's skin param, read once: the pragma's text is the user's. */
  readonly cornerRadius?: number | undefined;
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
export function paintOf(color: object | string): HColorOrPaint {
  return typeof color === 'object' && isResolvedColor(color) ? HColorSimple.create(color) : asDrawable(color);
}

/** `SvekEdgeInput#backgroundColor` is a `Paint`: the light colour only. */
export function lightPaintOf(color: object | string): Paint {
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

// Code review: a decor travels by name, and `byName` draws nothing for a name IS_FILL lacks.
// Revisit if LinkDecor gains a member.
/** The decor a `LinkType` side carries as the token `SvekEdge.ts` resolves: the arrow's own, any other by its name. */
function decorToken(decor: LinkDecor, arrow: string): string | undefined {
  if (decor === LinkDecor.NONE) return undefined;
  return decor === LinkDecor.ARROW ? arrow : decor;
}

/** `nodeContact.getRectangleArea().getClosestSide(center)`, before the qualifier box moves the centre.
 *  @see SvekEdge.java:571-573 */
function sideOf(area: RectangleArea | undefined, center: { readonly x: number; readonly y: number }): Side | undefined {
  if (area === undefined) return undefined;
  const { minX, minY, maxX, maxY } = area;
  return getClosestSide({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }, center);
}

/** The side of its node each end touches, and what the qualifier boxes add. @see SvekEdge.java:563-591, 1377-1380 */
function contactFields(line: SvekEdgeLine, solved: SolvedLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, kal1, kal2 } = line;
  const tailSide = sideOf(ctx.nodeAreaOf(link.getEntity1()), solved.points[0]!);
  const headSide = sideOf(ctx.nodeAreaOf(link.getEntity2()), solved.points.at(-1)!);
  return {
    ...(tailSide === undefined ? {} : { tailSide }),
    ...(headSide === undefined ? {} : { headSide }),
    ...(kal1 === undefined ? {} : { kal1, startMoves: line.getStartMoves() }),
    ...(kal2 === undefined ? {} : { kal2, startMoves: line.getStartMoves() }),
  };
}

function decorFields(line: SvekEdgeLine): Partial<SvekEdgeInput> {
  const linkType = line.getExtremityType();
  const tailDecor = decorToken(linkType.getDecor2(), TAIL_ARROW_TOKEN);
  const headDecor = decorToken(linkType.getDecor1(), HEAD_ARROW_TOKEN);
  return { ...(tailDecor === undefined ? {} : { tailDecor }), ...(headDecor === undefined ? {} : { headDecor }) };
}

/** `LinkMiddleDecor` under the spelling `SvekEdgeInput` carries; `NONE` has none. */
const MIDDLE_DECORS: Readonly<Record<LinkMiddleDecor, MiddleDecor | undefined>> = {
  [LinkMiddleDecor.NONE]: undefined,
  [LinkMiddleDecor.CIRCLE]: 'circle',
  [LinkMiddleDecor.CIRCLE_CIRCLED]: 'circleCircled',
  [LinkMiddleDecor.CIRCLE_CIRCLED1]: 'circleCircled1',
  [LinkMiddleDecor.CIRCLE_CIRCLED2]: 'circleCircled2',
  [LinkMiddleDecor.SUBSET]: 'subset',
  [LinkMiddleDecor.SUPERSET]: 'superset',
};

/** `ColorParam.arrowLollipop`. @see ColorParam.java:71 */
const COLOR_PARAM_ARROW_LOLLIPOP = 'arrowLollipop';

/**
 * The decor drawn at the path's middle, filled with `arrowLollipopColor`, else the background.
 * @see SvekEdge.java:266-268, 1007-1013
 */
function middleDecorFields(link: Link, skinParam: SvekSkinParam, backgroundColor: Paint): Partial<SvekEdgeInput> {
  const decor = MIDDLE_DECORS[link.getType().getMiddleDecor()];
  if (decor === undefined) return {};
  const lollipop = skinParamHtmlColor(skinParam, COLOR_PARAM_ARROW_LOLLIPOP);
  const backColor = lollipop === null ? backgroundColor : lightPaintOf(lollipop);
  return { middleDecor: { decor, backColor, diagramBackColor: backgroundColor } };
}

/** `link.getSupplementaryColors()`: each extra path's `LINE` colour. @see SvekEdge.java:1147-1151 */
function supplementaryFields(link: Link): Partial<SvekEdgeInput> {
  // Every supplementary entry is made by `colors.add(LINE, specificColor)` (WithLinkType.java:68-74), so `LINE` is set.
  const colors = link.getSupplementaryColors().map((c) => paintOf(c.getColor(ColorType.LINE)!));
  return colors.length === 0 ? {} : { supplementaryColors: colors };
}

/**
 * Each end is pulled to its border: the node's (`getSvekNode1/2`), else the cluster's.
 * @see SvekEdge.java:947-967
 */
function magnetFields(line: SvekEdgeLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, ltail, lhead } = line;
  const magnet1 = ctx.nodeMagnetOf(link.getEntity1()) ?? (ltail === undefined ? undefined : ctx.magnetOf(ltail));
  const magnet2 = ctx.nodeMagnetOf(link.getEntity2()) ?? (lhead === undefined ? undefined : ctx.magnetOf(lhead));
  return {
    ...(magnet1 === undefined ? {} : { magnet1: movedWith(line, magnet1) }),
    ...(magnet2 === undefined ? {} : { magnet2: movedWith(line, magnet2) }),
  };
}

/**
 * `border` asked at the line's point moved by `dx, dy`: the box it reads has moved with the pass, the solved points
 * have not.
 * @see SvekEdge.java:950, 954, 961, 965
 */
function movedWith(line: SvekEdgeLine, border: MagneticBorder): MagneticBorder {
  return {
    getForceAt: (position, stringBounder) => {
      const delta = line.getDelta();
      return border.getForceAt({ x: position.x + delta.x, y: position.y + delta.y }, stringBounder);
    },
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
  return { block, x: placed.getX(), y: placed.getY() };
}

/**
 * What the drawing half needs to place a role beside its quantifier: the two role blocks, and the areas of the link's
 * two nodes in the coordinates of the path (`node.getRectangleArea().move(-dx, -dy)`), read when the line is drawn.
 * An end with a role and no quantifier draws the role as its label ({@link quantifierFields}).
 * @see SvekEdge.java:1012-1035, 1091-1098
 */
function roleFields(line: SvekEdgeLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, texts } = line;
  const tail = texts.startTailText === undefined ? undefined : texts.startTailRoleText;
  const head = texts.endHeadText === undefined ? undefined : texts.endHeadRoleText;
  if (tail === undefined && head === undefined) return {};
  const nodeAreas = (): RectangleArea[] => {
    const { x, y } = line.getDelta();
    return [link.getEntity1(), link.getEntity2()]
      .map((entity) => ctx.nodeAreaOf(entity))
      .filter((area) => area !== undefined)
      .map((a) => ({ minX: a.minX - x, minY: a.minY - y, maxX: a.maxX - x, maxY: a.maxY - y }));
  };
  return { roles: { ...(tail === undefined ? {} : { tail }), ...(head === undefined ? {} : { head }), nodeAreas } };
}

/** Both quantifiers (`if` conditions are the second one), else the roles. @see SvekEdge.java:1005-1035 */
function quantifierFields(line: SvekEdgeLine, solved: SolvedLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { texts } = line;
  const tailBlock = texts.startTailText ?? texts.startTailRoleText;
  const headBlock = texts.endHeadText ?? texts.endHeadRoleText;
  const tail = endText(tailBlock, { x: solved.tailLabelX, y: solved.tailLabelY }, ctx);
  const head = endText(headBlock, { x: solved.headLabelX, y: solved.headLabelY }, ctx);
  return {
    ...(tail === undefined ? {} : { tailQuantifier: tail }),
    ...(head === undefined ? {} : { headQuantifier: head }),
  };
}

/**
 * The main label: `labelText`, the block the DOT table measured (`labelOnly` merged with the `note on link`), drawn at
 * the table corner. A `HALF_NOT_PRINTED` note's link draws no label text.
 * @see SvekEdge.java:1002-1005
 */
function labelFields(line: SvekEdgeLine, solved: SolvedLine): Partial<SvekEdgeInput> {
  const { link, texts } = line;
  const { labelText, labelDim } = texts;
  if (labelText === undefined || labelDim === undefined || solved.labelX === undefined || solved.labelY === undefined)
    return {};
  if (link.getNote()?.getStrategy() === NoteLinkStrategy.HALF_NOT_PRINTED) return {};
  const table = labelTableOf(labelDim, texts);
  return {
    label: {
      block: labelText,
      x: solved.labelX,
      y: solved.labelY,
      w: table.width,
      h: table.height,
    },
  };
}

/**
 * The constraint this link shares with another, at the corner of the link's label table (`CONSTRAINT_SPOT` when it has
 * no label). @see SvekEdge.java:1045-1064
 */
function constraintFields(line: SvekEdgeLine, solved: SolvedLine, ctx: SvekEdgeInputContext): Partial<SvekEdgeInput> {
  const { link, texts } = line;
  const linkConstraint = link.getLinkConstraint();
  if (linkConstraint === undefined || solved.labelX === undefined || solved.labelY === undefined) return {};
  const table = labelTableOf(texts.labelDim ?? CONSTRAINT_SPOT, texts);
  return {
    constraint: {
      corner: { x: solved.labelX - table.width / 2, y: solved.labelY - table.height / 2 },
      originShift: ctx.originShift ?? { x: 0, y: 0 },
      moved: () => line.isMoved(),
      setPosition: (pt) => linkConstraint.setPosition(link, new XPoint2D(pt.x, pt.y)),
      drawMe: (ug) => linkConstraint.drawMe(ug, ctx.skinParam),
    },
  };
}

/** A value that is no number, or none above 0, rounds nothing. @see SvekEdge.java:961-971 */
export function cornerRadiusOf(skinParam: SvekSkinParam): number | undefined {
  const cornerRadius = parseJavaDouble(skinParam.getPragma().getValue(PragmaKey.EDGE_CORNER_RADIUS) ?? '');
  return cornerRadius !== undefined && cornerRadius > 0 ? cornerRadius : undefined;
}

/** What names the link: its uid, its ends, its place in the source, its url and its comment. */
function identityFields(link: Link) {
  const sourceLine = link.getLocation()?.getPosition();
  const url = link.getUrl();
  const codeLine = link.getCodeLine();
  return {
    uid: link.getUid(),
    from: link.getEntity1().getName(),
    to: link.getEntity2().getName(),
    fromUid: link.getEntity1().getUid(),
    toUid: link.getEntity2().getUid(),
    ...(sourceLine === undefined ? {} : { sourceLine }),
    ...(codeLine === undefined ? {} : { codeLine }),
    ...(url === undefined ? {} : { url: { url: url.getUrl(), tooltip: url.getTooltip() } }),
    linkComment: { comment: link.commentForSvg().getComment(), id: link.idCommentForSvg() },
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
  return {
    ...identityFields(link),
    points: solved.points,
    stroke: strokeOf(link, style, skinParam.getThickness('arrow')),
    color,
    headColor,
    backgroundColor,
    ...decorFields(line),
    ...contactFields(line, solved, ctx),
    ...middleDecorFields(link, skinParam, backgroundColor),
    ...supplementaryFields(link),
    ...magnetFields(line, ctx),
    ...quantifierFields(line, solved, ctx),
    ...roleFields(line, ctx),
    ...labelFields(line, solved),
    ...constraintFields(line, solved, ctx),
    ...(ctx.cornerRadius === undefined ? {} : { cornerRadius: ctx.cornerRadius }),
  };
}
