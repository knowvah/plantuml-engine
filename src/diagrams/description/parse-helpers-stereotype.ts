/**
 * The stereotype half of the descriptive parser's string helpers, split out of `parse-helpers-strings.ts` (500-line
 * cap): the labels a `<<...>>` run holds, as `Stereotype#getLabels` cuts them, and the sprite it names.
 */
import { resolveTextEscapes } from '../../core/text-escapes.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR, GUILLEMET_NONE } from '../../core/stereo/StereotypeDecoration.js';
import { parseSimpleColor } from '../../core/klimt/color/HColorSet.js';
import type { StereotypeSpriteRef } from './ast.js';

export interface StereotypeResult {
  /** ALL consecutive `<<tag>>` labels, in source order (see
   *  `DescriptiveNode.stereotype`'s doc comment for the upstream rationale).
   *  MAY be empty even though a `<<...>>` run WAS matched and consumed into
   *  `remainder` — upstream's `Stereotype#getLabels` drops `<<<...>>>` runs
   *  and rewrites a sprite-only `<<$name>>` to no label at all (see
   *  {@link extractNodeStereotype}). */
  stereotypes: readonly string[];
  /** Sprite half of the same run — see `DescriptiveNode.stereotypeSprite`. */
  sprite?: StereotypeSpriteRef;
  remainder: string;
}

// ---------------------------------------------------------------------------
// Stereotype and color helpers
// ---------------------------------------------------------------------------

/**
 * The labels `Stereotype#getLabels(Guillemet.DOUBLE_COMPARATOR)` returns for
 * each array {@link extractNodeStereotype} produced, keyed by that array's
 * identity. `manageGuillemetStrict` is the identity for DOUBLE_COMPARATOR
 * (Guillemet.java:87-89), so these keep the source padding (`<<  x  >>`
 * stays `<<  x  >>`): `hide <<pattern>> stereotype` compares against them
 * verbatim (CucaDiagram.java:608-616 `gender.equals(label)`), while the
 * public `stereotype` array carries the display form (one padding space per
 * side consumed). The two lists are cut from the same label by `cutLabels`,
 * so they align index for index.
 */
const RAW_LABELS = new WeakMap<readonly string[], readonly string[]>();

/**
 * The labels of one written `<<...>>` run, which remember the run: what the core entity's `Stereotype` is built from.
 * A copy or a filter of the array (`species` below) is a plain array and forgets it.
 */
class WrittenLabels extends Array<string> {
  static override get [Symbol.species](): ArrayConstructor {
    return Array;
  }

  readonly #run: string;

  constructor(labels: readonly string[], run: string) {
    super(...labels);
    this.#run = run;
  }

  get run(): string {
    return this.#run;
  }
}

/** Carries the raw `<<...>>` labels of `from` onto `to`, a subset of `from`'s entries picked by `keep`
 *  (`visibleStereotypeLabels` filters the list; the filtered array must still know its source labels). */
export function carryRawStereotypeLabels(
  from: readonly string[],
  to: readonly string[],
  keep: (index: number) => boolean,
): void {
  const raw = RAW_LABELS.get(from);
  if (raw !== undefined)
    RAW_LABELS.set(
      to,
      raw.filter((_label, i) => keep(i)),
    );
}

/** The `<<...>>` source labels behind a stereotype array from
 *  {@link extractNodeStereotype}; `undefined` for any other array. */
export function rawStereotypeLabels(labels: readonly string[]): readonly string[] | undefined {
  return RAW_LABELS.get(labels);
}

/** The written run {@link stereotypeOfRun} made `labels` from; undefined for any other array. */
export function writtenStereotypeRun(labels: readonly string[]): string | undefined {
  return labels instanceof WrittenLabels ? labels.run : undefined;
}

/**
 * Extract angle-bracket stereotype(s) from a node-declaration remainder.
 *
 * `CommandCreateElementFull.java`'s single `StereotypePattern.optional
 * ("STEREOTYPE")` (:117) is anchored against `RegexLeaf.end()` (:122), so
 * regex backtracking lets its non-greedy `.+?` span PAST intervening
 * `>> <<` text and swallow a whole run of consecutive `<<..>>` blocks —
 * `component 3 <<1>> <<2>> <<3>>` only matches AT ALL because nothing may
 * remain unconsumed after STEREOTYPE. Each tag becomes its own line above
 * the entity's label (`Stereotype#getMultipleLabels()`, `Display.create
 * (labels)` — G1 I5b, `DescriptiveNode.stereotype`'s doc comment). Matching
 * just the FIRST `<<..>>` occurrence left the rest glued onto the id/
 * display, so a later bare reference to the real id missed it and
 * auto-created a phantom entity instead (mamase-39-buto560). ALL tags in
 * the run are returned, in source order; the WHOLE run is consumed from
 * the remainder regardless of tag count.
 *
 * The run/CONSUMPTION pattern above is upstream's own `StereotypePattern
 * .mandatory` (`stereo/StereotypePattern.java:69`, `(\<\<.+?\>\>)`) — a
 * permissive `.+?` that swallows `<`/`>` freely. LABEL extraction is a
 * SEPARATE, much stricter pass upstream, and this function now delegates
 * it wholesale rather than re-deriving it: `Stereotype.build(...)` ->
 * `StereotypeDecoration#buildComplex` -> `Stereotype#getLabels`, which is
 * the exact chain `CucaDiagram#getVisibleStereotypeLabels` (`net/atmp/
 * CucaDiagram.java:590-602`) feeds `EntityImageDescription`'s `stereo`
 * block from. Three upstream behaviors come with it that the previous
 * hand-written `/<<\s*(.+?)\s*>>/g` could not express (S1L-tail G7 +
 * G3-M1):
 *
 * 1. `cutLabels` (`StereotypeDecoration.java:185-196`) DROPS any run that
 *    opens `<<<` — so a preprocessor expansion like `MICRO()Service` ->
 *    `<U+00B5>Service` yields the token `<<<U+00B5>Service>>`, which
 *    contributes NO label at all upstream. The old regex captured
 *    `<U+00B5>Service` and measured a whole extra `«µService»` row
 *    (junoxu-15-gori632).
 * 2. `buildComplex`'s `circleSprite` branch (java:156-160) rewrites a
 *    sprite-only stereotype's label to `""`, so `<<$Net>>` contributes
 *    NOTHING — not a literal `«$Net»` text row (nobiza-91-fimo741). When
 *    the sprite IS resolvable upstream substitutes the sprite's own
 *    TextBlock; that branch is NOT reachable from here (it lives in
 *    `EntityImageDescriptionDelegates.ts#buildStereo` and needs a
 *    render-time `SpriteRegistry`) — see that function's doc comment.
 * 3. `Stereotype#getLabel`'s archimate special case (java:167-175) maps
 *    `<<$archimate/interface>>` to the bare `interface`.
 *
 * `getLabels(GUILLEMET_NONE)` is used rather than upstream's
 * `Guillemet.DOUBLE_COMPARATOR` purely because this port's downstream
 * contract (`DescriptiveNode.stereotype`) carries the labels WITHOUT
 * their brackets — `buildStereo` re-adds the guillemets itself. Same
 * `cutLabels` call, same list, one bracket-strip earlier.
 *
 * NOTE: `stereotypes` may now legitimately be EMPTY while a run WAS
 * matched and consumed (cases 1 and 2) — see `DescriptiveNode.stereotype`.
 */
export function extractNodeStereotype(rest: string): StereotypeResult | undefined {
  // `>>+`: the lazy `<<.+?>>` of `CommandCreateElementFull.java:117` runs on to a line end, past a third `>`.
  const run = /(?:<<\s*.+?\s*>>+\s*)+/.exec(rest);
  if (run === null) return undefined;
  const before = rest.slice(0, run.index).trimEnd();
  const after = rest.slice(run.index + run[0].length).trimStart();
  // A bare concatenation would fuse adjacent tokens when both sides are
  // non-empty (e.g. a trailing `$tag` after the stereotype getting glued to
  // a leading `#color` before it) — join with a single space in that case.
  const remainder = before.length > 0 && after.length > 0 ? `${before} ${after}` : before + after;
  return { ...stereotypeOfRun(run[0].trimEnd()), remainder };
}

/**
 * `Stereotype.build` on one captured STEREOTYPE group (`CommandCreateElementFull.java:319, 332-336`): its
 * labels and its sprite. The group may hold text between its `<<..>>` runs, which `cutLabels` ignores
 * (`StereotypeDecoration.java:185-196`).
 */
export function stereotypeOfRun(run: string): Omit<StereotypeResult, 'remainder'> {
  const stereotype = Stereotype.build(run, 0, undefined, parseSimpleColor);
  const shown = stereotype.getLabels(GUILLEMET_NONE).map((label) => resolveTextEscapes(label));
  const stereotypes = new WrittenLabels(shown, run);
  RAW_LABELS.set(stereotypes, stereotype.getLabels(GUILLEMET_DOUBLE_COMPARATOR));
  // `getSprite(...)` (java:193) beats the label block, so the name travels.
  const spriteName = stereotype.getSpriteName();
  if (spriteName === undefined) return { stereotypes };
  const color = stereotype.getHtmlColor();
  const base = { name: spriteName, scale: stereotype.getSpriteScale() };
  const sprite: StereotypeSpriteRef = color === undefined ? base : { ...base, color };
  return { stereotypes, sprite };
}
