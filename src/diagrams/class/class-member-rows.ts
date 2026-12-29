/**
 * Member-row/compartment sizing helpers for the generic class/interface/
 * enum/annotation classifier box (`class-layout-helpers.ts#
 * measureGenericClassifier`).
 *
 * Split out of `class-layout-helpers.ts` purely to keep that file under the
 * project's 500-line cap (G2 N14 — the file was already at the cap before
 * this iteration's icon-zone-reservation fix grew it further; this is a
 * pure move, no behavior change, mirrors the existing `class-geo-
 * builders.ts` split precedent).
 */

import type { Classifier } from './ast.js';

/**
 * T24-diagnosis row 83 / CDD T27FU: `BodierLikeClassOrObject#isMethod`
 * (java:107-116) strips every `[[...]]` url bracket with `URL_PATTERN
 * .matcher(s).replaceAll("")` BEFORE the paren scan, where `URL_PATTERN =
 * Pattern.compile(UrlBuilder.getRegexp())` — the SAME 5-alternative grammar
 * `class-url.ts` already ports for STRICT whole-bracket matching, here
 * reproduced un-anchored (find/replace-all mode, not `^...$`) since a
 * `[[...]]` url can sit ANYWHERE in a raw-fallback member's line, not just
 * fill it entirely (`sejuzo-42-fini523`: a leading `[[url{tooltip
 * containing "(pagename)"} label]] : TEXT` field). Without the strip, the
 * tooltip's own parens leak into the paren scan and the field is
 * misbucketed as a method.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/url/UrlBuilder.java:52-88 (S_QUOTED..S_LINK_WITH_OPTIONAL_TOOLTIP_WITH_OPTIONAL_LABEL, getRegexp)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/cucadiagram/BodierLikeClassOrObject.java:104-116
 */
const URL_BRACKET_RE = new RegExp(
  [
    // 1. `[["quoted link"{tooltip} label]]`.
    String.raw`\[\[\s*"[^"]+"(?:\s*\{[^{}]*\})?(?:\s[^\s{}[\]][^[\]]*)?\s*\]\]`,
    // 2. `[[{tooltip}]]`.
    String.raw`\[\[\s*\{.*\}\s*\]\]`,
    // 3. `[[{tooltip} label]]`.
    String.raw`\[\[\s*\{[^{}]*\}\s*[^\s{}[\]][^[\]]*\s*\]\]`,
    // 4. `[[link{tooltip}]]`.
    String.raw`\[\[\s*[^\s"{}[\]]+?\s*\{.+\}\s*\]\]`,
    // 5. `[[link{tooltip} label]]` (tooltip/label both optional).
    String.raw`\[\[\s*[^\s"[\]]+?(?:\s*\{[^{}]*\})?(?:\s[^\s{}[\]][^[\]]*)?\s*\]\]`,
  ].join('|'),
  'g',
);

/**
 * `Member.params !== undefined` means a method (see `Member`'s own doc
 * comment); upstream's equivalent is `BodierLikeClassOrObject#isMethod`
 * (`purged.contains("(") || purged.contains(")")`) — this port already
 * decides method-vs-field at parse time for the two STRUCTURED shapes, so no
 * text re-scan is needed for those. A raw-fallback member (`rawDisplay` set,
 * G2 N12 — text that didn't fit either structured shape) was never bucketed
 * at parse time, so it re-applies upstream's own substring test here —
 * matching `isMethod`'s exact rule, not this port's narrower structured
 * method regex (jar buckets ANY `(`/`)`-containing raw line as a method,
 * however malformed).
 */
export function isMethodMember(m: Classifier['members'][number]): boolean {
  // A2s R2f (pasova-33-toze386): a `{method}`/`{field}` tag forces the
  // bucket BEFORE any paren scan -- upstream's `isMethod` checks the raw
  // line for the tags first (see `Member.forcedBucket`'s own doc comment).
  // @see ~/git/plantuml/.../cucadiagram/BodierLikeClassOrObject.java:102-111
  if (m.forcedBucket !== undefined) return m.forcedBucket === 'method';
  if (m.rawDisplay !== undefined) {
    const purged = m.rawDisplay.replace(URL_BRACKET_RE, '');
    return purged.includes('(') || purged.includes(')');
  }
  return m.params !== undefined;
}
