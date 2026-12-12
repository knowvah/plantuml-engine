/**
 * The expressions of the parser, from `test` down to the postfix operators
 * (call, subscript, attribute). The atoms and displays are in
 * `PyParser-atoms.ts`. Functions of `PyParser`'s grammar that take the parser
 * (D1); a helper `<name>_<part>` is a piece of `<name>` cut at a statement
 * boundary (D4).
 *
 * @see sanskrit/PyParser.java:621-1010 at b066ee08c
 */
import * as Ast from './Ast.js';
import { atom, comprehensions } from './PyParser-atoms.js';
import { notSupported } from './PyParser-messages.js';
import { parameters } from './PyParser-statements.js';
import type { PyParser } from './PyParser.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Token } from './Token.js';

/** The error of an unparenthesized generator argument (PyParser.java writes it twice, in `call`). */
const MSG_GENERATOR_PARENS = 'Generator expression must be parenthesized';

/**
 * The keywords that can start an expression.
 *
 * @see sanskrit/PyParser.java:621-650 at b066ee08c
 */
const EXPRESSION_KEYWORDS: ReadonlySet<string> = new Set(['not', 'lambda', 'None', 'True', 'False', 'yield', 'await']);
/**
 * The operators that can start an expression.
 *
 * @see sanskrit/PyParser.java:621-650 at b066ee08c
 */
const EXPRESSION_OPS: ReadonlySet<string> = new Set(['(', '[', '{', '-', '+', '~', '*', '**', '...']);

/**
 * True if the token can start an expression.
 *
 * @see sanskrit/PyParser.java:621-650 at b066ee08c
 */
export function startsExpression(t: Token): boolean {
  switch (t.kind) {
    case Token.NAME:
    case Token.NUMBER:
    case Token.STRING:
      return true;
    case Token.KEYWORD:
      return EXPRESSION_KEYWORDS.has(t.text);
    case Token.OP:
      return EXPRESSION_OPS.has(t.text);
    default:
      return false;
  }
}

/**
 * test (',' test)* [','] : a Tuple when there is a comma.
 *
 * @see sanskrit/PyParser.java:652-666 at b066ee08c
 */
export function testList(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const first = test(ps);
  if (!ps.isOp(',')) return first;
  const elts: Ast.Expr[] = [first];
  while (ps.acceptOp(',')) {
    if (!startsExpression(ps.peek())) break;
    elts.push(test(ps));
  }
  return new Ast.TupleExpr(t.line, t.col, elts);
}

/**
 * Targets of a for loop or comprehension: bitwise-or expressions separated by commas.
 *
 * @see sanskrit/PyParser.java:668-682 at b066ee08c
 */
export function targetList(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const first = bitOr(ps);
  if (!ps.isOp(',')) return first;
  const elts: Ast.Expr[] = [first];
  while (ps.acceptOp(',')) {
    if (!startsExpression(ps.peek()) || ps.isKw('in')) break;
    elts.push(bitOr(ps));
  }
  return new Ast.TupleExpr(t.line, t.col, elts);
}

/**
 * @see sanskrit/PyParser.java:684-689 at b066ee08c
 */
export function test(ps: PyParser): Ast.Expr {
  ps.enter();
  const e = testBody(ps);
  ps.depth--;
  return e;
}

/**
 * @see sanskrit/PyParser.java:691-706 at b066ee08c
 */
function testBody(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  if (t.isKeyword('lambda')) return lambda(ps);
  if (t.isKeyword('yield') || t.isKeyword('await')) throw ps.error(notSupported(t.text));
  const body = orTest(ps);
  if (ps.isKw('if')) {
    ps.next();
    const cond = orTest(ps);
    ps.expectKw('else');
    const orelse = test(ps);
    return new Ast.IfExp(t.line, t.col, cond, body, orelse);
  }
  return body;
}

/**
 * @see sanskrit/PyParser.java:708-717 at b066ee08c
 */
function lambda(ps: PyParser): Ast.Expr {
  const t = ps.next();
  const saved = ps.isLambdaParameters;
  ps.isLambdaParameters = true;
  const args = parameters(ps, ':');
  ps.isLambdaParameters = saved;
  ps.expectOp(':');
  const body = test(ps);
  return new Ast.Lambda(t.line, t.col, args, body);
}

/**
 * @see sanskrit/PyParser.java:719-729 at b066ee08c
 */
export function orTest(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const first = andTest(ps);
  if (!ps.isKw('or')) return first;
  const values: Ast.Expr[] = [first];
  while (ps.acceptKw('or')) values.push(andTest(ps));
  return new Ast.BoolOp(t.line, t.col, Ast.BoolOperator.Or, values);
}

/**
 * @see sanskrit/PyParser.java:731-741 at b066ee08c
 */
function andTest(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const first = notTest(ps);
  if (!ps.isKw('and')) return first;
  const values: Ast.Expr[] = [first];
  while (ps.acceptKw('and')) values.push(notTest(ps));
  return new Ast.BoolOp(t.line, t.col, Ast.BoolOperator.And, values);
}

/**
 * @see sanskrit/PyParser.java:743-752 at b066ee08c
 */
function notTest(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  if (ps.acceptKw('not')) {
    ps.enter();
    const operand = notTest(ps);
    ps.depth--;
    return new Ast.UnaryOp(t.line, t.col, Ast.UnaryOperator.Not, operand);
  }
  return comparison(ps);
}

/**
 * The comparison operators that are one OP token (the `switch` of the Java).
 *
 * @see sanskrit/PyParser.java:754-794 at b066ee08c
 */
const COMPARISON_OPS: ReadonlyMap<string, Ast.CmpOperator> = new Map([
  ['<', Ast.CmpOperator.Lt],
  ['>', Ast.CmpOperator.Gt],
  ['<=', Ast.CmpOperator.LtE],
  ['>=', Ast.CmpOperator.GtE],
  ['==', Ast.CmpOperator.Eq],
  ['!=', Ast.CmpOperator.NotEq],
]);

/**
 * Consumes a comparison operator if one is next; `undefined` is Java's null.
 *
 * @see sanskrit/PyParser.java:754-794 at b066ee08c
 */
function comparisonOperator(ps: PyParser): Ast.CmpOperator | undefined {
  const t = ps.peek();
  if (t.kind === Token.OP) {
    const op = COMPARISON_OPS.get(t.text);
    if (op !== undefined) ps.next();
    return op;
  }
  if (t.isKeyword('in')) {
    ps.next();
    return Ast.CmpOperator.In;
  }
  if (t.isKeyword('not') && ps.peekAt(1).isKeyword('in')) {
    ps.next();
    ps.next();
    return Ast.CmpOperator.NotIn;
  }
  if (t.isKeyword('is')) {
    ps.next();
    return ps.acceptKw('not') ? Ast.CmpOperator.IsNot : Ast.CmpOperator.Is;
  }
  return undefined;
}

/**
 * @see sanskrit/PyParser.java:796-813 at b066ee08c
 */
function comparison(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const left = bitOr(ps);
  let chain: { readonly ops: Ast.CmpOperator[]; readonly comparators: Ast.Expr[] } | undefined;
  let op: Ast.CmpOperator | undefined;
  while ((op = comparisonOperator(ps)) !== undefined) {
    chain ??= { ops: [], comparators: [] };
    chain.ops.push(op);
    chain.comparators.push(bitOr(ps));
  }
  if (chain === undefined) return left;
  return new Ast.Compare(t.line, t.col, left, chain.ops, chain.comparators);
}

/**
 * @see sanskrit/PyParser.java:815-817 at b066ee08c
 */
function binary(left: Ast.Expr, op: Ast.Operator, right: Ast.Expr, t: Token): Ast.Expr {
  return new Ast.BinOp(t.line, t.col, left, op, right);
}

/**
 * @see sanskrit/PyParser.java:819-827 at b066ee08c
 */
function bitOr(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = bitXor(ps);
  while (ps.isOp('|')) {
    ps.next();
    left = binary(left, Ast.Operator.BitOr, bitXor(ps), t);
  }
  return left;
}

/**
 * @see sanskrit/PyParser.java:829-837 at b066ee08c
 */
function bitXor(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = bitAnd(ps);
  while (ps.isOp('^')) {
    ps.next();
    left = binary(left, Ast.Operator.BitXor, bitAnd(ps), t);
  }
  return left;
}

/**
 * @see sanskrit/PyParser.java:839-847 at b066ee08c
 */
function bitAnd(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = shift(ps);
  while (ps.isOp('&')) {
    ps.next();
    left = binary(left, Ast.Operator.BitAnd, shift(ps), t);
  }
  return left;
}

/**
 * @see sanskrit/PyParser.java:849-857 at b066ee08c
 */
function shift(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = arith(ps);
  while (ps.isOp('<<') || ps.isOp('>>')) {
    const op = ps.next().text === '<<' ? Ast.Operator.LShift : Ast.Operator.RShift;
    left = binary(left, op, arith(ps), t);
  }
  return left;
}

/**
 * @see sanskrit/PyParser.java:859-867 at b066ee08c
 */
function arith(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = term(ps);
  while (ps.isOp('+') || ps.isOp('-')) {
    const op = ps.next().text === '+' ? Ast.Operator.Add : Ast.Operator.Sub;
    left = binary(left, op, term(ps), t);
  }
  return left;
}

/**
 * @see sanskrit/PyParser.java:869-889 at b066ee08c
 */
function term(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let left = factor(ps);
  while (true) {
    let op: Ast.Operator;
    if (ps.isOp('*')) op = Ast.Operator.Mult;
    else if (ps.isOp('/')) op = Ast.Operator.Div;
    else if (ps.isOp('//')) op = Ast.Operator.FloorDiv;
    else if (ps.isOp('%')) op = Ast.Operator.Mod;
    else if (ps.isOp('@')) throw ps.error("the '@' operator is not supported");
    else return left;
    ps.next();
    left = binary(left, op, factor(ps), t);
  }
}

/**
 * @see sanskrit/PyParser.java:891-903 at b066ee08c
 */
function factor(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  if (ps.isOp('-') || ps.isOp('+') || ps.isOp('~')) {
    ps.next();
    const op =
      t.text === '-' ? Ast.UnaryOperator.USub : t.text === '+' ? Ast.UnaryOperator.UAdd : Ast.UnaryOperator.Invert;
    ps.enter();
    const operand = factor(ps);
    ps.depth--;
    return new Ast.UnaryOp(t.line, t.col, op, operand);
  }
  return power(ps);
}

/**
 * @see sanskrit/PyParser.java:905-917 at b066ee08c
 */
function power(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const base = atomExpression(ps);
  if (ps.isOp('**')) {
    ps.next();
    // the right operand is one more level: a ** b ** c ** ...
    ps.enter();
    const exponent = factor(ps);
    ps.depth--;
    return binary(base, Ast.Operator.Pow, exponent, t);
  }
  return base;
}

/**
 * @see sanskrit/PyParser.java:919-938 at b066ee08c
 */
function atomExpression(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let e = atom(ps);
  while (true) {
    if (ps.isOp('(')) {
      e = call(ps, e, t);
    } else if (ps.isOp('[')) {
      ps.next();
      const slice = subscriptItems(ps);
      ps.expectOp(']');
      e = new Ast.Subscript(t.line, t.col, e, slice);
    } else if (ps.isOp('.')) {
      ps.next();
      const attr = ps.expectName();
      e = new Ast.Attribute(t.line, t.col, e, attr);
    } else {
      return e;
    }
  }
}

/**
 * @see sanskrit/PyParser.java:940-976 at b066ee08c
 */
function call(ps: PyParser, func: Ast.Expr, t: Token): Ast.Expr {
  ps.expectOp('(');
  const args: Ast.Expr[] = [];
  const keywords: Ast.Keyword[] = [];
  while (!ps.isOp(')')) {
    const at = ps.peek();
    if (ps.isOp('*')) {
      ps.next();
      args.push(new Ast.Starred(at.line, at.col, test(ps)));
    } else if (ps.isOp('**')) {
      ps.next();
      keywords.push(new Ast.Keyword(at.line, at.col, undefined, test(ps)));
    } else if (at.kind === Token.NAME && ps.peekAt(1).isOp('=')) {
      ps.next();
      ps.next();
      keywords.push(new Ast.Keyword(at.line, at.col, at.text, test(ps)));
    } else {
      args.push(call_positional(ps, at, args, keywords));
    }
    if (!ps.acceptOp(',')) break;
  }
  ps.expectOp(')');
  return new Ast.Call(t.line, t.col, func, args, keywords);
}

/**
 * The last arm of the loop of `call`: a positional argument, or the one
 * generator expression `f(x for x in y)`. It reads
 * `args` and `keywords` and leaves the caller to append the value.
 *
 * @see sanskrit/PyParser.java:940-976 at b066ee08c
 */
function call_positional(ps: PyParser, at: Token, args: Ast.Expr[], keywords: Ast.Keyword[]): Ast.Expr {
  let value = test(ps);
  if (ps.isKw('for')) {
    // f(x for x in y): the generator expression is the only argument
    if (args.length > 0 || keywords.length > 0) throw ps.error(MSG_GENERATOR_PARENS);
    const generators = comprehensions(ps);
    if (!ps.isOp(')')) throw ps.error(MSG_GENERATOR_PARENS);
    value = new Ast.GeneratorExp(at.line, at.col, value, generators);
  }
  if (keywords.length > 0) throw new PySyntaxError('positional argument follows keyword argument', at.line, at.col);
  return value;
}

/**
 * @see sanskrit/PyParser.java:978-991 at b066ee08c
 */
function subscriptItems(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  const first = subscriptItem(ps);
  if (!ps.isOp(',')) return first;
  const elts: Ast.Expr[] = [first];
  while (ps.acceptOp(',')) {
    if (ps.isOp(']')) break;
    elts.push(subscriptItem(ps));
  }
  return new Ast.TupleExpr(t.line, t.col, elts);
}

/**
 * @see sanskrit/PyParser.java:993-1010 at b066ee08c
 */
function subscriptItem(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  let lower: Ast.Expr | undefined;
  if (!ps.isOp(':')) lower = test(ps);
  if (!ps.isOp(':')) return lower!;
  ps.next();
  let upper: Ast.Expr | undefined;
  let step: Ast.Expr | undefined;
  if (!ps.isOp(':') && !ps.isOp(',') && !ps.isOp(']')) upper = test(ps);
  if (ps.acceptOp(':')) {
    if (!ps.isOp(',') && !ps.isOp(']')) step = test(ps);
  }
  return new Ast.Slice(t.line, t.col, lower, upper, step);
}
