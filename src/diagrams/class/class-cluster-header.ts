/**
 * `ClusterHeader#getStereoBlock` for a class/object package cluster
 * (cdd2-T19b): the group's DISPLAYED stereotype merged with the group's OWN
 * legend into the one block `ClusterDecoration` draws as the cluster's
 * "stereotype" and `ClusterHeader`'s constructor sizes into
 * `titleAndAttributeWidth/Height` (the DOT label table).
 *
 * Upstream (`svek/ClusterHeader.java:173-220`):
 *
 *   getStereoBlock: stereo = getStereoBlockWithoutLegend(...);
 *     legend = g.getLegend(); if (legend == null || legend.isNull()) return stereo;
 *     legendBlock = EntityImageLegend.create(legend.getDisplay(), skinParam);
 *     return DecorateEntityImage.add(null, legendBlock, stereo,
 *         legend.getHorizontalAlignment(), legend.getVerticalAlignment());
 *
 *   getStereoBlockWithoutLegend: stereotype == null -> empty(0,0); the
 *     visible labels (`CucaDiagram#getVisibleStereotypeLabels`,
 *     `CucaDiagram.java:596-620`) empty -> empty(0,0); else
 *     `Display.create(visibleStereotypes).create(fontConfiguration,
 *     getTitleHorizontalAlignment(), skinParam)`.
 *
 * The block is built ONCE at layout time as a plain SVG string with its own
 * top-left at (0, 0) -- this engine's "measure once, at layout time"
 * convention (`NamespaceGeo.wtitle`) -- and placed by each draw site:
 * `USymbolFolder#asBig` (`class-namespace-shape.ts`), `USymbolRectangle
 * #asBig` (`packageStyle rect`), and every other `USymbol#asBig` through
 * {@link clusterHeaderStereoTextBlock} (`undefined` -> `TextBlockUtils.empty(0,
 * 0)`, `ClusterHeader.java:189`). Under `scale`, each draw site places the
 * block in layout units and formats its deferred twin once at the factor
 * ({@link placedClusterHeaderBody}, ugs T1c).
 *
 * A `<<$sprite>>` stereotype (`stereotype.getSprite(skinParam)`,
 * `ClusterHeader.java:199-201`) replaces the label block (cdd5-T5c,
 * {@link buildStereoSprite}); an SVG sprite there is not drawn (the block is a
 * pre-built string, and the SVG sprite path draws through a klimt
 * `UGraphic`) -- it degrades to the label block. Not modelled: user
 * `skinparam legend*`/`<style> legend` overrides on a GROUP legend (this
 * layer sees only the `Theme`, not the skinparam map
 * `index.ts#applyAnnotationChrome` resolves the root legend's style from) --
 * no corpus fixture combines it with a group.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/DecorateEntityImage.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/activitydiagram3/ftile/EntityImageLegend.java
 */
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { ClassDiagramAST, Namespace } from './ast.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { AnnotationBlock } from '../../core/annotations/index.js';
import { buildAnnotationBlock, getTextX } from '../../core/annotations/index.js';
import { isDisplayPositionedNull } from '../../core/annotations/model.js';
import { resolveAnnotationStyles } from '../../core/annotations/style.js';
import { shiftFragmentBody } from '../../core/annotations/coord-shift.js';
import { scaleActivityBody } from '../../core/TextBlockExporter.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { VerticalAlignment } from '../../core/klimt/geom/VerticalAlignment.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import { UComment } from '../../core/klimt/shape/UComment.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import { text, image } from '../../core/svg.js';
import {
  StereotypeDecoration,
  cutLabels,
  GUILLEMET_NONE,
  GUILLEMET_DOUBLE_COMPARATOR,
} from '../../core/stereo/StereotypeDecoration.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { getSpriteMonochrome, getSpriteColor4096 } from '../../core/sprite-registry.js';
import {
  spriteMonochromeAsLike,
  spriteToPngDataUri,
  spriteColor4096ToPngDataUri,
} from '../../core/klimt/sprite/sprite-raster.js';
import { escapeComment, withDeferredFormat } from '../../core/svg-format.js';
import { coreVisibleLabels, wrapGuillemet } from './class-stereotype.js';
import type { Paint } from '../../core/paint.js';
import { namespaceLooks } from './class-group-looks.js';
import { alignedX } from './class-group-title.js';
import { atomFontSpec } from './class-member-creole-sea.js';
import { isNoPaint } from './class-package-style.js';
import { spriteBackColor } from '../../core/klimt/sprite/sprite-tint.js';
import { resolveGuillemetOption } from './class-layout-fonts.js';
import { fontAttrs } from './class-paint.js';

/** One composed header stereo block, top-left at (0, 0). */
export interface ClusterHeaderStereo {
  readonly width: number;
  readonly height: number;
  readonly body: string;
  /** ugs T1c (D2): {@link body} drawn with its numbers deferred (`svg-format.ts#withDeferredFormat`), for a draw at a
   *  document scale other than 1: upstream formats the header once, after the multiply (`SvgGraphics.java:467-474`),
   *  and rescaling the 3-dp {@link body} double-rounds. Set by {@link buildDrawnClusterHeaderStereo}. */
  readonly deferredBody?: string;
}

/**
 * `CucaDiagram#getVisibleStereotypeLabels` (`CucaDiagram.java:596-620`):
 * every label of the group's stereotype that no `hide|show [<<label>>]
 * stereotype` directive hides, asked of core through the group's entity
 * (`class-stereotype.ts#coreVisibleLabels`, cmc T10).
 *
 * cdd5-T5c: a group's stereotype is `Stereotype.build(stereotype)`
 * (`CommandPackage.java:196`) -> `StereotypeDecoration.buildSimple`, which
 * keeps the label RAW, and `Stereotype#getLabels` is `cutLabels(label,
 * guillemet)` (`Stereotype.java:177-183`, `StereotypeDecoration.java:
 * 186-195`) -- no `($sprite)`/`(C)` decoration strip, unlike a classifier's
 * `buildComplex`. So an unresolved `<<$nope>>` still shows `«$nope»`.
 */
export function visibleNamespaceStereotypeLabels(ns: Namespace): string[] {
  if (ns.stereotype === undefined) return [];
  const blob = `<<${ns.stereotype}>>`;
  // Hide/show compares the DOUBLE_COMPARATOR (raw) label; display uses NONE.
  return coreVisibleLabels(ns.entity, cutLabels(blob, GUILLEMET_NONE), cutLabels(blob, GUILLEMET_DOUBLE_COMPARATOR));
}

/**
 * `Stereotype#getSprite` (`Stereotype.java:108-117`) for a group: the
 * `buildSimple` decoration's sprite (`<<$name>>`/`<<$name{scale=N}>>`,
 * `StereotypeDecoration.java:129-141`), drawn as `Sprite#asTextBlock(
 * getHtmlColor(), null, spriteScale, null)` -- `buildSimple` sets no colour.
 * A monochrome or 4096-colour sprite rasterises exactly as the classifier
 * badge sprite does (`class-layout-header-creole.ts#resolveBadgeSpriteImage`);
 * `SpriteMonochrome#asTextBlock` sizes it `getWidth() * scale` x
 * `getHeight() * scale` (`SpriteMonochrome.java:221-225`). `undefined` when
 * the name does not resolve (upstream's `null`, so the labels run).
 */
function buildStereoSprite(
  ns: Namespace,
  sprites: SpriteRegistry | undefined,
  back: Paint,
): ClusterHeaderStereo | undefined {
  if (ns.stereotype === undefined || sprites === undefined) return undefined;
  const deco = StereotypeDecoration.buildSimple(`<<${ns.stereotype}>>`);
  if (deco.spriteName === undefined) return undefined;
  const mono = getSpriteMonochrome(sprites, deco.spriteName);
  const color4096 = mono === undefined ? getSpriteColor4096(sprites, deco.spriteName) : undefined;
  const png =
    mono !== undefined
      ? spriteToPngDataUri(
          spriteMonochromeAsLike(mono),
          undefined,
          // unwind2-S7: `USymbolFolder#asBig` draws the header after
          // `symbolContext.apply(ug)` (`USymbolFolder.java:224,228-229`), so
          // the sprite tints over the cluster fill (`SpriteMonochrome.java:216`).
          spriteBackColor(back),
          deco.spriteScale,
        )
      : color4096 !== undefined
        ? spriteColor4096ToPngDataUri(color4096, deco.spriteScale)
        : undefined;
  if (png === undefined) return undefined;
  return { width: png.width, height: png.height, body: image(0, 0, png.width, png.height, png.dataUri) };
}

/**
 * `getStereoBlockWithoutLegend`: one line per visible label in the
 * stereotype style's font, each aligned in the block by
 * `getTitleHorizontalAlignment()`. `undefined` == `empty(0,0)`.
 */
function buildStereoText(ns: Namespace, ast: ClassDiagramAST, theme: Theme, measurer: StringMeasurer) {
  // `ClusterHeader.java:199-201`: the sprite is tried before the labels.
  const looks = namespaceLooks(ns, theme);
  const sprite = buildStereoSprite(ns, ast.sprites, looks.back);
  if (sprite !== undefined) return sprite;
  const labels = visibleNamespaceStereotypeLabels(ns);
  if (labels.length === 0) return undefined;
  const font = atomFontSpec(looks.stereo);
  const guillemet = resolveGuillemetOption(theme);
  const lines = labels.map((l) => {
    const content = wrapGuillemet(l, guillemet);
    return { content, ...measurer.measure(content, font) };
  });
  const width = Math.max(...lines.map((l) => l.width));
  // cdd3-T21 (E3-1/E3-2): the stereotype style's own colour; transparent
  // ink draws no text but keeps the block's size (`DriverTextSvg.java:92-94`).
  const fill = looks.stereo.color;
  const height = lines.reduce((sum, line) => sum + line.height, 0);
  if (fill === null || isNoPaint(fill)) return { width, height, body: '' };
  let y = 0;
  let body = '';
  for (const line of lines) {
    y += line.height;
    const baseline = y - measurer.getDescent(font, line.content);
    body += text(alignedX(0, width, line.width, looks.title.alignment), baseline, line.content, {
      ...fontAttrs(font),
      fill,
      textLength: line.width,
    });
  }
  return { width, height, body };
}

/** `EntityImageLegend.create` -- `Style#createTextBlockBordered` with the
 *  `{root, root, document, classDiagram, legend}` style, the SAME bordered
 *  block the root legend draws (`core/annotations/blocks.ts`). */
function buildLegendBlock(ns: Namespace, theme: Theme, measurer: StringMeasurer): AnnotationBlock | undefined {
  const legend = ns.legend;
  if (legend === undefined || isDisplayPositionedNull(legend)) return undefined;
  const style = resolveAnnotationStyles(theme, new Map(), new Map()).legend;
  return buildAnnotationBlock('legend', legend.display!, style, measurer);
}

/** Body with its optional inline defs, `usymbol-shapes.ts#filledPath`'s
 *  prepend convention (`svgRoot` dedupes them). */
function withDefs(block: AnnotationBlock): string {
  return (block.extraDefs ?? '') + block.body;
}

/**
 * `ClusterHeader#getStereoBlock`: the stereo text alone, or
 * `DecorateEntityImage.add(null, legendBlock, stereo, hAlign, vAlign)` --
 * legend is the ORIGINAL (centred, `xImage = (total - legend) / 2`), the
 * stereo text sits above it for `VerticalAlignment.TOP` and below it
 * otherwise, x per `getTextX(..., hAlign)`; width = max, height = sum
 * (`DecorateEntityImage.java:84-160`). `undefined` when both are empty.
 */
export function buildClusterHeaderStereo(
  ns: Namespace,
  ast: ClassDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): ClusterHeaderStereo | undefined {
  const stereo = buildStereoText(ns, ast, theme, measurer);
  const legend = buildLegendBlock(ns, theme, measurer);
  if (legend === undefined) return stereo;
  const text2 = stereo ?? { width: 0, height: 0, body: '' };
  const width = Math.max(legend.width, text2.width);
  const height = legend.height + text2.height;
  const top = ns.legend!.verticalAlignment === VerticalAlignment.TOP;
  const halign = ns.legend!.horizontalAlignment ?? HorizontalAlignment.CENTER;
  const xText = getTextX(text2, { width, height }, halign);
  const legendBody = shiftFragmentBody(withDefs(legend), (width - legend.width) / 2, top ? text2.height : 0);
  const stereoBody = shiftFragmentBody(text2.body, xText, top ? 0 : legend.height);
  return { width, height, body: top ? stereoBody + legendBody : legendBody + stereoBody };
}

/**
 * {@link buildClusterHeaderStereo} for the header a cluster DRAWS: it also carries the body drawn deferred
 * ({@link ClusterHeaderStereo.deferredBody}), since the class scale factor is resolved only after layout
 * (`layout.ts#layoutClass`, `UgDiagram.java:138`). Built for every header, scaled or not: a page AST need not carry
 * the `scale` directive, and the unscaled draw never reads it.
 */
export function buildDrawnClusterHeaderStereo(
  ns: Namespace,
  ast: ClassDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): ClusterHeaderStereo | undefined {
  const header = buildClusterHeaderStereo(ns, ast, theme, measurer);
  if (header === undefined) return undefined;
  const deferred = withDeferredFormat(true, () => buildClusterHeaderStereo(ns, ast, theme, measurer));
  return deferred === undefined ? header : { ...header, deferredBody: deferred.body };
}

/**
 * The header body placed at `(dx, dy)` in layout units and drawn at document scale `k`: upstream draws the header
 * `TextBlock` through the cluster's scaled `UGraphic` (`ClusterHeader.java:173-220`), so each number is
 * `format((d + v) * k)` (`SvgGraphics.java:467-474`). The shift keeps full precision (`coord-shift.ts`) and
 * `scaleActivityBody` is the single format step. At `k === 1` this is the plain shift of the formatted body.
 */
export function placedClusterHeaderBody(header: ClusterHeaderStereo, dx: number, dy: number, k: number): string {
  if (k === 1 || header.deferredBody === undefined) return shiftFragmentBody(header.body, dx * k, dy * k);
  return scaleActivityBody(shiftFragmentBody(header.deferredBody, dx, dy), k);
}

/** Comment token the klimt draw leaves where the header belongs. */
const MARKER = 'cdd2 cluster header stereo';
/** {@link MARKER} as the XML writer serializes a `UComment`. */
const MARKER_COMMENT = '<!--' + escapeComment(MARKER) + '-->';

/**
 * The header as the klimt `TextBlock` `ClusterDecoration`/`USymbol#asBig`
 * consumes (`class-namespace-usymbol-shape.ts`): it reports the block's
 * dimensions so every `asBig` positions title and stereo exactly as
 * upstream, and at draw time records its translate and leaves a comment
 * marker in draw order; {@link spliceClusterHeaderStereo} then replaces the
 * marker with the pre-built string body at that translate.
 */
export function clusterHeaderStereoTextBlock(
  header: ClusterHeaderStereo | undefined,
  k = 1,
): {
  block: TextBlock;
  splice(svg: string): string;
} {
  if (header === undefined) return { block: TextBlockUtils.empty(0, 0), splice: (svg) => svg };
  let dx = 0;
  let dy = 0;
  const block: TextBlock = {
    drawU(ug: UGraphic): void {
      dx = ug.getTranslate().getDx();
      dy = ug.getTranslate().getDy();
      ug.draw(new UComment(MARKER));
    },
    calculateDimension(): XDimension2D {
      return new XDimension2D(header.width, header.height);
    },
  };
  return {
    block,
    // ugs T1b/T1c: a draw at `SvgOption.scale` k records its translate in layout units (`SvgGraphics.java:467-474`).
    splice: (svg) => svg.replace(MARKER_COMMENT, placedClusterHeaderBody(header, dx, dy, k)),
  };
}
