/**
 * The state box's stroke, corner and hyperlink values, off a raw `StyleMap`. Each state reads its own merged styles
 * (`state-box-style.ts`, `state-cluster-style.ts`); these fields are what those reads fall back to for an entity-less
 * `State`, and what a caller's `RenderOptions.theme` leaves standing when it replaces `colors.elements` (#312).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateCommon.java:60-61,91-98
 */
import type { StyleMap } from './skinparam.js';
import type { Theme } from './theme.js';
import { cascadeHex } from './style-map-cascade-color.js';
import { resolveStyleCascade } from './style-map-tag-cascade.js';

export type StateBoxOverride = Pick<
  Theme['colors']['graph'],
  | 'stateLineThickness'
  | 'stateRoundCorner'
  | 'stateNameHyperlinkColor'
  | 'stateNameHyperlinkUnderlineThickness'
  | 'stateDescriptionHyperlinkColor'
>;

/** `EntityImageStateCommon.STYLE` (`EntityImageStateCommon.java:60-61`): a box's stroke. */
const STATE_SNAMES = ['root', 'element', 'statediagram', 'state'] as const;
/** `EntityImageStateCommon#getStyleStateName` / `#getStyleStateDescription` (`EntityImageStateCommon.java:91-98`). */
const STATE_NAME_SNAMES = [...STATE_SNAMES, 'name'] as const;
const STATE_DESCRIPTION_SNAMES = [...STATE_SNAMES, 'description'] as const;

/** `Style#getStroke` (`Style.java:299-305`): a merged style's number, `undefined` where nothing declared it. */
function cascadeThickness(
  styleMap: StyleMap,
  snames: readonly string[],
  property = 'linethickness',
): number | undefined {
  const raw = resolveStyleCascade(styleMap, snames, property);
  if (raw === undefined) return undefined;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** The state box's values as `<style>` declares them. */
export function computeStateBoxOverrides(styleMap: StyleMap): Partial<StateBoxOverride> {
  const stateLineThickness = cascadeThickness(styleMap, STATE_SNAMES);
  // stdd T3d: `Style#getFontConfiguration` (`Style.java:265-266`) for the name and description zones.
  const stateNameHyperlinkColor = cascadeHex(styleMap, STATE_NAME_SNAMES, 'hyperlinkcolor');
  const stateNameHyperlinkUnderlineThickness = cascadeThickness(
    styleMap,
    STATE_NAME_SNAMES,
    'hyperlinkunderlinethickness',
  );
  const stateDescriptionHyperlinkColor = cascadeHex(styleMap, STATE_DESCRIPTION_SNAMES, 'hyperlinkcolor');
  // stdd T5a: `style.value(PName.RoundCorner)` of the state style (`EntityImageStateCommon`, `InnerStateAutonom.java:88`,
  // `Cluster.java:320`): a skin's `root { RoundCorner 15 }` reaches it (sumiri-68, `skin debug`).
  const stateRoundCorner = cascadeThickness(styleMap, STATE_SNAMES, 'roundcorner');
  return {
    ...(stateRoundCorner !== undefined ? { stateRoundCorner } : {}),
    ...(stateNameHyperlinkColor !== undefined ? { stateNameHyperlinkColor } : {}),
    ...(stateNameHyperlinkUnderlineThickness !== undefined ? { stateNameHyperlinkUnderlineThickness } : {}),
    ...(stateDescriptionHyperlinkColor !== undefined ? { stateDescriptionHyperlinkColor } : {}),
    ...(stateLineThickness !== undefined ? { stateLineThickness } : {}),
  };
}
