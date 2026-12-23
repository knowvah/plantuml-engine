/**
 * Class-diagram Relationship AST types. Split out of `ast.ts` (line cap);
 * re-exported from `ast.ts` for existing import sites.
 */

import type { Link } from '../../core/abel/Link.js';

export type RelationshipType =
  | 'extension' // <|--
  | 'implementation' // <|..
  | 'composition' // *--
  | 'aggregation' // o--
  | 'dependency' // ..>
  | 'association' // -->
  | 'usage'; // ..

/**
 * A relationship line's record: what the commands read back between parsing the line and building its core
 * {@link Link}. Layout and drawing read the core link, which holds the labels, decors, style, colours, url and note.
 */
export interface Relationship {
  /**
   * The core link this record was kept with; absent until one backs it (cmc T5, D4/D6). Nothing in `src/` reads it:
   * it is how a test reaches the link a line built.
   */
  link?: Link;
  from: string;
  to: string;
  type: RelationshipType;
  /** Port/member name from `Class::member` endpoint syntax (`Link#setPortMembers`). */
  fromPort?: string;
  toPort?: string;
  /**
   * Qualifier text from qualified-association syntax (`class1 [Qualifier] <--
   * class2`): it attaches to whichever endpoint bears the `[...]`. The
   * qualifier-bearing classifier renders as a shielded `shape=plaintext` node
   * in svek.
   */
  fromQualifier?: string;
  toQualifier?: string;
  /**
   * Arrow length: the count of body chars (`-`/`.`/`=`) in the arrow, mirroring
   * upstream `CommandLinkClass.getQueueLength`. `->` is 1, `-->` 2, `--->` 3.
   */
  length?: number;
  /**
   * Graphviz edge `weight` (rank-assignment tie-breaker; higher pulls the
   * edge straighter/shorter) — from the optional `@N.N` header prefix upstream
   * commands accept (`CommandLinkClass`/`CommandLinkLollipop`'s HEADER group,
   * `Link#setWeight`).
   */
  weight?: number;
  /**
   * `ArrowInfo.swapDirection`: `true` when the arrowhead or direction word
   * swapped `from`/`to` relative to the written left-to-right order; absent
   * when `from` is textually first. The commands undo it, because upstream
   * creates both endpoints and the link in written order
   * (`CommandLinkClass.java:326-343`).
   */
  swapDirection?: true;
}
