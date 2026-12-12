/**
 * The atoms of the parser: names, numbers, strings, keywords-as-values, and
 * the parenthesized, list, dict, set and comprehension forms. Functions of
 * `PyParser`'s grammar that take the parser (D1); a helper `<name>_<part>` is
 * a piece of `<name>` cut at a statement boundary (D4).
 *
 * @see sanskrit/PyParser.java:1012-1191 at b066ee08c
 */
import * as Ast from './Ast.js';
import { orTest, targetList, test } from './PyParser-expressions.js';
import { MSG_ASYNC, MSG_DICT_UNPACKING, MSG_STARRED, MSG_WALRUS, notSupported } from './PyParser-messages.js';
import { setContext } from './PyParser-simple.js';
import { strings } from './PyParser-strings.js';
import type { PyParser } from './PyParser.js';
import type { PyFloat } from './PyFloat.js';
import type { PySyntaxError } from './PySyntaxError.js';
import { Token } from './Token.js';

/**
 * The value of a NUMBER token: `PyLexer.number` gives every NUMBER token a
 * `bigint` (Java `Long`) or a `PyFloat` (Java `Double`), the two kinds of
 * `Ast.ConstantValue` a number can be.
 *
 * @see sanskrit/PyParser.java:1012-1050 at b066ee08c
 */
function numberValue(t: Token): bigint | PyFloat {
  return t.value as bigint | PyFloat;
}

/**
 * @see sanskrit/PyParser.java:1012-1050 at b066ee08c
 */
export function atom(ps: PyParser): Ast.Expr {
  const t = ps.peek();
  switch (t.kind) {
    case Token.NAME:
      ps.next();
      return new Ast.Name(t.line, t.col, t.text);
    case Token.NUMBER:
      ps.next();
      return new Ast.Constant(t.line, t.col, numberValue(t));
    case Token.STRING:
      return strings(ps);
    case Token.KEYWORD:
      return atom_keyword(ps, t);
    case Token.OP:
      return atom_op(ps, t);
    default:
      throw ps.invalid();
  }
}

/**
 * The nested `switch (t.text)` of the KEYWORD arm of `atom`.
 *
 * @see sanskrit/PyParser.java:1012-1050 at b066ee08c
 */
function atom_keyword(ps: PyParser, t: Token): Ast.Expr {
  switch (t.text) {
    case 'None':
      ps.next();
      return new Ast.Constant(t.line, t.col, undefined);
    case 'True':
      ps.next();
      return new Ast.Constant(t.line, t.col, true);
    case 'False':
      ps.next();
      return new Ast.Constant(t.line, t.col, false);
    default:
      throw invalidOrUnsupported(ps, t);
  }
}

/**
 * The OP arm of `atom`.
 *
 * @see sanskrit/PyParser.java:1012-1050 at b066ee08c
 */
function atom_op(ps: PyParser, t: Token): Ast.Expr {
  if (t.text === '(') return parenthesized(ps);
  if (t.text === '[') return listDisplay(ps);
  if (t.text === '{') return dictDisplay(ps);
  if (t.text === '...') throw ps.error(notSupported('...'));
  throw ps.invalid();
}

/**
 * @see sanskrit/PyParser.java:1052-1062 at b066ee08c
 */
function invalidOrUnsupported(ps: PyParser, t: Token): PySyntaxError {
  switch (t.text) {
    case 'yield':
    case 'await':
    case 'with':
    case 'async':
      return ps.error(notSupported(t.text));
    default:
      return ps.invalid();
  }
}

/**
 * @see sanskrit/PyParser.java:1064-1091 at b066ee08c
 */
function parenthesized(ps: PyParser): Ast.Expr {
  const t = ps.next();
  if (ps.acceptOp(')')) return new Ast.TupleExpr(t.line, t.col, []);
  if (ps.isOp('*')) throw ps.error(MSG_STARRED);
  const first = test(ps);
  if (ps.isKw('for')) {
    const generators = comprehensions(ps);
    ps.expectOp(')');
    return new Ast.GeneratorExp(t.line, t.col, first, generators);
  }
  if (ps.isOp(',')) {
    const elts: Ast.Expr[] = [first];
    while (ps.acceptOp(',')) {
      if (ps.isOp(')')) break;
      elts.push(test(ps));
    }
    ps.expectOp(')');
    return new Ast.TupleExpr(t.line, t.col, elts);
  }
  if (ps.isOp(':=')) throw ps.error(MSG_WALRUS);
  ps.expectOp(')');
  return first;
}

/**
 * @see sanskrit/PyParser.java:1093-1116 at b066ee08c
 */
function listDisplay(ps: PyParser): Ast.Expr {
  const t = ps.next();
  const elts: Ast.Expr[] = [];
  if (ps.acceptOp(']')) return new Ast.ListExpr(t.line, t.col, elts);
  if (ps.isOp('*')) throw ps.error(MSG_STARRED);
  const first = test(ps);
  if (ps.isKw('for')) {
    const generators = comprehensions(ps);
    ps.expectOp(']');
    return new Ast.ListComp(t.line, t.col, first, generators);
  }
  elts.push(first);
  while (ps.acceptOp(',')) {
    if (ps.isOp(']')) break;
    if (ps.isOp('*')) throw ps.error(MSG_STARRED);
    elts.push(test(ps));
  }
  ps.expectOp(']');
  return new Ast.ListExpr(t.line, t.col, elts);
}

/**
 * @see sanskrit/PyParser.java:1118-1151 at b066ee08c
 */
function dictDisplay(ps: PyParser): Ast.Expr {
  const t = ps.next();
  const keys: Ast.Expr[] = [];
  const values: Ast.Expr[] = [];
  if (ps.acceptOp('}')) return new Ast.DictExpr(t.line, t.col, keys, values);
  if (ps.isOp('**')) throw ps.error(MSG_DICT_UNPACKING);
  if (ps.isOp('*')) throw ps.error(MSG_STARRED);
  const key = test(ps);
  if (!ps.isOp(':')) return setDisplay(ps, t, key);
  ps.next();
  const value = test(ps);
  if (ps.isKw('for')) {
    const generators = comprehensions(ps);
    ps.expectOp('}');
    return new Ast.DictComp(t.line, t.col, key, value, generators);
  }
  keys.push(key);
  values.push(value);
  while (ps.acceptOp(',')) {
    if (ps.isOp('}')) break;
    if (ps.isOp('**')) throw ps.error(MSG_DICT_UNPACKING);
    keys.push(test(ps));
    ps.expectOp(':');
    values.push(test(ps));
  }
  ps.expectOp('}');
  return new Ast.DictExpr(t.line, t.col, keys, values);
}

/**
 * The rest of `{first, ...}` or `{first for ...}`.
 *
 * @see sanskrit/PyParser.java:1153-1171 at b066ee08c
 */
function setDisplay(ps: PyParser, t: Token, first: Ast.Expr): Ast.Expr {
  if (ps.isKw('for')) {
    const generators = comprehensions(ps);
    ps.expectOp('}');
    return new Ast.SetComp(t.line, t.col, first, generators);
  }
  const elts: Ast.Expr[] = [first];
  while (ps.acceptOp(',')) {
    if (ps.isOp('}')) break;
    if (ps.isOp('*')) throw ps.error(MSG_STARRED);
    elts.push(test(ps));
  }
  ps.expectOp('}');
  return new Ast.SetExpr(t.line, t.col, elts);
}

/**
 * @see sanskrit/PyParser.java:1173-1191 at b066ee08c
 */
export function comprehensions(ps: PyParser): Ast.Comprehension[] {
  const generators: Ast.Comprehension[] = [];
  while (ps.isKw('for')) {
    const t = ps.next();
    const target = targetList(ps);
    setContext(target, Ast.Ctx.Store);
    ps.expectKw('in');
    const iter = orTest(ps);
    const ifs: Ast.Expr[] = [];
    while (ps.isKw('if')) {
      ps.next();
      ifs.push(orTest(ps));
    }
    generators.push(new Ast.Comprehension(t.line, t.col, target, iter, ifs));
  }
  if (ps.isKw('async')) throw ps.error(MSG_ASYNC);
  return generators;
}
