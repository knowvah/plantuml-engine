/**
 * `Member`/`Visibility` types for class/interface/enum/object leaves.
 *
 * Split out of ast.ts purely to keep that file under the repo's
 * 500-line-per-file cap (the same "split out of a capped file, behavior
 * unchanged" precedent core/command/JsonNode.ts's move followed) — ast.ts
 * re-exports both
 * symbols so callers can still `import type { Member, Visibility } from
 * './ast.js'`.
 */

/**
 * `'*'` is `VisibilityModifier.IE_MANDATORY` — a fifth visibility char (in
 * addition to the four UML ones) upstream recognizes on ANY member line,
 * object leaves included (donoki-79-riku189's `* Bullet item` rows).
 * @see ~/git/plantuml/.../skin/VisibilityModifier.java
 */
export type Visibility = '+' | '-' | '#' | '~' | '*';

export interface Member {
  name: string;
  /** Return type (methods) or field type (attributes). */
  type?: string;
  /**
   * Defined means this is a method; undefined means this is an attribute.
   * An empty array means a method with no parameters.
   */
  params?: string[];
  /**
   * A2s R2f (pasova-33-toze386): the `{method}`/`{field}` documentation tag
   * FORCES this member's compartment bucket, overriding the paren scan —
   * upstream's `isMethod` checks the raw line for the tags first:
   * `{method}` present → method; else `{field}` present → field; else the
   * paren scan decides. Recorded at the tag-strip site
   * (`class-member-parser.ts#parseMemberLine`) since the tags vanish from
   * the display; consulted FIRST by `class-member-rows.ts#isMethodMember`.
   * Absent for every untagged line (the overwhelming common case — keeps
   * pre-existing `toEqual` member-literal assertions passing, same
   * convention as {@link visibilityExplicit}).
   * @see ~/git/plantuml/.../cucadiagram/BodierLikeClassOrObject.java:102-111 (isMethod)
   */
  forcedBucket?: 'method' | 'field';
  /**
   * Raw, unstructured display text for an OBJECT-leaf member line that
   * doesn't fit the `name = value` / bare `name` shapes this AST otherwise
   * structures into `name`/`type`. Upstream's `BodierLikeClassOrObject
   * #addFieldOrMethod` never rejects a body line — every raw line becomes a
   * `Member` display row, verbatim (after visibility-char stripping, see
   * {@link visibilityExplicit}) — so an object leaf's sizing/rendering must
   * fall back to showing this text as-is rather than dropping the line.
   * Absent for the two structured shapes (`name = value`, bare `name`) and
   * for every non-object classifier kind.
   * @see ~/git/plantuml/.../cucadiagram/Member.java (constructor)
   * @see ~/git/plantuml/.../cucadiagram/BodierLikeClassOrObject.java#addFieldOrMethod
   */
  rawDisplay?: string;
}
