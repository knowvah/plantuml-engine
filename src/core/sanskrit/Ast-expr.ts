/**
 * The operator, lambda, display and comprehension expression nodes of the
 * syntax tree. The names, targets and literals are in `Ast-names.ts`.
 *
 * @see sanskrit/Ast.java:669-979 at b066ee08c
 */
import { Expr, type BoolOperator, type CmpOperator, type Operator, type UnaryOperator } from './Ast-base.js';
import type { Arguments, Comprehension } from './Ast-nodes.js';
import type { Scope } from './Scope.js';

/** @see sanskrit/Ast.java:669-688 at b066ee08c */
export class BoolOp extends Expr {
  constructor(
    line: number,
    col: number,
    readonly op: BoolOperator,
    readonly values: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'BoolOp';
  }

  fields(): readonly unknown[] {
    return ['op', this.op, 'values', this.values];
  }
}

/** @see sanskrit/Ast.java:690-711 at b066ee08c */
export class BinOp extends Expr {
  constructor(
    line: number,
    col: number,
    readonly left: Expr,
    readonly op: Operator,
    readonly right: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'BinOp';
  }

  fields(): readonly unknown[] {
    return ['left', this.left, 'op', this.op, 'right', this.right];
  }
}

/** @see sanskrit/Ast.java:713-732 at b066ee08c */
export class UnaryOp extends Expr {
  constructor(
    line: number,
    col: number,
    readonly op: UnaryOperator,
    readonly operand: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'UnaryOp';
  }

  fields(): readonly unknown[] {
    return ['op', this.op, 'operand', this.operand];
  }
}

/** @see sanskrit/Ast.java:734-755 at b066ee08c */
export class Lambda extends Expr {
  /** Set by the resolver. */
  scope: Scope | undefined;

  constructor(
    line: number,
    col: number,
    readonly args: Arguments,
    readonly body: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Lambda';
  }

  fields(): readonly unknown[] {
    return ['args', this.args, 'body', this.body];
  }
}

/** @see sanskrit/Ast.java:757-778 at b066ee08c */
export class IfExp extends Expr {
  constructor(
    line: number,
    col: number,
    readonly test: Expr,
    readonly body: Expr,
    readonly orelse: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'IfExp';
  }

  fields(): readonly unknown[] {
    return ['test', this.test, 'body', this.body, 'orelse', this.orelse];
  }
}

/**
 * A set display: `{a, b}`.
 *
 * @see sanskrit/Ast.java:780-798 at b066ee08c
 */
export class SetExpr extends Expr {
  constructor(
    line: number,
    col: number,
    readonly elts: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Set';
  }

  fields(): readonly unknown[] {
    return ['elts', this.elts];
  }
}

/** @see sanskrit/Ast.java:800-819 at b066ee08c */
export class DictExpr extends Expr {
  constructor(
    line: number,
    col: number,
    readonly keys: Expr[],
    readonly values: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Dict';
  }

  fields(): readonly unknown[] {
    return ['keys', this.keys, 'values', this.values];
  }
}

/**
 * Common part of {@link ListComp}, {@link GeneratorExp}, {@link SetComp} and {@link DictComp}.
 *
 * @see sanskrit/Ast.java:821-839 at b066ee08c
 */
export abstract class CompExpr extends Expr {
  /** Set by the resolver. */
  scope: Scope | undefined;

  constructor(
    line: number,
    col: number,
    readonly generators: Comprehension[],
  ) {
    super(line, col);
  }

  /** The name of the function the comprehension is compiled to: `<listcomp>`... */
  abstract scopeName(): string;

  /**
   * The element of a list, a set or a generator; `undefined` for a dict.
   * Java names it `elt()`, as the field of the subclasses; a TS class cannot
   * hold a method and a field of one name.
   *
   * @see sanskrit/Ast.java:835-838 at b066ee08c
   */
  getElt(): Expr | undefined {
    return undefined;
  }
}

/** @see sanskrit/Ast.java:841-868 at b066ee08c */
export class ListComp extends CompExpr {
  constructor(
    line: number,
    col: number,
    readonly elt: Expr,
    generators: Comprehension[],
  ) {
    super(line, col, generators);
  }

  scopeName(): string {
    return '<listcomp>';
  }

  override getElt(): Expr {
    return this.elt;
  }

  type(): string {
    return 'ListComp';
  }

  fields(): readonly unknown[] {
    return ['elt', this.elt, 'generators', this.generators];
  }
}

/**
 * `(elt for ... in ... if ...)`. The subset has no lazy generators: it is
 * evaluated at once, like a list comprehension, and gives an iterator over the result.
 *
 * @see sanskrit/Ast.java:870-901 at b066ee08c
 */
export class GeneratorExp extends CompExpr {
  constructor(
    line: number,
    col: number,
    readonly elt: Expr,
    generators: Comprehension[],
  ) {
    super(line, col, generators);
  }

  scopeName(): string {
    return '<genexpr>';
  }

  override getElt(): Expr {
    return this.elt;
  }

  type(): string {
    return 'GeneratorExp';
  }

  fields(): readonly unknown[] {
    return ['elt', this.elt, 'generators', this.generators];
  }
}

/** @see sanskrit/Ast.java:903-930 at b066ee08c */
export class SetComp extends CompExpr {
  constructor(
    line: number,
    col: number,
    readonly elt: Expr,
    generators: Comprehension[],
  ) {
    super(line, col, generators);
  }

  scopeName(): string {
    return '<setcomp>';
  }

  override getElt(): Expr {
    return this.elt;
  }

  type(): string {
    return 'SetComp';
  }

  fields(): readonly unknown[] {
    return ['elt', this.elt, 'generators', this.generators];
  }
}

/** @see sanskrit/Ast.java:932-956 at b066ee08c */
export class DictComp extends CompExpr {
  constructor(
    line: number,
    col: number,
    readonly key: Expr,
    readonly value: Expr,
    generators: Comprehension[],
  ) {
    super(line, col, generators);
  }

  scopeName(): string {
    return '<dictcomp>';
  }

  type(): string {
    return 'DictComp';
  }

  fields(): readonly unknown[] {
    return ['key', this.key, 'value', this.value, 'generators', this.generators];
  }
}

/** @see sanskrit/Ast.java:958-979 at b066ee08c */
export class Compare extends Expr {
  constructor(
    line: number,
    col: number,
    readonly left: Expr,
    readonly ops: CmpOperator[],
    readonly comparators: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Compare';
  }

  fields(): readonly unknown[] {
    return ['left', this.left, 'ops', this.ops, 'comparators', this.comparators];
  }
}
