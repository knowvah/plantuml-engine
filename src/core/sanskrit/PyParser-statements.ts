/**
 * The compound statements and the parameters of the parser: module, block,
 * if / while / for / try, def and class. Functions of `PyParser`'s grammar
 * that take the parser (D1); a helper `<name>_<part>` is a piece of `<name>`
 * cut at a statement boundary (D4).
 *
 * @see sanskrit/PyParser.java:123-408 at b066ee08c
 */
import * as Ast from './Ast.js';
import { test, testList, targetList } from './PyParser-expressions.js';
import { MSG_ASYNC, MSG_FINALLY, notSupported } from './PyParser-messages.js';
import { simpleStatement, setContext } from './PyParser-simple.js';
import type { PyParser } from './PyParser.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Token } from './Token.js';

/**
 * @see sanskrit/PyParser.java:123-134 at b066ee08c
 */
export function module(ps: PyParser): Ast.Module {
  const start = ps.peek();
  const body: Ast.Stmt[] = [];
  while (ps.peek().kind !== Token.END) {
    if (ps.peek().kind === Token.NEWLINE) {
      ps.next();
      continue;
    }
    statement(ps, body);
  }
  return new Ast.Module(start.line, start.col, body);
}

/**
 * @see sanskrit/PyParser.java:136-172 at b066ee08c
 */
export function statement(ps: PyParser, out: Ast.Stmt[]): void {
  const t = ps.peek();
  if (t.kind === Token.INDENT) throw ps.error('unexpected indent');
  if (t.kind === Token.KEYWORD && statement_keyword(ps, t, out)) return;
  if (t.isOp('@')) {
    out.push(decorated(ps));
    return;
  }
  simpleStatements(ps, out);
}

/**
 * The `switch (t.text)` of `statement`: true if a compound statement was parsed.
 *
 * @see sanskrit/PyParser.java:136-172 at b066ee08c
 */
function statement_keyword(ps: PyParser, t: Token, out: Ast.Stmt[]): boolean {
  switch (t.text) {
    case 'if':
      out.push(ifStatement(ps));
      return true;
    case 'while':
      out.push(whileStatement(ps));
      return true;
    case 'for':
      out.push(forStatement(ps));
      return true;
    case 'try':
      out.push(tryStatement(ps));
      return true;
    case 'def':
      out.push(defStatement(ps, []));
      return true;
    case 'class':
      out.push(classStatement(ps, []));
      return true;
    case 'with':
    case 'async':
      throw ps.error(notSupported(t.text));
    default:
      return false;
  }
}

/**
 * One or more "@expr" lines, then the def or class they apply to.
 *
 * @see sanskrit/PyParser.java:174-194 at b066ee08c
 */
function decorated(ps: PyParser): Ast.Stmt {
  const decorators: Ast.Expr[] = [];
  while (ps.acceptOp('@')) {
    decorators.push(test(ps));
    const end = ps.peek();
    if (end.kind !== Token.NEWLINE)
      throw ps.error(`expected end of line after a decorator but found '${end.toString()}'`);
    ps.next();
    while (ps.peek().kind === Token.NEWLINE) ps.next();
  }
  const t = ps.peek();
  if (t.kind === Token.KEYWORD && t.text === 'def') return defStatement(ps, decorators);
  if (t.kind === Token.KEYWORD && t.text === 'class') return classStatement(ps, decorators);
  if (t.kind === Token.KEYWORD && t.text === 'async') throw ps.error(MSG_ASYNC);
  throw ps.error('a decorator must be followed by def or class');
}

/**
 * @see sanskrit/PyParser.java:196-204 at b066ee08c
 */
function simpleStatements(ps: PyParser, out: Ast.Stmt[]): void {
  out.push(simpleStatement(ps));
  while (ps.acceptOp(';')) {
    if (ps.peek().kind === Token.NEWLINE || ps.peek().kind === Token.END) break;
    out.push(simpleStatement(ps));
  }
  ps.expectNewline();
}

/**
 * @see sanskrit/PyParser.java:206-211 at b066ee08c
 */
function block(ps: PyParser): Ast.Stmt[] {
  ps.enter();
  const body = blockBody(ps);
  ps.depth--;
  return body;
}

/**
 * @see sanskrit/PyParser.java:213-234 at b066ee08c
 */
function blockBody(ps: PyParser): Ast.Stmt[] {
  ps.expectOp(':');
  const body: Ast.Stmt[] = [];
  if (ps.peek().kind === Token.NEWLINE) {
    ps.next();
    if (ps.peek().kind !== Token.INDENT) throw ps.error('expected an indented block');
    ps.next();
    while (ps.peek().kind !== Token.DEDENT && ps.peek().kind !== Token.END) {
      if (ps.peek().kind === Token.NEWLINE) {
        ps.next();
        continue;
      }
      statement(ps, body);
    }
    if (ps.peek().kind === Token.DEDENT) ps.next();
  } else {
    simpleStatements(ps, body);
  }
  return body;
}

/**
 * if / elif / else. The elif clauses are read in a loop and the nested If
 * nodes are built afterwards, so that a long chain does not recurse.
 *
 * @see sanskrit/PyParser.java:236-260 at b066ee08c
 */
function ifStatement(ps: PyParser): Ast.If {
  // Code review: elif chains parse iteratively, but Resolver.enter counts each elif as a nesting level, so more than
  // MAX_NESTING (1000) fail with 'too many levels of nesting'; this matches upstream (Resolver.java:56-61). Revisit if
  // long elif chains must be accepted beyond the jar's behaviour.
  const starts: Token[] = [];
  const tests: Ast.Expr[] = [];
  const bodies: Ast.Stmt[][] = [];
  do {
    starts.push(ps.next()); // if / elif
    tests.push(test(ps));
    bodies.push(block(ps));
  } while (ps.isKw('elif'));
  let orelse: Ast.Stmt[] = [];
  if (ps.acceptKw('else')) orelse = block(ps);
  let result: Ast.If | undefined;
  for (let i = starts.length - 1; i >= 0; i--) {
    const t = starts[i]!;
    result = new Ast.If(t.line, t.col, tests[i]!, bodies[i]!, orelse);
    orelse = [result];
  }
  // the do-while above runs at least once, so a result exists (Java returns it unchecked, PyParser.java:259)
  return result!;
}

/**
 * @see sanskrit/PyParser.java:262-270 at b066ee08c
 */
function whileStatement(ps: PyParser): Ast.While {
  const t = ps.next();
  const cond = test(ps);
  const body = block(ps);
  let orelse: Ast.Stmt[] = [];
  if (ps.acceptKw('else')) orelse = block(ps);
  return new Ast.While(t.line, t.col, cond, body, orelse);
}

/**
 * @see sanskrit/PyParser.java:272-283 at b066ee08c
 */
function forStatement(ps: PyParser): Ast.For {
  const t = ps.next();
  const target = targetList(ps);
  setContext(target, Ast.Ctx.Store);
  ps.expectKw('in');
  const iter = testList(ps);
  const body = block(ps);
  let orelse: Ast.Stmt[] = [];
  if (ps.acceptKw('else')) orelse = block(ps);
  return new Ast.For(t.line, t.col, { target, iter, body, orelse });
}

/**
 * @see sanskrit/PyParser.java:285-313 at b066ee08c
 */
function tryStatement(ps: PyParser): Ast.Try {
  const t = ps.next();
  const body = block(ps);
  const handlers: Ast.ExceptHandler[] = [];
  while (ps.isKw('except')) handlers.push(tryStatement_handler(ps));
  if (ps.isKw('finally')) throw ps.error(MSG_FINALLY);
  if (handlers.length === 0) throw ps.error("expected 'except' block");
  let orelse: Ast.Stmt[] = [];
  if (ps.acceptKw('else')) orelse = block(ps);
  if (ps.isKw('finally')) throw ps.error(MSG_FINALLY);
  return new Ast.Try(t.line, t.col, body, handlers, orelse);
}

/**
 * The body of the `while (isKw("except"))` loop of `tryStatement`.
 *
 * @see sanskrit/PyParser.java:285-313 at b066ee08c
 */
function tryStatement_handler(ps: PyParser): Ast.ExceptHandler {
  const h = ps.next();
  if (ps.isOp('*')) throw ps.error('except* is not supported');
  let type: Ast.Expr | undefined;
  let name: string | undefined;
  if (!ps.isOp(':')) {
    type = test(ps);
    if (ps.acceptKw('as')) name = ps.expectName();
  }
  const hbody = block(ps);
  return new Ast.ExceptHandler(h.line, h.col, type, name, hbody);
}

/**
 * @see sanskrit/PyParser.java:315-325 at b066ee08c
 */
function defStatement(ps: PyParser, decorators: Ast.Expr[]): Ast.FunctionDef {
  const t = ps.next();
  const name = ps.expectName();
  ps.expectOp('(');
  const args = parameters(ps, ')');
  ps.expectOp(')');
  if (ps.isOp('->')) throw ps.error('return annotations are not supported');
  const body = block(ps);
  return new Ast.FunctionDef(t.line, t.col, { name, args, body, decorators });
}

/**
 * @see sanskrit/PyParser.java:327-345 at b066ee08c
 */
function classStatement(ps: PyParser, decorators: Ast.Expr[]): Ast.ClassDef {
  const t = ps.next();
  const name = ps.expectName();
  const bases: Ast.Expr[] = [];
  if (ps.acceptOp('(')) {
    while (!ps.isOp(')')) {
      if (ps.isOp('*') || ps.isOp('**')) throw ps.error('starred class bases are not supported');
      bases.push(test(ps));
      if (ps.isOp('=')) throw ps.error('class keyword arguments are not supported');
      if (!ps.acceptOp(',')) break;
    }
    ps.expectOp(')');
  }
  const body = block(ps);
  return new Ast.ClassDef(t.line, t.col, { name, bases, body, decorators });
}

/**
 * The locals of `parameters` that the loop mutates,
 * shared by its helpers. Mutation contract: only `parameters` and its three
 * helpers write it, in the order of the Java loop.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
interface ParameterState {
  readonly args: Ast.Arg[];
  readonly defaults: Ast.Expr[];
  vararg: Ast.Arg | undefined;
  readonly kwonly: Ast.Arg[];
  readonly kwDefaults: (Ast.Expr | undefined)[];
  kwarg: Ast.Arg | undefined;
  seenStar: boolean;
  seenDefault: boolean;
}

/**
 * Parameters of a def or lambda, up to (not including) the closing token.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
export function parameters(ps: PyParser, closer: string): Ast.Arguments {
  const start = ps.peek();
  const st = newParameterState();
  while (!ps.isOp(closer)) {
    if (ps.isOp('/')) throw ps.error('positional-only parameters are not supported');
    if (ps.isOp('*')) {
      parameters_star(ps, st, closer);
    } else if (ps.isOp('**')) {
      parameters_kwarg(ps, st, closer);
      break;
    } else {
      parameters_plain(ps, st);
    }
    if (!ps.acceptOp(',')) break;
  }
  return parameterArguments(start, st);
}

/**
 * The locals of `parameters` before the loop.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
function newParameterState(): ParameterState {
  return {
    args: [],
    defaults: [],
    vararg: undefined,
    kwonly: [],
    kwDefaults: [],
    kwarg: undefined,
    seenStar: false,
    seenDefault: false,
  };
}

/**
 * The `return` of `parameters`.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
function parameterArguments(start: Token, st: ParameterState): Ast.Arguments {
  return new Ast.Arguments(start.line, start.col, {
    args: st.args,
    vararg: st.vararg,
    kwonlyargs: st.kwonly,
    kwDefaults: st.kwDefaults,
    kwarg: st.kwarg,
    defaults: st.defaults,
  });
}

/**
 * The `*` arm of the loop of `parameters`.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
function parameters_star(ps: PyParser, st: ParameterState, closer: string): void {
  const star = ps.next();
  if (st.seenStar) throw ps.error("duplicate '*' in parameters");
  st.seenStar = true;
  if (!ps.isOp(',') && !ps.isOp(closer)) {
    st.vararg = parameter(ps);
  } else if (ps.isOp(closer)) {
    throw new PySyntaxError('named arguments must follow bare *', star.line, star.col);
  }
}

/**
 * The `**` arm of the loop of `parameters`; the caller leaves the loop.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
function parameters_kwarg(ps: PyParser, st: ParameterState, closer: string): void {
  ps.next();
  st.kwarg = parameter(ps);
  ps.acceptOp(',');
  if (!ps.isOp(closer)) throw ps.error('arguments cannot follow var-keyword argument');
}

/**
 * The last arm of the loop of `parameters`: a plain parameter.
 *
 * @see sanskrit/PyParser.java:347-400 at b066ee08c
 */
function parameters_plain(ps: PyParser, st: ParameterState): void {
  const a = parameter(ps);
  let dflt: Ast.Expr | undefined;
  if (ps.acceptOp('=')) dflt = test(ps);
  if (st.seenStar) {
    st.kwonly.push(a);
    st.kwDefaults.push(dflt);
  } else {
    st.args.push(a);
    if (dflt !== undefined) {
      st.defaults.push(dflt);
      st.seenDefault = true;
    } else if (st.seenDefault) {
      throw ps.error('non-default argument follows default argument');
    }
  }
}

/**
 * @see sanskrit/PyParser.java:402-408 at b066ee08c
 */
function parameter(ps: PyParser): Ast.Arg {
  const t = ps.peek();
  const name = ps.expectName();
  if (ps.isOp(':') && !ps.isLambdaParameters) throw ps.error('annotations are not supported');
  return new Ast.Arg(t.line, t.col, name);
}
