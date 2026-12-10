/**
 * The statement half of `CodeGen`: the dispatch on the kind of statement and
 * the statements that bind and delete (CodeGen.java:483-709). The compound
 * statements are in `CodeGen-control.ts`. Free functions taking the
 * `CodeGen` (D1).
 *
 * @see sanskrit/CodeGen.java:483-709 at b066ee08c
 */
import * as Ast from './Ast.js';
import { CodeGen } from './CodeGen.js';
import { applyDecorators, classDef, loadDecorators, makeFunction, mangle } from './CodeGen-defs.js';
import {
  assertStatement,
  forStatement,
  ifStatement,
  raiseStatement,
  tryStatement,
  whileStatement,
} from './CodeGen-control.js';
import { expression } from './CodeGen-expressions.js';
import { Op } from './Op.js';
import { PyNone } from './PyNone.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Scope } from './Scope.js';

/** The `BINARY_OP` operator of each `Ast.Operator` (CodeGen.java:642-671). */
const BIN_OPS: ReadonlyMap<Ast.Operator, number> = new Map([
  [Ast.Operator.Add, Op.BIN_ADD],
  [Ast.Operator.Sub, Op.BIN_SUB],
  [Ast.Operator.Mult, Op.BIN_MUL],
  [Ast.Operator.Div, Op.BIN_DIV],
  [Ast.Operator.FloorDiv, Op.BIN_FLOORDIV],
  [Ast.Operator.Mod, Op.BIN_MOD],
  [Ast.Operator.Pow, Op.BIN_POW],
  [Ast.Operator.LShift, Op.BIN_LSHIFT],
  [Ast.Operator.RShift, Op.BIN_RSHIFT],
  [Ast.Operator.BitAnd, Op.BIN_AND],
  [Ast.Operator.BitOr, Op.BIN_OR],
  [Ast.Operator.BitXor, Op.BIN_XOR],
]);

/** @see sanskrit/CodeGen.java:485-488 at b066ee08c */
export function statements(g: CodeGen, body: Ast.Stmt[]): void {
  for (const s of body) statement(g, s);
}

/**
 * Compiles one statement; the dispatch of CodeGen.java:492-575 is split in
 * four at the `else if` boundaries (D4), in the order Java tests.
 *
 * @see sanskrit/CodeGen.java:490-576 at b066ee08c
 */
export function statement(g: CodeGen, n: Ast.Stmt): void {
  g.at(n);
  if (statement_simple(g, n) || statement_flow(g, n) || statement_defs(g, n) || statement_rest(g, n)) return;
  throw CodeGen.error(`unsupported statement ${n.type()}`, n);
}

/** ExprStmt through Pass (CodeGen.java:492-503); false when `n` is none of them. */
function statement_simple(g: CodeGen, n: Ast.Stmt): boolean {
  if (n instanceof Ast.ExprStmt) {
    const v = n.value;
    if (v instanceof Ast.Constant) return true; // docstrings and the like
    expression(g, v);
    g.emit(Op.POP);
  } else if (n instanceof Ast.Assign) {
    assign(g, n);
  } else if (n instanceof Ast.AugAssign) {
    augAssign(g, n);
  } else return n instanceof Ast.Pass; // nothing
  return true;
}

/** If through Return (CodeGen.java:504-530); false when `n` is none of them. */
function statement_flow(g: CodeGen, n: Ast.Stmt): boolean {
  if (n instanceof Ast.If) {
    ifStatement(g, n);
  } else if (n instanceof Ast.While) {
    whileStatement(g, n);
  } else if (n instanceof Ast.For) {
    forStatement(g, n);
  } else if (n instanceof Ast.Break) {
    statement_Break(g, n);
  } else if (n instanceof Ast.Continue) {
    statement_Continue(g, n);
  } else if (n instanceof Ast.Return) {
    statement_Return(g, n);
  } else return false;
  return true;
}

/** FunctionDef through NameDeclaration (CodeGen.java:531-547); false when `n` is none of them. */
function statement_defs(g: CodeGen, n: Ast.Stmt): boolean {
  if (n instanceof Ast.FunctionDef) {
    loadDecorators(g, n.decorators);
    // the resolver gave every def a scope (Resolver.java:70-71)
    makeFunction(g, n, n.scope!, n.name, n.args);
    applyDecorators(g, n, n.decorators);
    g.storeName(n.name);
  } else if (n instanceof Ast.ClassDef) {
    loadDecorators(g, n.decorators);
    classDef(g, n);
    applyDecorators(g, n, n.decorators);
    g.storeName(n.name);
  } else if (n instanceof Ast.Delete) {
    for (const t of n.targets) deleteTarget(g, t);
  } else return n instanceof Ast.NameDeclaration; // global and nonlocal: handled by the resolver
  return true;
}

/** Assert through ImportFrom (CodeGen.java:548-572); false when `n` is none of them. */
function statement_rest(g: CodeGen, n: Ast.Stmt): boolean {
  if (n instanceof Ast.Assert) {
    assertStatement(g, n);
  } else if (n instanceof Ast.Raise) {
    raiseStatement(g, n);
  } else if (n instanceof Ast.Try) {
    tryStatement(g, n);
  } else if (n instanceof Ast.Import) {
    statement_Import(g, n);
  } else if (n instanceof Ast.ImportFrom) {
    statement_ImportFrom(g, n);
  } else return false;
  return true;
}

/** The Break arm (CodeGen.java:510-516). */
function statement_Break(g: CodeGen, n: Ast.Break): void {
  const l = g.loops.at(-1);
  if (l === undefined) throw CodeGen.error("'break' outside loop", n);
  if (l.iterator) g.emit(Op.POP);
  g.emitJump(Op.JUMP, l.breakLabel);
}

/** The Continue arm (CodeGen.java:517-520). */
function statement_Continue(g: CodeGen, n: Ast.Continue): void {
  const l = g.loops.at(-1);
  if (l === undefined) throw CodeGen.error("'continue' not properly in loop", n);
  g.emitJump(Op.JUMP, l.continueLabel);
}

/** The Return arm (CodeGen.java:521-530). */
function statement_Return(g: CodeGen, r: Ast.Return): void {
  if (g.scope.kind === Scope.MODULE) throw CodeGen.error("'return' outside function", r);
  if (r.value === undefined) g.loadConst(PyNone.NONE);
  else expression(g, r.value);
  g.at(r);
  g.emit(Op.RETURN);
}

/** The Import arm: `import a.b` stores `a` (CodeGen.java:554-564). */
function statement_Import(g: CodeGen, n: Ast.Import): void {
  for (const a of n.names) {
    const full = a.name;
    g.emit(Op.IMPORT, g.name(full));
    if (a.asname !== undefined) {
      g.storeName(a.asname);
    } else {
      const dot = full.indexOf('.');
      g.storeName(dot >= 0 ? full.substring(0, dot) : full);
    }
  }
}

/** The ImportFrom arm (CodeGen.java:565-572). */
function statement_ImportFrom(g: CodeGen, i: Ast.ImportFrom): void {
  g.emit(Op.IMPORT, g.name(i.module));
  for (const a of i.names) {
    g.emit(Op.IMPORT_FROM, g.name(a.name));
    g.storeName(a.asname !== undefined ? a.asname : a.name);
  }
  g.emit(Op.POP);
}

/** @see sanskrit/CodeGen.java:578-586 at b066ee08c */
function assign(g: CodeGen, n: Ast.Assign): void {
  expression(g, n.value);
  const targets = n.targets;
  for (let i = 0; i < targets.length; i++) {
    if (i < targets.length - 1) g.emit(Op.DUP);
    store(g, targets[i]!);
  }
}

/**
 * Stores the value on top of the stack into a target.
 *
 * @see sanskrit/CodeGen.java:588-608 at b066ee08c
 */
export function store(g: CodeGen, t: Ast.Expr): void {
  if (t instanceof Ast.Name) {
    g.storeName(t.id);
  } else if (t instanceof Ast.Subscript) {
    expression(g, t.value);
    expression(g, t.slice);
    g.at(t);
    g.emit(Op.SETITEM);
  } else if (t instanceof Ast.TupleExpr) {
    storeSequence(g, t.elts);
  } else if (t instanceof Ast.ListExpr) {
    storeSequence(g, t.elts);
  } else if (t instanceof Ast.Attribute) {
    expression(g, t.value);
    g.at(t);
    g.emit(Op.STORE_ATTR, g.name(mangle(g, t.attr)));
  } else {
    throw CodeGen.error(`cannot assign to ${t.type()}`, t);
  }
}

/** @see sanskrit/CodeGen.java:610-617 at b066ee08c */
function storeSequence(g: CodeGen, elts: Ast.Expr[]): void {
  for (const e of elts) {
    if (e instanceof Ast.Starred) throw CodeGen.error('starred assignment targets are not supported', e);
  }
  g.emit(Op.UNPACK, elts.length);
  for (const e of elts) store(g, e);
}

/**
 * Java's `delete`, which the name `delete` of JS cannot spell as a function.
 *
 * @see sanskrit/CodeGen.java:619-640 at b066ee08c
 */
function deleteTarget(g: CodeGen, t: Ast.Expr): void {
  if (t instanceof Ast.Name) {
    g.deleteName(t.id);
  } else if (t instanceof Ast.Subscript) {
    expression(g, t.value);
    expression(g, t.slice);
    g.at(t);
    g.emit(Op.DELITEM);
  } else if (t instanceof Ast.TupleExpr) {
    for (const e of t.elts) deleteTarget(g, e);
  } else if (t instanceof Ast.ListExpr) {
    for (const e of t.elts) deleteTarget(g, e);
  } else if (t instanceof Ast.Attribute) {
    expression(g, t.value);
    g.at(t);
    g.emit(Op.DELETE_ATTR, g.name(mangle(g, t.attr)));
  } else {
    throw CodeGen.error(`cannot delete ${t.type()}`, t);
  }
}

/**
 * The `BINARY_OP` operator of an `Ast.Operator`; the `default` of Java's
 * switch is an operator the table does not hold.
 *
 * @see sanskrit/CodeGen.java:642-671 at b066ee08c
 */
export function binOp(op: Ast.Operator): number {
  const code = BIN_OPS.get(op);
  if (code === undefined) throw new PySyntaxError(`unsupported operator ${op.name()}`, 0, 0);
  return code;
}

/** @see sanskrit/CodeGen.java:673-709 at b066ee08c */
function augAssign(g: CodeGen, n: Ast.AugAssign): void {
  const t = n.target;
  const op = binOp(n.op) | Op.INPLACE;
  if (t instanceof Ast.Name) {
    g.loadName(t.id);
    expression(g, n.value);
    g.at(n);
    g.emit(Op.BINARY_OP, op);
    g.storeName(t.id);
  } else if (t instanceof Ast.Subscript) {
    augAssign_Subscript(g, n, t, op);
  } else if (t instanceof Ast.Attribute) {
    augAssign_Attribute(g, n, t, op);
  } else {
    throw CodeGen.error('illegal target for augmented assignment', t);
  }
}

/** The Subscript arm of `augAssign` (CodeGen.java:683-693). */
function augAssign_Subscript(g: CodeGen, n: Ast.AugAssign, t: Ast.Subscript, op: number): void {
  expression(g, t.value);
  expression(g, t.slice);
  g.emit(Op.DUP2);
  g.at(t);
  g.emit(Op.GETITEM);
  expression(g, n.value);
  g.at(n);
  g.emit(Op.BINARY_OP, op);
  g.emit(Op.ROT3);
  g.emit(Op.SETITEM);
}

/** The Attribute arm of `augAssign` (CodeGen.java:694-705). */
function augAssign_Attribute(g: CodeGen, n: Ast.AugAssign, attr: Ast.Attribute, op: number): void {
  expression(g, attr.value);
  g.emit(Op.DUP);
  g.at(attr);
  g.emit(Op.LOAD_ATTR, g.name(mangle(g, attr.attr)));
  expression(g, n.value);
  g.at(n);
  g.emit(Op.BINARY_OP, op);
  g.emit(Op.ROT2);
  g.at(attr);
  g.emit(Op.STORE_ATTR, g.name(mangle(g, attr.attr)));
}
