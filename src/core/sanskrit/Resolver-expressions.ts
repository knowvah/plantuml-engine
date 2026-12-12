/**
 * The expression half of `Resolver`: `expression` (split by kind of node, D4)
 * and `comprehension`. Free functions taking the resolver, as D1 describes for
 * a part file; the state they touch (`nesting`, `all`) is the resolver's.
 *
 * @see sanskrit/Resolver.java:305-410 at b066ee08c
 */
import * as Ast from './Ast.js';
import { PySyntaxError } from './PySyntaxError.js';
import type { Resolver } from './Resolver.js';
import { COMPREHENSION_PARAM, LAMBDA_SCOPE_NAME, Scope } from './Scope.js';

const SUPER_MESSAGE = 'super() is not supported: call the base class explicitly, e.g. Base.__init__(self)';

function error(message: string, at: Ast.Expr): PySyntaxError {
  return new PySyntaxError(message, at.line, at.col);
}

/**
 * Resolves one expression; the dispatch of Resolver.java:315-381 is split in
 * three at the `else if` boundaries.
 *
 * @see sanskrit/Resolver.java:315-383 at b066ee08c
 */
export function resolveExpression(r: Resolver, s: Scope, e: Ast.Expr): void {
  r.enter(e, 1);
  if (!expression_operators(r, s, e) && !expression_displays(r, s, e) && !expression_other(r, s, e)) {
    throw error(`unsupported expression ${e.type()}`, e);
  }
  r.nesting--;
}

/** Name through IfExp (Resolver.java:317-332); false when `e` is none of them. */
function expression_operators(r: Resolver, s: Scope, e: Ast.Expr): boolean {
  if (e instanceof Ast.Name) {
    s.addFlags(e.id, Scope.USED);
  } else if (e instanceof Ast.Constant) {
    // nothing to resolve
  } else if (e instanceof Ast.BoolOp) {
    r.expressions(s, e.values);
  } else if (e instanceof Ast.BinOp) {
    r.expression(s, e.left);
    r.expression(s, e.right);
  } else if (e instanceof Ast.UnaryOp) {
    r.expression(s, e.operand);
  } else if (e instanceof Ast.IfExp) {
    r.expression(s, e.test);
    r.expression(s, e.body);
    r.expression(s, e.orelse);
  } else return false;
  return true;
}

/** DictExpr through Compare (Resolver.java:333-344); false when `e` is none of them. */
function expression_displays(r: Resolver, s: Scope, e: Ast.Expr): boolean {
  if (e instanceof Ast.DictExpr) {
    r.expressions(s, e.keys);
    r.expressions(s, e.values);
  } else if (e instanceof Ast.ListExpr) {
    r.expressions(s, e.elts);
  } else if (e instanceof Ast.SetExpr) {
    r.expressions(s, e.elts);
  } else if (e instanceof Ast.TupleExpr) {
    r.expressions(s, e.elts);
  } else if (e instanceof Ast.Compare) {
    r.expression(s, e.left);
    r.expressions(s, e.comparators);
  } else return false;
  return true;
}

/** Call through CompExpr (Resolver.java:345-379); false when `e` is none of them. */
function expression_other(r: Resolver, s: Scope, e: Ast.Expr): boolean {
  if (e instanceof Ast.Call) {
    expression_call(r, s, e);
  } else if (e instanceof Ast.Starred) {
    r.expression(s, e.value);
  } else if (e instanceof Ast.Attribute) {
    r.expression(s, e.value);
  } else if (e instanceof Ast.Subscript) {
    r.expression(s, e.value);
    r.expression(s, e.slice);
  } else if (e instanceof Ast.Slice) {
    r.expressionOrNull(s, e.lower);
    r.expressionOrNull(s, e.upper);
    r.expressionOrNull(s, e.step);
  } else return expression_nested(r, s, e);
  return true;
}

/** JoinedStr through CompExpr (Resolver.java:366-379); false when `e` is none of them. */
function expression_nested(r: Resolver, s: Scope, e: Ast.Expr): boolean {
  if (e instanceof Ast.JoinedStr) {
    r.expressions(s, e.values);
  } else if (e instanceof Ast.FormattedValue) {
    r.expression(s, e.value);
    r.expressionOrNull(s, e.formatSpec);
  } else if (e instanceof Ast.Lambda) {
    r.defaults(s, e.args);
    const child = r.function(s, LAMBDA_SCOPE_NAME, e, e.args);
    e.scope = child;
    r.expression(child, e.body);
  } else if (e instanceof Ast.CompExpr) {
    comprehension(r, s, e);
  } else return false;
  return true;
}

/** The Call arm (Resolver.java:345-353). */
function expression_call(r: Resolver, s: Scope, c: Ast.Call): void {
  if (c.func instanceof Ast.Name && c.func.id === 'super') throw error(SUPER_MESSAGE, c);
  r.expression(s, c.func);
  r.expressions(s, c.args);
  for (const k of c.keywords) r.expression(s, k.value);
}

/**
 * A comprehension is a function of its own; the first iterable is evaluated in
 * the enclosing scope.
 *
 * @see sanskrit/Resolver.java:385-410 at b066ee08c
 */
export function comprehension(r: Resolver, s: Scope, e: Ast.CompExpr): void {
  const child = new Scope(Scope.COMPREHENSION, e.scopeName(), s, e);
  e.scope = child;
  r.all.push(child);
  child.addFlags(COMPREHENSION_PARAM, Scope.PARAM | Scope.BOUND);
  child.params.push(COMPREHENSION_PARAM);
  child.argcount = 1;
  r.enter(e, e.generators.length); // CodeGen nests one loop per generator
  let first = true;
  for (const g of e.generators) {
    if (first)
      r.expression(s, g.iter); // evaluated in the enclosing scope
    else r.expression(child, g.iter);
    first = false;
    r.target(child, g.target);
    r.expressions(child, g.ifs);
  }
  comprehension_element(r, child, e);
  r.nesting -= e.generators.length;
}

/** The element (or key and value) of a comprehension (Resolver.java:403-408). */
function comprehension_element(r: Resolver, child: Scope, e: Ast.CompExpr): void {
  const elt = e.getElt();
  if (elt !== undefined) {
    r.expression(child, elt);
  } else {
    // Java casts to DictComp here: a ClassCastException for any other kind, which no CompExpr has
    const d = e as Ast.DictComp;
    r.expression(child, d.key);
    r.expression(child, d.value);
  }
}
