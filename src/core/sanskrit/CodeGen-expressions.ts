/**
 * The expression half of `CodeGen`: the dispatch on the kind of expression,
 * displays, unary and comparison operators, and calls (CodeGen.java:856-1176).
 * Free functions taking the `CodeGen` (D1).
 *
 * @see sanskrit/CodeGen.java:856-1176 at b066ee08c
 */
import * as Ast from './Ast.js';
import { CodeGen } from './CodeGen.js';
import { makeFunction, mangle } from './CodeGen-defs.js';
import { Label } from './CodeGen-labels.js';
import { binOp } from './CodeGen-statements.js';
import { CALL_EX_KWARGS, FORMAT_ASCII, FORMAT_REPR, FORMAT_SPEC, FORMAT_STR, IS_NOT, NOT_IN, Op } from './Op.js';
import { LAMBDA_SCOPE_NAME } from './Scope.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyNone } from './PyNone.js';
import { PySyntaxError } from './PySyntaxError.js';
import { PyTuple } from './PyTuple.js';

/** `COMPARE_OP`, `IS_OP` or `CONTAINS_OP` and its argument, for each `Ast.CmpOperator` (CodeGen.java:1051-1084). */
const COMPARE_OPS: ReadonlyMap<Ast.CmpOperator, readonly [number, number]> = new Map([
  [Ast.CmpOperator.Eq, [Op.COMPARE_OP, Op.CMP_EQ]],
  [Ast.CmpOperator.NotEq, [Op.COMPARE_OP, Op.CMP_NE]],
  [Ast.CmpOperator.Lt, [Op.COMPARE_OP, Op.CMP_LT]],
  [Ast.CmpOperator.LtE, [Op.COMPARE_OP, Op.CMP_LE]],
  [Ast.CmpOperator.Gt, [Op.COMPARE_OP, Op.CMP_GT]],
  [Ast.CmpOperator.GtE, [Op.COMPARE_OP, Op.CMP_GE]],
  [Ast.CmpOperator.Is, [Op.IS_OP, 0]],
  [Ast.CmpOperator.IsNot, [Op.IS_OP, IS_NOT]],
  [Ast.CmpOperator.In, [Op.CONTAINS_OP, 0]],
]);

/** The `default` of `compareOp`: `not in` (CodeGen.java:1080-1082). */
const NOT_IN_OP: readonly [number, number] = [Op.CONTAINS_OP, NOT_IN];

/** The `FORMAT_VALUE` conversion flag of `!s`, `!r` and `!a` (Op.java:84; CodeGen.java:973-978). */
const CONVERSIONS: ReadonlyMap<number, number> = new Map([
  ['s'.charCodeAt(0), FORMAT_STR],
  ['r'.charCodeAt(0), FORMAT_REPR],
  ['a'.charCodeAt(0), FORMAT_ASCII],
]);

/** @see sanskrit/CodeGen.java:858-863 at b066ee08c */
function expressionOrNone(g: CodeGen, e: Ast.Expr | undefined): void {
  if (e === undefined) g.loadConst(PyNone.NONE);
  else expression(g, e);
}

/**
 * The value of a literal as the interpreter holds it. A Java `Long` is a
 * `bigint` (D5); one that does not fit an int is a syntax error.
 *
 * @see sanskrit/CodeGen.java:865-875 at b066ee08c
 */
function constantValue(g: CodeGen, v: Ast.ConstantValue): unknown {
  if (v === undefined) return PyNone.NONE;
  if (typeof v === 'bigint') {
    // a `long` above 2^53 loses precision in `Number`, but is far outside an int either way (D5)
    const l = Number(v);
    if (!PyInt.fits(l)) throw new PySyntaxError('integer literal does not fit in 32 bits', g.line, 0);
    return l;
  }
  return v;
}

/**
 * Compiles one expression; the dispatch of CodeGen.java:879-1004 is split in
 * four at the `else if` boundaries (D4), in the order Java tests.
 *
 * @see sanskrit/CodeGen.java:877-1005 at b066ee08c
 */
export function expression(g: CodeGen, e: Ast.Expr): void {
  g.at(e);
  if (expression_operators(g, e) || expression_access(g, e) || expression_displays(g, e) || expression_other(g, e)) {
    return;
  }
  throw CodeGen.error(`unsupported expression ${e.type()}`, e);
}

/** Constant through Call (CodeGen.java:879-916); false when `e` is none of them. */
function expression_operators(g: CodeGen, e: Ast.Expr): boolean {
  if (e instanceof Ast.Constant) {
    g.loadConst(constantValue(g, e.value));
  } else if (e instanceof Ast.Name) {
    g.loadName(e.id);
  } else if (e instanceof Ast.BoolOp) {
    expression_BoolOp(g, e);
  } else if (e instanceof Ast.BinOp) {
    expression(g, e.left);
    expression(g, e.right);
    g.at(e);
    g.emit(Op.BINARY_OP, binOp(e.op));
  } else if (e instanceof Ast.UnaryOp) {
    unary(g, e);
  } else if (e instanceof Ast.IfExp) {
    expression_IfExp(g, e);
  } else if (e instanceof Ast.Compare) {
    compare(g, e);
  } else if (e instanceof Ast.Call) {
    call(g, e);
  } else return false;
  return true;
}

/** Attribute through Slice (CodeGen.java:917-934); false when `e` is none of them. */
function expression_access(g: CodeGen, e: Ast.Expr): boolean {
  if (e instanceof Ast.Attribute) {
    expression(g, e.value);
    g.at(e);
    g.emit(Op.LOAD_ATTR, g.name(mangle(g, e.attr)));
  } else if (e instanceof Ast.Subscript) {
    expression(g, e.value);
    expression(g, e.slice);
    g.at(e);
    g.emit(Op.GETITEM);
  } else if (e instanceof Ast.Slice) {
    expressionOrNone(g, e.lower);
    expressionOrNone(g, e.upper);
    expressionOrNone(g, e.step);
    g.at(e);
    g.emit(Op.BUILD_SLICE);
  } else return false;
  return true;
}

/** ListExpr through FormattedValue (CodeGen.java:935-984); false when `e` is none of them. */
function expression_displays(g: CodeGen, e: Ast.Expr): boolean {
  if (e instanceof Ast.ListExpr) {
    display(g, e, e.elts, Op.BUILD_LIST);
  } else if (e instanceof Ast.TupleExpr) {
    display(g, e, e.elts, Op.BUILD_TUPLE);
  } else if (e instanceof Ast.SetExpr) {
    display(g, e, e.elts, Op.BUILD_SET);
  } else if (e instanceof Ast.DictExpr) {
    expression_DictExpr(g, e);
  } else if (e instanceof Ast.JoinedStr) {
    expression_JoinedStr(g, e);
  } else if (e instanceof Ast.FormattedValue) {
    expression_FormattedValue(g, e);
  } else return false;
  return true;
}

/** Lambda through Starred (CodeGen.java:985-1001); false when `e` is none of them. */
function expression_other(g: CodeGen, e: Ast.Expr): boolean {
  if (e instanceof Ast.Lambda) {
    // the resolver gave every lambda a scope (Resolver.java:374-375)
    makeFunction(g, e, e.scope!, LAMBDA_SCOPE_NAME, e.args);
  } else if (e instanceof Ast.CompExpr) {
    expression_CompExpr(g, e);
  } else if (e instanceof Ast.Starred) {
    throw CodeGen.error("can't use starred expression here", e);
  } else return false;
  return true;
}

/** The BoolOp arm (CodeGen.java:883-893). */
function expression_BoolOp(g: CodeGen, b: Ast.BoolOp): void {
  const end = new Label();
  const op = b.op === Ast.BoolOperator.And ? Op.JUMP_IF_FALSE_KEEP : Op.JUMP_IF_TRUE_KEEP;
  const values = b.values;
  for (let i = 0; i < values.length; i++) {
    expression(g, values[i]!);
    if (i < values.length - 1) g.emitJump(op, end);
  }
  g.bind(end);
}

/** The IfExp arm (CodeGen.java:902-912). */
function expression_IfExp(g: CodeGen, i: Ast.IfExp): void {
  const orelse = new Label();
  const end = new Label();
  expression(g, i.test);
  g.emitJump(Op.JUMP_IF_FALSE, orelse);
  expression(g, i.body);
  g.emitJump(Op.JUMP, end);
  g.bind(orelse);
  expression(g, i.orelse);
  g.bind(end);
}

/** The List, Tuple and Set arms: the elements, then the builder (CodeGen.java:935-949). */
function display(g: CodeGen, e: Ast.Expr, elts: Ast.Expr[], build: number): void {
  displayElements(g, elts);
  g.at(e);
  g.emit(build, elts.length);
}

/** The DictExpr arm (CodeGen.java:950-957). */
function expression_DictExpr(g: CodeGen, d: Ast.DictExpr): void {
  for (let i = 0; i < d.keys.length; i++) {
    expression(g, d.keys[i]!);
    expression(g, d.values[i]!);
  }
  g.at(d);
  g.emit(Op.BUILD_DICT, d.keys.length);
}

/** The JoinedStr arm (CodeGen.java:958-967). */
function expression_JoinedStr(g: CodeGen, e: Ast.JoinedStr): void {
  const values = e.values;
  if (values.length === 0) {
    g.loadConst('');
    return;
  }
  for (const v of values) expression(g, v);
  g.at(e);
  g.emit(Op.BUILD_STRING, values.length);
}

/** The FormattedValue arm (CodeGen.java:968-984). */
function expression_FormattedValue(g: CodeGen, f: Ast.FormattedValue): void {
  expression(g, f.value);
  let flags = CONVERSIONS.get(f.conversion) ?? 0;
  if (f.formatSpec !== undefined) {
    expression(g, f.formatSpec);
    flags |= FORMAT_SPEC;
  }
  g.at(f);
  g.emit(Op.FORMAT_VALUE, flags);
}

/** The CompExpr arm (CodeGen.java:988-999). */
function expression_CompExpr(g: CodeGen, c: Ast.CompExpr): void {
  // the resolver gave every comprehension a scope (Resolver.java:387)
  makeFunction(g, c, c.scope!, c.scopeName(), undefined);
  expression(g, c.generators[0]!.iter);
  g.at(c);
  g.emit(Op.GET_ITER);
  g.emit(Op.CALL, 1);
  if (c instanceof Ast.GeneratorExp) {
    // not lazy: the elements are all computed now; the value is an iterator over them
    g.at(c);
    g.emit(Op.GET_ITER);
  }
}

/**
 * The elements of a list or tuple display.
 *
 * @see sanskrit/CodeGen.java:1007-1014 at b066ee08c
 */
function displayElements(g: CodeGen, elts: Ast.Expr[]): void {
  for (const x of elts) {
    if (x instanceof Ast.Starred) throw CodeGen.error('starred expressions in displays are not supported', x);
    expression(g, x);
  }
}

/**
 * A unary operator; a minus before a number literal is folded into the
 * literal.
 *
 * @see sanskrit/CodeGen.java:1016-1049 at b066ee08c
 */
function unary(g: CodeGen, e: Ast.UnaryOp): void {
  const operand = e.operand;
  if (e.op === Ast.UnaryOperator.USub && operand instanceof Ast.Constant && unary_fold(g, operand)) return;
  expression(g, operand);
  g.at(e);
  switch (e.op) {
    case Ast.UnaryOperator.USub:
      g.emit(Op.UNARY_NEG);
      break;
    case Ast.UnaryOperator.UAdd:
      g.emit(Op.UNARY_POS);
      break;
    case Ast.UnaryOperator.Invert:
      g.emit(Op.UNARY_INVERT);
      break;
    default:
      g.emit(Op.UNARY_NOT);
      break;
  }
}

/** The folding of `-literal` (CodeGen.java:1019-1032); false when the literal is neither an int nor a float. */
function unary_fold(g: CodeGen, operand: Ast.Constant): boolean {
  const v = operand.value;
  if (typeof v === 'bigint') {
    // `-(long)`: the literal is below 2^63, so its negation cannot wrap; far from 2^53 is not an int (D5)
    const l = -Number(v);
    if (!PyInt.fits(l)) throw new PySyntaxError('integer literal does not fit in 32 bits', g.line, 0);
    // `-0` is Java's int 0
    g.loadConst(l + 0);
    return true;
  }
  if (v instanceof PyFloat) {
    g.loadConst(new PyFloat(-v.v));
    return true;
  }
  return false;
}

/** @see sanskrit/CodeGen.java:1051-1084 at b066ee08c */
function compareOp(g: CodeGen, op: Ast.CmpOperator): void {
  const [code, arg] = COMPARE_OPS.get(op) ?? NOT_IN_OP;
  g.emit(code, arg);
}

/**
 * A comparison; a chain `a < b < c` evaluates each operand once and stops at
 * the first false comparison.
 *
 * @see sanskrit/CodeGen.java:1086-1115 at b066ee08c
 */
function compare(g: CodeGen, e: Ast.Compare): void {
  const ops = e.ops;
  const comps = e.comparators;
  expression(g, e.left);
  if (ops.length === 1) {
    expression(g, comps[0]!);
    g.at(e);
    compareOp(g, ops[0]!);
    return;
  }
  compare_chain(g, e);
}

/** The chain of two or more comparisons (CodeGen.java:1096-1114). */
function compare_chain(g: CodeGen, e: Ast.Compare): void {
  const ops = e.ops;
  const comps = e.comparators;
  const cleanup = new Label();
  const end = new Label();
  for (let i = 0; i < ops.length; i++) {
    expression(g, comps[i]!);
    g.at(e);
    if (i < ops.length - 1) {
      g.emit(Op.DUP);
      g.emit(Op.ROT3);
      compareOp(g, ops[i]!);
      g.emitJump(Op.JUMP_IF_FALSE_KEEP, cleanup);
    } else {
      compareOp(g, ops[i]!);
    }
  }
  g.emitJump(Op.JUMP, end);
  g.bind(cleanup);
  g.emit(Op.ROT2);
  g.emit(Op.POP);
  g.bind(end);
}

/**
 * A call: `CALL` for positional arguments, `CALL_KW` with a tuple of the
 * keyword names, `CALL_EX` when there is a `*args` or `**kwargs`.
 *
 * @see sanskrit/CodeGen.java:1117-1175 at b066ee08c
 */
function call(g: CodeGen, e: Ast.Call): void {
  const args = e.args;
  const kws = e.keywords;
  let ex = false;
  for (const a of args) if (a instanceof Ast.Starred) ex = true;
  for (const k of kws) if (k.arg === undefined) ex = true;
  expression(g, e.func);
  if (!ex) {
    for (const a of args) expression(g, a);
    if (kws.length === 0) {
      g.at(e);
      g.emit(Op.CALL, args.length);
      return;
    }
    call_keywords(g, e, args.length, kws);
    return;
  }
  call_ex(g, e, args, kws);
}

/** The keyword arguments of a call without `*` or `**` (CodeGen.java:1136-1147). */
function call_keywords(g: CodeGen, e: Ast.Call, nargs: number, kws: Ast.Keyword[]): void {
  const names: string[] = [];
  for (let i = 0; i < kws.length; i++) {
    const k = kws[i]!;
    // `ex` is false: every keyword has a name (CodeGen.java:1124-1126)
    const arg = k.arg!;
    const repeated = names.find((n) => n === arg);
    if (repeated !== undefined) throw CodeGen.error(`keyword argument repeated: ${repeated}`, k);
    names.push(arg);
    expression(g, k.value);
  }
  g.loadConst(new PyTuple(names));
  g.at(e);
  g.emit(Op.CALL_KW, nargs + kws.length);
}

/** A call with `*args` or `**kwargs` (CodeGen.java:1149-1174). */
function call_ex(g: CodeGen, e: Ast.Call, args: Ast.Expr[], kws: Ast.Keyword[]): void {
  g.emit(Op.BUILD_LIST, 0);
  for (const a of args) {
    if (a instanceof Ast.Starred) {
      expression(g, a.value);
      g.emit(Op.LIST_EXTEND, 1);
    } else {
      expression(g, a);
      g.emit(Op.LIST_APPEND, 1);
    }
  }
  const dict = kws.length > 0;
  if (dict) {
    g.emit(Op.BUILD_DICT, 0);
    for (const k of kws) {
      if (k.arg === undefined) {
        expression(g, k.value);
        g.emit(Op.DICT_MERGE_KW, 1);
      } else {
        g.loadConst(k.arg);
        expression(g, k.value);
        g.emit(Op.DICT_ADD_KW, 1);
      }
    }
  }
  g.at(e);
  g.emit(Op.CALL_EX, dict ? CALL_EX_KWARGS : 0);
}
