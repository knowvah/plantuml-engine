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
import type { HColorGradient } from './klimt/color/HColorGradient.js';
import type { HColorSimple } from './klimt/color/HColorSimple.js';
import type { SvgDimensionStyleFlag } from './klimt/document-shell.js';
import { extractFlatContent, VERSION_PLACEHOLDER } from './klimt/document-shell.js';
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
import type { StringMeasurer } from './measurer.js';
import { withPrintedDiagramType } from './printed-diagram-type.js';
import { isExportScaled, resolveScaleFactor, type ScaleSpec } from './scale-command.js';
import type { SkinParam } from './skin/SkinParam.js';
import type { Theme } from './theme.js';
import { StyleQueries } from './style/StyleQueries.js';
import { getStyleName } from './svek/diagram-type-style-name.js';
import { BODY_ANCHOR } from './TextBlockExporter.js';
import type { DiagramType } from './TitledDiagram.js';
import type { Warning } from './warning/Warning.js';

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

/** `createUGraphicSVG`. @see TextBlockExporter.java:393-425 */
function svgGraphic({ diagram, measurer, route }: ExportContext, pass: DrawPass): UGraphicSvg {
  const option = basicSvgOption({
    ...lengthAdjustOverride(diagram.getSkinParam().getlengthAdjust()),
    // `option.withSvgDimensionStyle(skinParam.svgDimensionStyle())` (TextBlockExporter.java:420).
    svgDimensionStyle: diagram.getSkinParam().svgDimensionStyle(),
    minDim: { width: pass.minDim.getWidth(), height: pass.minDim.getHeight() },
    backcolor: calculateBackColor(diagram),
    colorMapper: muteColorMapper(diagram),
    scale: pass.scale,
    rootAttributes: new Map([['data-diagram-type', route.printed]]),
  });
  return UGraphicSvg.build(0, option, VERSION_PLACEHOLDER, driverBounderFor(measurer), measurer);
}

/** The text block drawn per `pass`. @see TextBlockExporter.java:281-289 */
function drawSvg(ctx: ExportContext, pass: DrawPass): { svg: string; width: number; height: number } {
  const ug = svgGraphic(ctx, pass);
  // `maybeDrawBorder(ug, dim)`, before the margin's translate and the handwritten filter (:282-286).
  if (pass.border !== undefined) drawDiagramBorder(ug, ctx.theme, pass.border);
  let drawn: UGraphic = ug.apply(pass.translate);
  if (ctx.diagram.isHandwritten()) drawn = new UGraphicHandwritten(drawn);
  pass.textBlock.drawU(drawn);
  const svg = ug.getSvgString();
  return { svg, ...ug.getScaledCanvas() };
}

/** Draws per `pass` and unwraps the document to a fragment whose body is the flat drawing. */
function drawFragment(ctx: ExportContext, pass: DrawPass): RenderFragment & SvgDimensionStyleFlag {
  const { diagram, route } = ctx;
  const backcolor = toSvgPaint(calculateBackColor(diagram), muteColorMapper(diagram));
  const { svg, width, height } = drawSvg(ctx, pass);
  const { body, extraDefs } = extractFlatContent(svg);
  const lengthAdjust = diagram.getSkinParam().getlengthAdjust();
  const fragment: RenderFragment & SvgDimensionStyleFlag = {
    body,
    width,
    height,
    diagramType: route.route,
    // The shell re-roots the fragment from the canvas products: truncated for `style` and `viewBox`, formatted for
    // `width` and `height` (SvgGraphics.java:845-858).
    scaledCanvas: true,
    ...(lengthAdjust === undefined ? {} : { lengthAdjust }),
    // The shell re-roots the fragment, so it carries the option too: `false` drops the root `style`/`width`/`height`
    // (SvgGraphics.java:853-857).
    ...(diagram.getSkinParam().svgDimensionStyle() ? {} : { svgDimensionStyle: false as const }),
  };
  // A gradient backcolor leaves `backcolorString` null (SvgGraphics.java:185-190, 850-851): no root `background:`.
  const withBackground =
    typeof backcolor === 'string'
      ? { ...fragment, background: backcolor }
      : { ...fragment, backgroundGradient: backcolor };
  const drawn = extraDefs.length > 0 ? { ...withBackground, extraDefs } : withBackground;
  return route.printed === route.route ? drawn : withPrintedDiagramType(drawn, route.printed);
}

/** `TextBlockUtils.getMinMax(block, sb, false)`: the ink a mainframe frames (`DiagramChromeFactory.java:312, 337`). */
function textBlockInk(textBlock: TextBlock, stringBounder: StringBounder): InkBox {
  const minMax = TextBlockUtils.getMinMax(textBlock, stringBounder, false);
  return { minX: minMax.getMinX(), minY: minMax.getMinY(), maxX: minMax.getMaxX(), maxY: minMax.getMaxY() };
}

/** `BigFrame`'s `ww` by `hh`: the extent of an ink the frame goes around. @see BigFrame.java:81, 89 */
function inkExtent(ink: InkBox): XDimension2D {
  return new XDimension2D(
    ink.minX >= 0 ? ink.maxX : ink.maxX - ink.minX,
    ink.minY >= 0 ? ink.maxY : ink.maxY - ink.minY,
  );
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
  return drawFragment(ctx, {
    textBlock,
    minDim,
    scale,
    translate: new UTranslate(margin.getLeft(), margin.getTop()),
    border: { width: minDim.getWidth(), height: minDim.getHeight() },
  });
}

/**
 * With chrome, upstream decorates the RAW block and exports the result with the margin and scale
 * (UgDiagram.java:185-189): the fragment is the raw block's dimension around `BODY_ANCHOR`, with the margin,
 * `scale` and `dpi` for `finalizeTitledDiagramFragment`, which calls `drawBodyAt` once with the resolved factor.
 */
function rawTextBlock(ctx: ExportContext, block: ExportedBlock, frameInk: { frameInk?: InkBox }): RenderFragment {
  const { diagram } = ctx;
  const { textBlock, dim, margin } = block;
  const background = drawFragment(ctx, { textBlock, minDim: dim, scale: 1, translate: new UTranslate(0, 0) });
  const drawBodyAt = (scale: number, dx: number, dy: number): Pick<RenderFragment, 'body' | 'width' | 'height'> =>
    drawFragment(ctx, { textBlock, minDim: dim, scale, translate: new UTranslate(dx, dy) });
  const dpi = diagram.getSkinParam().getDpi();
  const anchored: RenderFragment = {
    ...background,
    body: BODY_ANCHOR,
    width: dim.getWidth(),
    height: dim.getHeight(),
    dpi,
    exportMargin: margin,
    drawBodyAt,
    // The border goes around the chrome too: `finalizeTitledDiagramFragment` draws it from these.
    ...diagramBorderOf(ctx.theme),
    ...(isExportScaled(diagram.scale, dpi) ? { numbersDeferred: true as const } : {}),
    ...frameInk,
  };
  return diagram.scale === undefined ? anchored : { ...anchored, scaleSpec: diagram.scale };
}

/** The diagram's text block as the fragment `src/index.ts` chromes and assembles. */
export function exportTitledTextBlock(
  input: TitledExportInput,
  route: TitledExportRoute,
  theme: Theme,
): RenderFragment {
  const { diagram, measurer } = input;
  const ctx: ExportContext = { diagram, measurer, route, theme };
  const stringBounder = stringBounderFor(measurer);
  // `DiagramChromeFactory.create`'s first step, `addWarnings` (DiagramChromeFactory.java:126).
  const textBlock = addWarnings(input.textBlock, diagram.getWarnings(), muteColorMapper(diagram));
  const margin = calculateMargin(diagram);
  if (isDisplayPositionedNull(diagram.annotations.mainFrame)) {
    const block: ExportedBlock = { textBlock, dim: textBlock.calculateDimension(stringBounder), margin };
    return isEmpty(diagram.annotations) ? exportTextBlock(ctx, block) : rawTextBlock(ctx, block, {});
  }
  // Under a mainframe nothing asks the block its dimension: `decorateWithFrame` sizes the frame from the block's ink
  // and its `calculateDimension` asks only the frame (DiagramChromeFactory.java:298-304, 317-321, 336-341;
  // BigFrame.java:77-91). So a `SvekResult` is drawn where svek left it, its `moveDelta` never run
  // (SvekResult.java:128-133).
  const frameInk = textBlockInk(textBlock, stringBounder);
  return rawTextBlock(ctx, { textBlock, dim: inkExtent(frameInk), margin }, { frameInk });
}
