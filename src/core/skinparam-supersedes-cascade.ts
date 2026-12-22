/**
 * A skinparam that executes after a `<style>` block wins its property by storage order.
 *
 * Upstream folds every skinparam into the one style storage as it executes (`SkinParam#setParam` converts it with
 * `FromSkinparamToStyle#convertNow` and mutes the builder, `SkinParam.java:227-234`), and a value's priority is the
 * builder's running counter (`ValueImpl.java:51-55`, `StyleBuilder.java:119-122`), so the later declaration of a
 * property wins whichever form it took and whatever the selector's depth (`Style#mergeWith`, `Style.java:121-134`).
 *
 * The port keeps the two forms in two tiers: a `<style>` run writes a cascade field of the graph colours, a skinparam
 * writes a flat field or an element bucket, and a reader prefers the cascade tier. That is exact while the skinparam
 * comes first. For a skinparam that comes after, the cascade value it supersedes is dropped here, so the reader falls to
 * the skinparam's tier.
 * A later `<style>` run writes the cascade field again and wins in turn.
 *
 * Only `roundCorner` needs this, measured by the row named below; the state and arrow keys went with their fields
 * (#313).
 */
import { cleanForKeySlow } from './style/mindmap-style-builder.js';
import type { Theme } from './theme.js';

/** `skinparam roundCorner` as {@link cleanForKeySlow} names it; one with a stereotype keeps its `<<…>>`. */
const ROUND_CORNER_KEY = 'roundcorner';

/**
 * `theme` without its `classCascadeRoundCorner` when `keys`, a skinparam run after it, holds a plain `roundCorner`:
 * `addConvert("roundCorner", PName.RoundCorner, SName.root)` (`FromSkinparamToStyle.java:166`), the root's value, later
 * than a `class` value, merges over it by counter, `class__casc-roundcorner-after`.
 */
export function withoutSupersededCascades(theme: Theme, keys: Iterable<string>): Theme {
  const { classCascadeRoundCorner, ...graph } = theme.colors.graph;
  if (classCascadeRoundCorner === undefined) return theme;
  if (![...keys].some((key) => cleanForKeySlow(key).includes(ROUND_CORNER_KEY))) return theme;
  return { ...theme, colors: { ...theme.colors, graph } };
}
