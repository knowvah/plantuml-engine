/**
 * renderer-entity.ts — T17: assembles `EntityImageDescription` (T14) for
 * one leaf `DescriptionNodeGeo` and draws it through klimt, translated to
 * its absolute layout position (`SvekResult.java:87`'s
 * `image.drawU(ug2.apply(new UTranslate(minX, minY)))` — flat, absolute
 * positioning; no coordinate-space nesting inside a parent container's
 * `<g>`, matching the jar's own flat draw order — see `renderer.ts`'s
 * module doc comment).
 *
 * `note` and `port` have no upstream `USymbol`/`EntityImageDescription`
 * mapping (`EntityImageNote`/`EntityImagePort` are separate, unported draw
 * classes — see `renderer-symbol.ts#resolveSymbol`'s doc comment) and draw
 * through a small local klimt-primitive fallback instead, preserving the
 * pre-T17 renderer's basic visual shape (rect + text) without upstream's
 * exact chrome. Documented approximation, not a T17 acceptance blocker
 * (neither symbol appears in the T17 zero-diff conformance fixture).
 */
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import { portStyleQuery, styleFont, stylePaint } from './description-entity-style.js';
import { callerFont, callerPaint } from './description-caller-tier.js';
import { hasCallerTheme } from '../../core/style-caller-theme.js';
import { rawStereotypeLabels } from './parse-helpers.js';
import { bareEntityName } from './namespace-groups.js';
import { GUILLEMET_DEFAULT } from '../../core/text/Guillemet.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { Theme } from '../../core/theme.js';
import { resolveElementPaint } from '../../core/theme.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { URectangle } from '../../core/klimt/shape/URectangle.js';
import { UPolygon } from '../../core/klimt/shape/UPolygon.js';
import { hexagonPolygonPoints } from '../../core/svek/hexagon-polygon.js';
import { Fore } from '../../core/klimt/Fore.js';
import { Back } from '../../core/klimt/Back.js';
import type { DescriptionNodeGeo } from './layout-helpers.js';
import {
  EntityImageDescription,
  type EntityImageDescriptionParams,
  type EntityImageDescriptionStereotypeSprite,
} from '../../core/svek/image/EntityImageDescription.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import {
  decorateEntityDrawing,
  type EntityDecorationInfo,
  type UGraphicWithGroups,
} from '../../core/svek/DecorateEntityImage.js';
import {
  upstreamKeyword,
  mapComponentStyle,
  textFont,
  resolveActorStyle,
} from '../../core/decoration/symbol/usymbol-resolve.js';
import { type SpriteRegistry, spriteDimsLookupFor } from '../../core/sprite-commands.js';
import { resolveStereotypeSprite } from '../../core/svek/image/EntityImageDescriptionDelegates.js';
import { makeAtomImageResolverFor } from '../../core/creole-atoms-image-resolver.js';
import { drawNote } from './renderer-note.js';
import { leafImageEnv, leafTypeImageFor } from './description-entity-image.js';
import { lineStyleStroke, parseColorOverride, type ColorOverride } from './renderer-color-override.js';
import { ENTITY_STROKE_WIDTH, leafLooks, stereotypeAlignmentOf } from './renderer-entity-looks.js';
import { PAINT_NONE } from '../../core/svg.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { Paint } from '../../core/paint.js';
import type { Style } from '../../core/style/Style.js';

/** Narrows `ug` to `UGraphicWithGroups` (duplicated locally per this
 *  codebase's established one-helper-per-call-site convention — see
 *  `Cluster.ts`/`EntityImageDescription.ts`'s own identical helpers). */
function requireGroups(ug: UGraphic): UGraphicWithGroups {
  const candidate = ug as Partial<UGraphicWithGroups>;
  if (typeof candidate.startGroup !== 'function' || typeof candidate.closeGroup !== 'function') {
    throw new Error('renderer-entity: ug does not support startGroup/closeGroup (see UGraphicSvg)');
  }
  return ug as UGraphicWithGroups;
}

/** `LinkStyle.getStroke3()` (decoration/LinkStyle.java:97-107) — the
 *  three fixed dash patterns upstream uses for `line.dashed`/`.dotted`/
 *  `.bold`, all with `nonZeroThickness()` = 1 (no thickness override
 *  syntax reaches entity declarations). Falls back to this renderer's
 *  default entity stroke when no line-style override is present. */
function overrideStroke(
  lineStyle: ColorOverride['lineStyle'],
  defaultThickness: number = ENTITY_STROKE_WIDTH,
): UStroke {
  // No inline line-style override: the element's own resolved LineThickness
  // (`skin rose`'s `componentDiagram { node { LineThickness 1.5 } }`) stands
  // in for the built-in `ENTITY_STROKE_WIDTH` default -- the dashed/dotted/
  // bold branches keep their fixed upstream thicknesses (LinkStyle.getStroke3).
  return lineStyleStroke(lineStyle) ?? UStroke.withThickness(defaultThickness);
}

/** Renderer-side twin of `leaf-sizing-entity.ts#spriteLabel` — the registry is
 *  narrowed through `spriteDimsLookupFor` so both producers ask the SAME
 *  lookup (`planning/sizer-renderer-parity.md`). */
function spriteLabel(
  node: DescriptionNodeGeo,
  sprites: SpriteRegistry | undefined,
): { stereotypeSprite?: EntityImageDescriptionStereotypeSprite } {
  const lookup = sprites === undefined ? undefined : spriteDimsLookupFor(sprites);
  const resolved = resolveStereotypeSprite(node.stereotypeSprite, lookup);
  return resolved === undefined ? {} : { stereotypeSprite: resolved };
}

export function buildEntityParams(
  node: DescriptionNodeGeo,
  theme: Theme,
  sprites: SpriteRegistry | undefined,
): EntityImageDescriptionParams {
  // Style comes from the FULL stereotype list; only the printed labels are filtered (EntityImageDescription.java:151-159,193).
  const stereotypeLabels = node.stereotype ?? [];
  const styleLabels = node.styleStereotype ?? stereotypeLabels;
  const override = node.color !== undefined ? parseColorOverride(node.color) : {};
  // dsq T5: the leaf's own `styleTitle`/`style`/`styleStereo` (`EntityImageDescription.java:149-175`), else the
  // entity-less fallback (`renderer-entity-looks.ts`).
  const looks = leafLooks(node, theme, override, styleLabels);
  // D3 (cdd6 T1b/T2f): the border's thickness doubles as the sprite decomposition's ambient stroke seed
  // (`SvgNanoParser.java:187-215#applyFillAndStroke`), so the body border and its sprite atoms agree.
  const lineThickness = looks.lineThickness;
  return {
    entity: { name: bareEntityName(node.id), uid: '', qualifiedName: node.id, location: null, url: node.url ?? null },
    symbol: {
      keyword: upstreamKeyword(node.symbol),
      actorStyle: resolveActorStyle(theme.actorStyle),
      componentStyle: mapComponentStyle(theme.componentStyle),
    },
    labels: {
      // cdd3-T28 (E3-14): `codeDisplay` = `entity.getName()` (java:180) --
      // the leaf id, which the sizer's `measureShownFolderTitle(node.id, ...)`
      // already reads; `buildDesc`'s package/empty branch compares it.
      codeName: node.id,
      displayText: node.display,
      stereotypeLabels,
      stereotypeRawLabels: rawStereotypeLabels(stereotypeLabels),
      // Same resolution the sizer performed (`leaf-sizing-entity.ts
      // #spriteLabel`), through the SAME `SpriteDimsLookup` narrowing, so the
      // drawn sprite cannot differ from the measured one.
      ...spriteLabel(node, sprites),
    },
    paint: {
      forecolor: looks.forecolor,
      backcolor: looks.backcolor,
      roundCorner: looks.roundCorner,
      diagonalCorner: looks.diagonalCorner,
      deltaShadow: looks.deltaShadow,
      stroke: lineStyleStroke(override.lineStyle) ?? looks.styleStroke ?? overrideStroke(undefined, lineThickness),
      fontTitle: override.text !== undefined ? { ...looks.fcTitle, color: override.text } : looks.fcTitle,
      fontBody: override.text !== undefined ? { ...looks.fc, color: override.text } : looks.fc,
      fontStereo: override.text !== undefined ? { ...looks.fcStereo, color: override.text } : looks.fcStereo,
      titleAlignment: looks.titleAlignment,
      defaultThickness: looks.defaultThickness,
      minimumWidth: looks.minimumWidth,
      ...(node.entitySizing?.minimumWidthTitle === undefined
        ? {}
        : { minimumWidthTitle: node.entitySizing.minimumWidthTitle }),
      stereotypeAlignment: stereotypeAlignmentOf(node),
      ...(looks.wrapWidth === undefined ? {} : { wrapWidth: looks.wrapWidth }),
      // `styleTitle.wrapWidth()` for `name` (`MethodsOrFieldsArea.java:255`), the same read the sizer makes.
      ...(looks.wrapWidthTitle === undefined ? {} : { wrapWidthTitle: looks.wrapWidthTitle }),
      guillemet: {
        start: theme.colors.graph.guillemetStart ?? GUILLEMET_DEFAULT.start,
        end: theme.colors.graph.guillemetEnd ?? GUILLEMET_DEFAULT.end,
      },
    },
    links: [],
    fixCircleLabelOverlapping: theme.fixCircleLabelOverlapping === true,
    // D3 (cdd6 T1b/T2f): forward this entity's own resolved LineThickness
    // as the sprite decomposition's ambient stroke -- see `lineThickness`'s
    // own doc comment above.
    atomImageResolverFor: makeAtomImageResolverFor(sprites, UStroke.withThickness(lineThickness)),
    // Same store the sizer measured through (`layout-helpers.ts`), off the
    // same registry — a one-sided wiring would draw a glyph the ellipse was
    // not fitted to (`planning/sizer-renderer-parity.md`).
    ...(sprites?.emoji === undefined
      ? {}
      : { emojiArtwork: (unicode: string): string | undefined => sprites.emoji?.get(unicode) }),
    // `EntityImageDescription#drawHexagon` draws the node polygon `DotStringFactory.java:414-420` read back off
    // graphviz (`EntityImageDescription.java:307-341`); derived from the node box as class does (`class-hexagon-leaf.ts`).
    ...(node.symbol === 'hexagon'
      ? { hexagonPolygon: new UPolygon(hexagonPolygonPoints(node.width, node.height)) }
      : {}),
  };
  // #lizard forgives -- pre-existing entity-params assembly (one object
  // literal, no branching); porting discipline forbids restructuring
  // faithfully-ported code during an unrelated change.
}

/**
 * dsq T5: `FontConfiguration.create(skinParam, getStyle())` (`AbstractEntityImageBorder.java:78-82`) and
 * `EntityImagePort.java:122-131`: inline colours, then the port style; the theme only for a node with no style (D2).
 */
function portLooks(node: DescriptionNodeGeo, theme: Theme): PortLooks {
  const override = node.color !== undefined ? parseColorOverride(node.color) : {};
  const port = node.entityStyle?.port;
  const looks = port === undefined ? legacyPortLooks(node, theme) : styledPortLooks(node, theme, port);
  return { font: looks.font, fill: override.back ?? looks.fill, border: override.line ?? looks.border };
}

/** A port's font and paints. */
interface PortLooks {
  readonly font: FontConfiguration;
  readonly fill: Paint;
  readonly border: Paint;
}

/** The pre-dsq theme reads: a port with no style (D2), and the D4 caller tier's legacy values. */
function legacyPortLooks(node: DescriptionNodeGeo, theme: Theme): PortLooks {
  const stereotypes = node.styleStereotype ?? node.stereotype ?? [];
  return {
    font: textFont(theme, 'port'),
    fill: resolveElementPaint(theme, 'port', 'background', stereotypes),
    border: resolveElementPaint(theme, 'port', 'border', stereotypes),
  };
}

/**
 * The port style's reads; D4: under a caller theme each keeps its pre-dsq theme value where the style is the skin's.
 * Without a caller theme the legacy values are never read, so they are not built.
 */
function styledPortLooks(node: DescriptionNodeGeo, theme: Theme, port: Style): PortLooks {
  const styled: PortLooks = {
    font: styleFont(port),
    fill: stylePaint(port, 'BackGroundColor') ?? PAINT_NONE,
    border: stylePaint(port, 'LineColor') ?? PAINT_NONE,
  };
  if (!hasCallerTheme(theme)) return styled;
  const legacy = legacyPortLooks(node, theme);
  // Code review: styledPortLooks rebuilds the port style query from the geo node's printed stereotype, not its
  // styleStereotype, so under `hide stereotype` plus a caller theme it can differ from the query that produced the
  // stored style. Revisit if ports gain stereotype-keyed styling in the caller-theme tier, or store the query on the
  // style as clusterQuery does.
  const read = { theme, style: port, query: portStyleQuery(node) };
  return {
    font: callerFont(read, legacy.font, styled.font),
    fill: callerPaint(read, 'BackGroundColor', legacy.fill, styled.fill),
    border: callerPaint(read, 'LineColor', legacy.border, styled.border),
  };
}

/** Jar-verified port box border thickness (`EntityImagePort
 *  .getUStroke()`, svek/image/EntityImagePort.java:139-141) -- FIXED at
 *  1.5, independent of `ENTITY_STROKE_WIDTH`'s 0.5 (the regular-entity
 *  default) and of any `#line:`/`line.dashed` override (upstream's
 *  `drawU` never reads `getEntity().getColors()`'s stroke override for a
 *  port -- only backcolor/bordercolor). */
const PORT_STROKE_WIDTH = 1.5;

/** `EntityImagePort.drawU` (svek/image/EntityImagePort.java:99-137): draws
 *  the port's OWN display text (`getDesc()` — `leaf.getDisplay()`, i.e.
 *  `node.display`, CENTER-aligned) positioned above or below the port's
 *  small square box (never inside it — the box stays a fixed
 *  `RADIUS*2` square regardless of label width), THEN the box itself —
 *  text first, box second, matching the jar's own child order (`<text>`
 *  before `<rect>` in every jar-cached port fixture). Horizontal
 *  centering: `x = 0 - (dimDesc.width - node.width) / 2`. Vertical side:
 *  `node.portLabelAbove` (set once, at layout time, by `layout.ts
 *  #applyPortLabelPositions` — see that field's doc comment; `undefined`
 *  — a port with no resolved parent cluster, not reachable from any real
 *  `parseDescription()` output — defaults to the "below" branch, same as
 *  upstream's own `false` case). Fill/border: the entity's inline colours
 *  first, then the `resolveElementPaint` cascade (`sname: 'port'`, jar-verified
 *  `#F1F1F1`/`#181818` by default), NOT `theme.colors.border` for both. */
function drawPortFallback(ug: UGraphic, node: DescriptionNodeGeo, theme: Theme, uid: string): void {
  const info: EntityDecorationInfo = { name: bareEntityName(node.id), qualifiedName: node.id, uid, location: null };
  const { font, fill, border } = portLooks(node, theme);
  decorateEntityDrawing(
    requireGroups(ug),
    info,
    {
      drawU(inner: UGraphic): void {
        const desc = buildTextBlock(node.display, font, HorizontalAlignment.CENTER);
        const dimDesc = desc.calculateDimension(inner.getStringBounder());
        const x = -(dimDesc.getWidth() - node.width) / 2;
        const y = node.portLabelAbove === true ? -(node.height + dimDesc.getHeight()) : node.height;
        desc.drawU(inner.apply(new UTranslate(x, y)));
        const rect = URectangle.build(node.width, node.height);
        inner.apply(new Fore(border)).apply(new Back(fill)).apply(UStroke.withThickness(PORT_STROKE_WIDTH)).draw(rect);
      },
    },
    { withComment: false },
  );
}

/** Draws one leaf entity, translated to its absolute layout position.
 *  Text measurement (dual-measurer conformance seam) is NOT threaded as a
 *  function parameter here — `EntityImageDescription.drawU`/its internal
 *  `TextBlock`s read the active measurer from `ug.getStringBounder()`
 *  (the single render-phase injection seam, `renderer.ts`'s
 *  `UGraphicSvg.build` call). See `EntityImageDescriptionSupport.ts`'s
 *  `buildTextBlock` doc comment for why this is safe (lazy — no
 *  measurement happens before a `ug`/`stringBounder` is available). */
export function drawEntity(
  ug: UGraphic,
  node: DescriptionNodeGeo,
  theme: Theme,
  uid: string,
  sprites?: SpriteRegistry,
): void {
  const translated = ug.apply(new UTranslate(node.x, node.y));
  if (node.symbol === 'note') {
    drawNote(translated, node, theme, uid, sprites);
    return;
  }
  if (node.symbol === 'port') {
    drawPortFallback(translated, node, theme, uid);
    return;
  }
  // `GeneralImageBuilder.java:183-187`: a map or json leaf draws its own image, never `EntityImageDescription`.
  const leafImage = node.leafType === undefined ? undefined : leafTypeImageFor(node, leafImageEnv(theme), uid);
  if (leafImage !== undefined) {
    leafImage.drawU(translated);
    return;
  }
  const params = buildEntityParams(node, theme, sprites);
  new EntityImageDescription({ ...params, entity: { ...params.entity, uid } }).drawU(translated);
}

/** `SvekNode#getMagneticBorder` (`SvekNode.java:486-492`): the image's, translated to the node's corner. */
export function leafMagneticBorder(
  node: DescriptionNodeGeo,
  theme: Theme,
  sprites: SpriteRegistry | undefined,
): MagneticBorder | undefined {
  if (node.symbol !== 'folder' && node.symbol !== 'package') return undefined;
  const orig = new EntityImageDescription(buildEntityParams(node, theme, sprites)).getMagneticBorder();
  return {
    getForceAt(position, stringBounder) {
      return orig.getForceAt({ x: position.x - node.x, y: position.y - node.y }, stringBounder);
    },
  };
}
