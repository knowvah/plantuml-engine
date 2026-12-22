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
 * Only the keys below, each with the row that measures it; a key `FromSkinparamToStyle` does not convert
 * (`FromSkinparamToStyle.java:304-336`) cannot supersede anything.
 */
import { cleanForKeySlow } from './style/mindmap-style-builder.js';
import type { Theme } from './theme.js';

type GraphColors = Theme['colors']['graph'];

/** A key whose cleaned name is on the left supersedes the cascade fields on the right. */
const SUPERSEDED_BY_KEY: ReadonlyMap<string, readonly (keyof GraphColors)[]> = new Map([
  // `addConvert("stateBorderThickness", PName.LineThickness, SName.state)` (`:208`): `state__casc-thickness-after`.
  ['stateborderthickness', ['stateLineThickness']],
  // `addConvert("roundCorner", PName.RoundCorner, SName.root)` (`:164`): the root's value, later than a `state`
  // or `class` value, merges over it by counter, `state__casc-roundcorner-after`.
  ['roundcorner', ['classCascadeRoundCorner', 'stateCascadeRoundCorner', 'stateRoundCorner']],
  // `addConvert("arrowThickness", PName.LineThickness, SName.arrow)` (`FromSkinparamToStyle.java:150`): the state arrow's
  // `{root, element, stateDiagram, arrow}` LineThickness, later than a theme's `root { LineThickness 1 }`:
  // `state__casc-control-theme`.
  ['arrowthickness', ['stateArrowLineThickness']],
]);

/** The graph fields a skinparam run with these keys supersedes. */
export function supersededCascadeFields(keys: Iterable<string>): ReadonlySet<keyof GraphColors> {
  const fields = new Set<keyof GraphColors>();
  for (const key of keys)
    for (const cleaned of cleanForKeySlow(key)) {
      if (cleaned.includes('<<')) continue;
      for (const field of SUPERSEDED_BY_KEY.get(cleaned) ?? []) fields.add(field);
    }
  return fields;
}

/** `theme` without the cascade values a skinparam run with these keys supersedes. */
export function withoutSupersededCascades(theme: Theme, keys: Iterable<string>): Theme {
  const fields = supersededCascadeFields(keys);
  const graph = theme.colors.graph;
  if (![...fields].some((field) => graph[field] !== undefined)) return theme;
  const rest: Record<string, unknown> = { ...graph };
  for (const field of fields) delete rest[field];
  return { ...theme, colors: { ...theme.colors, graph: rest as unknown as GraphColors } };
}
