/**
 * The module and statement nodes of the syntax tree. A field holding a list
 * of nodes is never `undefined`; an optional node is `undefined` (Java
 * `null`). A node with more than three fields of its own (`FunctionDef`,
 * `ClassDef`, `For`) takes them as an object named like the Java constructor's
 * parameters, because the complexity hook allows five parameters.
 *
 * @see sanskrit/Ast.java:67-513 at b066ee08c
 */
import type { Alias, Arguments, ExceptHandler } from './Ast-nodes.js';
import { Stmt, type Expr, type Operator } from './Ast-base.js';
import { Node } from './Node.js';
import type { Scope } from './Scope.js';

/** @see sanskrit/Ast.java:67-86 at b066ee08c */
export class Module extends Node {
  /** Set by the resolver. */
  scope: Scope | undefined;

  constructor(
    line: number,
    col: number,
    readonly body: Stmt[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Module';
  }

  fields(): readonly unknown[] {
    return ['body', this.body];
  }
}

/** The fields of a {@link FunctionDef}, as the Java constructor takes them (Ast.java:96). */
export interface FunctionDefInit {
  readonly name: string;
  readonly args: Arguments;
  readonly body: Stmt[];
  readonly decorators: Expr[];
}

/** @see sanskrit/Ast.java:88-114 at b066ee08c */
export class FunctionDef extends Stmt {
  readonly name: string;
  readonly args: Arguments;
  readonly body: Stmt[];
  readonly decorators: Expr[];
  /** Set by the resolver. */
  scope: Scope | undefined;

  constructor(line: number, col: number, init: FunctionDefInit) {
    super(line, col);
    this.name = init.name;
    this.args = init.args;
    this.body = init.body;
    this.decorators = init.decorators;
  }

  type(): string {
    return 'FunctionDef';
  }

  fields(): readonly unknown[] {
    return [
      'name',
      this.name,
      'args',
      this.args,
      'body',
      this.body,
      'decorator_list',
      this.decorators,
      'returns',
      undefined,
    ];
  }
}

/** The fields of a {@link ClassDef}, as the Java constructor takes them (Ast.java:124). */
export interface ClassDefInit {
  readonly name: string;
  readonly bases: Expr[];
  readonly body: Stmt[];
  readonly decorators: Expr[];
}

/** @see sanskrit/Ast.java:116-142 at b066ee08c */
export class ClassDef extends Stmt {
  readonly name: string;
  readonly bases: Expr[];
  readonly body: Stmt[];
  readonly decorators: Expr[];
  /** Set by the resolver. */
  scope: Scope | undefined;

  constructor(line: number, col: number, init: ClassDefInit) {
    super(line, col);
    this.name = init.name;
    this.bases = init.bases;
    this.body = init.body;
    this.decorators = init.decorators;
  }

  type(): string {
    return 'ClassDef';
  }

  fields(): readonly unknown[] {
    return [
      'name',
      this.name,
      'bases',
      this.bases,
      'keywords',
      [],
      'body',
      this.body,
      'decorator_list',
      this.decorators,
    ];
  }
}

/** @see sanskrit/Ast.java:144-161 at b066ee08c */
export class Return extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly value: Expr | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Return';
  }

  fields(): readonly unknown[] {
    return ['value', this.value];
  }
}

/** @see sanskrit/Ast.java:163-180 at b066ee08c */
export class Delete extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly targets: Expr[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Delete';
  }

  fields(): readonly unknown[] {
    return ['targets', this.targets];
  }
}

/** @see sanskrit/Ast.java:182-201 at b066ee08c */
export class Assign extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly targets: Expr[],
    readonly value: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Assign';
  }

  fields(): readonly unknown[] {
    return ['targets', this.targets, 'value', this.value];
  }
}

/** @see sanskrit/Ast.java:203-224 at b066ee08c */
export class AugAssign extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly target: Expr,
    readonly op: Operator,
    readonly value: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'AugAssign';
  }

  fields(): readonly unknown[] {
    return ['target', this.target, 'op', this.op, 'value', this.value];
  }
}

/** The fields of a {@link For}, as the Java constructor takes them (Ast.java:232). */
export interface ForInit {
  readonly target: Expr;
  readonly iter: Expr;
  readonly body: Stmt[];
  readonly orelse: Stmt[];
}

/** @see sanskrit/Ast.java:226-249 at b066ee08c */
export class For extends Stmt {
  readonly target: Expr;
  readonly iter: Expr;
  readonly body: Stmt[];
  readonly orelse: Stmt[];

  constructor(line: number, col: number, init: ForInit) {
    super(line, col);
    this.target = init.target;
    this.iter = init.iter;
    this.body = init.body;
    this.orelse = init.orelse;
  }

  type(): string {
    return 'For';
  }

  fields(): readonly unknown[] {
    return ['target', this.target, 'iter', this.iter, 'body', this.body, 'orelse', this.orelse];
  }
}

/** @see sanskrit/Ast.java:251-272 at b066ee08c */
export class While extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly test: Expr,
    readonly body: Stmt[],
    readonly orelse: Stmt[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'While';
  }

  fields(): readonly unknown[] {
    return ['test', this.test, 'body', this.body, 'orelse', this.orelse];
  }
}

/** @see sanskrit/Ast.java:274-295 at b066ee08c */
export class If extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly test: Expr,
    readonly body: Stmt[],
    readonly orelse: Stmt[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'If';
  }

  fields(): readonly unknown[] {
    return ['test', this.test, 'body', this.body, 'orelse', this.orelse];
  }
}

/** @see sanskrit/Ast.java:297-316 at b066ee08c */
export class Raise extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly exc: Expr | undefined,
    readonly cause: Expr | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Raise';
  }

  fields(): readonly unknown[] {
    return ['exc', this.exc, 'cause', this.cause];
  }
}

/** @see sanskrit/Ast.java:318-341 at b066ee08c */
export class Try extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly body: Stmt[],
    readonly handlers: ExceptHandler[],
    readonly orelse: Stmt[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Try';
  }

  fields(): readonly unknown[] {
    // 'finally' is rejected by the parser: finalbody is always empty
    return ['body', this.body, 'handlers', this.handlers, 'orelse', this.orelse, 'finalbody', []];
  }
}

/** @see sanskrit/Ast.java:343-362 at b066ee08c */
export class Assert extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly test: Expr,
    readonly msg: Expr | undefined,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Assert';
  }

  fields(): readonly unknown[] {
    return ['test', this.test, 'msg', this.msg];
  }
}

/** @see sanskrit/Ast.java:364-381 at b066ee08c */
export class Import extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly names: Alias[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'Import';
  }

  fields(): readonly unknown[] {
    return ['names', this.names];
  }
}

/**
 * `from module import name, name as asname`. The subset has no relative
 * import (level is always 0) and no `import *`.
 *
 * @see sanskrit/Ast.java:383-408 at b066ee08c
 */
export class ImportFrom extends Stmt {
  readonly level = 0;

  constructor(
    line: number,
    col: number,
    readonly module: string,
    readonly names: Alias[],
  ) {
    super(line, col);
  }

  type(): string {
    return 'ImportFrom';
  }

  fields(): readonly unknown[] {
    return ['module', this.module, 'names', this.names, 'level', this.level];
  }
}

/** Common part of {@link Global} and {@link Nonlocal}. @see sanskrit/Ast.java:410-423 at b066ee08c */
export abstract class NameDeclaration extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly names: string[],
  ) {
    super(line, col);
  }

  fields(): readonly unknown[] {
    return ['names', this.names];
  }
}

/** @see sanskrit/Ast.java:425-434 at b066ee08c */
export class Global extends NameDeclaration {
  type(): string {
    return 'Global';
  }
}

/** @see sanskrit/Ast.java:436-445 at b066ee08c */
export class Nonlocal extends NameDeclaration {
  type(): string {
    return 'Nonlocal';
  }
}

/** An expression used as a statement (CPython's `Expr` node). @see sanskrit/Ast.java:447-465 at b066ee08c */
export class ExprStmt extends Stmt {
  constructor(
    line: number,
    col: number,
    readonly value: Expr,
  ) {
    super(line, col);
  }

  type(): string {
    return 'Expr';
  }

  fields(): readonly unknown[] {
    return ['value', this.value];
  }
}

/** @see sanskrit/Ast.java:467-481 at b066ee08c */
export class Pass extends Stmt {
  type(): string {
    return 'Pass';
  }

  fields(): readonly unknown[] {
    return [];
  }
}

/** @see sanskrit/Ast.java:483-497 at b066ee08c */
export class Break extends Stmt {
  type(): string {
    return 'Break';
  }

  fields(): readonly unknown[] {
    return [];
  }
}

/** @see sanskrit/Ast.java:499-513 at b066ee08c */
export class Continue extends Stmt {
  type(): string {
    return 'Continue';
  }

  fields(): readonly unknown[] {
    return [];
  }
}
