/**
 * The call, f-string, literal, name, target and slice expression nodes of the
 * syntax tree. A `Constant` holds `undefined` (None), a boolean, a `bigint`
 * (Java `Long`, an int literal up to 2^63-1, D5), a `PyFloat` (Java `Double`,
 * D2) or a string.
 *
 * @see sanskrit/Ast.java:981-1207 at b066ee08c
 */
import { CtxExpr, Expr } from './Ast-base.js';
import type { Keyword } from './Ast-nodes.js';
import type { PyFloat } from './PyFloat.js';

/** The value of a {@link Constant} (Ast.java:1049). */
export type ConstantValue = undefined | boolean | bigint | PyFloat | string;

/** @see sanskrit/Ast.java:981-1002 at b066ee08c */
export class Call extends Expr {
  constructor(
    line: number,
    col: number,
    readonly func: Expr,
    readonly args: Expr[],
    readonly keywords: Keyword[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Call';
  }

  fields(): readonly unknown[] {
    return ['func', this.func, 'args', this.args, 'keywords', this.keywords];
  }
}

/** @see sanskrit/Ast.java:1004-1027 at b066ee08c */
export class FormattedValue extends Expr {
  /**
   * @param conversion -1 (none), or the code of 's', 'r' or 'a'.
   * @param formatSpec A {@link JoinedStr}, or `undefined`.
   */
  constructor(
    line: number,
    col: number,
    readonly value: Expr,
    readonly conversion: number,
    readonly formatSpec: Expr | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'FormattedValue';
  }

  fields(): readonly unknown[] {
    return ['value', this.value, 'conversion', this.conversion, 'format_spec', this.formatSpec];
  }
}

/** @see sanskrit/Ast.java:1029-1046 at b066ee08c */
export class JoinedStr extends Expr {
  constructor(
    line: number,
    col: number,
    readonly values: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'JoinedStr';
  }

  fields(): readonly unknown[] {
    return ['values', this.values];
  }
}

/** @see sanskrit/Ast.java:1048-1066 at b066ee08c */
export class Constant extends Expr {
  /** `undefined` (None), boolean, bigint, PyFloat or string. */
  constructor(
    line: number,
    col: number,
    readonly value: ConstantValue,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Constant';
  }

  fields(): readonly unknown[] {
    return ['value', this.value];
  }
}

/** @see sanskrit/Ast.java:1068-1087 at b066ee08c */
export class Attribute extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly value: Expr,
    readonly attr: string,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Attribute';
  }

  fields(): readonly unknown[] {
    return ['value', this.value, 'attr', this.attr, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1089-1108 at b066ee08c */
export class Subscript extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly value: Expr,
    readonly slice: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Subscript';
  }

  fields(): readonly unknown[] {
    return ['value', this.value, 'slice', this.slice, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1110-1127 at b066ee08c */
export class Starred extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly value: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Starred';
  }

  fields(): readonly unknown[] {
    return ['value', this.value, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1129-1146 at b066ee08c */
export class Name extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly id: string,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Name';
  }

  fields(): readonly unknown[] {
    return ['id', this.id, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1148-1165 at b066ee08c */
export class ListExpr extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly elts: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'List';
  }

  fields(): readonly unknown[] {
    return ['elts', this.elts, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1167-1184 at b066ee08c */
export class TupleExpr extends CtxExpr {
  constructor(
    line: number,
    col: number,
    readonly elts: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Tuple';
  }

  fields(): readonly unknown[] {
    return ['elts', this.elts, 'ctx', this.ctx];
  }
}

/** @see sanskrit/Ast.java:1186-1207 at b066ee08c */
export class Slice extends Expr {
  constructor(
    line: number,
    col: number,
    readonly lower: Expr | undefined,
    readonly upper: Expr | undefined,
    readonly step: Expr | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Slice';
  }

  fields(): readonly unknown[] {
    return ['lower', this.lower, 'upper', this.upper, 'step', this.step];
  }
}
