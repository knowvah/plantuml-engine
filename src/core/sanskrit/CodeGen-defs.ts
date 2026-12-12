/**
 * The first half of `CodeGen`: modules, function and lambda bodies,
 * comprehensions, functions, decorators and classes (CodeGen.java:237-448).
 * Free functions taking the `CodeGen` (D1).
 *
 * @see sanskrit/CodeGen.java:235-448 at b066ee08c
 */
import * as Ast from './Ast.js';
import { CodeGen } from './CodeGen.js';
import { expression } from './CodeGen-expressions.js';
import { Label } from './CodeGen-labels.js';
import { statements, store } from './CodeGen-statements.js';
import type { Node } from './Node.js';
import { MAKE_FUNCTION_CLOSURE, MAKE_FUNCTION_DEFAULTS, MAKE_FUNCTION_KWDEFAULTS, Op } from './Op.js';
import { PyNone } from './PyNone.js';
import { Scope } from './Scope.js';
import { BUILD_CLASS } from './Builtins-build-class.js';

/** The arguments of BUILD_CLASS before the bases: the body, the name and the qualname (CodeGen.java:404). */
const BUILD_CLASS_FIXED_ARGS = 3;

/** @see sanskrit/CodeGen.java:237-241 at b066ee08c */
export function genModule(g: CodeGen, module: Ast.Module): void {
  statements(g, module.body);
  g.loadConst(PyNone.NONE);
  g.emit(Op.RETURN);
}

/**
 * The parameters that are captured by an inner scope live in cells.
 *
 * @see sanskrit/CodeGen.java:243-248 at b066ee08c
 */
function makeCells(g: CodeGen): void {
  const scope = g.scope;
  for (const p of scope.slotNames) {
    if ((scope.flags(p) & Scope.CELL) !== 0 && scope.slotOf(p) < scope.firstFree) {
      g.emit(Op.MAKE_CELL, scope.slotOf(p));
    }
  }
}

/** @see sanskrit/CodeGen.java:250-255 at b066ee08c */
function genFunctionBody(g: CodeGen, body: Ast.Stmt[]): void {
  makeCells(g);
  statements(g, body);
  g.loadConst(PyNone.NONE);
  g.emit(Op.RETURN);
}

/** @see sanskrit/CodeGen.java:257-261 at b066ee08c */
function genLambdaBody(g: CodeGen, body: Ast.Expr): void {
  makeCells(g);
  expression(g, body);
  g.emit(Op.RETURN);
}

/** @see sanskrit/CodeGen.java:263-273 at b066ee08c */
function genComprehension(g: CodeGen, n: Ast.CompExpr): void {
  makeCells(g);
  if (n instanceof Ast.SetComp) g.emit(Op.BUILD_SET, 0);
  else if (n.getElt() !== undefined) g.emit(Op.BUILD_LIST, 0);
  else g.emit(Op.BUILD_DICT, 0);
  comprehensionLoops(g, n, 0);
  g.emit(Op.RETURN);
}

/**
 * One `for` of a comprehension per generator, the element innermost.
 *
 * @see sanskrit/CodeGen.java:275-309 at b066ee08c
 */
function comprehensionLoops(g: CodeGen, n: Ast.CompExpr, index: number): void {
  const gens = n.generators;
  if (index === gens.length) {
    comprehensionLoops_element(g, n, index + 1);
    return;
  }
  const gen = gens[index]!;
  if (index === 0) {
    g.emit(Op.LOAD_FAST, 0);
  } else {
    expression(g, gen.iter);
    g.emit(Op.GET_ITER);
  }
  const top = new Label();
  const end = new Label();
  g.bind(top);
  g.emitJump(Op.FOR_ITER, end);
  store(g, gen.target);
  for (const cond of gen.ifs) {
    expression(g, cond);
    g.emitJump(Op.JUMP_IF_FALSE, top);
  }
  comprehensionLoops(g, n, index + 1);
  g.emitJump(Op.JUMP, top);
  g.bind(end);
}

/** The innermost level of `comprehensionLoops`: the element, or key and value, added to the result (CodeGen.java:277-288). */
function comprehensionLoops_element(g: CodeGen, n: Ast.CompExpr, up: number): void {
  g.at(n);
  const elt = n.getElt();
  if (elt !== undefined) {
    expression(g, elt);
    g.emit(n instanceof Ast.SetComp ? Op.SET_ADD : Op.LIST_APPEND, up);
  } else {
    // Java casts to DictComp: the only comprehension without an element
    const d = n as Ast.DictComp;
    expression(g, d.key);
    expression(g, d.value);
    g.emit(Op.MAP_ADD, up);
  }
}

/**
 * The defaults of a def or a lambda, pushed as a tuple and a dict; the
 * `MAKE_FUNCTION` flags they set.
 *
 * @see sanskrit/CodeGen.java:317-340 at b066ee08c
 */
function makeFunction_defaults(g: CodeGen, args: Ast.Arguments): number {
  let flags = 0;
  const defaults = args.defaults;
  if (defaults.length > 0) {
    for (const d of defaults) expression(g, d);
    g.emit(Op.BUILD_TUPLE, defaults.length);
    flags |= MAKE_FUNCTION_DEFAULTS;
  }
  const kwargs = args.kwonlyargs;
  const kwdef = args.kwDefaults;
  let count = 0;
  for (let i = 0; i < kwargs.length; i++) {
    const d = kwdef[i];
    if (d !== undefined) {
      g.loadConst(kwargs[i]!.arg);
      expression(g, d);
      count++;
    }
  }
  if (count > 0) {
    g.emit(Op.BUILD_DICT, count);
    flags |= MAKE_FUNCTION_KWDEFAULTS;
  }
  return flags;
}

/**
 * The cells a function captures, pushed as a tuple; the `MAKE_FUNCTION` flag
 * that says so, or 0.
 *
 * @see sanskrit/CodeGen.java:341-346 at b066ee08c
 */
function makeFunction_closure(g: CodeGen, child: Scope): number {
  if (child.freeNames.size === 0) return 0;
  for (const f of child.freeNames) g.emit(Op.LOAD_CLOSURE, g.scope.slotOf(f));
  g.emit(Op.BUILD_TUPLE, child.freeNames.size);
  return MAKE_FUNCTION_CLOSURE;
}

/**
 * Pushes a function object for a def, a lambda or a comprehension; `child` is
 * the scope the resolver made for it, `args` its parameters (`undefined` for a
 * comprehension).
 *
 * @see sanskrit/CodeGen.java:311-358 at b066ee08c
 */
export function makeFunction(g: CodeGen, n: Node, child: Scope, fname: string, args: Ast.Arguments | undefined): void {
  let flags = 0;
  if (args !== undefined) flags = makeFunction_defaults(g, args);
  flags |= makeFunction_closure(g, child);
  const inner = new CodeGen(child, fname, g.filename);
  inner.className = g.className;
  inner.line = n.line;
  if (n instanceof Ast.CompExpr) genComprehension(inner, n);
  else if (n instanceof Ast.Lambda) genLambdaBody(inner, n.body);
  else genFunctionBody(inner, (n as Ast.FunctionDef).body); // Java casts: a def is the only other kind
  g.loadConst(inner.finish());
  g.emit(Op.MAKE_FUNCTION, flags);
}

/**
 * As CPython: the decorators are evaluated from top to bottom, before the def
 * or the class.
 *
 * @see sanskrit/CodeGen.java:360-364 at b066ee08c
 */
export function loadDecorators(g: CodeGen, decorators: Ast.Expr[]): void {
  for (const d of decorators) expression(g, d);
}

/**
 * ... and applied from bottom to top, once the function or the class exists.
 *
 * @see sanskrit/CodeGen.java:366-373 at b066ee08c
 */
export function applyDecorators(g: CodeGen, n: Node, decorators: Ast.Expr[]): void {
  for (let i = decorators.length - 1; i >= 0; i--) {
    g.at(decorators[i]!);
    g.emit(Op.CALL, 1);
  }
  g.at(n);
}

/**
 * A class statement: the body is compiled as a function without parameters
 * that returns a dict of its locals; BUILD_CLASS turns it into a
 * class: BUILD_CLASS(body, name, qualname, *bases).
 *
 * @see sanskrit/CodeGen.java:375-405 at b066ee08c
 */
export function classDef(g: CodeGen, n: Ast.ClassDef): void {
  const bases = n.bases;
  if (bases.length > 1) throw CodeGen.error('multiple inheritance is not supported', n);
  // the resolver gave every class a scope (Resolver.java:80)
  const child = n.scope!;
  g.loadConst(BUILD_CLASS);
  const flags = makeFunction_closure(g, child);
  const inner = new CodeGen(child, n.name, g.filename);
  inner.className = n.name;
  inner.line = n.line;
  genClassBody(inner, n.body);
  g.loadConst(inner.finish());
  g.emit(Op.MAKE_FUNCTION, flags);
  g.loadConst(n.name);
  g.loadConst(qualname(child));
  for (const b of bases) expression(g, b);
  g.at(n);
  g.emit(Op.CALL, BUILD_CLASS_FIXED_ARGS + bases.length);
}

/** @see sanskrit/CodeGen.java:407-419 at b066ee08c */
function genClassBody(g: CodeGen, body: Ast.Stmt[]): void {
  statements(g, body);
  // the resolver only accepts straight-line statements: every local is bound here
  let count = 0;
  for (let i = 0; i < g.scope.firstFree; i++) {
    g.loadConst(mangle(g, g.scope.slotNames[i]!));
    g.emit(Op.LOAD_FAST, i);
    count++;
  }
  g.emit(Op.BUILD_DICT, count);
  g.emit(Op.RETURN);
}

/**
 * CPython's private name mangling: inside a class A, the attribute `__x` (two
 * leading underscores, not two trailing ones) is `_A__x`. Applied to attribute
 * names and to the names bound by a class body; local variables need no
 * mangling, they are not observable.
 *
 * @see sanskrit/CodeGen.java:421-436 at b066ee08c
 */
export function mangle(g: CodeGen, n: string): string {
  const className = g.className;
  if (className === undefined || !n.startsWith('__') || n.endsWith('__')) return n;
  let i = 0;
  while (i < className.length && className.charAt(i) === '_') i++;
  if (i === className.length) return n;
  return `_${className.substring(i)}${n}`;
}

/**
 * CPython's `__qualname__`: the enclosing classes and functions, "f.<locals>.A".
 *
 * @see sanskrit/CodeGen.java:438-448 at b066ee08c
 */
export function qualname(s: Scope): string {
  let sb = s.name;
  for (let p = s.parent; p !== undefined && p.kind !== Scope.MODULE; p = p.parent) {
    sb = p.kind === Scope.CLASS ? `${p.name}.${sb}` : `${p.name}.<locals>.${sb}`;
  }
  return sb;
}
