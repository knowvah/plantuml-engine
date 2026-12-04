/**
 * Arrow head glyph -> `LinkDecor` mapping, split out of class-arrow-grammar.ts
 * (pure move, no behavior change) to keep that file under the repo's
 * 500-line-per-file cap.
 */
import type { LinkDecor } from './ast.js';
import { canonicalizeArrow, splitCanonicalHeads } from './class-arrow-grammar.js';

/**
 * Map one arrow head glyph (the run before/after the body) to its
 * decoration. G2 N28: widened past the original 4-shape D6 subset to cover
 * every `LinkDecor.java` glyph this port's arrow grammar can extract as a
 * head token — `SQUARE`/`PLUS`/`PARENTHESIS`/`CROWFOOT` (the named D6
 * follow-up) plus the crow's-foot IE-notation family that shares the same
 * decors1/decors2 glyph set (`CIRCLE_CROWFOOT`/`CIRCLE_LINE`/`DOUBLE_LINE`/
 * `LINE_CROWFOOT`) — every one of these already has a built `ExtremityFactory`
 * (`core/svek/extremity/link-decor.ts#BUILDERS`), so this is purely a
 * glyph→name mapping fix, matching upstream `LinkDecor.decors1`/`.decors2`
 * (`~/git/plantuml/.../decoration/LinkDecor.java:80-94`). `x` (NOT_NAVIGABLE)
 * and `('/`)` bare parens deliberately NOT added here: bare-paren tokens are
 * caught upstream by the DISTINCT `CommandLinkLollipop` command before
 * `CommandLinkClass` ever sees them for `()`/`((`/`))` doubled forms (this
 * port's own `class-lollipop.ts#LOLLIPOP_RE`); a SINGLE `)`/`(` (not
 * doubled) is genuinely `LinkDecor.PARENTHESIS` here and IS added below.
 * `x`/NOT_NAVIGABLE was surveyed and found to have zero corpus reach beyond
 * this iteration's named 8-fixture PLUS/SQUARE/CROWFOOT/PARENTHESIS set —
 * left `'none'` (unbuilt) rather than added speculatively.
 *
 * T5/M6: `<||`/`||>` (REDEFINES) and `<|:`/`:|>` (DEFINEDBY) added — both
 * ARE reachable as head tokens (`class-relationship-parser.ts`'s
 * `HEAD1_SAFE`/`HEAD2_CHARS` already list all four literally, for TYPE
 * resolution's `'extends'` fold; only the DECOR-map entry was missing).
 * `^` (`LinkDecor.EXTENDS`'s second decor string, alongside `<|`/`|>`) maps
 * to the SAME `'triangle'` member those already use — EXTENDS is one Java
 * enum value regardless of which of its three glyphs matched
 * (`decoration/LinkDecor.java:71`: `EXTENDS(decors1("<|","^"),
 * decors2("|>","^"),...)`), not the UNRELATED `ARROW_TRIANGLE` enum member
 * (glyphs `<<`/`>>`, own distinct `'arrowTriangle'` shape — T1d/cdd6:
 * `class-relationship-parser.ts`'s `HEAD1_SAFE`/`HEAD2_CHARS` now carry
 * both glyphs, see the `HEAD_TO_DECOR` entries below). `CIRCLE_FILL` (`@`),
 * the head-position form of `CIRCLE_CONNECT` (`0)`/`(0` as a literal
 * ARROW_HEAD, distinct from the MID-BODY `INSIDE` form
 * `class-arrow-middle-decor.ts` owns), and `HALF_ARROW_UP`/`HALF_ARROW_DOWN`
 * (`\\`/`//`) are, by the same unreachable-via-current-grammar reasoning,
 * still NOT added here.
 *
 * T1d (cdd6): `<<`/`>>` (ARROW_TRIANGLE) ADDED — `decoration/
 * LinkDecor.java:87`: `ARROW_TRIANGLE(decors1("<<"), decors2(">>"), 10,
 * true, 0.8)`. The extremity shape (`core/svek/extremity/
 * link-decor.ts#BUILDERS.ARROW_TRIANGLE`, `ExtremityFactoryTriangle(null,
 * 8, 3, 8)`, `LinkDecor.java:187`) was already built for description's
 * link-grammar; only the class-side glyph→name wiring was missing.
 * @see ~/git/plantuml/.../decoration/LinkDecor.java:71-77,87,187
 */
// Head glyph -> LinkDecor, as a lookup table rather than a switch (same
// tabular style as this file's own HEAD1_KIND/HEAD2_KIND precedent in
// class-arrow-grammar.ts) -- keeps CCN flat regardless of how many glyphs
// map to the same decor. 'x' (NOT_NAVIGABLE): G2 N47, previously left
// unmapped on an N28 "zero corpus reach" survey; `rekazo-16-jola519` (`bob
// x--> alice`) disproved that -- `core/svek/extremity/link-decor.ts`'s
// `ExtremityFactoryNotNavigable`/`not_navigable` data-link-type row were
// already built for description's renderer, this is purely the class-side
// glyph->name wiring.
const HEAD_TO_DECOR: Record<string, LinkDecor> = {
  '<': 'open',
  '>': 'open',
  '<_': 'open',
  '_>': 'open',
  '<|': 'triangle',
  '|>': 'triangle',
  '*': 'filledDiamond',
  o: 'diamond',
  '#': 'square',
  '+': 'plus',
  ')': 'parenthesis',
  '(': 'parenthesis',
  '}': 'crowfoot',
  '{': 'crowfoot',
  '}o': 'circleCrowfoot',
  'o{': 'circleCrowfoot',
  '|o': 'circleLine',
  'o|': 'circleLine',
  '||': 'doubleLine',
  '}|': 'lineCrowfoot',
  '|{': 'lineCrowfoot',
  x: 'notNavigable',
  '<||': 'redefines',
  '||>': 'redefines',
  '<|:': 'definedBy',
  ':|>': 'definedBy',
  '^': 'triangle',
  // cdd5-T5d (zefefo-37-xigo245): LinkDecor.CIRCLE -- `CIRCLE(decors1("0"),
  // decors2("0"), 0, false, 0.5)` (`decoration/LinkDecor.java:90`). The glyph
  // was already a head token (class-arrow-grammar.ts HEAD1_KIND/HEAD2_KIND)
  // but decorated nothing, so no circle was drawn and `bothNone()` wrongly
  // yielded `data-link-type="association"` (`LinkType.java:301-307`).
  '0': 'circle',
  // T1d (cdd6): LinkDecor.ARROW_TRIANGLE -- see this file's own doc
  // comment above.
  '<<': 'arrowTriangle',
  '>>': 'arrowTriangle',
};

// '' → no standard marker (D6 scope note: DOT parity only, not SVG rendering).
function headToDecor(head: string): LinkDecor {
  return HEAD_TO_DECOR[head] ?? 'none';
}

/**
 * Parse the two head decorations of an arrow token independently (D6, mirroring
 * upstream's per-end LinkDecor). The token is `HEAD1 BODY HEAD2`; HEAD1
 * decorates the left operand's end, HEAD2 the right operand's. `swapDirection`
 * (left operand is `to`) then assigns them to source/target so a plain `--` is
 * undecorated at both ends while `-->` is `open` at the target.
 */
export function parseArrowDecors(
  rawArrow: string,
  swapDirection: boolean,
): { sourceDecor: LinkDecor; targetDecor: LinkDecor } {
  const { head1, head2 } = splitCanonicalHeads(canonicalizeArrow(rawArrow));
  const d1 = headToDecor(head1);
  const d2 = headToDecor(head2);
  return swapDirection ? { targetDecor: d1, sourceDecor: d2 } : { sourceDecor: d1, targetDecor: d2 };
}
