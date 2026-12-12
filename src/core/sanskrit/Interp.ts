/**
 * The interpreter: runs compiled code on a stack machine. One instance holds
 * the global variables, the output sink and the limits of one program.
 *
 * Port notes. Java's `Output` and `Clock` interfaces are a function and the
 * render clock of `src/core/clock.ts` (D6; `currentTimeMillis` reads its
 * `nowMillis`). The loop `run` and its `switch` live in `Interp-run.ts` as a
 * handler table (D4); the fields it reads and writes (`steps`, `maxSteps`,
 * `pcs`, `hbase`, ...) are public for that reason. Java's package-private
 * members are public here, as TS has no package scope. The Java parameters
 * `(src, off, n, kwn, kwv)` are `(src, off, n, kw)` with `kw` a {@link KwArgs}
 * (the hook allows five parameters).
 *
 * `StackOverflowError` (Interp.java:435) is a JS `RangeError` for a call stack
 * that is too deep; see {@link isStackOverflow}.
 *
 * @see sanskrit/Interp.java:11-1086 at b066ee08c
 */
import { DEFAULT_CLOCK, type Clock } from '../clock.js';
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { Builtins } from './Builtins.js';
import type { Cell } from './Cell.js';
import type { Code } from './Code.js';
import { CodeGen } from './CodeGen.js';
import { ExecutionLimitError } from './ExecutionLimitError.js';
import { arraycopy, bind, type KwArgs } from './Interp-bind.js';
import { isCallable } from './Interp-callable.js';
import { callBuiltin, callGeneric_target, instantiate_init, withSelf, asPyError } from './Interp-calls.js';
import { findHandler, type Frame } from './Interp-frame.js';
import { run } from './Interp-run.js';
import { Memory } from './Memory.js';
import { PyError } from './PyError.js';
import { PyException } from './PyException.js';
import { PyFunction } from './PyFunction.js';
import { PyInstance } from './PyInstance.js';
import type { PyModule } from './PyModule.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyParser } from './PyParser.js';
import { PyStr } from './PyStr.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';
import { INSTRUCTION_LIMIT_EXCEEDED, OUT_OF_MEMORY, RECURSION_EXCEEDED } from './limit-messages.js';

/** Receives what the program prints (Java `Interp.Output`). @see sanskrit/Interp.java:13-16 at b066ee08c */
export type Output = (text: string) => void;

/** The work counted as one step: items copied or compared, characters built or searched (Interp.java:45-46). */
const WORK_SHIFT = 6;
/** `pcs` and `hbase` have this many entries more than `maxDepth` (Interp.java:38,48,84-88). */
const DEPTH_SLACK = 2;
/** The default of `maxSteps` (Interp.java:34). */
const DEFAULT_MAX_STEPS = 200000000;
/** The default of `maxDepth` (Interp.java:36). */
const DEFAULT_MAX_DEPTH = 1000;

export class Interp {
  /**
   * The global variables. A Java `HashMap` that only `Memory.live` iterates, as
   * an order-free sum (journal row 11): a JS `Map`.
   *
   * @see sanskrit/Interp.java:23 at b066ee08c
   */
  readonly globals = new Map<string, unknown>();
  /** Lookup-only (journal row 11). @see sanskrit/Interp.java:24 at b066ee08c */
  readonly builtins = new Map<string, unknown>();
  /** Iterated only by `Memory.live` (journal row 11). @see sanskrit/Interp.java:25 at b066ee08c */
  readonly modules = new Map<string, PyModule>();
  private readonly out: Output;
  private clock: Clock;
  /** Steps counted so far (Java `long`; below 2^53, bounded by `maxSteps`). @see sanskrit/Interp.java:33 at b066ee08c */
  steps = 0;
  /** @see sanskrit/Interp.java:34 at b066ee08c */
  maxSteps = DEFAULT_MAX_STEPS;
  /** The call depth. @see sanskrit/Interp.java:35 at b066ee08c */
  depth = 0;
  private maxDepth = DEFAULT_MAX_DEPTH;
  /**
   * `pcs[d]` is the next instruction of the frame at call depth `d`, kept for
   * the exception handlers.
   *
   * @see sanskrit/Interp.java:37-38 at b066ee08c
   */
  pcs = new Int32Array(DEFAULT_MAX_DEPTH + DEPTH_SLACK);
  /**
   * The exceptions being handled, the innermost last: what a bare raise
   * re-raises.
   *
   * @see sanskrit/Interp.java:39-40 at b066ee08c
   */
  readonly handled: PyException[] = [];
  /**
   * The frames of the calls in progress, the innermost last: the roots of
   * `Memory.live`.
   *
   * @see sanskrit/Interp.java:41-42 at b066ee08c
   */
  readonly frames: unknown[][] = [];
  /** What the program held when it was last measured, and what it has created since (Java `long`s). @see sanskrit/Interp.java:43-44 at b066ee08c */
  private liveAtMark = 0;
  private sinceMark = 0;
  /** `hbase[d]` is the size of `handled` when the frame at call depth `d` started. @see sanskrit/Interp.java:47-48 at b066ee08c */
  hbase = new Int32Array(DEFAULT_MAX_DEPTH + DEPTH_SLACK);

  /**
   * `clock` is the render clock (D6); standalone it is `DEFAULT_CLOCK`
   * (instant 0).
   *
   * @see sanskrit/Interp.java:50-54 at b066ee08c
   */
  constructor(out: Output, clock: Clock = DEFAULT_CLOCK) {
    // Code review: an Interp built without a clock reads a fixed instant 0 for time/datetime. Revisit if Interp is
    // ever constructed outside PythonRunner and needs real time.
    this.out = out;
    this.clock = clock;
    Builtins.install(this);
    this.globals.set('__name__', PyStr.of('__main__'));
  }

  /**
   * Makes a module importable (`import name`). Done by the host, before
   * running anything.
   *
   * @see sanskrit/Interp.java:56-59 at b066ee08c
   */
  addModule(m: PyModule): void {
    this.modules.set(m.name, m);
  }

  /**
   * A builtin module (math, json, or one added by `addModule`), or `undefined`.
   *
   * @see sanskrit/Interp.java:61-64 at b066ee08c
   */
  getModule(name: string): PyModule | undefined {
    return this.modules.get(name);
  }

  /**
   * Defines a global variable: a module, or a member of a module such as
   * `PyModule.get`.
   *
   * @see sanskrit/Interp.java:66-69 at b066ee08c
   */
  setGlobal(name: string, value: unknown): void {
    this.globals.set(name, value);
  }

  /**
   * Replaces the clock, e.g. by a fixed one for deterministic tests.
   *
   * @see sanskrit/Interp.java:71-74 at b066ee08c
   */
  setClock(clock: Clock): void {
    this.clock = clock;
  }

  /** @see sanskrit/Interp.java:76-78 at b066ee08c */
  currentTimeMillis(): number {
    return this.clock.nowMillis();
  }

  /** @see sanskrit/Interp.java:80-82 at b066ee08c */
  setMaxSteps(n: number): void {
    this.maxSteps = n;
  }

  /** @see sanskrit/Interp.java:84-89 at b066ee08c */
  setMaxDepth(n: number): void {
    this.maxDepth = n;
    this.pcs = new Int32Array(n + DEPTH_SLACK);
    this.hbase = new Int32Array(n + DEPTH_SLACK);
  }

  /**
   * Number of steps (backward jumps and calls) executed so far.
   *
   * @see sanskrit/Interp.java:90-93 at b066ee08c
   */
  getSteps(): number {
    return this.steps;
  }

  /** @see sanskrit/Interp.java:95-97 at b066ee08c */
  write(s: string): void {
    this.out(PyStr.external(s));
  }

  /** @see sanskrit/Interp.java:99-102 at b066ee08c */
  tick(): void {
    if (++this.steps > this.maxSteps) throw new ExecutionLimitError(INSTRUCTION_LIMIT_EXCEEDED);
  }

  /**
   * Counts the work of one operation on a large value: n items or characters
   * copied, compared or searched are n >> WORK_SHIFT steps, so that the limit
   * on the steps bounds the time a program takes, whatever the size of its
   * values. `n` is a Java `long` that stays far below 2^53 (sizes are below
   * 2^26, a sort counts `n * 25`), and it is never negative, so the shift is
   * a floor division (D5; JS `>>` would cut `n` to 32 bits).
   *
   * @see sanskrit/Interp.java:104-114 at b066ee08c
   */
  work(n: number): void {
    if (n >= 1 << WORK_SHIFT) {
      this.steps += Math.floor(n / (1 << WORK_SHIFT));
      if (this.steps > this.maxSteps) throw new ExecutionLimitError(INSTRUCTION_LIMIT_EXCEEDED);
    }
  }

  /**
   * Counts the units of memory (`Memory`) of what the program creates;
   * MemoryError when it holds too much.
   *
   * @see sanskrit/Interp.java:116-127 at b066ee08c
   */
  allocated(units: number): void {
    this.sinceMark += units;
    if (this.liveAtMark + this.sinceMark > Memory.MAX) {
      const live = Memory.live(this);
      if (live > Memory.MAX_LIVE) throw PyOps.err(Types.MEMORY_ERROR, OUT_OF_MEMORY);
      this.liveAtMark = live;
      this.sinceMark = units;
    }
  }

  /**
   * Counts a value an operation has just made: the work to make it and its
   * memory.
   *
   * @see sanskrit/Interp.java:129-137 at b066ee08c
   */
  made<T>(v: T): T {
    const w = Memory.weight(v);
    if (w !== 0) {
      this.work(PyOps.size(v));
      this.allocated(w);
    }
    return v;
  }

  /**
   * Compiles a program.
   *
   * @see sanskrit/Interp.java:139-142 at b066ee08c
   */
  static compile(source: string, filename: string): Code {
    return CodeGen.compile(PyParser.parse(source), filename);
  }

  /**
   * Compiles and runs a program in this interpreter's global scope (Java
   * `run(String, String)`), or runs compiled code (Java `run(Code)`).
   *
   * @see sanskrit/Interp.java:144-153 at b066ee08c
   */
  run(source: string, filename: string): void;
  run(code: Code): void;
  run(program: string | Code, filename?: string): void {
    if (typeof program === 'string') {
      this.run(Interp.compile(program, filename as string));
      return;
    }
    const frame: unknown[] = new Array<unknown>(program.nslots + program.maxStack).fill(undefined);
    this.execute(program, frame, this.globals);
  }

  /**
   * The value of a global variable converted for display, or `undefined` if it
   * is not defined.
   *
   * @see sanskrit/Interp.java:155-159 at b066ee08c
   */
  getGlobalAsString(name: string): string | undefined {
    const v = this.globals.get(name);
    return v === undefined ? undefined : PyStr.external(PyOps.str(v));
  }

  // ------------------------------------------------------------ host API

  /**
   * Calls a Python callable from the host, with positional arguments and
   * keyword arguments (Python values; `kwargs` may be `undefined`). A Python
   * exception is thrown as a {@link PyError}; the call counts against the
   * limits. The keyword arguments keep the order of the `Map`: a Java
   * `HashMap` from the host has its own order (journal row 11, T21).
   *
   * @see sanskrit/Interp.java:161-182 at b066ee08c
   */
  callFunction(fn: unknown, args: unknown[], kwargs: ReadonlyMap<string, unknown> | undefined): unknown {
    let kw: KwArgs | undefined;
    if (kwargs !== undefined && kwargs.size !== 0) {
      kw = { names: [...kwargs.keys()], values: [...kwargs.values()] };
    }
    return this.callGeneric(fn, args, 0, args.length, kw);
  }

  /**
   * True for what Python's `callable()` accepts.
   *
   * @see sanskrit/Interp.java:184-188 at b066ee08c
   */
  static isCallable(v: unknown): boolean {
    return isCallable(v);
  }

  /**
   * The `__name__` of a function, a builtin function or a method; `undefined`
   * for anything else.
   *
   * @see sanskrit/Interp.java:190-199 at b066ee08c
   */
  static functionName(v: unknown): string | undefined {
    if (v instanceof PyFunction) return v.code.name;
    if (v instanceof Builtin) return v.name;
    if (v instanceof BoundMethod) return v.name();
    return undefined;
  }

  /**
   * True for the Python value None.
   *
   * @see sanskrit/Interp.java:201-204 at b066ee08c
   */
  static isNone(v: unknown): boolean {
    return v === PyNone.NONE;
  }

  /**
   * `str(v)`, for the host.
   *
   * @see sanskrit/Interp.java:206-209 at b066ee08c
   */
  static str(v: unknown): string {
    return PyStr.external(PyOps.str(v));
  }

  // ------------------------------------------------------------ calls

  /** @see sanskrit/Interp.java:212-214 at b066ee08c */
  call(f: unknown, ...args: unknown[]): unknown {
    return this.callGeneric(f, args, 0, args.length, undefined);
  }

  /**
   * Calls anything callable with `n` positional arguments from `src[off]` and
   * the keyword arguments `kw`.
   *
   * @see sanskrit/Interp.java:216-261 at b066ee08c
   */
  callGeneric(fn: unknown, src: unknown[], off: number, n: number, kw: KwArgs | undefined): unknown {
    if (fn instanceof PyFunction) return this.invoke(fn, src, off, n, kw);
    if (fn instanceof BoundMethod && fn.function !== undefined) {
      return this.invoke(fn.function, withSelf(fn.self, src, off, n), 0, n + 1, kw);
    }
    if (fn instanceof PyType && fn.isClass()) return this.instantiate(fn, src, off, n, kw);
    const [b, args] = callGeneric_target(fn, src, off, n);
    this.tick();
    const r = callBuiltin(this, b, args, kw);
    if (r === undefined) return PyNone.NONE;
    // what a builtin returns may be new: its memory is counted (its work is counted by the builtin)
    this.allocated(Memory.weight(r));
    return r;
  }

  /**
   * Calls a class of the program: creates the instance, then runs `__init__`
   * on it.
   *
   * @see sanskrit/Interp.java:270-313 at b066ee08c
   */
  private instantiate(t: PyType, src: unknown[], off: number, n: number, kw: KwArgs | undefined): unknown {
    let self: unknown;
    if (t.exception) {
      // as BaseException.__new__ does, the arguments of the call are the args of the exception
      const args = src.slice(off, off + n);
      self = new PyException(t, args);
    } else {
      self = new PyInstance(t);
    }
    this.allocated(Memory.ATTR);
    instantiate_init(this, t, self, { src, off, n }, kw);
    return self;
  }

  /**
   * Runs a function of the program: a new frame with the arguments bound.
   *
   * @see sanskrit/Interp.java:315-326 at b066ee08c
   */
  invoke(fn: PyFunction, src: unknown[], off: number, n: number, kw: KwArgs | undefined): unknown {
    const c = fn.code;
    const f: unknown[] = new Array<unknown>(c.nslots + c.maxStack).fill(undefined);
    if (kw === undefined && n === c.argcount && c.varargsSlot < 0 && c.kwargsSlot < 0 && c.kwonlycount === 0) {
      arraycopy(src, off, f, 0, n);
    } else {
      bind(fn, f, { src, off, n }, kw);
    }
    // MAKE_FUNCTION gives a function a closure exactly when its code has free variables (CodeGen.java makeFunction)
    if (c.nfree > 0) arraycopy(fn.closure as Cell[], 0, f, c.firstFree, c.nfree);
    this.tick();
    return this.execute(c, f, fn.globals);
  }

  // ------------------------------------------------------------ the loop

  /**
   * Runs a frame. The interpreter loop (`run`) is kept out of any try block
   * (entering one is slow on TeaVM C): this method has the only one, once per
   * call, and re-enters the loop at the handler after an exception.
   *
   * @see sanskrit/Interp.java:413-460 at b066ee08c
   */
  execute(code: Code, f: unknown[], globals: Map<string, unknown>): unknown {
    // Code review: maxDepth bounds Python frames, not JS frames (about 6 JS frames per call), so on a small-stack host
    // RecursionError can fire at a host-dependent depth. Revisit if maxDepth is raised or a small-stack host is
    // supported.
    if (this.depth >= this.maxDepth) throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED);
    const d = ++this.depth;
    const nframes = this.frames.length;
    this.frames.push(f);
    const hb = this.handled.length;
    this.hbase[d] = hb;
    const fr: Frame = { code, f, globals, pc: 0, sp: code.nslots, level: d };
    try {
      for (;;) {
        let e: PyError;
        try {
          return run(this, fr);
        } catch (err) {
          e = asPyError(err);
        }
        this.execute_unwind(fr, e);
      }
    } finally {
      // Java's truncateHandled / frames.remove / depth = d - 1 as absolute stores with no call: a RangeError of a full
      // JS stack, thrown by a call here, would skip the rest and leave frames behind
      if (this.handled.length > hb) this.handled.length = hb;
      this.frames.length = nframes;
      this.depth = d - 1;
    }
  }

  /**
   * What `execute` does with the error of the loop: adds the traceback entry,
   * and either rethrows `e` or points the frame at its handler.
   *
   * @see sanskrit/Interp.java:441-453 at b066ee08c
   */
  private execute_unwind(fr: Frame, e: PyError): void {
    const code = fr.code;
    const fault = (this.pcs[fr.level] as number) - 1;
    const h = findHandler(code, fault);
    // the frame has an entry in the traceback, as CPython adds one when the error goes through it,
    // caught or not; a bare raise adds none, the entry of the first raise is there
    if (!e.reraised) e.addFrame(code.filename, code.lines[fault] as number, code.name);
    e.reraised = false;
    if (h < 0) throw e;
    e.exc.traceback = e;
    fr.sp = code.nslots + (code.excDepth[h] as number);
    fr.f[fr.sp++] = e.exc;
    fr.pc = code.excHandler[h] as number;
  }

  /** @see sanskrit/Interp.java:462-465 at b066ee08c */
  truncateHandled(size: number): void {
    while (this.handled.length > size) this.handled.pop();
  }

  /**
   * The error `raise v` raises.
   *
   * @see sanskrit/Interp.java:495-505 at b066ee08c
   */
  toRaise(v: unknown): PyError {
    if (v instanceof PyException) return new PyError(v);
    if (v instanceof PyType && v.exception) {
      if (v.isClass()) return this.toRaise(this.instantiate(v, [], 0, 0, undefined));
      return new PyError(new PyException(v, []));
    }
    return PyOps.err(Types.TYPE_ERROR, 'exceptions must derive from BaseException');
  }
}
