/**
 * A compiled function body, or a whole module.
 *
 * @see sanskrit/Code.java:3-127 at b066ee08c
 */
import { javaDoubleToString } from '../java-number-format.js';
import { Builtin } from './Builtin.js';
import { ARG_SHIFT, Op, OPCODE_MASK } from './Op.js';
import { PyFloat } from './PyFloat.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';

/**
 * The twenty-one constructor parameters of Java's `Code` (Code.java:37-40) as
 * one object, in the same order; the hook allows five parameters (D4).
 *
 * @see sanskrit/Code.java:37-62 at b066ee08c
 */
export interface CodeInit {
  readonly name: string;
  readonly filename: string;
  readonly code: Int32Array;
  readonly lines: Int32Array;
  readonly consts: unknown[];
  readonly names: string[];
  readonly nslots: number;
  readonly maxStack: number;
  readonly argcount: number;
  readonly kwonlycount: number;
  readonly varargsSlot: number;
  readonly kwargsSlot: number;
  readonly paramNames: string[];
  readonly firstFree: number;
  readonly nfree: number;
  readonly isModule: boolean;
  readonly excStart: Int32Array;
  readonly excEnd: Int32Array;
  readonly excHandler: Int32Array;
  readonly excDepth: Int32Array;
  readonly slotNames: (string | undefined)[];
}

/** The instructions whose argument indexes `names` (Code.java:83-91). */
const NAME_OPERAND: ReadonlySet<number> = new Set([
  Op.LOAD_GLOBAL,
  Op.STORE_GLOBAL,
  Op.DELETE_GLOBAL,
  Op.DELETE_GLOBAL_Q,
  Op.LOAD_ATTR,
  Op.STORE_ATTR,
  Op.DELETE_ATTR,
  Op.IMPORT,
]);

/** The instructions whose argument is a slot of the frame (Code.java:93-102). */
const SLOT_OPERAND: ReadonlySet<number> = new Set([
  Op.LOAD_FAST,
  Op.STORE_FAST,
  Op.DELETE_FAST,
  Op.DELETE_FAST_Q,
  Op.DELETE_CELL_Q,
  Op.LOAD_CELL,
  Op.STORE_CELL,
  Op.DELETE_CELL,
  Op.LOAD_CLOSURE,
  Op.MAKE_CELL,
]);

/** The text of the instruction-listing columns (Code.java:77): `%4d  line %-4d %-20s`. */
function column(text: string, width: number, right: boolean): string {
  return right ? text.padStart(width) : text.padEnd(width);
}

export class Code {
  readonly name: string;
  readonly filename: string;
  /**
   * The instructions: the opcode in the low 8 bits, the argument above it.
   * An `Int32Array`, so that `op | (arg << 8)` wraps as Java's `int` does
   * (an argument above 0x7FFFFF makes the word negative; `>>> 8` reads it back).
   */
  readonly code: Int32Array;
  /** The source line of each instruction. */
  readonly lines: Int32Array;
  readonly consts: unknown[];
  readonly names: string[];
  /** Number of slots of a frame: variables, then free variables, then temporaries. */
  readonly nslots: number;
  readonly maxStack: number;
  /** Positional parameters (they come first among the slots). */
  readonly argcount: number;
  /** Keyword-only parameters (the slots after the positional ones). */
  readonly kwonlycount: number;
  /** The slot of `*args`, or -1. */
  readonly varargsSlot: number;
  /** The slot of `**kwargs`, or -1. */
  readonly kwargsSlot: number;
  /** Names of the positional and keyword-only parameters. */
  readonly paramNames: string[];
  /** First slot that receives a cell of the closure. */
  readonly firstFree: number;
  /** The number of cells of the closure. */
  readonly nfree: number;
  readonly isModule: boolean;
  /** Exception table: instructions in [start, end) are protected by the handler. */
  readonly excStart: Int32Array;
  readonly excEnd: Int32Array;
  readonly excHandler: Int32Array;
  readonly excDepth: Int32Array;
  /** Names of the variable slots (`undefined` for a temporary), for messages and the disassembler. */
  readonly slotNames: (string | undefined)[];

  /** @see sanskrit/Code.java:37-62 at b066ee08c */
  constructor(init: CodeInit) {
    this.name = init.name;
    this.filename = init.filename;
    this.code = init.code;
    this.lines = init.lines;
    this.consts = init.consts;
    this.names = init.names;
    this.nslots = init.nslots;
    this.maxStack = init.maxStack;
    this.argcount = init.argcount;
    this.kwonlycount = init.kwonlycount;
    this.varargsSlot = init.varargsSlot;
    this.kwargsSlot = init.kwargsSlot;
    this.paramNames = init.paramNames;
    this.firstFree = init.firstFree;
    this.nfree = init.nfree;
    this.isModule = init.isModule;
    this.excStart = init.excStart;
    this.excEnd = init.excEnd;
    this.excHandler = init.excHandler;
    this.excDepth = init.excDepth;
    this.slotNames = init.slotNames;
  }

  /**
   * Human readable listing of the code, for debugging and tests.
   *
   * @see sanskrit/Code.java:64-69 at b066ee08c
   */
  disassemble(): string {
    const sb: string[] = [];
    this.disassembleInto(sb, '');
    return sb.join('');
  }

  /** @see sanskrit/Code.java:71-116 at b066ee08c */
  private disassembleInto(sb: string[], indent: string): void {
    sb.push(`${indent}code ${this.name} (slots=${this.nslots}, stack=${this.maxStack}, args=${this.argcount})\n`);
    for (let i = 0; i < this.code.length; i++) {
      const word = this.code[i]!;
      const op = word & OPCODE_MASK;
      const arg = word >>> ARG_SHIFT;
      const where = `${column(String(i), 4, true)}  line ${column(String(this.lines[i]), 4, false)} `;
      sb.push(`${indent}${where}${column(Op.NAMES[op] ?? String(op), 20, false)}${arg}${this.operandNote(op, arg)}\n`);
    }
    for (let i = 0; i < this.excStart.length; i++) {
      sb.push(
        `${indent}  except [${this.excStart[i]}, ${this.excEnd[i]}) -> ${this.excHandler[i]} depth ${this.excDepth[i]}\n`,
      );
    }
    for (const c of this.consts) if (c instanceof Code) c.disassembleInto(sb, `${indent}    `);
  }

  /** The parenthesised note after the argument of an instruction that names something (Code.java:79-107). */
  private operandNote(op: number, arg: number): string {
    if (op === Op.LOAD_CONST) return `  (${Code.describe(this.consts[arg])})`;
    if (NAME_OPERAND.has(op)) return `  (${this.names[arg]})`;
    if (SLOT_OPERAND.has(op)) return `  (${this.slotNames[arg] ?? '?'})`;
    return '';
  }

  /**
   * `String.valueOf` of a constant, for the listing. A Java `Integer` is a
   * `number`, a `Double` a `PyFloat`.
   *
   * @see sanskrit/Code.java:118-126 at b066ee08c
   */
  private static describe(c: unknown): string {
    if (c instanceof Code) return `<code ${c.name}>`;
    if (PyStr.is(c)) return `'${PyStr.text(c)}'`;
    if (c instanceof Builtin) return `<built-in function ${c.name}>`;
    if (c instanceof PyFloat) return javaDoubleToString(c.v);
    // `Object.toString` of a tuple: the class name and the hash code in hex (PyTuple has no toString)
    if (c instanceof PyTuple) return `sanskrit.PyTuple@${(c.hashCode() >>> 0).toString(16)}`;
    return String(c);
  }
}
