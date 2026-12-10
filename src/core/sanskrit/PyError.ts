/**
 * A Python exception travelling through host code. Java builds it with no
 * stack trace (`super(null, null, false, false)`): the constructor sets V8's
 * `Error.stackTraceLimit` to 0 around `super()` (restored before the
 * constructor returns, so nothing outlives it; other engines ignore the
 * property and capture as before).
 *
 * `message` is computed on read, as Java's `getMessage()` is: one accessor on
 * `PyError.prototype`, defined after the class (TS does not allow an accessor
 * to override `Error.message`, which is a property).
 *
 * @see sanskrit/PyError.java:7-89 at b066ee08c
 */
import type { PyException } from './PyException.js';
import { PyOps } from './PyOps.js';

/** The most frames a traceback keeps (PyError.java:57). */
const MAX_FRAMES = 50;

export class PyError extends Error {
  /** The exception carried (Java `transient final exc`). */
  readonly exc: PyException;
  private readonly frames: string[] = [];
  private file: string | undefined;
  private line = 0;

  /**
   * True for the error of a bare raise, or of a handler that does not match:
   * the frame it is in already has its entry in the traceback, which must not
   * get another one.
   */
  reraised = false;

  /**
   * An error that carries the exception, with the traceback the exception has
   * if it was caught before.
   *
   * @see sanskrit/PyError.java:22-32 at b066ee08c
   */
  constructor(exc: PyException) {
    // Code review: PyError writes the global Error.stackTraceLimit on every raise; a frozen Error (hardened realm) would make that assignment throw. Revisit if the engine is embedded where Error is frozen.
    const limit = Error.stackTraceLimit;
    Error.stackTraceLimit = 0;
    try {
      super();
    } finally {
      Error.stackTraceLimit = limit;
    }
    this.exc = exc;
    const before = exc.traceback;
    if (before !== undefined) {
      this.frames.push(...before.frames);
      this.file = before.file;
      this.line = before.line;
    }
  }

  /**
   * The error of a raise that continues the traceback of the exception
   * without a new entry for the frame.
   *
   * @see sanskrit/PyError.java:34-39 at b066ee08c
   */
  static reraise(exc: PyException): PyError {
    const e = new PyError(exc);
    e.reraised = true;
    return e;
  }

  /** The file name of the innermost Python frame (where the exception was raised), or `undefined`. */
  getFile(): string | undefined {
    return this.file;
  }

  /** The line, in {@link PyError.getFile}, of the innermost Python frame; 0 if there is none. */
  getLine(): number {
    return this.line;
  }

  /** @see sanskrit/PyError.java:51-59 at b066ee08c */
  addFrame(file: string, line: number, fn: string): void {
    if (this.frames.length === 0) {
      // frames are added from the innermost one outwards
      this.file = file;
      this.line = line;
    }
    if (this.frames.length < MAX_FRAMES) this.frames.push(`  File "${file}", line ${line}, in ${fn}`);
  }

  /**
   * The name of the exception class, as CPython's traceback prints it:
   * "ValueError", "MyError" for a class of the diagram, "palette.MyError" for
   * a class of a module.
   */
  typeName(): string {
    return this.exc.type.reportName();
  }

  /** The text of the exception, as `str(e)` gives it. */
  text(): string {
    return PyOps.excText(this.exc);
  }

  /** @see sanskrit/PyError.java:75-88 at b066ee08c */
  getMessage(): string {
    let sb = '';
    if (this.frames.length > 0) {
      sb += 'Traceback (most recent call last):\n';
      for (let i = this.frames.length - 1; i >= 0; i--) sb += `${this.frames[i]}\n`;
    }
    sb += this.typeName();
    const t = this.text();
    if (t.length > 0) sb += `: ${t}`;
    return sb;
  }
}

// Code review: PyError.message runs the exception's __str__/__repr__ through the interpreter on every read, so a host
// that logs or stringifies a PyError can re-enter Python and throw. Revisit if a host catch site reads err.message of
// a PyError instead of going through translate().
Object.defineProperty(PyError.prototype, 'message', {
  get(this: PyError): string {
    return this.getMessage();
  },
  configurable: true,
});
