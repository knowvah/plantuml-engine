/**
 * Shared state-box color/stroke constants and per-node `#color` override
 * resolution (mission G4 S2, mechanism 5) — used by both renderer-box.ts
 * (normal/json leaf box) and renderer-pseudostate.ts (history/deepHistory).
 * History draws the plain leaf box's default fill/border/stroke-width
 * (cekolo-21-gini183: fill="#F1F1F1" stroke="#181818" stroke-width="0.5"),
 * but by value only: `EntityImagePseudoState.java:70-71` signs `root,
 * element, stateDiagram, diamond`, not `EntityImageStateCommon.STYLE`'s
 * `state`, and `EntityImageBranch.java:62-63` (`<<choice>>`) signs `root,
 * element, activityDiagram, activity, diamond` (dss T3e; the former claim
 * that both share `STYLE` was false). Initial/final/fork/join have their
 * own, visually distinct default colors — see renderer-pseudostate.ts.
 * @see ~/git/plantuml/.../svek/image/EntityImageStateCommon.java
 */
import type { StateNodeGeo } from './state-geo-types.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import type { Theme } from '../../core/theme.js';
import { parseColor, type Paint } from '../../core/paint.js';
import { STATE_BUCKET, stateBucketColor, stateBucketPaint, STATE_NAME_BUCKET } from './state-bucket-colors.js';

/** Default box fill (`skinparam stateBackgroundColor`'s own terminal
 *  default) — jar-verified jocela-05-niba392 / votoki-67-gufa610 /
 *  gefefe-91-xoge233 / cekolo-21-gini183 (history + choice). */
export const STATE_DEFAULT_BACKGROUND = '#F1F1F1';

/** Box/divider/history/choice border stroke-width — jar-verified for state
 *  directly (not assumed from class's own identical `0.5` default). */
export const STATE_BORDER_STROKE_WIDTH = 0.5;

/**
 * `Colors#getColor(BackGroundColor)` — a per-node `#color`/`#back:color`
 * inline override (`State.color`, the SAME raw grammar `Classifier.color`
 * uses upstream, `CommandCreateState.java:111,123-125`)
 * wins over `fallback`. Jar-verified jocela-05-niba392 (`state state1
 * #red` → `fill="#FF0000"`).
 */
export function resolveStateFill(node: Pick<StateNodeGeo, 'color'>, fallback: Paint): Paint {
  const override = resolveBareOrBackColor(node.color);
  return override !== undefined ? inlineBack(override) : fallback;
}

/**
 * An inline `#a-b` is a gradient, as `HColorSet` splits every colour token (`HColorSet.java:109-116`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:109-116
 */
export function inlineBack(token: string): Paint {
  const paint = parseColor(token);
  return typeof paint === 'string' ? resolveColorToSvgHex(paint) : paint;
}

/** stdd T3d: `Style#getUFont` of the `state` style (`EntityImageStateCommon.java:72-80`, `InnerStateAutonom.java:92`,
 *  `ClusterHeader.java:156`): `state { FontName }` (`skinparam state { FontName }`, `FromSkinparamToStyle.java:206`),
 *  else the root's. `SvgGraphics#text` prints it only when it is not the root's (`SvgGraphics.java:726-727`). */
export function stateFontFamily(theme: Pick<Theme, 'colors' | 'fontFamily'>): string {
  return theme.colors.elements?.['state']?.fontFamily ?? theme.fontFamily;
}

/** mission G4 S10: `theme.colors.elements['state'].background` -- the SAME
 *  generic `ELEMENT_BUCKET_SNAMES` bucket `object`/`map`/`json`/`note`
 *  already reuse for FREE (`core/skinparam.ts`'s own `'state'` entry doc
 *  comment) for the PLAIN `skinparam stateBackgroundColor` form -- a plain
 *  color NAME still needs HColorSet resolution (mirrors `renderer-classifier-
 *  box.ts#resolveElementBackground`'s identical branch); a gradient stays whole. */
function resolveStateBucketBackground(theme: Theme): Paint | undefined {
  return stateBucketPaint(theme, STATE_BUCKET, 'background');
}

/** mission skin-file-loading Batch 1 (D3): `theme.colors.graph.
 *  rootElementBackground` -- the GLOBAL `skin <name>`/`<style> root {}`/
 *  `<style> element {}` universal BackgroundColor cascade (`style-map-
 *  element.ts#resolveGlobalBackground`'s own doc comment for the full
 *  mechanism and why it is a DEDICATED field, not `theme.colors.
 *  background`). Sits BELOW the `state`-element bucket tier ({@link
 *  resolveStateBucketBackground}) and ABOVE each shape's own hardcoded
 *  default -- a bare `state { BackgroundColor }` selector is strictly
 *  more specific than the universal `root`/`element` fallback, matching
 *  every other tiered resolver in this module. Jar-verified
 *  `nimana-36-veco708` (`skin rose`, no `state {}` override -> box
 *  `fill="#FEFECE"`, rose's `root { BackGroundColor #FEFECE }` value). */
function resolveStateRootElementBackground(theme: Theme): string | undefined {
  const raw = theme.colors.graph.rootElementBackground;
  return raw !== undefined ? resolveColorToSvgHex(raw) : undefined;
}

/** mission G6 T4: `theme.colors.elements['state'].border` -- the SAME
 *  generic bucket {@link resolveStateBucketBackground} reads, applied to a
 *  state box/composite-cluster outline's own stroke. Populated by a bare
 *  `<style> state { LineColor ... } }` selector directly, OR (mission G6
 *  T4) by `core/skinparam.ts#parseStyleBlock`'s own bare `stateDiagram {
 *  LineColor ... } }` cascade alias (`decede-10-buvu414`, jar-verified --
 *  see `resolveStateBorder`'s own doc comment for the full precedence
 *  tier). A gradient stays whole, as {@link resolveStateBucketBackground}. */
function resolveStateBucketBorder(theme: Theme): Paint | undefined {
  return stateBucketPaint(theme, STATE_BUCKET, 'border');
}

/** mission G6 T4: `theme.colors.elements['state'].font` -- the SAME generic
 *  bucket {@link resolveStateBucketBackground} reads, applied to a state
 *  box's own label text color. See {@link resolveStateBucketBorder}'s own
 *  doc comment for the identical population mechanism (bare `state {
 *  FontColor ... } }` OR the `stateDiagram { FontColor ... } }` cascade
 *  alias). */
function resolveStateBucketFontColor(theme: Theme): string | undefined {
  const bucket = theme.colors.elements?.['state']?.font;
  return typeof bucket === 'string' ? resolveColorToSvgHex(bucket) : undefined;
}

/**
 * `resolveStateFill` PLUS the `state`-element bucket tier, for the call
 * sites that share jar's `EntityImageStateCommon` StyleQuery (plain
 * leaf box, composite box, choice/history/deepHistory pseudostates) -- NOT
 * initial/final/fork/join/syncBar, which keep their OWN distinct default
 * colors and stay on the plain {@link resolveStateFill} (module doc
 * comment's own scoping note; `core/skinparam.ts`'s `'state'` bucket entry
 * doc comment). Precedence: `#color`/`#back:color` inline override (highest)
 * -> `skinparam stateBackgroundColor` bucket -> the `skin <name>`/`<style>
 * root {}`/`element {}` universal cascade (mission skin-file-loading
 * Batch 1, D3 -- {@link resolveStateRootElementBackground}) -> `fallback`
 * (the per-kind hardcoded default, e.g. {@link STATE_DEFAULT_BACKGROUND}).
 * No stereotype tier (stf D2, #313): `skinparam stateBackgroundColor<<X>>`
 * reaches a state through its own merged style (`state-box-style.ts`).
 * `zoneBucket` (dss T3c) names the composite zone being filled; see the tier note below.
 */
export function resolveStateFillBucketed(
  node: Pick<StateNodeGeo, 'color'>,
  theme: Theme,
  fallback: string,
  zoneBucket?: string,
): Paint {
  const override = resolveBareOrBackColor(node.color);
  if (override !== undefined) return inlineBack(override);
  return (
    // dss T3c: a zone (`state.name|description|body`) is a narrower signature
    // than `state` (`EntityImageStateCommon.java:75-96`), so its bucket sits
    // above the `state` one.
    (zoneBucket !== undefined ? stateBucketPaint(theme, zoneBucket, 'background') : undefined) ??
    resolveStateBucketBackground(theme) ??
    resolveStateRootElementBackground(theme) ??
    fallback
  );
}

/** stdd T3b: the stroke of a record with no entity: `skinparam stateBorderThickness`, which upstream converts to
 *  `state { LineThickness }` (`FromSkinparamToStyle.java:219`) and ours keeps in the `state` element bucket
 *  (`skinparam-key-handlers.ts#tryElementLineThicknessBucket`), else the skin's `element` 0.5. */
export function stateBucketLineThickness(theme: Pick<Theme, 'colors'>): number {
  return theme.colors.elements?.['state']?.lineThickness ?? STATE_BORDER_STROKE_WIDTH;
}

export function resolveStateBorder(node: Pick<StateNodeGeo, 'stateColors'>, theme: Theme): Paint {
  // stdd T3a: `EntityImageStateCommon.java:152-157` -- the state's own LINE colour first.
  if (node.stateColors?.lineColor !== undefined) return node.stateColors.lineColor;
  return resolveStateBucketBorder(theme) ?? theme.colors.border;
}

/**
 * A state box's own label text color with no entity: the state's TEXT colour, the zone's bucket, the `state`-element
 * bucket (mission G6 T4, {@link resolveStateBucketFontColor}), then `fallback` (the box's hardcoded `#000000` text
 * default), matching {@link resolveStateFillBucketed}'s own precedence shape.
 */
export function resolveStateFontColor(
  node: Pick<StateNodeGeo, 'stateColors'>,
  theme: Theme,
  fallback: string,
  zoneBucket?: string,
): string {
  // stdd T3a: `Style.getFontConfiguration(set, colors)` (`Style.java:259-264`) takes the state's TEXT
  // colour for the name (`EntityImageStateCommon.java:73-76`), never for the description.
  if (zoneBucket === STATE_NAME_BUCKET && typeof node.stateColors?.textColor === 'string') {
    return node.stateColors.textColor;
  }
  // dss T3c: the `name`/`description` zone's own FontColor (`EntityImageStateCommon.java:75-82`)
  // sits above the `state` one, as in {@link resolveStateFillBucketed}.
  return (
    (zoneBucket !== undefined ? stateBucketColor(theme, zoneBucket, 'font') : undefined) ??
    resolveStateBucketFontColor(theme) ??
    fallback
  );
}

/**
 * `fontSize - fontSize/4.5` — the SAME content-independent ascent-from-
 * line-top formula the class engine uses (`class-layout-helpers.ts`'s
 * `fontSpec.size - measurer.getDescent(fontSpec, '')`), reproduced
 * arithmetically here since the renderer has no `StringMeasurer` of its own
 * — every measurer in this codebase returns a content-independent descent
 * (`core/measurer.ts`'s own `getDescent` implementations all ignore their
 * `text` parameter), so this is exact, not an approximation.
 */
export function textAscent(fontSize: number): number {
  return fontSize - fontSize / 4.5;
}

/** `fontSize/4.5` — see {@link textAscent}'s own doc comment. */
export function textDescent(fontSize: number): number {
  return fontSize / 4.5;
}
