/**
 * The compound statements of `CodeGen`: `if`, `while`, `for`, `assert`,
 * `raise` and `try` (CodeGen.java:711-854). Free functions taking the
 * `CodeGen` (D1).
 *
 * @see sanskrit/CodeGen.java:711-854 at b066ee08c
 */
import type * as Ast from './Ast.js';
import { CodeGen } from './CodeGen.js';
import { expression } from './CodeGen-expressions.js';
import { Entry, Label, Loop } from './CodeGen-labels.js';
import { statements, store } from './CodeGen-statements.js';
import { Op } from './Op.js';
import { ASSERTION_ERROR_NAME } from './Types.js';

/** @see sanskrit/CodeGen.java:711-725 at b066ee08c */
export function ifStatement(g: CodeGen, n: Ast.If): void {
  const orelse = new Label();
  const end = new Label();
  expression(g, n.test);
  g.emitJump(Op.JUMP_IF_FALSE, orelse);
  statements(g, n.body);
  if (n.orelse.length > 0) {
    g.emitJump(Op.JUMP, end);
    g.bind(orelse);
    statements(g, n.orelse);
    g.bind(end);
  } else {
    g.bind(orelse);
  }
}

/** @see sanskrit/CodeGen.java:727-741 at b066ee08c */
export function whileStatement(g: CodeGen, n: Ast.While): void {
  const top = new Label();
  const orelse = new Label();
  const brk = new Label();
  g.bind(top);
  expression(g, n.test);
  g.emitJump(Op.JUMP_IF_FALSE, orelse);
  g.loops.push(new Loop(top, brk, false));
  statements(g, n.body);
  g.loops.pop();
  g.emitJump(Op.JUMP, top);
  g.bind(orelse);
  statements(g, n.orelse);
  g.bind(brk);
}

/** @see sanskrit/CodeGen.java:743-760 at b066ee08c */
export function forStatement(g: CodeGen, n: Ast.For): void {
  const top = new Label();
  const orelse = new Label();
  const brk = new Label();
  expression(g, n.iter);
  g.at(n);
  g.emit(Op.GET_ITER);
  g.bind(top);
  g.emitJump(Op.FOR_ITER, orelse);
  store(g, n.target);
  g.loops.push(new Loop(top, brk, true));
  statements(g, n.body);
  g.loops.pop();
  g.emitJump(Op.JUMP, top);
  g.bind(orelse);
  statements(g, n.orelse);
  g.bind(brk);
}

/** @see sanskrit/CodeGen.java:762-776 at b066ee08c */
export function assertStatement(g: CodeGen, n: Ast.Assert): void {
  const ok = new Label();
  expression(g, n.test);
  g.emitJump(Op.JUMP_IF_TRUE, ok);
  g.at(n);
  g.emit(Op.LOAD_GLOBAL, g.name(ASSERTION_ERROR_NAME));
  if (n.msg !== undefined) {
    expression(g, n.msg);
    g.emit(Op.CALL, 1);
  } else {
    g.emit(Op.CALL, 0);
  }
  g.emit(Op.RAISE, 1);
  g.bind(ok);
}

/** @see sanskrit/CodeGen.java:778-793 at b066ee08c */
export function raiseStatement(g: CodeGen, n: Ast.Raise): void {
  if (n.cause !== undefined) throw CodeGen.error("'raise ... from ...' is not supported", n);
  if (n.exc === undefined) {
    const temp = g.handlerTemps.at(-1);
    if (temp === undefined) {
      g.emit(Op.RAISE, 0);
    } else {
      g.emit(Op.LOAD_FAST, temp);
      g.emit(Op.RERAISE);
    }
    return;
  }
  expression(g, n.exc);
  g.at(n);
  g.emit(Op.RAISE, 1);
}

/**
 * The body of a try statement is protected by one exception-table entry whose
 * handler stores the exception in a temporary and tries each `except` clause
 * in turn; a body that emits nothing needs no handler.
 *
 * @see sanskrit/CodeGen.java:795-854 at b066ee08c
 */
export function tryStatement(g: CodeGen, n: Ast.Try): void {
  const tmp = g.newTemp();
  const depth0 = g.depth;
  const handler = new Label();
  const end = new Label();
  const start = g.size;
  statements(g, n.body);
  const stop = g.size;
  if (stop === start) {
    statements(g, n.orelse);
    return;
  }
  const e = new Entry();
  e.start = start;
  e.end = stop;
  e.depth = depth0;
  e.handler = handler;
  g.entries.push(e);
  statements(g, n.orelse);
  g.emitJump(Op.JUMP, end);
  tryStatement_handlers(g, n, { tmp, handler, end, depth0 });
}

/** What the handler half of `tryStatement` needs from the half before it. */
interface TryFrame {
  /** The temporary slot holding the exception. */
  readonly tmp: number;
  readonly handler: Label;
  readonly end: Label;
  /** The stack depth before the body. */
  readonly depth0: number;
}

/** The handler of a try statement: store the exception, then each `except` clause (CodeGen.java:816-853). */
function tryStatement_handlers(g: CodeGen, n: Ast.Try, f: TryFrame): void {
  f.handler.depth = f.depth0 + 1;
  g.bind(f.handler);
  if (g.depth > g.maxDepth) g.maxDepth = g.depth;
  g.at(n);
  g.emit(Op.STORE_FAST, f.tmp);
  for (const h of n.handlers) tryStatement_handler(g, h, f.tmp, f.end);
  if (g.reachable) {
    g.emit(Op.LOAD_FAST, f.tmp);
    g.emit(Op.RERAISE);
  }
  g.bind(f.end);
}

/** One `except` clause of `tryStatement` (CodeGen.java:822-848). */
function tryStatement_handler(g: CodeGen, h: Ast.ExceptHandler, tmp: number, end: Label): void {
  g.at(h);
  const next = new Label();
  if (h.exceptionType !== undefined) {
    g.emit(Op.LOAD_FAST, tmp);
    expression(g, h.exceptionType);
    g.at(h);
    g.emit(Op.EXC_MATCH);
    g.emitJump(Op.JUMP_IF_FALSE, next);
  }
  if (h.name !== undefined) {
    g.emit(Op.LOAD_FAST, tmp);
    g.storeName(h.name);
  }
  // a bare raise in a function called from the body re-raises this exception
  const level = g.handlerTemps.length;
  g.emit(Op.LOAD_FAST, tmp);
  g.emit(Op.HANDLER_ENTER, level);
  g.handlerTemps.push(tmp);
  statements(g, h.body);
  g.handlerTemps.pop();
  g.emit(Op.HANDLER_EXIT, level);
  if (h.name !== undefined) g.deleteName(h.name, true);
  g.emitJump(Op.JUMP, end);
  g.bind(next);
}
