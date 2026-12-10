/**
 * Instruction set of the stack machine. An instruction is one `int`: the
 * opcode in the low 8 bits, an unsigned 24-bit argument above it. Opcodes keep
 * their Java numeric values: `Interp` dispatches on `ins & 0xff`.
 *
 * @see sanskrit/Op.java:3-227 at b066ee08c
 */

/** The mask of the opcode in an instruction word: its low 8 bits (Interp.java:518, Code.java:75, CodeGen.java:143). */
export const OPCODE_MASK = 0xff;
/** The bits below the argument of an instruction word (Interp.java:517, CodeGen.java:87, Code.java:76). */
export const ARG_SHIFT = 8;
/** The largest argument an instruction holds: 24 bits (CodeGen.java:81). */
export const MAX_ARG = 0xffffff;
/** The mask of the operator in the argument of a binary op, below `Op.INPLACE` (Interp.java:643, :645). */
export const OPERATOR_MASK = 0xff;

/** `IS_OP` argument for `is not`, `CONTAINS_OP` argument for `not in` (Op.java:40, :42); 0 is `is` / `in`. */
export const IS_NOT = 1;
export const NOT_IN = 1;
/** `CALL_EX` argument bit: a dict of keyword arguments is on the stack (Op.java:72). */
export const CALL_EX_KWARGS = 1;
/** `MAKE_FUNCTION` argument bits: defaults tuple, keyword-only defaults dict, closure tuple (Op.java:74). */
export const MAKE_FUNCTION_DEFAULTS = 1;
export const MAKE_FUNCTION_KWDEFAULTS = 2;
export const MAKE_FUNCTION_CLOSURE = 4;
/** `FORMAT_VALUE` argument: bits 0-1 the conversion (0 none, 1 str, 2 repr, 3 ascii), bit 2 a spec (Op.java:84). */
export const FORMAT_CONVERSION_MASK = 3;
export const FORMAT_STR = 1;
export const FORMAT_REPR = 2;
export const FORMAT_ASCII = 3;
export const FORMAT_SPEC = 4;

export class Op {
  private constructor() {}

  /** @see sanskrit/Op.java:11 at b066ee08c */
  static readonly NOP = 0;
  /** @see sanskrit/Op.java:12 at b066ee08c */
  static readonly POP = 1;
  /** @see sanskrit/Op.java:13 at b066ee08c */
  static readonly DUP = 2;
  /** @see sanskrit/Op.java:14 at b066ee08c */
  static readonly DUP2 = 3;
  /** @see sanskrit/Op.java:15 at b066ee08c */
  static readonly ROT2 = 4;
  /** @see sanskrit/Op.java:16 at b066ee08c */
  static readonly ROT3 = 5;
  /** @see sanskrit/Op.java:18 at b066ee08c */
  static readonly LOAD_CONST = 6;
  /** @see sanskrit/Op.java:19 at b066ee08c */
  static readonly LOAD_FAST = 7;
  /** @see sanskrit/Op.java:20 at b066ee08c */
  static readonly STORE_FAST = 8;
  /** @see sanskrit/Op.java:21 at b066ee08c */
  static readonly DELETE_FAST = 9;
  /** @see sanskrit/Op.java:22 at b066ee08c */
  static readonly LOAD_CELL = 10;
  /** @see sanskrit/Op.java:23 at b066ee08c */
  static readonly STORE_CELL = 11;
  /** @see sanskrit/Op.java:24 at b066ee08c */
  static readonly DELETE_CELL = 12;
  /** @see sanskrit/Op.java:25 at b066ee08c */
  static readonly LOAD_CLOSURE = 13;
  /** @see sanskrit/Op.java:26 at b066ee08c */
  static readonly MAKE_CELL = 14;
  /** @see sanskrit/Op.java:27 at b066ee08c */
  static readonly LOAD_GLOBAL = 15;
  /** @see sanskrit/Op.java:28 at b066ee08c */
  static readonly STORE_GLOBAL = 16;
  /** @see sanskrit/Op.java:29 at b066ee08c */
  static readonly DELETE_GLOBAL = 17;
  /** @see sanskrit/Op.java:30 at b066ee08c */
  static readonly LOAD_ATTR = 18;
  /** Argument: the operator (BIN_*), plus INPLACE for augmented assignment.
   *
   * @see sanskrit/Op.java:32-33 at b066ee08c
   */
  static readonly BINARY_OP = 19;
  /** @see sanskrit/Op.java:34 at b066ee08c */
  static readonly UNARY_NEG = 20;
  /** @see sanskrit/Op.java:35 at b066ee08c */
  static readonly UNARY_POS = 21;
  /** @see sanskrit/Op.java:36 at b066ee08c */
  static readonly UNARY_INVERT = 22;
  /** @see sanskrit/Op.java:37 at b066ee08c */
  static readonly UNARY_NOT = 23;
  /** Argument: CMP_*.
   *
   * @see sanskrit/Op.java:38-39 at b066ee08c
   */
  static readonly COMPARE_OP = 24;
  /** Argument: 1 for "is not".
   *
   * @see sanskrit/Op.java:40-41 at b066ee08c
   */
  static readonly IS_OP = 25;
  /** Argument: 1 for "not in".
   *
   * @see sanskrit/Op.java:42-43 at b066ee08c
   */
  static readonly CONTAINS_OP = 26;
  /** @see sanskrit/Op.java:45 at b066ee08c */
  static readonly GETITEM = 27;
  /** @see sanskrit/Op.java:46 at b066ee08c */
  static readonly SETITEM = 28;
  /** @see sanskrit/Op.java:47 at b066ee08c */
  static readonly DELITEM = 29;
  /** @see sanskrit/Op.java:48 at b066ee08c */
  static readonly BUILD_SLICE = 30;
  /** @see sanskrit/Op.java:49 at b066ee08c */
  static readonly BUILD_LIST = 31;
  /** @see sanskrit/Op.java:50 at b066ee08c */
  static readonly BUILD_TUPLE = 32;
  /** @see sanskrit/Op.java:51 at b066ee08c */
  static readonly BUILD_DICT = 33;
  /** @see sanskrit/Op.java:52 at b066ee08c */
  static readonly BUILD_STRING = 34;
  /** @see sanskrit/Op.java:53 at b066ee08c */
  static readonly LIST_APPEND = 35;
  /** @see sanskrit/Op.java:54 at b066ee08c */
  static readonly LIST_EXTEND = 36;
  /** @see sanskrit/Op.java:55 at b066ee08c */
  static readonly MAP_ADD = 37;
  /** @see sanskrit/Op.java:56 at b066ee08c */
  static readonly BUILD_SET = 38;
  /** @see sanskrit/Op.java:57 at b066ee08c */
  static readonly SET_ADD = 39;
  /** @see sanskrit/Op.java:58 at b066ee08c */
  static readonly DICT_ADD_KW = 40;
  /** @see sanskrit/Op.java:59 at b066ee08c */
  static readonly DICT_MERGE_KW = 41;
  /** @see sanskrit/Op.java:60 at b066ee08c */
  static readonly UNPACK = 42;
  /** @see sanskrit/Op.java:62 at b066ee08c */
  static readonly JUMP = 43;
  /** @see sanskrit/Op.java:63 at b066ee08c */
  static readonly JUMP_IF_FALSE = 44;
  /** @see sanskrit/Op.java:64 at b066ee08c */
  static readonly JUMP_IF_TRUE = 45;
  /** @see sanskrit/Op.java:65 at b066ee08c */
  static readonly JUMP_IF_FALSE_KEEP = 46;
  /** @see sanskrit/Op.java:66 at b066ee08c */
  static readonly JUMP_IF_TRUE_KEEP = 47;
  /** @see sanskrit/Op.java:67 at b066ee08c */
  static readonly GET_ITER = 48;
  /** @see sanskrit/Op.java:68 at b066ee08c */
  static readonly FOR_ITER = 49;
  /** @see sanskrit/Op.java:70 at b066ee08c */
  static readonly CALL = 50;
  /** @see sanskrit/Op.java:71 at b066ee08c */
  static readonly CALL_KW = 51;
  /** Argument: bit 0 set if a dict of keyword arguments is on the stack.
   *
   * @see sanskrit/Op.java:72-73 at b066ee08c
   */
  static readonly CALL_EX = 52;
  /** Argument: bit 0 defaults tuple, bit 1 keyword-only defaults dict, bit 2 closure tuple.
   *
   * @see sanskrit/Op.java:74-75 at b066ee08c
   */
  static readonly MAKE_FUNCTION = 53;
  /** @see sanskrit/Op.java:76 at b066ee08c */
  static readonly RETURN = 54;
  /** Argument 0: re-raise the active exception (an error here); 1: raise TOS.
   *
   * @see sanskrit/Op.java:77-78 at b066ee08c
   */
  static readonly RAISE = 55;
  /** @see sanskrit/Op.java:79 at b066ee08c */
  static readonly RERAISE = 56;
  /** @see sanskrit/Op.java:80 at b066ee08c */
  static readonly EXC_MATCH = 57;
  /** @see sanskrit/Op.java:81 at b066ee08c */
  static readonly IMPORT = 58;
  /** Pushes a member of the module on top, which stays there.
   *
   * @see sanskrit/Op.java:82-83 at b066ee08c
   */
  static readonly IMPORT_FROM = 59;
  /** Argument: bits 0-1 conversion (0 none, 1 str, 2 repr, 3 ascii), bit 2 a format spec is on the stack.
   *
   * @see sanskrit/Op.java:84-85 at b066ee08c
   */
  static readonly FORMAT_VALUE = 60;
  /** obj.name = value: obj on top, the value under it.
   *
   * @see sanskrit/Op.java:87-88 at b066ee08c
   */
  static readonly STORE_ATTR = 61;
  /** @see sanskrit/Op.java:89 at b066ee08c */
  static readonly DELETE_ATTR = 62;
  /** Pops the exception that a handler starts to handle; argument: the nesting of the handler in its frame.
   *
   * @see sanskrit/Op.java:90-91 at b066ee08c
   */
  static readonly HANDLER_ENTER = 63;
  /** The handler of the nesting given as argument is over.
   *
   * @see sanskrit/Op.java:92-93 at b066ee08c
   */
  static readonly HANDLER_EXIT = 64;
  /** Like DELETE_FAST, DELETE_CELL and DELETE_GLOBAL, but the name may be unbound already.
   *
   * @see sanskrit/Op.java:94-95 at b066ee08c
   */
  static readonly DELETE_FAST_Q = 65;
  /** @see sanskrit/Op.java:96 at b066ee08c */
  static readonly DELETE_CELL_Q = 66;
  /** @see sanskrit/Op.java:97 at b066ee08c */
  static readonly DELETE_GLOBAL_Q = 67;
  /** @see sanskrit/Op.java:98 at b066ee08c */
  static readonly COUNT = 68;
  /** @see sanskrit/Op.java:101 at b066ee08c */
  static readonly BIN_ADD = 0;
  /** @see sanskrit/Op.java:102 at b066ee08c */
  static readonly BIN_SUB = 1;
  /** @see sanskrit/Op.java:103 at b066ee08c */
  static readonly BIN_MUL = 2;
  /** @see sanskrit/Op.java:104 at b066ee08c */
  static readonly BIN_DIV = 3;
  /** @see sanskrit/Op.java:105 at b066ee08c */
  static readonly BIN_FLOORDIV = 4;
  /** @see sanskrit/Op.java:106 at b066ee08c */
  static readonly BIN_MOD = 5;
  /** @see sanskrit/Op.java:107 at b066ee08c */
  static readonly BIN_POW = 6;
  /** @see sanskrit/Op.java:108 at b066ee08c */
  static readonly BIN_LSHIFT = 7;
  /** @see sanskrit/Op.java:109 at b066ee08c */
  static readonly BIN_RSHIFT = 8;
  /** @see sanskrit/Op.java:110 at b066ee08c */
  static readonly BIN_AND = 9;
  /** @see sanskrit/Op.java:111 at b066ee08c */
  static readonly BIN_OR = 10;
  /** @see sanskrit/Op.java:112 at b066ee08c */
  static readonly BIN_XOR = 11;
  /** @see sanskrit/Op.java:113 at b066ee08c */
  static readonly INPLACE = 0x100;
  /** @see sanskrit/Op.java:116 at b066ee08c */
  static readonly CMP_EQ = 0;
  /** @see sanskrit/Op.java:117 at b066ee08c */
  static readonly CMP_NE = 1;
  /** @see sanskrit/Op.java:118 at b066ee08c */
  static readonly CMP_LT = 2;
  /** @see sanskrit/Op.java:119 at b066ee08c */
  static readonly CMP_LE = 3;
  /** @see sanskrit/Op.java:120 at b066ee08c */
  static readonly CMP_GT = 4;
  /** @see sanskrit/Op.java:121 at b066ee08c */
  static readonly CMP_GE = 5;

  /** @see sanskrit/Op.java:123-132 at b066ee08c */
  static readonly NAMES: readonly string[] = [
    'NOP',
    'POP',
    'DUP',
    'DUP2',
    'ROT2',
    'ROT3',
    'LOAD_CONST',
    'LOAD_FAST',
    'STORE_FAST',
    'DELETE_FAST',
    'LOAD_CELL',
    'STORE_CELL',
    'DELETE_CELL',
    'LOAD_CLOSURE',
    'MAKE_CELL',
    'LOAD_GLOBAL',
    'STORE_GLOBAL',
    'DELETE_GLOBAL',
    'LOAD_ATTR',
    'BINARY_OP',
    'UNARY_NEG',
    'UNARY_POS',
    'UNARY_INVERT',
    'UNARY_NOT',
    'COMPARE_OP',
    'IS_OP',
    'CONTAINS_OP',
    'GETITEM',
    'SETITEM',
    'DELITEM',
    'BUILD_SLICE',
    'BUILD_LIST',
    'BUILD_TUPLE',
    'BUILD_DICT',
    'BUILD_STRING',
    'LIST_APPEND',
    'LIST_EXTEND',
    'MAP_ADD',
    'BUILD_SET',
    'SET_ADD',
    'DICT_ADD_KW',
    'DICT_MERGE_KW',
    'UNPACK',
    'JUMP',
    'JUMP_IF_FALSE',
    'JUMP_IF_TRUE',
    'JUMP_IF_FALSE_KEEP',
    'JUMP_IF_TRUE_KEEP',
    'GET_ITER',
    'FOR_ITER',
    'CALL',
    'CALL_KW',
    'CALL_EX',
    'MAKE_FUNCTION',
    'RETURN',
    'RAISE',
    'RERAISE',
    'EXC_MATCH',
    'IMPORT',
    'IMPORT_FROM',
    'FORMAT_VALUE',
    'STORE_ATTR',
    'DELETE_ATTR',
    'HANDLER_ENTER',
    'HANDLER_EXIT',
    'DELETE_FAST_Q',
    'DELETE_CELL_Q',
    'DELETE_GLOBAL_Q',
  ];

  // The `case` labels of `effect` (Op.java:140-222), one set per returned value (D4).
  /** Labels returning 0 (Op.java:141-159). */
  private static readonly EFFECT_NONE: ReadonlySet<number> = new Set([
    Op.NOP,
    Op.ROT2,
    Op.ROT3,
    Op.DELETE_FAST,
    Op.DELETE_CELL,
    Op.MAKE_CELL,
    Op.DELETE_GLOBAL,
    Op.HANDLER_EXIT,
    Op.DELETE_FAST_Q,
    Op.DELETE_CELL_Q,
    Op.DELETE_GLOBAL_Q,
    Op.LOAD_ATTR,
    Op.UNARY_NEG,
    Op.UNARY_POS,
    Op.UNARY_INVERT,
    Op.UNARY_NOT,
    Op.JUMP,
    Op.GET_ITER,
  ]);
  /** Labels returning -1 (Op.java:160-183). */
  private static readonly EFFECT_POP_ONE: ReadonlySet<number> = new Set([
    Op.POP,
    Op.STORE_FAST,
    Op.STORE_CELL,
    Op.STORE_GLOBAL,
    Op.BINARY_OP,
    Op.COMPARE_OP,
    Op.IS_OP,
    Op.CONTAINS_OP,
    Op.GETITEM,
    Op.LIST_APPEND,
    Op.SET_ADD,
    Op.LIST_EXTEND,
    Op.DICT_MERGE_KW,
    Op.JUMP_IF_FALSE,
    Op.JUMP_IF_TRUE,
    Op.JUMP_IF_FALSE_KEEP,
    Op.JUMP_IF_TRUE_KEEP,
    Op.RETURN,
    Op.RAISE,
    Op.RERAISE,
    Op.EXC_MATCH,
    Op.DELETE_ATTR,
    Op.HANDLER_ENTER,
  ]);
  /** Labels returning 1 (Op.java:184-193). */
  private static readonly EFFECT_PUSH_ONE: ReadonlySet<number> = new Set([
    Op.DUP,
    Op.LOAD_CONST,
    Op.LOAD_FAST,
    Op.LOAD_CELL,
    Op.LOAD_CLOSURE,
    Op.LOAD_GLOBAL,
    Op.FOR_ITER,
    Op.IMPORT,
    Op.IMPORT_FROM,
  ]);
  /** Labels returning -2 (Op.java:198-203). */
  private static readonly EFFECT_POP_TWO: ReadonlySet<number> = new Set([
    Op.DELITEM,
    Op.STORE_ATTR,
    Op.BUILD_SLICE,
    Op.MAP_ADD,
    Op.DICT_ADD_KW,
  ]);
  /** Labels returning 1 - arg (Op.java:204-208). */
  private static readonly EFFECT_BUILD: ReadonlySet<number> = new Set([
    Op.BUILD_LIST,
    Op.BUILD_TUPLE,
    Op.BUILD_SET,
    Op.BUILD_STRING,
  ]);

  /** @see sanskrit/Op.java:134-136 at b066ee08c */
  static isJump(op: number): boolean {
    return (op >= Op.JUMP && op <= Op.JUMP_IF_TRUE_KEEP) || op === Op.FOR_ITER;
  }

  /**
   * Change of the stack depth when the instruction falls through. Java's
   * `IllegalArgumentException` for an opcode with no entry is an `Error`.
   *
   * @see sanskrit/Op.java:138-226 at b066ee08c
   */
  static effect(op: number, arg: number): number {
    if (Op.EFFECT_NONE.has(op)) return 0;
    if (Op.EFFECT_POP_ONE.has(op)) return -1;
    if (Op.EFFECT_PUSH_ONE.has(op)) return 1;
    if (op === Op.DUP2) return 2;
    if (op === Op.SETITEM) return -3;
    if (Op.EFFECT_POP_TWO.has(op)) return -2;
    return Op.effectOfArgument(op, arg);
  }

  /** The labels of `effect` whose result depends on the argument (Op.java:204-222), then its `default`. */
  private static effectOfArgument(op: number, arg: number): number {
    if (Op.EFFECT_BUILD.has(op)) return 1 - arg;
    // `0 - x` rather than `-x`: JS has a negative zero, Java's int has not.
    switch (op) {
      case Op.BUILD_DICT:
        return 1 - 2 * arg;
      case Op.UNPACK:
        return arg - 1;
      case Op.CALL:
        return 0 - arg;
      case Op.CALL_KW:
        return -(arg + 1);
      case Op.CALL_EX:
        return -(1 + (arg & 1));
      case Op.MAKE_FUNCTION:
        return 0 - Op.bitCount(arg & 7);
      case Op.FORMAT_VALUE:
        return 0 - ((arg >> 2) & 1);
      default:
        throw new Error(`opcode ${op}`);
    }
  }

  /** `Integer.bitCount` of a value below 8, the only one `effect` asks for (Op.java:220). */
  private static bitCount(v: number): number {
    return (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1);
  }
}
