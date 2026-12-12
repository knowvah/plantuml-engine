/**
 * The kinds of syntax tree nodes. Statements extend `Stmt`, expressions extend
 * `Expr`; the other nodes (arguments, handlers, keywords...) extend `Node`
 * directly. Java nests them all in `final class Ast`; here they live in the
 * part files `Ast-base.ts`, `Ast-stmt.ts`, `Ast-nodes.ts`, `Ast-expr.ts` and
 * `Ast-names.ts` (500-line limit, D4), and this module re-exports them, so a
 * user writes `import * as Ast from './Ast.js'` and `Ast.Name` as in Java.
 *
 * A field holding a list of nodes is never `undefined`; an optional node is.
 *
 * @see sanskrit/Ast.java:11-1208 at b066ee08c
 */
export * from './Ast-base.js';
export * from './Ast-expr.js';
export * from './Ast-names.js';
export * from './Ast-nodes.js';
export * from './Ast-stmt.js';
