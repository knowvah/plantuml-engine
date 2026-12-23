/**
 * diagram-border.ts -- `TextBlockExporter#maybeDrawBorder` (`core/TextBlockExporter.java:326-343`): the rectangle around
 * the exported document, chrome and margin included. It has no branch per diagram type.
 */
import type { RenderFragment } from './dispatcher.js';
import type { Theme } from './theme.js';
import type { ExportedDimension } from './document-margin.js';
import { resolveColorToSvgHex } from './klimt/color/HColorSet.js';
import { colorMapperOf } from './klimt/color/fragment-color-mapper.js';
import { rect } from './svg.js';
import { withDeferredFormat } from './svg-format.js';
import type { UGraphic } from './klimt/UGraphic.js';
import { Fore } from './klimt/Fore.js';
import { UStroke } from './klimt/UStroke.js';
import { URectangle } from './klimt/shape/URectangle.js';

/** `UStroke.simple()` (`klimt/UStroke.java:71-73`): the stroke when only the colour is set (`:333-334`). */
const DEFAULT_THICKNESS = 1;

/** `HColors.BLACK`: the colour when only the thickness is set (`:342`). */
const DEFAULT_COLOR = '#000000';

/** `klimt/drawing/svg/DriverRectangleSvg.java:71`: `svgRectangle(..., rx / 2, ry / 2, ...)`. */
const SVG_ROUND_CORNER_DIVISOR = 2;

/** The border's fields of a fragment. */
type DiagramBorder = Pick<RenderFragment, 'diagramBorderColor' | 'diagramBorderThickness' | 'diagramBorderRoundCorner'>;

/** The border's colour before the document's mapper, or `undefined` when neither colour nor thickness is set
 *  (`:330-336`). */
function borderColorOf(theme: Theme): string | undefined {
  const { diagramBorderColor, diagramBorderThickness } = theme.colors.graph;
  if (diagramBorderColor !== undefined) return resolveColorToSvgHex(diagramBorderColor);
  return diagramBorderThickness === undefined ? undefined : DEFAULT_COLOR;
}

/**
 * What the skin params say of the border: nothing when neither its colour nor its thickness is set (`:330-336`). The
 * corner is `CornerParam.diagramBorder`, else the plain `skinparam roundCorner` (`skin/SkinParam.java:911-925`), which
 * `skinparam-theme-builder.ts` has already folded into the one field.
 */
export function diagramBorderOf(theme: Theme): DiagramBorder {
  const color = borderColorOf(theme);
  if (color === undefined) return {};
  const { diagramBorderThickness, diagramBorderRoundCorner } = theme.colors.graph;
  return {
    // The stroke goes through the document's colour mapper (`DriverRectangleSvg.java:90-104`).
    diagramBorderColor: colorMapperOf(theme)?.(color) ?? color,
    ...(diagramBorderThickness === undefined ? {} : { diagramBorderThickness }),
    ...(diagramBorderRoundCorner === undefined ? {} : { diagramBorderRoundCorner }),
  };
}

/** The border's rectangle (`:338-340`). `URectangle` refuses a zero side, as upstream's does (`URectangle.java:141-145`):
 *  a border exactly as thick as the document is an error page. */
function borderRectangle(border: DiagramBorder, thickness: number, dimension: ExportedDimension): URectangle {
  return URectangle.build(dimension.width - thickness, dimension.height - thickness).rounded(
    border.diagramBorderRoundCorner ?? 0,
  );
}

/** The fields {@link diagramBorderRect} reads of a fragment. */
type BorderedFragment = DiagramBorder & Pick<RenderFragment, 'numbersDeferred'>;

/**
 * The border of a document of `dimension` (`calculateFinalDimension`, `:310-314`: before `ensureVisible` truncates it),
 * or nothing. It stands at the origin, drawn before the margin's translate (`:282-284`).
 *
 * A border thicker than the document draws nothing (`SvgGraphics.java:618-619`). On a fragment whose numbers are deferred
 * its own are too: the export formats them once (`:540-542`).
 */
export function diagramBorderRect(fragment: BorderedFragment, dimension: ExportedDimension | undefined): string {
  const { diagramBorderColor } = fragment;
  // Code review: every producer that sets the border also declares a dimension, so `undefined` drops nothing today.
  // Revisit if a producer sets `diagramBorderColor` without a block and margin.
  if (diagramBorderColor === undefined || dimension === undefined) return '';
  const thickness = fragment.diagramBorderThickness ?? DEFAULT_THICKNESS;
  const rectangle = borderRectangle(fragment, thickness, dimension);
  const [width, height] = [rectangle.getWidth(), rectangle.getHeight()];
  if (width <= 0 || height <= 0) return '';
  // A zero radius prints no `rx` or `ry`.
  const corner = rectangle.getRx() / SVG_ROUND_CORNER_DIVISOR;
  return withDeferredFormat(fragment.numbersDeferred === true, () =>
    rect(0, 0, width, height, {
      fill: 'none',
      stroke: diagramBorderColor,
      strokeWidth: thickness,
      ...(corner > 0 ? { rx: corner, ry: corner } : {}),
    }),
  );
}

/**
 * {@link diagramBorderRect} for an engine that draws its whole document through klimt. `ug` is the document's own,
 * before the margin's translate and the handwritten filter (`:282-286`), so its driver maps the colour and halves the
 * corner.
 */
export function drawDiagramBorder(ug: UGraphic, theme: Theme, dimension: ExportedDimension): void {
  const color = borderColorOf(theme);
  if (color === undefined) return;
  const { diagramBorderThickness: thickness = DEFAULT_THICKNESS } = theme.colors.graph;
  ug.apply(new Fore(color))
    .apply(UStroke.withThickness(thickness))
    .draw(borderRectangle(diagramBorderOf(theme), thickness, dimension));
}
