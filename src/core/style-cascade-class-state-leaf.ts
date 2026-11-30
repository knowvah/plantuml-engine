/**
 * The `<style>` cascade a class document's `allow_mixing` state leaf still reads through theme fields (ssq T10, D1).
 *
 * The state engine reads every state style per element (`state-box-style.ts`, `state-cluster-style.ts`,
 * `state-pseudo-style.ts`, `state-arrow-style.ts`), so the cascade that used to feed it is gone. The class engine
 * draws such a leaf through the state helpers with an entity-less `State` (`class-state-leaf.ts`), and that fallback
 * (`state-box-style.ts#fallbackBoxStyle`) still takes the stroke and the hyperlink styles off these four fields. They
 * stay until the class engine queries its own styles (#308); the corner and the shadow it already reads through
 * `annotateStateLeafStyles`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateCommon.java:60-61,91-98
 */
import type { StyleMap } from './skinparam.js';
import type { Theme } from './theme.js';
import { cascadeHex } from './style-cascade-class.js';
import { resolveStyleCascade } from './style-map-tag-cascade.js';

export type StateLeafCascadeOverride = Pick<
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

/** The state leaf's stroke and hyperlink styles as `<style>` declares them. */
export function computeStateLeafStyleCascadeOverrides(styleMap: StyleMap): Partial<StateLeafCascadeOverride> {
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
