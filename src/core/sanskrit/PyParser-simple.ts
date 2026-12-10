/**
 * The simple statements of the parser: pass, return, raise, assert, global,
 * del, imports, expression statements and assignments, and the assignment
 * targets (`setContext`). Functions of `PyParser`'s grammar that take the
 * parser (D1); a helper `<name>_<part>` is a piece of `<name>` cut at a
 * statement boundary (D4).
 *
 * @see sanskrit/PyParser.java:412-617 at b066ee08c
 */
import * as Ast from './Ast.js';
import { test, testList, startsExpression } from './PyParser-expressions.js';
import type { PyParser } from './PyParser.js';
import { MSG_WALRUS, notSupported } from './PyParser-messages.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Token } from './Token.js';

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
export function simpleStatement(ps: PyParser): Ast.Stmt {
  const t = ps.peek();
  if (t.kind === Token.KEYWORD) {
    const s = simpleStatement_keyword(ps, t);
    if (s !== undefined) return s;
  }
  return expressionStatement(ps);
}

/**
 * The first half of the `switch (t.text)` of `simpleStatement`; `undefined`
 * is the Java `default: break;`, which falls to `expressionStatement`.
 *
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_keyword(ps: PyParser, t: Token): Ast.Stmt | undefined {
  switch (t.text) {
    case 'pass':
      ps.next();
      return new Ast.Pass(t.line, t.col);
    case 'break':
      ps.next();
      return new Ast.Break(t.line, t.col);
    case 'continue':
      ps.next();
      return new Ast.Continue(t.line, t.col);
    case 'return':
      return simpleStatement_return(ps, t);
    case 'raise':
      return simpleStatement_raise(ps, t);
    case 'assert':
      return simpleStatement_assert(ps, t);
    default:
      return simpleStatement_declaration(ps, t);
  }
}

/**
 * The second half of the `switch (t.text)` of `simpleStatement`.
 *
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_declaration(ps: PyParser, t: Token): Ast.Stmt | undefined {
  switch (t.text) {
    case 'global':
    case 'nonlocal':
      return simpleStatement_global(ps, t);
    case 'del':
      return simpleStatement_del(ps, t);
    case 'import':
      return importStatement(ps);
    case 'from':
      return importFrom(ps);
    case 'yield':
      throw ps.error(notSupported('yield'));
    case 'await':
      throw ps.error(notSupported('await'));
    default:
      return undefined;
  }
}

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_return(ps: PyParser, t: Token): Ast.Stmt {
  ps.next();
  const value = startsExpression(ps.peek()) ? testList(ps) : undefined;
  return new Ast.Return(t.line, t.col, value);
}

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_raise(ps: PyParser, t: Token): Ast.Stmt {
  ps.next();
  let exc: Ast.Expr | undefined;
  let cause: Ast.Expr | undefined;
  if (startsExpression(ps.peek())) {
    exc = test(ps);
    if (ps.acceptKw('from')) cause = test(ps);
  }
  return new Ast.Raise(t.line, t.col, exc, cause);
}

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_assert(ps: PyParser, t: Token): Ast.Stmt {
  ps.next();
  const cond = test(ps);
  const msg = ps.acceptOp(',') ? test(ps) : undefined;
  return new Ast.Assert(t.line, t.col, cond, msg);
}

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_global(ps: PyParser, t: Token): Ast.Stmt {
  ps.next();
  const names: string[] = [ps.expectName()];
  while (ps.acceptOp(',')) names.push(ps.expectName());
  if (t.text === 'global') return new Ast.Global(t.line, t.col, names);
  return new Ast.Nonlocal(t.line, t.col, names);
}

/**
 * @see sanskrit/PyParser.java:412-485 at b066ee08c
 */
function simpleStatement_del(ps: PyParser, t: Token): Ast.Stmt {
  ps.next();
  const targets: Ast.Expr[] = [];
  while (true) {
    const target = test(ps);
    setContext(target, Ast.Ctx.Del);
    targets.push(target);
    if (!ps.acceptOp(',')) break;
    if (!startsExpression(ps.peek())) break;
  }
  return new Ast.Delete(t.line, t.col, targets);
}

/**
 * `from module import a, b as c`, or the names in parentheses.
 *
 * @see sanskrit/PyParser.java:487-513 at b066ee08c
 */
function importFrom(ps: PyParser): Ast.ImportFrom {
  const t = ps.next();
  if (ps.isOp('.') || ps.isOp('...')) throw ps.error('relative imports are not supported');
  let module = ps.expectName();
  while (ps.acceptOp('.')) module += `.${ps.expectName()}`;
  ps.expectKw('import');
  if (ps.isOp('*')) throw ps.error("'from ... import *' is not supported: import the names one by one");
  const paren = ps.acceptOp('(');
  const names = importFrom_names(ps, paren);
  if (paren) ps.expectOp(')');
  return new Ast.ImportFrom(t.line, t.col, module, names);
}

/**
 * The loop over the imported names of `importFrom`.
 *
 * @see sanskrit/PyParser.java:487-513 at b066ee08c
 */
function importFrom_names(ps: PyParser, paren: boolean): Ast.Alias[] {
  const names: Ast.Alias[] = [];
  while (true) {
    const nt = ps.peek();
    const name = ps.expectName();
    let asname: string | undefined;
    if (ps.acceptKw('as')) asname = ps.expectName();
    names.push(new Ast.Alias(nt.line, nt.col, name, asname));
    if (!ps.acceptOp(',') || (paren && ps.isOp(')'))) break;
  }
  return names;
}

/**
 * @see sanskrit/PyParser.java:515-531 at b066ee08c
 */
function importStatement(ps: PyParser): Ast.Import {
  const t = ps.next();
  const names: Ast.Alias[] = [];
  while (true) {
    const nt = ps.peek();
    let name = ps.expectName();
    while (ps.acceptOp('.')) name += `.${ps.expectName()}`;
    let asname: string | undefined;
    if (ps.acceptKw('as')) asname = ps.expectName();
    names.push(new Ast.Alias(nt.line, nt.col, name, asname));
    if (!ps.acceptOp(',')) break;
  }
  return new Ast.Import(t.line, t.col, names);
}

/**
 * The augmented assignment operators and the binary operator each applies.
 *
 * @see sanskrit/PyParser.java:533-562 at b066ee08c
 */
const AUG_OPS: ReadonlyMap<string, Ast.Operator> = new Map([
  ['+=', Ast.Operator.Add],
  ['-=', Ast.Operator.Sub],
  ['*=', Ast.Operator.Mult],
  ['/=', Ast.Operator.Div],
  ['//=', Ast.Operator.FloorDiv],
  ['%=', Ast.Operator.Mod],
  ['**=', Ast.Operator.Pow],
  ['<<=', Ast.Operator.LShift],
  ['>>=', Ast.Operator.RShift],
  ['&=', Ast.Operator.BitAnd],
  ['|=', Ast.Operator.BitOr],
  ['^=', Ast.Operator.BitXor],
]);

/**
 * `undefined` where Java returns null; a table instead of the `switch`, which
 * only looks a text up.
 *
 * @see sanskrit/PyParser.java:533-562 at b066ee08c
 */
function augOp(text: string): Ast.Operator | undefined {
  return AUG_OPS.get(text);
}

/**
 * @see sanskrit/PyParser.java:564-594 at b066ee08c
 */
function expressionStatement(ps: PyParser): Ast.Stmt {
  const t = ps.peek();
  const first = testList(ps);
  const op = ps.peek();
  if (op.kind === Token.OP) {
    const aug = augOp(op.text);
    if (aug !== undefined) return expressionStatement_aug(ps, t, first, op, aug);
    if (op.text === '=') return expressionStatement_assign(ps, t, first);
    if (op.text === ':') throw ps.error('annotated assignments are not supported');
    if (op.text === ':=') throw ps.error(MSG_WALRUS);
  }
  return new Ast.ExprStmt(t.line, t.col, first);
}

/**
 * The augmented assignment arm of `expressionStatement`.
 *
 * @see sanskrit/PyParser.java:564-594 at b066ee08c
 */
function expressionStatement_aug(ps: PyParser, t: Token, first: Ast.Expr, op: Token, aug: Ast.Operator): Ast.Stmt {
  if (!(first instanceof Ast.Name || first instanceof Ast.Attribute || first instanceof Ast.Subscript)) {
    throw new PySyntaxError('illegal expression for augmented assignment', op.line, op.col);
  }
  ps.next();
  setContext(first, Ast.Ctx.Store);
  const value = testList(ps);
  return new Ast.AugAssign(t.line, t.col, first, aug, value);
}

/**
 * The `=` arm of `expressionStatement`.
 *
 * @see sanskrit/PyParser.java:564-594 at b066ee08c
 */
function expressionStatement_assign(ps: PyParser, t: Token, first: Ast.Expr): Ast.Stmt {
  const exprs: Ast.Expr[] = [first];
  while (ps.acceptOp('=')) exprs.push(testList(ps));
  const value = exprs.pop()!;
  for (const target of exprs) setContext(target, Ast.Ctx.Store);
  return new Ast.Assign(t.line, t.col, exprs, value);
}

/**
 * Marks a target as stored or deleted, recursing into tuples and lists. Java's
 * method is an instance method that never reads the parser, so it takes none.
 *
 * @see sanskrit/PyParser.java:596-617 at b066ee08c
 */
export function setContext(target: Ast.Expr, ctx: Ast.Ctx): void {
  if (target instanceof Ast.Name || target instanceof Ast.Attribute || target instanceof Ast.Subscript) {
    target.ctx = ctx;
    return;
  }
  if (target instanceof Ast.TupleExpr || target instanceof Ast.ListExpr) {
    target.ctx = ctx;
    for (const e of target.elts) setContext(e, ctx);
    return;
  }
  if (target instanceof Ast.Starred) {
    throw new PySyntaxError('starred assignment targets are not supported', target.line, target.col);
  }
  throw new PySyntaxError(
    `cannot ${ctx === Ast.Ctx.Del ? 'delete ' : 'assign to '}${setContext_what(target)}`,
    target.line,
    target.col,
  );
}

/**
 * The word naming an expression that cannot be assigned to or deleted (the nested ternary `what` of
 * PyParser.java:608-611).
 *
 * @see sanskrit/PyParser.java:596-617 at b066ee08c
 */
function setContext_what(target: Ast.Expr): string {
  if (target instanceof Ast.Constant) return 'literal';
  if (target instanceof Ast.Call) return 'function call';
  if (target instanceof Ast.SetExpr) return 'set display';
  if (target instanceof Ast.SetComp) return 'set comprehension';
  return target.type().toLowerCase();
}
