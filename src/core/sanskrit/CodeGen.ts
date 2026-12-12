/**
 * Compiles the syntax tree of a module to {@link Code}, one function at a time.
 *
 * `CodeGen.java` is 1176 lines; the port is this file (emission, labels,
 * constants and names, `finish`), `CodeGen-defs.ts` (modules, functions,
 * comprehensions, classes), `CodeGen-statements.ts` and
 * `CodeGen-expressions.ts` (D1). The part files hold free functions taking the
 * `CodeGen`; the state they touch is public here (package-private in Java).
 *
 * @see sanskrit/CodeGen.java:9-1176 at b066ee08c
 */
import { doubleToRawLongBits } from '../double-bits.js';
import type * as Ast from './Ast.js';
import { Code } from './Code.js';
import type { Entry, Label, Loop } from './CodeGen-labels.js';
import { genModule } from './CodeGen-defs.js';
import { javaStringHashCode } from './java-hash.js';
import { javaEquals, javaHashCode, type JavaObject } from './java-object.js';
import { JavaLinkedHashMap } from './JavaLinkedHashMap.js';
import type { Node } from './Node.js';
import { ARG_SHIFT, MAX_ARG, Op, OPCODE_MASK } from './Op.js';
import { PyFloat } from './PyFloat.js';
import { PyStr } from './PyStr.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Resolver } from './Resolver.js';
import { MODULE_SCOPE_NAME, Scope } from './Scope.js';

/** The initial length of the instruction arrays (CodeGen.java:46-47). */
const INITIAL_CAPACITY = 64;

/**
 * The key of the constant table: Java's `List.of(c.getClass(), key)` with
 * `List.equals` semantics (CodeGen.java:147-162). `cls` is the JS constructor
 * (`Number` for an `Integer`, `String`, `Boolean`, `PyFloat` for a `Double`,
 * `PyTuple`, `Code`...), `key` the value itself, or for a `Double` its raw
 * bits, as a `bigint`, so that `0.0` and `-0.0` stay apart and NaN equals NaN.
 *
 * @see sanskrit/CodeGen.java:147-162 at b066ee08c
 */
class ConstKey implements JavaObject {
  constructor(
    readonly cls: unknown,
    readonly key: unknown,
  ) {}

  equals(other: unknown): boolean {
    return other instanceof ConstKey && this.cls === other.cls && javaEquals(this.key, other.key);
  }

  /** The hash is not observable (the table is only read by `get`/`put`); the class contributes nothing. */
  hashCode(): number {
    return typeof this.key === 'bigint' ? javaStringHashCode(this.key.toString()) : javaHashCode(this.key);
  }
}

export class CodeGen {
  /** The names of the code being compiled. */
  readonly scope: Scope;
  /** The name of the code (Java field `name`; the method of that name is {@link CodeGen.name}). */
  private readonly codeName: string;
  readonly filename: string;
  private code = new Int32Array(INITIAL_CAPACITY);
  private lines = new Int32Array(INITIAL_CAPACITY);
  /** The number of instructions emitted. */
  size = 0;
  /** The source line the next instruction is attributed to. */
  line = 1;
  private readonly consts: unknown[] = [];
  private readonly constIndex = new JavaLinkedHashMap<ConstKey, number>(
    (k) => k.hashCode(),
    (a, b) => a.equals(b),
  );
  private readonly names: string[] = [];
  /** Lookup only (CodeGen.java:53 is a `HashMap`, never iterated), so a `Map`. */
  private readonly nameIndex = new Map<string, number>();
  /** The stack depth after the last instruction emitted. */
  depth = 0;
  maxDepth = 0;
  /** False after an instruction that does not fall through, until a label is bound. */
  reachable = true;
  /** Slots of the frame, temporaries included. */
  nslots: number;
  readonly entries: Entry[] = [];
  readonly loops: Loop[] = [];
  readonly handlerTemps: number[] = [];
  private result: Code | undefined;
  /** The innermost class around this code, for the mangling of private names; `undefined` outside classes. */
  className: string | undefined;

  /** @see sanskrit/CodeGen.java:65-70 at b066ee08c */
  constructor(scope: Scope, name: string, filename: string) {
    this.scope = scope;
    this.codeName = name;
    this.filename = filename;
    this.nslots = scope.nslots;
  }

  /**
   * Compiles a Module node.
   *
   * @see sanskrit/CodeGen.java:11-17 at b066ee08c
   */
  static compile(module: Ast.Module, filename: string): Code {
    const top = Resolver.resolve(module);
    const g = new CodeGen(top, MODULE_SCOPE_NAME, filename);
    genModule(g, module);
    return g.finish();
  }

  /** @see sanskrit/CodeGen.java:72-74 at b066ee08c */
  static error(message: string, at: Node): PySyntaxError {
    return new PySyntaxError(message, at.line, at.col);
  }

  // ------------------------------------------------------------ emission

  /**
   * Appends an instruction, unless the code is unreachable.
   *
   * @see sanskrit/CodeGen.java:78-95 at b066ee08c
   */
  emit(op: number, arg = 0): void {
    if (!this.reachable) return;
    if (arg < 0 || arg > MAX_ARG) throw new PySyntaxError('program too large', this.line, 0);
    if (this.size === this.code.length) this.grow();
    this.code[this.size] = op | (arg << ARG_SHIFT);
    this.lines[this.size] = this.line;
    this.size++;
    this.depth += Op.effect(op, arg);
    if (this.depth > this.maxDepth) this.maxDepth = this.depth;
    if (op === Op.RETURN || op === Op.RAISE || op === Op.RERAISE) this.reachable = false;
  }

  /** The `Arrays.copyOf(code, size * 2)` of `emit` (CodeGen.java:83-86). */
  private grow(): void {
    const code = new Int32Array(this.size * 2);
    code.set(this.code);
    this.code = code;
    const lines = new Int32Array(this.size * 2);
    lines.set(this.lines);
    this.lines = lines;
  }

  /**
   * The depth the stack has where a jump of kind `op` lands (CodeGen.java:105-114).
   *
   * @see sanskrit/CodeGen.java:104-114 at b066ee08c
   */
  private branchDepth(op: number): number {
    switch (op) {
      case Op.JUMP:
      case Op.JUMP_IF_FALSE_KEEP:
      case Op.JUMP_IF_TRUE_KEEP:
        return this.depth;
      default:
        return this.depth - 1;
    }
  }

  /**
   * Emits a jump to a label: backwards to a label already bound, or forwards,
   * to be patched when it is. Java's `IllegalStateException` for a stack depth
   * that differs between two jumps to one label is an `Error`.
   *
   * @see sanskrit/CodeGen.java:101-128 at b066ee08c
   */
  emitJump(op: number, l: Label): void {
    if (!this.reachable) return;
    const branch = this.branchDepth(op);
    if (l.depth < 0) l.depth = branch;
    else if (l.depth !== branch) {
      throw new Error(`stack depth mismatch at line ${this.line}: ${l.depth} / ${branch}`);
    }
    const at = this.size;
    if (l.pos >= 0) {
      this.emit(op, l.pos);
    } else {
      l.refs.push(at);
      this.emit(op, 0);
    }
    if (op === Op.JUMP) this.reachable = false;
  }

  /**
   * Binds a label to the next instruction and patches the jumps waiting for it.
   *
   * @see sanskrit/CodeGen.java:130-145 at b066ee08c
   */
  bind(l: Label): void {
    l.pos = this.size;
    if (this.reachable) {
      if (l.depth < 0) l.depth = this.depth;
      else if (l.depth !== this.depth) {
        throw new Error(`stack depth mismatch binding label at line ${this.line}: ${l.depth} / ${this.depth}`);
      }
    } else if (l.depth >= 0) {
      this.reachable = true;
      this.depth = l.depth;
    }
    for (const at of l.refs) this.code[at] = (this.code[at]! & OPCODE_MASK) | (l.pos << ARG_SHIFT);
    l.refs.length = 0;
  }

  /**
   * The index of a constant in the table, adding it if it is new. Two
   * constants are one if they have the same class and are equal; a float is
   * identified by its bits.
   *
   * @see sanskrit/CodeGen.java:147-162 at b066ee08c
   */
  constant(c: unknown): number {
    const key = c instanceof PyFloat ? doubleToRawLongBits(c.v) : c; // CodeGen.java:150
    // `getClass()`: the constructor of the value, boxed for a primitive
    const k = new ConstKey((Object(c) as { constructor: unknown }).constructor, key);
    let i = this.constIndex.get(k);
    if (i === undefined) {
      i = this.consts.length;
      // a str constant is a value of the program: a PyStr
      this.consts.push(typeof c === 'string' ? PyStr.of(c) : c);
      this.constIndex.put(k, i);
    }
    return i;
  }

  /**
   * The index of a name in the table of names, adding it if it is new.
   *
   * @see sanskrit/CodeGen.java:164-172 at b066ee08c
   */
  name(n: string): number {
    let i = this.nameIndex.get(n);
    if (i === undefined) {
      i = this.names.length;
      this.names.push(n);
      this.nameIndex.set(n, i);
    }
    return i;
  }

  /** @see sanskrit/CodeGen.java:174-176 at b066ee08c */
  loadConst(c: unknown): void {
    this.emit(Op.LOAD_CONST, this.constant(c));
  }

  /** A new temporary slot (CodeGen.java:178-180). */
  newTemp(): number {
    return this.nslots++;
  }

  /** Attributes the next instructions to the line of a node (CodeGen.java:182-184). */
  at(n: Node): void {
    this.line = n.line;
  }

  // ------------------------------------------------------------ names

  /** @see sanskrit/CodeGen.java:188-200 at b066ee08c */
  loadName(n: string): void {
    switch (this.scope.kindOf(n)) {
      case Scope.K_GLOBAL:
        this.emit(Op.LOAD_GLOBAL, this.name(n));
        break;
      case Scope.K_LOCAL:
        this.emit(Op.LOAD_FAST, this.scope.slotOf(n));
        break;
      default:
        this.emit(Op.LOAD_CELL, this.scope.slotOf(n));
        break;
    }
  }

  /** @see sanskrit/CodeGen.java:202-214 at b066ee08c */
  storeName(n: string): void {
    switch (this.scope.kindOf(n)) {
      case Scope.K_GLOBAL:
        this.emit(Op.STORE_GLOBAL, this.name(n));
        break;
      case Scope.K_LOCAL:
        this.emit(Op.STORE_FAST, this.scope.slotOf(n));
        break;
      default:
        this.emit(Op.STORE_CELL, this.scope.slotOf(n));
        break;
    }
  }

  /**
   * @param quiet the name is unbound at the end of an "except ... as name", it
   *   is not an error if it is already.
   * @see sanskrit/CodeGen.java:216-233 at b066ee08c
   */
  deleteName(n: string, quiet = false): void {
    switch (this.scope.kindOf(n)) {
      case Scope.K_GLOBAL:
        this.emit(quiet ? Op.DELETE_GLOBAL_Q : Op.DELETE_GLOBAL, this.name(n));
        break;
      case Scope.K_LOCAL:
        this.emit(quiet ? Op.DELETE_FAST_Q : Op.DELETE_FAST, this.scope.slotOf(n));
        break;
      default:
        this.emit(quiet ? Op.DELETE_CELL_Q : Op.DELETE_CELL, this.scope.slotOf(n));
        break;
    }
  }

  // ------------------------------------------------------------ result

  /**
   * Resolves the exception table and builds the {@link Code}; the second call
   * gives the first result.
   *
   * @see sanskrit/CodeGen.java:450-481 at b066ee08c
   */
  finish(): Code {
    if (this.result !== undefined) return this.result;
    const live = this.entries.filter((e) => e.end > e.start && e.handler.pos >= 0);
    const nparams = this.scope.argcount + this.scope.kwonlycount;
    const s = this.scope;
    this.result = new Code({
      name: this.codeName,
      filename: this.filename,
      code: this.code.slice(0, this.size),
      lines: this.lines.slice(0, this.size),
      consts: [...this.consts],
      names: [...this.names],
      nslots: this.nslots,
      maxStack: this.maxDepth + 1,
      argcount: s.argcount,
      kwonlycount: s.kwonlycount,
      varargsSlot: s.varargs === undefined ? -1 : s.slotOf(s.varargs),
      kwargsSlot: s.kwargs === undefined ? -1 : s.slotOf(s.kwargs),
      paramNames: s.params.slice(0, nparams),
      firstFree: s.firstFree,
      nfree: s.freeNames.size,
      isModule: s.kind === Scope.MODULE,
      excStart: Int32Array.from(live, (e) => e.start),
      excEnd: Int32Array.from(live, (e) => e.end),
      excHandler: Int32Array.from(live, (e) => e.handler.pos),
      excDepth: Int32Array.from(live, (e) => e.depth),
      slotNames: this.finish_slotNames(),
    });
    return this.result;
  }

  /** The names of the slots; a temporary has none (CodeGen.java:467-469). */
  private finish_slotNames(): (string | undefined)[] {
    const slotNames = new Array<string | undefined>(this.nslots).fill(undefined);
    this.scope.slotNames.forEach((n, i) => {
      slotNames[i] = n;
    });
    return slotNames;
  }
}
