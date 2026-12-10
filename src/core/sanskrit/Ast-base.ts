/**
 * The enums and abstract bases of the syntax tree. Operators and contexts are
 * enums whose constants carry the names CPython gives them (`AstDump` prints
 * them as is). A Java `enum` constant is a singleton: here an instance of a
 * class with one static member per constant, compared with `===`, so a
 * `switch` on it reads as the Java one.
 *
 * @see sanskrit/Ast.java:20-63 at b066ee08c
 */
import { AstEnum } from './AstEnum.js';
import { Node } from './Node.js';

export { AstEnum };

/**
 * Whether a name is read, assigned or deleted.
 *
 * @see sanskrit/Ast.java:20-23 at b066ee08c
 */
export class Ctx extends AstEnum<'Ctx'> {
  static readonly Load = new Ctx('Load');
  static readonly Store = new Ctx('Store');
  static readonly Del = new Ctx('Del');

  private constructor(constantName: string) {
    super(constantName, 'Ctx');
  }
}

/**
 * Binary operators.
 *
 * @see sanskrit/Ast.java:25-28 at b066ee08c
 */
export class Operator extends AstEnum<'Operator'> {
  static readonly Add = new Operator('Add');
  static readonly Sub = new Operator('Sub');
  static readonly Mult = new Operator('Mult');
  static readonly Div = new Operator('Div');
  static readonly FloorDiv = new Operator('FloorDiv');
  static readonly Mod = new Operator('Mod');
  static readonly Pow = new Operator('Pow');
  static readonly LShift = new Operator('LShift');
  static readonly RShift = new Operator('RShift');
  static readonly BitAnd = new Operator('BitAnd');
  static readonly BitOr = new Operator('BitOr');
  static readonly BitXor = new Operator('BitXor');

  private constructor(constantName: string) {
    super(constantName, 'Operator');
  }
}

/** @see sanskrit/Ast.java:30-32 at b066ee08c */
export class UnaryOperator extends AstEnum<'UnaryOperator'> {
  static readonly Invert = new UnaryOperator('Invert');
  static readonly Not = new UnaryOperator('Not');
  static readonly UAdd = new UnaryOperator('UAdd');
  static readonly USub = new UnaryOperator('USub');

  private constructor(constantName: string) {
    super(constantName, 'UnaryOperator');
  }
}

/** @see sanskrit/Ast.java:34-36 at b066ee08c */
export class BoolOperator extends AstEnum<'BoolOperator'> {
  static readonly And = new BoolOperator('And');
  static readonly Or = new BoolOperator('Or');

  private constructor(constantName: string) {
    super(constantName, 'BoolOperator');
  }
}

/** @see sanskrit/Ast.java:38-40 at b066ee08c */
export class CmpOperator extends AstEnum<'CmpOperator'> {
  static readonly Eq = new CmpOperator('Eq');
  static readonly NotEq = new CmpOperator('NotEq');
  static readonly Lt = new CmpOperator('Lt');
  static readonly LtE = new CmpOperator('LtE');
  static readonly Gt = new CmpOperator('Gt');
  static readonly GtE = new CmpOperator('GtE');
  static readonly Is = new CmpOperator('Is');
  static readonly IsNot = new CmpOperator('IsNot');
  static readonly In = new CmpOperator('In');
  static readonly NotIn = new CmpOperator('NotIn');

  private constructor(constantName: string) {
    super(constantName, 'CmpOperator');
  }
}

/** A statement. @see sanskrit/Ast.java:42-47 at b066ee08c */
export abstract class Stmt extends Node {}

/** An expression. @see sanskrit/Ast.java:49-54 at b066ee08c */
export abstract class Expr extends Node {}

/**
 * An expression that can be a target: it carries a context. `ctx` is mutated
 * after construction (the parser's `setContext` turns a Load into a Store or
 * Del), as in Java.
 *
 * @see sanskrit/Ast.java:56-63 at b066ee08c
 */
export abstract class CtxExpr extends Expr {
  ctx: Ctx = Ctx.Load;
}
