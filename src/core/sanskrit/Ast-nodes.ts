/**
 * The nodes that are neither statements nor expressions: handlers, aliases,
 * parameters, keywords and comprehension clauses. `Arguments` takes its
 * fields as an object (the Java constructor has eight parameters; the
 * complexity hook allows five).
 *
 * @see sanskrit/Ast.java:517-665 at b066ee08c
 */
import type { Expr, Stmt } from './Ast-base.js';
import { Node } from './Node.js';

/** @see sanskrit/Ast.java:517-540 at b066ee08c */
export class ExceptHandler extends Node {
  /**
   * @param exceptionType The class(es) caught, or `undefined` for a bare except.
   * @param name The name after "as", or `undefined`.
   */
  constructor(
    line: number,
    col: number,
    readonly exceptionType: Expr | undefined,
    readonly name: string | undefined,
    readonly body: Stmt[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'ExceptHandler';
  }

  fields(): readonly unknown[] {
    return ['type', this.exceptionType, 'name', this.name, 'body', this.body];
  }
}

/**
 * One name of an import statement.
 *
 * @see sanskrit/Ast.java:542-563 at b066ee08c
 */
export class Alias extends Node {
  /** @param asname The name after "as", or `undefined`. */
  constructor(
    line: number,
    col: number,
    readonly name: string,
    readonly asname: string | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'alias';
  }

  fields(): readonly unknown[] {
    return ['name', this.name, 'asname', this.asname];
  }
}

/** One parameter. @see sanskrit/Ast.java:601-619 at b066ee08c */
export class Arg extends Node {
  constructor(
    line: number,
    col: number,
    readonly arg: string,
  ) {
    super(line, col);
  }

  type(): string {
    return 'arg';
  }

  fields(): readonly unknown[] {
    return ['arg', this.arg, 'annotation', undefined];
  }
}

/** The fields of an {@link Arguments}, as the Java constructor takes them (Ast.java:578-579). */
export interface ArgumentsInit {
  readonly args: Arg[];
  /** The parameter after "*", or `undefined`. */
  readonly vararg: Arg | undefined;
  readonly kwonlyargs: Arg[];
  /** One per keyword-only parameter: its default, or `undefined`. */
  readonly kwDefaults: (Expr | undefined)[];
  /** The parameter after "**", or `undefined`. */
  readonly kwarg: Arg | undefined;
  /** The defaults of the last positional parameters. */
  readonly defaults: Expr[];
}

/**
 * The parameters of a def or a lambda.
 *
 * @see sanskrit/Ast.java:565-599 at b066ee08c
 */
export class Arguments extends Node {
  readonly args: Arg[];
  /** The parameter after "*", or `undefined`. */
  readonly vararg: Arg | undefined;
  readonly kwonlyargs: Arg[];
  /** One per keyword-only parameter: its default, or `undefined`. */
  readonly kwDefaults: (Expr | undefined)[];
  /** The parameter after "**", or `undefined`. */
  readonly kwarg: Arg | undefined;
  /** The defaults of the last positional parameters. */
  readonly defaults: Expr[];

  constructor(line: number, col: number, init: ArgumentsInit) {
    super(line, col);
    this.args = init.args;
    this.vararg = init.vararg;
    this.kwonlyargs = init.kwonlyargs;
    this.kwDefaults = init.kwDefaults;
    this.kwarg = init.kwarg;
    this.defaults = init.defaults;
  }

  type(): string {
    return 'arguments';
  }

  fields(): readonly unknown[] {
    return [
      'posonlyargs',
      [],
      'args',
      this.args,
      'vararg',
      this.vararg,
      'kwonlyargs',
      this.kwonlyargs,
      'kw_defaults',
      this.kwDefaults,
      'kwarg',
      this.kwarg,
      'defaults',
      this.defaults,
    ];
  }
}

/**
 * A keyword argument of a call: `name=value`, or `**value` when name is `undefined`.
 *
 * @see sanskrit/Ast.java:621-641 at b066ee08c
 */
export class Keyword extends Node {
  constructor(
    line: number,
    col: number,
    readonly arg: string | undefined,
    readonly value: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'keyword';
  }

  fields(): readonly unknown[] {
    return ['arg', this.arg, 'value', this.value];
  }
}

/**
 * One `for ... in ... if ...` clause of a comprehension.
 *
 * @see sanskrit/Ast.java:643-665 at b066ee08c
 */
export class Comprehension extends Node {
  constructor(
    line: number,
    col: number,
    readonly target: Expr,
    readonly iter: Expr,
    readonly ifs: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'comprehension';
  }

  fields(): readonly unknown[] {
    return ['target', this.target, 'iter', this.iter, 'ifs', this.ifs, 'is_async', 0];
  }
}
