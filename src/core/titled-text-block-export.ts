/**
 * The export of a `TitledDiagram` whose maker answers one klimt text block (the core `SvekResult`, its degenerated or
 * empty images, or an ELK drawing): `UgDiagram#getExporter`'s titled arm and `TextBlockExporter#exportTo`, on the klimt
 * substrate. Canvas = the block's `calculateDimension` plus `calculateMargin`, the block drawn translated by the
 * top-left margin, `scale`/`dpi` resolved against that final dimension. With chrome the fragment is the raw block around
 * `BODY_ANCHOR` carrying its margin as `exportMargin`: chrome composes around the raw block and
 * `finalizeTitledDiagramFragment` applies the margin and scale after.
 *
 * One module for every engine on the core svek driver that draws its maker's text block (legacy activity, Chen EER);
 * each passes the key its fragment is routed by and the `data-diagram-type` the jar prints ({@link TitledExportRoute}).
 *
 * The document-level reads are `TitledDiagram`'s: the back colour, the colour mapper and the exporter's margin.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/UgDiagram.java:184-213
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/core/TextBlockExporter.java:165-179, 281-289, 310-320
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:273-316
 */
import { isDisplayPositionedNull, isEmpty, type DiagramAnnotations } from './annotations/index.js';
import type { InkBox } from './annotations/body-ink.js';
import { addWarnings } from './annotations/WarningBannerBlock.js';
import { diagramBorderOf, drawDiagramBorder } from './diagram-border.js';
import type { RenderFragment } from './dispatcher.js';
import type { ExportedDimension } from './document-margin.js';
import { documentBackground } from './klimt/color/background-relative-color.js';
import { ColorMapper, toSvgPaint } from './klimt/color/ColorMapper.js';
import { fromString as colorOrderFromString } from './klimt/color/ColorOrder.js';
import { HColorGradient, toRGB } from './klimt/color/HColorGradient.js';
import { HColorSimple } from './klimt/color/HColorSimple.js';
import type { SvgDimensionStyleFlag } from './klimt/document-shell.js';
import { DEFAULT_PRESERVE_ASPECT_RATIO, extractFlatContent, VERSION_PLACEHOLDER } from './klimt/document-shell.js';
import { UGraphicHandwritten } from './klimt/drawing/hand/UGraphicHandwritten.js';
import { driverBounderFor } from './klimt/drawing/ink-walk.js';
import { basicSvgOption } from './klimt/drawing/svg/svg-graphics-core.js';
import { lengthAdjustOverride } from './klimt/drawing/svg/svg-option.js';
import { UGraphicSvg } from './klimt/drawing/svg/u-graphic-svg.js';
import type { StringBounder } from './klimt/font/StringBounder.js';
import type { ClockwiseTopRightBottomLeft } from './klimt/geom/ClockwiseTopRightBottomLeft.js';
import { XDimension2D } from './klimt/geom/XDimension2D.js';
import type { TextBlock } from './klimt/shape/TextBlock.js';
import { TextBlockUtils } from './klimt/shape/TextBlockUtils.js';
import type { UGraphic } from './klimt/UGraphic.js';
import { UTranslate } from './klimt/UTranslate.js';
import { bigFrameExtent } from './klimt/shape/big-frame.js';
import type { StringMeasurer } from './measurer.js';
import { withPrintedDiagramType } from './printed-diagram-type.js';
import { isExportScaled, resolveScaleFactor, type ScaleSpec } from './scale-command.js';
import type { Pragma } from './skin/Pragma.js';
import { PragmaKey } from './skin/PragmaKey.js';
import type { SkinParam } from './skin/SkinParam.js';
import type { Theme } from './theme.js';
import { StyleQueries } from './style/StyleQueries.js';
import { getStyleName } from './svek/diagram-type-style-name.js';
import { BODY_ANCHOR } from './TextBlockExporter.js';
import type { DiagramType } from './TitledDiagram.js';
import type { Warning } from './warning/Warning.js';

/** `interactiveBaseFilename = "default"` for a diagram that is no sequence diagram. @see TextBlockExporter.java:412 */
const INTERACTIVE_BASE_FILENAME = 'default';

/** What the export reads of a `TitledDiagram`. */
export interface TitledExportDiagram {
  /** `getScale()`. @see TextBlockExporter.java:641 */
  readonly scale: ScaleSpec | undefined;
  readonly annotations: DiagramAnnotations;
  getSkinParam(): SkinParam;
  /** @see TitledDiagram.java:113-118 */
  isHandwritten(): boolean;
  getWarnings(): readonly Warning[];
  /** @see TitledDiagram.java:273-276 */
  getDefaultMargins(): ClockwiseTopRightBottomLeft;
  getDiagramType(): DiagramType;
  getPragma(): Pragma;
}

/** The maker's text block and what the draw needs besides it. */
export interface TitledExportInput<D extends TitledExportDiagram = TitledExportDiagram> {
  readonly textBlock: TextBlock;
  readonly diagram: D;
  readonly measurer: StringMeasurer;
}

/**
 * How the fragment is routed and what it prints. `route` is the key `assemble-svg.ts` finalizes with the
 * titled-diagram tail; `printed` is `diagramType.name()`, the root's `data-diagram-type` (TextBlockExporter.java:404-406).
 * They differ where another engine's finalizer already owns the printed name (legacy activity, `ACTIVITY`).
 */
export interface TitledExportRoute {
  readonly route: string;
  readonly printed: string;
}

/** `TitledDiagram#calculateBackColor`. @see TitledDiagram.java:278-291 */
export function calculateBackColor(diagram: TitledExportDiagram): HColorSimple | HColorGradient {
  const skinParam = diagram.getSkinParam();
  const style = skinParam
    .getCurrentStyleBuilder()
    .getMergedStyle(StyleQueries.DOCUMENT.add(getStyleName(diagram.getDiagramType())))!;
  const color = style.value('BackGroundColor').asColor(skinParam.getIHtmlColorSet());
  return documentBackground(color);
}

/** `reversecolor`'s arms. @see TitledDiagram.java:303-314 */
function reverseColorMapper(reversecolor: string | null): ColorMapper {
  if (reversecolor === null) return ColorMapper.IDENTITY;
  if (reversecolor.toLowerCase() === 'dark') return ColorMapper.LIGTHNESS_INVERSE;
  const order = colorOrderFromString(reversecolor);
  return order === undefined ? ColorMapper.IDENTITY : ColorMapper.reverse(order);
}

/** `TitledDiagram#muteColorMapper(init)` with the identity `init`. @see TitledDiagram.java:293-316 */
export function muteColorMapper(diagram: TitledExportDiagram): ColorMapper {
  const skinParam = diagram.getSkinParam();
  if (skinParam.getValue('mode')?.toLowerCase() === 'dark') return ColorMapper.DARK_MODE;
  const monochrome = skinParam.getValue('monochrome');
  if (monochrome === 'true') return ColorMapper.MONOCHROME;
  if (monochrome === 'reverse') return ColorMapper.MONOCHROME_REVERSE;
  return reverseColorMapper(skinParam.getValue('reversecolor'));
}

/** `TextBlockExporter.Builder#calculateMargin`. @see TextBlockExporter.java:654-660 */
export function calculateMargin(diagram: TitledExportDiagram): ClockwiseTopRightBottomLeft {
  const style = diagram.getSkinParam().getCurrentStyleBuilder().getMergedStyle(StyleQueries.DOCUMENT);
  if (style?.hasValue('Margin') === true) return style.getMargin();
  return diagram.getDefaultMargins();
}

/** One klimt pass over the text block. */
interface DrawPass {
  readonly textBlock: TextBlock;
  readonly minDim: XDimension2D;
  readonly scale: number;
  readonly translate: UTranslate;
  /** The exported dimension `maybeDrawBorder` draws around; absent where chrome is composed after this pass. */
  readonly border?: ExportedDimension;
}

/** What one export shares across its passes. */
interface ExportContext {
  readonly diagram: TitledExportDiagram;
  readonly measurer: StringMeasurer;
  readonly route: TitledExportRoute;
  /** The skin params of the border, which `diagram-border.ts` reads off the theme. */
  readonly theme: Theme;
}

/** `fileFormatOption.getDefaultStringBounder(...)`. @see TextBlockExporter.java:154 */
function stringBounderFor(measurer: StringMeasurer): StringBounder {
  return UGraphicSvg.build(
    0,
    basicSvgOption(),
    VERSION_PLACEHOLDER,
    driverBounderFor(measurer),
    measurer,
  ).getStringBounder();
}

/**
 * `getHoverPathColorRGB`: `HColor#toRGB`, so a hex without its alpha, of a gradient's first colour. A colour that is
 * no single one has no `toColor` (klimt/color/HColor.java:65-72), and the jar draws its error page.
 * @see TextBlockExporter.java:505-514
 */
function hoverPathColorRGB(diagram: TitledExportDiagram): string | null {
  const color = diagram.getSkinParam().hoverPathColor();
  if (color === null) return null;
  const single = color instanceof HColorGradient ? color.getColor1() : color;
  if (single instanceof HColorSimple) return toRGB(single, muteColorMapper(diagram));
  const value = String(diagram.getSkinParam().getValue('pathhovercolor'));
  throw new Error(`java.lang.UnsupportedOperationException: skinparam pathHoverColor ${value} is not one colour`);
}

/** The assets of `!pragma svginteractive true`; no sequence diagram is exported here. @see TextBlockExporter.java:411-417 */
function interactiveBaseFilename(diagram: TitledExportDiagram): string | null {
  return diagram.getPragma().isTrue(PragmaKey.SVG_INTERACTIVE) ? INTERACTIVE_BASE_FILENAME : null;
}

/** `createUGraphicSVG`. @see TextBlockExporter.java:393-425 */
function svgGraphic({ diagram, measurer, route }: ExportContext, pass: DrawPass): UGraphicSvg {
  const skinParam = diagram.getSkinParam();
  const option = basicSvgOption({
    preserveAspectRatio: skinParam.getPreserveAspectRatio(),
    hover: hoverPathColorRGB(diagram),
    linkTarget: skinParam.getSvgLinkTarget(),
    interactiveBaseFilename: interactiveBaseFilename(diagram),
    ...lengthAdjustOverride(skinParam.getlengthAdjust()),
    // `option.withSvgDimensionStyle(skinParam.svgDimensionStyle())` (TextBlockExporter.java:420).
    svgDimensionStyle: skinParam.svgDimensionStyle(),
    minDim: { width: pass.minDim.getWidth(), height: pass.minDim.getHeight() },
    backcolor: calculateBackColor(diagram),
    colorMapper: muteColorMapper(diagram),
    scale: pass.scale,
    rootAttributes: new Map([['data-diagram-type', route.printed]]),
  });
  return UGraphicSvg.build(0, option, VERSION_PLACEHOLDER, driverBounderFor(measurer), measurer);
}

/** The block drawn on `ug`, by hand for a handwritten diagram. @see TextBlockExporter.java:285-288 */
export function drawTitledBlock(ug: UGraphic, diagram: TitledExportDiagram, textBlock: TextBlock): void {
  textBlock.drawU(diagram.isHandwritten() ? new UGraphicHandwritten(ug) : ug);
}

/** The text block drawn per `pass`. @see TextBlockExporter.java:281-289 */
function drawSvg(ctx: ExportContext, pass: DrawPass): { svg: string; width: number; height: number } {
  const ug = svgGraphic(ctx, pass);
  // `maybeDrawBorder(ug, dim)`, before the margin's translate and the handwritten filter (:282-286).
  if (pass.border !== undefined) drawDiagramBorder(ug, ctx.theme, pass.border);
  drawTitledBlock(ug.apply(pass.translate), ctx.diagram, pass.textBlock);
  const svg = ug.getSvgString();
  return { svg, ...ug.getScaledCanvas() };
}

/** What the shell reads off the fragment of an export: everything but the drawing. */
type FragmentShell = Omit<RenderFragment, 'body' | 'width' | 'height' | 'extraDefs'> & SvgDimensionStyleFlag;

/** The fragment of an export apart from its drawing: none of it comes from the block. */
function shellOf({ diagram, route }: ExportContext): FragmentShell {
  const backcolor = toSvgPaint(calculateBackColor(diagram), muteColorMapper(diagram));
  const lengthAdjust = diagram.getSkinParam().getlengthAdjust();
  const preserveAspectRatio = diagram.getSkinParam().getPreserveAspectRatio();
  return {
    diagramType: route.route,
    // The shell re-roots the fragment, so it writes the root's own attribute (SvgGraphics.java:861).
    ...(preserveAspectRatio === DEFAULT_PRESERVE_ASPECT_RATIO ? {} : { preserveAspectRatio }),
    // The shell re-roots the fragment from the canvas products: truncated for `style` and `viewBox`, formatted for
    // `width` and `height` (SvgGraphics.java:845-858).
    scaledCanvas: true,
    ...(lengthAdjust === undefined ? {} : { lengthAdjust }),
    // The shell re-roots the fragment, so it carries the option too: `false` drops the root `style`/`width`/`height`
    // (SvgGraphics.java:853-857).
    ...(diagram.getSkinParam().svgDimensionStyle() ? {} : { svgDimensionStyle: false as const }),
    // A gradient backcolor leaves `backcolorString` null (SvgGraphics.java:185-190, 850-851): no root `background:`.
    ...(typeof backcolor === 'string' ? { background: backcolor } : { backgroundGradient: backcolor }),
  };
}

/** The fragment of an export: its shell around `drawing`, printing the type its route prints. */
function fragmentOf(ctx: ExportContext, drawing: DrawnBlock, rest: Partial<RenderFragment> = {}): RenderFragment {
  const { route } = ctx;
  const fragment: RenderFragment = { ...shellOf(ctx), ...drawing, ...rest };
  return route.printed === route.route ? fragment : withPrintedDiagramType(fragment, route.printed);
}

/** One draw of the block: the flat drawing, the canvas it left and the defs it wrote. */
type DrawnBlock = Pick<RenderFragment, 'body' | 'width' | 'height' | 'extraDefs'>;

/** Draws per `pass` and unwraps the document to its flat drawing. */
function drawBlock(ctx: ExportContext, pass: DrawPass): DrawnBlock {
  const { svg, width, height } = drawSvg(ctx, pass);
  const { body, extraDefs } = extractFlatContent(svg);
  return extraDefs.length > 0 ? { body, width, height, extraDefs } : { body, width, height };
}

/** `TextBlockUtils.getMinMax(block, sb, false)`: one walk of the block for its ink (`TextBlockUtils.java:138-142`). */
function textBlockInk(textBlock: TextBlock, stringBounder: StringBounder): InkBox {
  const minMax = TextBlockUtils.getMinMax(textBlock, stringBounder, false);
  return { minX: minMax.getMinX(), minY: minMax.getMinY(), maxX: minMax.getMaxX(), maxY: minMax.getMaxY() };
}

interface ExportedBlock {
  readonly textBlock: TextBlock;
  readonly dim: XDimension2D;
  readonly margin: ClockwiseTopRightBottomLeft;
}

/** `TextBlockExporter#exportTo` for SVG, no chrome. @see TextBlockExporter.java:165-179, 310-320 */
function exportTextBlock(ctx: ExportContext, block: ExportedBlock): RenderFragment {
  const { textBlock, dim, margin } = block;
  const minDim = new XDimension2D(
    dim.getWidth() + margin.getLeft() + margin.getRight(),
    dim.getHeight() + margin.getTop() + margin.getBottom(),
  );
  const scale = resolveScaleFactor(
    ctx.diagram.scale,
    minDim.getWidth(),
    minDim.getHeight(),
    ctx.diagram.getSkinParam().getDpi(),
  );
  const pass: DrawPass = {
    textBlock,
    minDim,
    scale,
    translate: new UTranslate(margin.getLeft(), margin.getTop()),
    border: { width: minDim.getWidth(), height: minDim.getHeight() },
  };
  return fragmentOf(ctx, drawBlock(ctx, pass));
}

/** What a mainframe reads off the ink of the block it frames. */
interface FrameInk {
  readonly frameInk?: InkBox;
  readonly frameExtent?: { readonly width: number; readonly height: number };
}

/**
 * With chrome, upstream decorates the RAW block and exports the result with the margin and scale
 * (UgDiagram.java:185-189): the fragment is the raw block's dimension around `BODY_ANCHOR`, with the margin,
 * `scale` and `dpi` for `finalizeTitledDiagramFragment`, which calls `drawBodyAt` once with the resolved factor.
 * That call is the one draw of the block, as upstream has one (TextBlockExporter.java:288): a block that moves as
 * it is walked, as a `SvekResult` does (`svek/Cluster.java:342`), must not be drawn to learn anything else.
 */
function rawTextBlock(ctx: ExportContext, block: ExportedBlock, frame: FrameInk): RenderFragment {
  const { diagram } = ctx;
  const { textBlock, dim, margin } = block;
  const drawBodyAt = (scale: number, dx: number, dy: number): DrawnBlock =>
    drawBlock(ctx, { textBlock, minDim: dim, scale, translate: new UTranslate(dx, dy) });
  const dpi = diagram.getSkinParam().getDpi();
  const anchored = fragmentOf(
    ctx,
    { body: BODY_ANCHOR, width: dim.getWidth(), height: dim.getHeight() },
    {
      dpi,
      exportMargin: margin,
      drawBodyAt,
      // The border goes around the chrome too: `finalizeTitledDiagramFragment` draws it from these.
      ...diagramBorderOf(ctx.theme),
      ...(isExportScaled(diagram.scale, dpi) ? { numbersDeferred: true as const } : {}),
      ...frame,
    },
  );
  return diagram.scale === undefined ? anchored : { ...anchored, scaleSpec: diagram.scale };
}

/**
 * The three walks a mainframe makes of the block before it is drawn, each a `TextBlockUtils.getMinMax` of its own:
 * `BigFrame#computeWidth` (BigFrame.java:80), `BigFrame#computeHeight` (:88), both under the memoized
 * `calculateDimension` (TextBlockMemoized.java:56-63), then `computeDelta` as the frame is drawn
 * (DiagramChromeFactory.java:303, 336-341). A block that moves as it is walked gives each a different ink.
 */
function frameInkOf(textBlock: TextBlock, stringBounder: StringBounder): Required<FrameInk> {
  const { width } = bigFrameExtent(textBlockInk(textBlock, stringBounder));
  const { height } = bigFrameExtent(textBlockInk(textBlock, stringBounder));
  return { frameExtent: { width, height }, frameInk: textBlockInk(textBlock, stringBounder) };
}

/** The block every output of the diagram draws, with what a mainframe measured of it. */
export interface TitledBlock extends ExportedBlock {
  /** Present under a mainframe: `dim` is then the frame's extent, and nothing has asked the block its dimension. */
  readonly frame?: Required<FrameInk>;
}

/**
 * The block of the diagram: the maker's text block under its warnings, the dimension the export gives it and the
 * exporter's margin. It walks the block as the export does before its one draw, so every output that draws the
 * block once after it draws the same thing (`xdot-export/titled-xdot-picture.ts`).
 */
export function titledBlockOf(input: TitledExportInput): TitledBlock {
  const { diagram, measurer } = input;
  const stringBounder = stringBounderFor(measurer);
  // `DiagramChromeFactory.create`'s first step, `addWarnings` (DiagramChromeFactory.java:126).
  const textBlock = addWarnings(input.textBlock, diagram.getWarnings(), muteColorMapper(diagram));
  const margin = calculateMargin(diagram);
  if (isDisplayPositionedNull(diagram.annotations.mainFrame))
    return { textBlock, dim: textBlock.calculateDimension(stringBounder), margin };
  // Under a mainframe nothing asks the block its dimension: `decorateWithFrame` sizes the frame from the block's ink
  // and its `calculateDimension` asks only the frame (DiagramChromeFactory.java:298-304, 317-321, 336-341;
  // BigFrame.java:77-91). So a `SvekResult` is drawn where svek left it, its `moveDelta` never run
  // (SvekResult.java:128-133).
  const frame = frameInkOf(textBlock, stringBounder);
  return { textBlock, dim: new XDimension2D(frame.frameExtent.width, frame.frameExtent.height), margin, frame };
}

/** The diagram's text block as the fragment `src/index.ts` chromes and assembles. */
export function exportTitledTextBlock(
  input: TitledExportInput,
  route: TitledExportRoute,
  theme: Theme,
): RenderFragment {
  const { diagram, measurer } = input;
  const ctx: ExportContext = { diagram, measurer, route, theme };
  const { frame, ...block } = titledBlockOf(input);
  if (frame !== undefined) return rawTextBlock(ctx, block, frame);
  return isEmpty(diagram.annotations) ? exportTextBlock(ctx, block) : rawTextBlock(ctx, block, {});
}
