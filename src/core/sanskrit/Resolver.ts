/**
 * Decides, for every name of every scope, whether it is local, global, a cell
 * (local captured by an inner function) or free (captured from an enclosing
 * function). The rule is Python's: a name bound anywhere in a function is local
 * to it, unless declared `global` or `nonlocal`; names bound at the top level
 * of the module are globals.
 *
 * The expression half is in `Resolver-expressions.ts` (500-line limit, D1).
 * Members the part file calls are public here; Java's are package-private.
 *
 * @see sanskrit/Resolver.java:6-457 at b066ee08c
 */
import * as Ast from './Ast.js';
import type { Node } from './Node.js';
import { PySyntaxError } from './PySyntaxError.js';
import { resolveExpression } from './Resolver-expressions.js';
import { MODULE_SCOPE_NAME, Scope } from './Scope.js';

/**
 * The deepest tree this pass, and CodeGen which follows the same tree, accept:
 * both recurse once per level. The parser limits the nesting it recurses on
 * (200 levels) but builds a chain such as `1 + 1 + ... + 1` or `a.b.c...` with
 * a loop, so only this limit bounds those.
 *
 * @see sanskrit/Resolver.java:14-21 at b066ee08c
 */
const MAX_NESTING = 1000;

/** The special names a class body may define: the others are rejected rather than ignored (Resolver.java:245-249). */
const SUPPORTED_SPECIALS: ReadonlySet<string> = new Set([
  '__init__',
  '__str__',
  '__repr__',
  '__lt__',
  '__le__',
  '__gt__',
  '__ge__',
]);

/** Decorators of the builtin descriptors, which the interpreter does not have (Resolver.java:199). */
const DESCRIPTOR_DECORATORS: ReadonlySet<string> = new Set(['staticmethod', 'classmethod', 'property']);

function error(message: string, at: Node): PySyntaxError {
  return new PySyntaxError(message, at.line, at.col);
}

export class Resolver {
  /** Every scope, in the order the analysis opens them. */
  readonly all: Scope[] = [];
  /** The number of levels of the tree around the node being visited. */
  nesting = 0;

  /**
   * Analyses a Module node; the scope of each function-like node is stored in
   * its scope field.
   *
   * @see sanskrit/Resolver.java:27-39 at b066ee08c
   */
  static resolve(module: Ast.Module): Scope {
    const r = new Resolver();
    const top = new Scope(Scope.MODULE, MODULE_SCOPE_NAME, undefined, module);
    module.scope = top;
    r.all.push(top);
    r.statements(top, module.body);
    for (const s of r.all) r.resolveNames(s);
    for (const s of r.all) s.layout();
    return top;
  }

  // ------------------------------------------------------------ analysis

  /** @see sanskrit/Resolver.java:47-50 at b066ee08c */
  statements(s: Scope, body: Ast.Stmt[]): void {
    for (const n of body) this.statement(s, n);
  }

  /** @see sanskrit/Resolver.java:52-54 at b066ee08c */
  private bind(s: Scope, name: string): void {
    s.addFlags(name, Scope.BOUND);
  }

  /**
   * Enters a level of the tree; the caller leaves it with `nesting--`. After
   * an error nothing is reused.
   *
   * @see sanskrit/Resolver.java:56-61 at b066ee08c
   */
  enter(at: Node, levels: number): void {
    this.nesting += levels;
    if (this.nesting > MAX_NESTING) throw error('too many levels of nesting', at);
  }

  /**
   * Resolves one statement; the dispatch of Resolver.java:65-160 is split in
   * three at the `else if` boundaries (D4).
   *
   * @see sanskrit/Resolver.java:63-162 at b066ee08c
   */
  private statement(s: Scope, n: Ast.Stmt): void {
    this.enter(n, 1);
    if (!this.statement_defs(s, n) && !this.statement_flow(s, n) && !this.statement_rest(s, n)) {
      throw error(`unsupported statement ${n.type()}`, n);
    }
    this.nesting--;
  }

  /** FunctionDef through AugAssign (Resolver.java:65-105); false when `n` is none of them. */
  private statement_defs(s: Scope, n: Ast.Stmt): boolean {
    if (n instanceof Ast.FunctionDef) {
      this.statement_FunctionDef(s, n);
    } else if (n instanceof Ast.ClassDef) {
      this.statement_ClassDef(s, n);
    } else if (n instanceof Ast.Return) {
      this.expressionOrNull(s, n.value);
    } else if (n instanceof Ast.Delete) {
      for (const t of n.targets) this.target(s, t);
    } else if (n instanceof Ast.Assign) {
      this.expression(s, n.value);
      for (const t of n.targets) this.target(s, t);
    } else if (n instanceof Ast.AugAssign) {
      this.statement_AugAssign(s, n);
    } else return false;
    return true;
  }

  /** For through Assert (Resolver.java:106-140); false when `n` is none of them. */
  private statement_flow(s: Scope, n: Ast.Stmt): boolean {
    if (n instanceof Ast.For) {
      this.expression(s, n.iter);
      this.target(s, n.target);
      this.statements(s, n.body);
      this.statements(s, n.orelse);
    } else if (n instanceof Ast.While) {
      this.expression(s, n.test);
      this.statements(s, n.body);
      this.statements(s, n.orelse);
    } else if (n instanceof Ast.If) {
      this.expression(s, n.test);
      this.statements(s, n.body);
      this.statements(s, n.orelse);
    } else if (n instanceof Ast.Raise) {
      this.expressionOrNull(s, n.exc);
      this.expressionOrNull(s, n.cause);
    } else if (n instanceof Ast.Try) {
      this.statement_Try(s, n);
    } else if (n instanceof Ast.Assert) {
      this.expression(s, n.test);
      this.expressionOrNull(s, n.msg);
    } else return false;
    return true;
  }

  /** Import through Break/Continue (Resolver.java:141-157); false when `n` is none of them. */
  private statement_rest(s: Scope, n: Ast.Stmt): boolean {
    if (n instanceof Ast.Import) {
      this.statement_Import(s, n);
    } else if (n instanceof Ast.ImportFrom) {
      for (const a of n.names) this.bind(s, a.asname ?? a.name);
    } else if (n instanceof Ast.NameDeclaration) {
      this.declaration(s, n);
    } else if (n instanceof Ast.ExprStmt) {
      this.expression(s, n.value);
    } else return n instanceof Ast.Pass || n instanceof Ast.Break || n instanceof Ast.Continue; // nothing to resolve
    return true;
  }

  /** The FunctionDef arm (Resolver.java:66-72). */
  private statement_FunctionDef(s: Scope, f: Ast.FunctionDef): void {
    this.decorators(s, f.decorators);
    this.bind(s, f.name);
    this.defaults(s, f.args);
    const child = this.function(s, f.name, f, f.args);
    f.scope = child;
    this.statements(child, f.body);
  }

  /** The ClassDef arm (Resolver.java:74-85). */
  private statement_ClassDef(s: Scope, c: Ast.ClassDef): void {
    this.decorators(s, c.decorators);
    this.bind(s, c.name);
    for (const b of c.bases) this.expression(s, b);
    const child = new Scope(Scope.CLASS, c.name, s, c);
    c.scope = child;
    this.all.push(child);
    for (const m of c.body) {
      Resolver.checkClassStatement(m);
      this.statement(child, m);
    }
  }

  /** The AugAssign arm (Resolver.java:97-105). */
  private statement_AugAssign(s: Scope, a: Ast.AugAssign): void {
    this.expression(s, a.value);
    if (a.target instanceof Ast.Name) {
      s.addFlags(a.target.id, Scope.USED);
      this.target(s, a.target);
    } else {
      this.target(s, a.target);
      this.expression(s, a.target);
    }
  }

  /** The Try arm (Resolver.java:127-136); `finally` is rejected by the parser: there is no final body. */
  private statement_Try(s: Scope, t: Ast.Try): void {
    this.statements(s, t.body);
    for (const h of t.handlers) {
      this.expressionOrNull(s, h.exceptionType);
      if (h.name !== undefined) this.bind(s, h.name);
      this.statements(s, h.body);
    }
    this.statements(s, t.orelse);
  }

  /** The Import arm: `import a.b` binds `a` (Resolver.java:142-148). */
  private statement_Import(s: Scope, n: Ast.Import): void {
    for (const a of n.names) {
      let name = a.asname ?? a.name;
      const dot = name.indexOf('.');
      if (dot >= 0) name = name.substring(0, dot);
      this.bind(s, name);
    }
  }

  /**
   * A global or nonlocal statement.
   *
   * @see sanskrit/Resolver.java:164-180 at b066ee08c
   */
  private declaration(s: Scope, n: Ast.NameDeclaration): void {
    const global = n instanceof Ast.Global;
    for (const name of n.names) {
      if (!global && s.kind === Scope.MODULE) throw error('nonlocal declaration not allowed at module level', n);
      Resolver.declaration_name(s, n, name, global);
      s.addFlags(name, global ? Scope.GLOBAL : Scope.NONLOCAL);
    }
  }

  /** The checks of one name of a global or nonlocal statement (Resolver.java:170-177). */
  private static declaration_name(s: Scope, n: Ast.NameDeclaration, name: string, global: boolean): void {
    const word = global ? 'global' : 'nonlocal';
    const f = s.flags(name);
    if ((f & Scope.PARAM) !== 0) throw error(`name '${name}' is parameter and ${word}`, n);
    if ((f & (Scope.BOUND | Scope.USED)) !== 0 && s.kind !== Scope.MODULE) {
      throw error(`name '${name}' is assigned to or used before ${word} declaration`, n);
    }
    if ((f & (global ? Scope.NONLOCAL : Scope.GLOBAL)) !== 0) throw error(`name '${name}' is nonlocal and global`, n);
  }

  /**
   * The decorators of a def or a class, evaluated in the enclosing scope. A
   * decorator is a name, an attribute or a call of one of those (`@macro`,
   * `@puml.macro`, `@macro("$color")`). The decorators of the builtin
   * descriptors are rejected: they would need descriptors, which the
   * interpreter does not have.
   *
   * @see sanskrit/Resolver.java:182-204 at b066ee08c
   */
  private decorators(s: Scope, decorators: Ast.Expr[]): void {
    for (const d of decorators) {
      const callee = d instanceof Ast.Call ? d.func : d;
      let root: Ast.Expr = callee;
      while (root instanceof Ast.Attribute) root = root.value;
      if (!(root instanceof Ast.Name)) {
        throw error('this form of decorator is not supported: use a name, an attribute or a call', d);
      }
      if (callee instanceof Ast.Name && DESCRIPTOR_DECORATORS.has(callee.id)) {
        throw error(`@${callee.id} is not supported`, d);
      }
      this.expression(s, d);
    }
  }

  /**
   * Only straight-line statements are accepted in a class body: every name it
   * binds is then bound when the body ends, and becomes an attribute. Special
   * methods other than __init__ are rejected rather than ignored.
   *
   * @see sanskrit/Resolver.java:206-226 at b066ee08c
   */
  private static checkClassStatement(m: Ast.Stmt): void {
    if (m instanceof Ast.FunctionDef) {
      Resolver.checkClassMember(m.name, m);
    } else if (m instanceof Ast.ClassDef) {
      Resolver.checkClassMember(m.name, m);
    } else if (m instanceof Ast.Assign) {
      for (const t of m.targets) Resolver.checkClassTarget(t);
    } else if (m instanceof Ast.AugAssign) {
      Resolver.checkClassTarget(m.target);
    } else if (m instanceof Ast.ExprStmt || m instanceof Ast.Pass) {
      // allowed
    } else {
      throw error('this statement is not supported in a class body', m);
    }
  }

  /** @see sanskrit/Resolver.java:228-238 at b066ee08c */
  private static checkClassTarget(t: Ast.Expr): void {
    if (t instanceof Ast.Name) {
      Resolver.checkClassMember(t.id, t);
    } else if (t instanceof Ast.TupleExpr) {
      for (const e of t.elts) Resolver.checkClassTarget(e);
    } else if (t instanceof Ast.ListExpr) {
      for (const e of t.elts) Resolver.checkClassTarget(e);
    }
  }

  /** @see sanskrit/Resolver.java:240-243 at b066ee08c */
  private static checkClassMember(name: string, at: Node): void {
    if (name.startsWith('__') && name.endsWith('__') && name.length > 4 && !SUPPORTED_SPECIALS.has(name)) {
      throw error(`special method or attribute '${name}' is not supported`, at);
    }
  }

  /** @see sanskrit/Resolver.java:251-256 at b066ee08c */
  defaults(s: Scope, args: Ast.Arguments): void {
    for (const d of args.defaults) this.expression(s, d);
    for (const d of args.kwDefaults) this.expressionOrNull(s, d);
  }

  /** @see sanskrit/Resolver.java:258-276 at b066ee08c */
  function(parent: Scope, name: string, node: Node, args: Ast.Arguments): Scope {
    const child = new Scope(Scope.FUNCTION, name, parent, node);
    this.all.push(child);
    for (const a of args.args) this.param(child, a);
    child.argcount = args.args.length;
    for (const a of args.kwonlyargs) this.param(child, a);
    child.kwonlycount = args.kwonlyargs.length;
    if (args.vararg !== undefined) {
      this.param(child, args.vararg);
      child.varargs = args.vararg.arg;
    }
    if (args.kwarg !== undefined) {
      this.param(child, args.kwarg);
      child.kwargs = args.kwarg.arg;
    }
    return child;
  }

  /** @see sanskrit/Resolver.java:278-284 at b066ee08c */
  private param(s: Scope, arg: Ast.Arg): void {
    const name = arg.arg;
    if ((s.flags(name) & Scope.PARAM) !== 0) throw error(`duplicate argument '${name}' in function definition`, arg);
    s.addFlags(name, Scope.PARAM | Scope.BOUND);
    s.params.push(name);
  }

  /** @see sanskrit/Resolver.java:286-303 at b066ee08c */
  target(s: Scope, t: Ast.Expr): void {
    if (t instanceof Ast.Name) {
      s.addFlags(t.id, Scope.BOUND);
    } else if (t instanceof Ast.TupleExpr) {
      for (const e of t.elts) this.target(s, e);
    } else if (t instanceof Ast.ListExpr) {
      for (const e of t.elts) this.target(s, e);
    } else if (t instanceof Ast.Subscript) {
      this.expression(s, t.value);
      this.expression(s, t.slice);
    } else if (t instanceof Ast.Attribute) {
      this.expression(s, t.value);
    } else {
      throw error(`cannot assign to ${t.type()}`, t);
    }
  }

  /** @see sanskrit/Resolver.java:305-308 at b066ee08c */
  expressionOrNull(s: Scope, e: Ast.Expr | undefined): void {
    if (e !== undefined) this.expression(s, e);
  }

  /** @see sanskrit/Resolver.java:310-313 at b066ee08c */
  expressions(s: Scope, list: Ast.Expr[]): void {
    for (const e of list) this.expression(s, e);
  }

  /** @see sanskrit/Resolver.java:315-383 at b066ee08c */
  expression(s: Scope, e: Ast.Expr): void {
    resolveExpression(this, s, e);
  }

  // ------------------------------------------------------------ resolution

  /** @see sanskrit/Resolver.java:414-429 at b066ee08c */
  private resolveNames(s: Scope): void {
    if (s.kind === Scope.MODULE) return;
    // Java copies the key set because markFree adds flags (never keys) of other scopes.
    const names = [...s.symbols.keys()];
    for (const name of names) {
      const f = s.flags(name);
      if ((f & Scope.GLOBAL) !== 0) continue;
      if ((f & Scope.NONLOCAL) !== 0) {
        if (!this.markFree(s, name)) throw error(`no binding for nonlocal '${name}' found`, s.node);
      } else if ((f & (Scope.BOUND | Scope.PARAM)) === 0) {
        this.markFree(s, name); // otherwise it is a global
      }
    }
  }

  /**
   * Looks for the binding of a name in the enclosing functions; makes it a
   * cell there and free in between.
   *
   * @see sanskrit/Resolver.java:431-456 at b066ee08c
   */
  private markFree(s: Scope, name: string): boolean {
    let shadowing: Scope | undefined;
    for (let p = s.parent; p !== undefined && p.kind !== Scope.MODULE; p = p.parent) {
      if (p.kind === Scope.CLASS) {
        // the names of a class body are not visible from the functions nested in it
        if (p.isLocal(name)) shadowing = p;
        continue;
      }
      if ((p.flags(name) & Scope.GLOBAL) !== 0) return false;
      if (p.isLocal(name)) {
        if (shadowing !== undefined) {
          throw error(
            `class attribute '${name}' has the name of a variable of the enclosing function used inside the class`,
            shadowing.node,
          );
        }
        p.addFlags(name, Scope.CELL);
        for (let q: Scope | undefined = s; q !== undefined && q !== p; q = q.parent) q.freeNames.add(name);
        return true;
      }
    }
    return false;
  }
}
