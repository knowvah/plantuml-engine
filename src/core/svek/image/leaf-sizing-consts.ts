/**
 * Shared constants + context types for description leaf sizing.
 *
 * Split out of `leaf-sizing.ts` (S1L-f part 2b) so it and
 * `leaf-sizing-folder.ts` can both depend on the per-USymbol tables without
 * importing each other — the geometry lives with the sizing rule that uses
 * it, the numbers live here.
 */

import type { USymbol } from '../../descriptive-keywords.js';
import type { GuillemetPair } from '../../text/Guillemet.js';
import type { ActorStyle } from '../../skin/ActorStyle.js';

/** `skinparam componentStyle` — only `uml2` (the default) draws the corner
 *  component icon; `uml1` and `rectangle` render a plain box. */
export type ComponentStyle = 'uml2' | 'uml1' | 'rectangle';

/** Per-diagram box-sizing context threaded from `LeafSizingCtx` into
 *  `measureLeafNode`. Bundled (rather than separate params) to keep the
 *  sizing signatures within the argument-count budget. */
export interface BoxSizingOpts {
  /** Twemoji artwork by codepoint (`core/internal-emoji-store.ts`), for the
   *  emoji draw path the use-case ellipse fit runs through `Footprint`.
   *  Absent = no emoji asset store wired; the emoji falls back to its
   *  platform-glyph run. Must match what the RENDERER resolves
   *  (`planning/sizer-renderer-parity.md`). */
  readonly emojiArtwork?: ((unicode: string) => string | undefined) | undefined;
  componentStyle?: ComponentStyle | undefined;
  /** `skinparam actorStyle` / `Theme.actorStyle` (T7, description-leaf-
   *  sizing-audit) — the SAME field the RENDERER reads, so an `actor`/`actor-business`
   *  leaf's stickman/awesome/hollow drawing sizes to match what gets drawn.
   *  Absent = upstream's own default, `ActorStyle.STICKMAN`. */
  actorStyle?: ActorStyle | undefined;
  /** `skinparam minClassWidth` / style `MinimumWidth` (`PName.MinimumWidth`) —
   *  floors the text-block CONTENT width, before margin + icon. Default 0. */
  minimumWidth?: number | undefined;
  /** `skinparam wrapWidth` / `style.wrapWidth()` (`PName.MaximumWidth`) —
   *  word-wraps the entity's DESC text block, and only that one (upstream's
   *  `BodyFactory.create3` passes the strategy to `desc`; `name`/`stereo`
   *  never receive it). 0/absent = no wrapping, upstream's own default. */
  wrapWidth?: number | undefined;
  /** `skinparam guillemet` (`theme.guillemetStart`/`End`) — the pair a
   *  `<<…>>` run in the DISPLAY is rewritten to. Threaded so the sizer
   *  measures what `manageGuillemet` will actually render (S1L-f); absent =
   *  upstream's `«`/`»` default. */
  guillemet?: GuillemetPair | undefined;
  /** Per-element font SIZE override (`skinparam <sname>FontSize N` /
   *  `<style> <sname> { FontSize N }`), already resolved for this node's
   *  USymbol by `resolveElementFontSize(theme, sname, 'title')` — the SAME
   *  call `renderer-symbol.ts#textFont` makes, so box and ink agree. Only
   *  the SIZE is threaded: `glyphWidth` ignores the family (`_fontName`),
   *  so `FontName`/`FontStyle` are width-neutral under the deterministic
   *  width table. Absent = the diagram-wide font size (S1L-h). */
  fontSize?: number | undefined;
  /** Per-element STEREOTYPE font SIZE override, resolved the SAME way
   *  {@link BoxSizingOpts.fontSize} resolves the title size —
   *  `resolveElementFontSize(theme, sname, 'stereotype', node.stereotype)`,
   *  including the per-stereotype-NAME (`<<bar>>` / `.bar`) cascade tier.
   *  A SECOND slot, not a repointing of `fontSize`: upstream sizes the
   *  stereotype block and the label block from two independent
   *  `FontConfiguration`s (`EntityImageDescription.java:184-201`), and
   *  collapsing them onto one measured `nodefoo`/`nodebar` at 112.250×70 /
   *  113.375×70 — WORSE than the un-threaded state on both dimensions,
   *  because the single slot then also inflates the label
   *  (`plans/s1l-tail-diagnosis/findings/element-font.md`, `loroto-06`'s
   *  `ruledOut`). Absent = fall through to the already-resolved title font
   *  size, which is current behavior (S1L-tail G4). */
  stereotypeFontSize?: number | undefined;
  /** Per-element `LineThickness` override (`<style> <sname> { LineThickness
   *  N }`), resolved by `resolveElementLineThickness` — the value the renderer strokes with. Size-affecting on the `USymbolSimpleAbstract` family,
   *  whose drawings fold `+ 2×thickness` into `getPreferredWidth/Height`
   *  (`ActorAwesome.ts:113-119`, jar-proven in
   *  `planning/sizer-renderer-parity.md`'s `LineThickness` GAP row). Absent =
   *  {@link DEFAULT_SIZING_STROKE_THICKNESS}, current behavior (S1L-tail
   *  G5). */
  lineThickness?: number | undefined;
}

/** Legacy actor box constants (kept for the re-export; the DOT size now comes
 *  from the stickman + label stack below). */
export const ACTOR_WIDTH = 50;
export const ACTOR_HEIGHT = 70;
/** ActorStickMan.getPreferredWidth = max(arms 13, legs 13) × 2 + 2×thickness
 *  = 26 + 1 (default thickness 0.5). */
export const ACTOR_STICKMAN_WIDTH = 27;
/** ActorStickMan.getPreferredHeight = headDiam 16 + body 27 + legsY 15 +
 *  2×thickness + 1 = 59 + 1 (default thickness 0.5, no shadow). */
export const ACTOR_STICKMAN_HEIGHT = 60;
/** Legacy fixed use-case ellipse height (renderer fallback / re-export). The
 *  actual DOT size now comes from the containing-ellipse formula below. */
export const USECASE_HEIGHT = 40;
/** `UEllipse.bigger(6)` — TextBlockInEllipse enlarges the containing ellipse by
 *  6px on each dimension after fitting it to the text footprint. */
export const USECASE_ELLIPSE_BIGGER = 6;
/** Aspect clamp on the containing ellipse (TextBlockInEllipse: alpha in [0.2,0.8]). */
export const USECASE_ALPHA_MIN = 0.2;
export const USECASE_ALPHA_MAX = 0.8;

/**
 * Sizing-only default stroke thickness (T6, description-leaf-sizing-audit
 * ADR-6): `renderer-entity.ts`'s own `ENTITY_STROKE_WIDTH` (jar-verified
 * default entity border, `test-results/dot-cache/component/
 * sacuso-94-gugi476/in.svg`: `stroke-width:0.5;`) — NOT `SymbolContext`'s own
 * bare-constructor default (`UStroke.simple()`, thickness 1.0). Matters
 * because `ActorStickMan#getPreferredWidth/Height`
 * (`src/core/skin/ActorStickMan.ts`) is the one `USymbol#asSmall
 * .calculateDimension` in this codebase that reads `symbolContext
 * .getStroke().getThickness()` — the sizer must supply the SAME 0.5 default
 * the renderer does, or an actor's routed DOT-node width/height would widen
 * relative to today's `ACTOR_STICKMAN_WIDTH`/`ACTOR_STICKMAN_HEIGHT`
 * constants below (both of which already assume this exact default, per
 * their own doc comments: "default thickness 0.5"). No per-element
 * `LineThickness`/`Shadowing` override reaches the sizer yet (that
 * plumbing lives in description's `leaf-sizing-ctx.ts#LeafSizingCtx`, built
 * from `Theme`); this constant is the DEFAULT-only half of
 * that gap, closing the common case without the override case.
 */
export const DEFAULT_SIZING_STROKE_THICKNESS = 0.5;

/**
 * Fixed pixel allowance `[width, height]` a USymbol's decoration adds on top of
 * its text box, independent of the font. UML2 `component` reserves space for
 * the corner component icon (measured `+20w, +10h` vs a plain rectangle in the
 * deterministic oracle). Symbols with no decoration add nothing.
 *
 * Retained (T6, ADR-6) ONLY for `leaf-sizing.ts`'s own `<latex>` box-family
 * fallback (`EntityImageDescriptionSupport.ts`'s `buildTextBlock` measures a
 * `<latex>` atom via `renderLatexAsImage`, a real, non-zero-width KaTeX
 * render — this port's `leaf-sizing-text.ts#lineTextMetrics` instead treats
 * it as contributing NO width at all, the pre-existing, jar-verified-CLOSER
 * approximation for the two permanently-divergent LaTeX box fixtures,
 * `gevozu-46-sasu860`/`sunuju-01-pote718`, DIVERGENCES.md). Every OTHER box
 * symbol now sizes via `EntityImageDescription.calculateDimensionSlow`
 * instead, which reads each `USymbol*` class's OWN `getMargin()` directly.
 */
export const SYMBOL_ICON_ALLOWANCE: Partial<Record<USymbol, readonly [number, number]>> = {
  component: [20, 10], // USymbolComponent1 UML2 corner icon
  cloud: [10, 10], //    cloud puffs (verified: cloud "L" 37.5×46.5 vs rect 27.5×36.5)
};

/** Fixed square a `port`/`portin`/`portout` leaf occupies
 *  (EntityPosition.RADIUS * 2, abel/EntityPosition.java:56). */
export const PORT_SIZE = 12;

// SI1 T12 (ADR-4): `FOLDER_SHOWN_TITLE_EXTRA_WIDTH = 12` (the shown folder
// title's measured-but-untraced extra width) is DELETED — the mechanism is
// `BodyEnhanced1`'s separator-free `decorate` margin (`getMarginX()=6` both
// sides, BodyEnhancedAbstract.java:107-109), and the title now measures
// through the faithful `BodyFactory.create2`→`BodyEnhanced1` route in
// `leaf-sizing-folder-title.ts`.

/** Fixed square a `hideText` leaf (interface/circle) occupies:
 *  `CircleInterface2.calculateDimension` = `radius * 2 + 2 * margin` with
 *  `radius = 8`, `margin = 1` -> 18px = 0.25in exactly.
 *  @see .../svek/CircleInterface2.java#calculateDimension */
export const INTERFACE_CIRCLE_SIZE = 18;

// EntityImageNote sizing. Notes use FontParam.NOTE — a fixed 13px font, not the
// theme's default. Total horizontal margin (text padding + folded corner) and
// vertical margin measured exactly against the deterministic oracle.
export { NOTE_FONT_SIZE } from '../../klimt/font/FontParam.js';

export type Dim = { width: number; height: number };
