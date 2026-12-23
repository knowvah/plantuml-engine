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
 * The block is measured ONCE, at layout time, with its own top-left at
 * (0, 0) -- this engine's "measure once, at layout time" convention
 * (`NamespaceGeo.wtitle`) -- and drawn as a plain SVG string by each draw site:
 * `USymbolFolder#asBig` (`class-namespace-shape.ts`), `USymbolRectangle
 * #asBig` (`packageStyle rect`), and every other `USymbol#asBig` through
 * {@link clusterHeaderStereoTextBlock} (`undefined` -> `TextBlockUtils.empty(0,
 * 0)`, `ClusterHeader.java:185-196`).
 *
 * A `<<$sprite>>` stereotype (`stereotype.getSprite(skinParam)`,
 * `ClusterHeader.java:199-201`) replaces the label block (cdd5-T5c,
 * {@link buildStereoSprite}); an SVG sprite there is not drawn (the block
 * draws a string, and the SVG sprite path draws through a klimt `UGraphic`) --
 * it degrades to the label block.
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
import { renderDrawableToFragment } from '../../core/klimt/document-shell-fragment.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { create as createLegend } from '../../core/svek/EntityImageLegend.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import { getTextX } from '../../core/annotations/index.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { shiftFragmentBody } from '../../core/annotations/coord-shift.js';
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
import { escapeComment } from '../../core/svg-format.js';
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
  /** The block's markup, drawn in the document's own number format (`svg-format.ts#withDeferredFormat`): the jar
   *  formats each number once, after the export's scale (`SvgGraphics.java:540-542`). */
  readonly draw: () => string;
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
  return { width: png.width, height: png.height, draw: () => image(0, 0, png.width, png.height, png.dataUri) };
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
  if (fill === null || isNoPaint(fill)) return { width, height, draw: () => '' };
  const draw = (): string => {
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
    return body;
  };
  return { width, height, draw };
}

/** The group's own legend, core's block (`EntityImageLegend.create`) drawn at the origin. */
function buildLegendBlock(ns: Namespace, measurer: StringMeasurer): ClusterHeaderStereo | undefined {
  const legend = ns.entity?.getLegend();
  if (ns.entity === undefined || legend === undefined || legend.isNull()) return undefined;
  const diagram = ns.entity.getDiagram() as ClassDiagram;
  const styleName = getStyleName(diagram.getDiagramType());
  const block = createLegend(legend.getDisplay(), styleName, diagram.getSkinParam());
  const dim = block.calculateDimension(new MeasurerStringBounder(measurer));
  const { width, height } = { width: dim.getWidth(), height: dim.getHeight() };
  const uid = `${ns.entity.getUid()}-legend`;
  const draw = (): string => {
    const { body, extraDefs = '' } = renderDrawableToFragment(block, { uid, width, height, measurer });
    return extraDefs + body;
  };
  return { width, height, draw };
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
  const legend = buildLegendBlock(ns, measurer);
  if (legend === undefined) return stereo;
  const text2 = stereo ?? { width: 0, height: 0, draw: () => '' };
  const width = Math.max(legend.width, text2.width);
  const height = legend.height + text2.height;
  const top = ns.legend!.verticalAlignment === VerticalAlignment.TOP;
  const halign = ns.legend!.horizontalAlignment ?? HorizontalAlignment.CENTER;
  const xText = getTextX(text2, { width, height }, halign);
  const draw = (): string => {
    const legendBody = shiftFragmentBody(legend.draw(), (width - legend.width) / 2, top ? text2.height : 0);
    const stereoBody = shiftFragmentBody(text2.draw(), xText, top ? 0 : legend.height);
    return top ? stereoBody + legendBody : legendBody + stereoBody;
  };
  return { width, height, draw };
}

/** The header's markup placed at `(dx, dy)`. */
export function placedClusterHeaderBody(header: ClusterHeaderStereo, dx: number, dy: number): string {
  return shiftFragmentBody(header.draw(), dx, dy);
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
 * marker with the header's markup at that translate.
 */
export function clusterHeaderStereoTextBlock(header: ClusterHeaderStereo | undefined): {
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
    // A replacement function: `$$` or `$&` in a stereotype is text, not a pattern.
    splice: (svg) => svg.replace(MARKER_COMMENT, () => placedClusterHeaderBody(header, dx, dy)),
  };
}
