/**
 * A node of the syntax tree. The tree follows the shape of CPython's `ast`
 * module: same node names, same fields in the same order, so that a dump of it
 * can be compared with the dump of the tree CPython builds for the same source.
 *
 * Every kind of node is a class of `Ast` with typed fields; passes
 * discriminate them with `instanceof`.
 *
 * @see sanskrit/Node.java:3-30 at b066ee08c
 */
import { AstDump } from './AstDump.js';

export abstract class Node {
  /** @see sanskrit/Node.java:11-12,14-17 at b066ee08c */
  constructor(
    readonly line: number,
    readonly col: number,
  ) {}

  /** The name of the node in CPython's `ast` module ("Name", "BinOp"...). @see sanskrit/Node.java:19-20 at b066ee08c */
  abstract type(): string;

  /**
   * The fields in CPython's order, as alternating names and values. Only
   * `AstDump` uses it. A value is a `Node`, an `AstEnum`, an array, or a
   * scalar (`undefined` is Java `null`).
   *
   * @see sanskrit/Node.java:22-23 at b066ee08c
   */
  abstract fields(): readonly unknown[];

  /** @see sanskrit/Node.java:25-28 at b066ee08c */
  toString(): string {
    return AstDump.dump(this);
  }
}
