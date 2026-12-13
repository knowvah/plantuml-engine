/**
 * What every leaf of one description layout is sized with: the theme reads the sizers (`leaf-sizing.ts`,
 * `description-entity-image.ts`) take in place of upstream's `Style` and `ISkinParam` lookups. Port-only, until #303
 * moves the leaf images into core.
 */
import type { SpriteDimsLookup } from '../../core/creole-atoms.js';
import { emojiArtworkResolverFor, type EmojiArtworkResolver } from '../../core/internal-emoji-store.js';
import type { ActorStyle } from '../../core/skin/ActorStyle.js';
import { spriteDimsLookupFor } from '../../core/sprite-commands.js';
import type { ComponentStyle } from '../../core/svek/image/leaf-sizing.js';
import { GUILLEMET_DEFAULT, type GuillemetPair } from '../../core/text/Guillemet.js';
import {
  resolveElementFontSize,
  resolveElementLineThickness,
  resolveElementMinimumWidth,
  type Theme,
} from '../../core/theme.js';
import type { DescriptionDiagramAST } from './ast.js';
import { leafImageEnv, type LeafImageEnv } from './description-entity-image.js';

export interface LeafSizingCtx {
  /** `skinparam componentStyle` — gates the UML2 component corner icon. */
  readonly componentStyle: ComponentStyle | undefined;
  /** `skinparam actorStyle` / `Theme.actorStyle` (T7, description-leaf-
   *  sizing-audit) — threaded into `BoxSizingOpts.actorStyle` so the SIZER
   *  reads the SAME value the RENDERER does (`renderer-entity.ts
   *  #buildEntityParams`); see that field's own doc comment. */
  readonly actorStyle: ActorStyle | undefined;
  /** Per-element leaf-box content-width floor resolver: cascades a scoped
   *  `<style> <sname> { MinimumWidth N }` over the global `skinparam
   *  minClassWidth` (S1L-b T5 / S1L-g). Keyed by the node's USymbol so a
   *  `<style> package { MinimumWidth 300 }` floors packages but not a sibling
   *  `card` (ADR-3). `undefined` result ⇒ 0 (no floor). */
  readonly minimumWidthFor: (sname: string) => number | undefined;
  /** Per-element `FontSize` override for one USymbol — the same
   *  `resolveElementFontSize(theme, sname, 'title')` the RENDERER already
   *  calls, threaded so the sizer measures the same font (S1L-h). */
  readonly fontSizeFor: (sname: string) => number | undefined;
  /** S1L-tail G4/G5 — full rationale on the two `BoxSizingOpts` fields these feed. */
  readonly stereotypeFontSizeFor: (sname: string, stereo: readonly string[] | undefined) => number | undefined;
  readonly lineThicknessFor: (sname: string) => number | undefined;
  /** `skinparam wrapWidth` (`theme.wrapWidth`) — the entity DESC word-wrap
   *  width the leaf RENDERER already applies via `Fission.ts#getSplitted`
   *  (`EntityImageDescriptionSupport.ts#buildWrappedLines`). Threaded here so
   *  the SIZER wraps at the same points; 0 = no wrapping (S1L-d). */
  readonly wrapWidth: number;
  /** `skinparam guillemet` pair for DISPLAY text (`manageGuillemet`), S1L-f. */
  readonly guillemet: GuillemetPair;
  /** The theme reads a `leafType` leaf's image takes (`description-entity-image.ts#leafImageEnv`). */
  readonly leafImageEnv: LeafImageEnv;
  /** SI5b+E2r T7 seam (c): bridges `ast.sprites` (T4's `SpriteRegistry`) to
   *  T6's `SpriteDimsLookup` (seam (b), `sprite-commands.ts
   *  #spriteDimsLookupFor`) — consulted by `measureLeafNode` (D9) so a
   *  `<$sprite>` atom in a leaf's display text actually widens/heightens
   *  its DOT node size, per the batch-2 decision-journal's flagged gap. */
  readonly sprites: SpriteDimsLookup | undefined;
  /** Wave 3: Twemoji artwork by codepoint (`core/internal-emoji-store.ts`),
   *  carried SEPARATELY from `sprites` above because `spriteDimsLookupFor`
   *  reduces the registry to sprite DIMS and drops the emoji store (upstream
   *  keeps `Emoji` and `SpriteImage` apart too — see that store's doc).
   *  Threaded into `BoxSizingOpts.emojiArtwork` by
   *  `description-leaf-image.ts` so the SIZER's use-case ellipse is fitted to the REAL
   *  artwork's points, not the platform-glyph fallback's: `Footprint`
   *  collects what is actually DRAWN, so a renderer-only wiring measures one
   *  glyph and draws another (`planning/sizer-renderer-parity.md`).
   *  `undefined` = no emoji asset store wired, the default. */
  readonly emojiArtwork: EmojiArtworkResolver | undefined;
}

/** {@link LeafSizingCtx} of one layout. */
export function leafSizingCtx(ast: Pick<DescriptionDiagramAST, 'sprites'>, theme: Theme): LeafSizingCtx {
  return {
    componentStyle: theme.componentStyle,
    actorStyle: theme.actorStyle,
    minimumWidthFor: (sname) => resolveElementMinimumWidth(theme, sname),
    fontSizeFor: (sname) => resolveElementFontSize(theme, sname, 'title'),
    stereotypeFontSizeFor: (sname, stereo) => resolveElementFontSize(theme, sname, 'stereotype', stereo),
    lineThicknessFor: (sname) => resolveElementLineThickness(theme, sname),
    wrapWidth: theme.wrapWidth ?? 0,
    guillemet: {
      start: theme.colors.graph.guillemetStart ?? GUILLEMET_DEFAULT.start,
      end: theme.colors.graph.guillemetEnd ?? GUILLEMET_DEFAULT.end,
    },
    leafImageEnv: leafImageEnv(theme),
    sprites: ast.sprites === undefined ? undefined : spriteDimsLookupFor(ast.sprites),
    // Separate from `sprites`: `spriteDimsLookupFor` keeps the dims only and drops the registry's emoji store.
    emojiArtwork: emojiArtworkResolverFor(ast.sprites?.emoji),
  };
}
