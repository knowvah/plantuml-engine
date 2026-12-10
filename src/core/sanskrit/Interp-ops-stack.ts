/**
 * The handlers of the stack, local, cell and global variable opcodes: the
 * `case`s of `Interp.run` from `Op.NOP` to `Op.DELETE_GLOBAL_Q` (D4). Each
 * cites its `case` line; the statements are the Java arm's, with the locals
 * `f`, `sp`, `c`, `names`, `consts` and `globals` read from the {@link Frame}.
 *
 * @see sanskrit/Interp.java:519-619 at b066ee08c
 */
import type { Cell } from './Cell.js';
import { Cell as CellClass } from './Cell.js';
import type { Frame, Handler } from './Interp-frame.js';
import { unbound } from './Interp-frame.js';
import type { Interp } from './Interp.js';
import { Op } from './Op.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/** `case Op.NOP` (Interp.java:519-520). */
function nop(): void {
  // break
}

/** `case Op.POP` (Interp.java:521-523). */
function pop(_in: Interp, fr: Frame): void {
  fr.f[--fr.sp] = undefined;
}

/** `case Op.DUP` (Interp.java:524-527). */
function dup(_in: Interp, fr: Frame): void {
  const f = fr.f;
  f[fr.sp] = f[fr.sp - 1];
  fr.sp++;
}

/** `case Op.DUP2` (Interp.java:528-532). */
function dup2(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const sp = fr.sp;
  f[sp] = f[sp - 2];
  f[sp + 1] = f[sp - 1];
  fr.sp = sp + 2;
}

/** `case Op.ROT2` (Interp.java:533-538). */
function rot2(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const sp = fr.sp;
  const t = f[sp - 1];
  f[sp - 1] = f[sp - 2];
  f[sp - 2] = t;
}

/** `case Op.ROT3` (Interp.java:539-545). */
function rot3(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const sp = fr.sp;
  const t = f[sp - 1];
  f[sp - 1] = f[sp - 2];
  f[sp - 2] = f[sp - 3];
  f[sp - 3] = t;
}

/** `case Op.LOAD_CONST` (Interp.java:546-548). */
function loadConst(_in: Interp, fr: Frame, arg: number): void {
  fr.f[fr.sp++] = fr.code.consts[arg];
}

/** `case Op.LOAD_FAST` (Interp.java:549-555). */
function loadFast(_in: Interp, fr: Frame, arg: number): void {
  const v = fr.f[arg];
  if (v === undefined) throw unbound(fr.code, arg);
  fr.f[fr.sp++] = v;
}

/** `case Op.STORE_FAST` (Interp.java:556-559). */
function storeFast(_in: Interp, fr: Frame, arg: number): void {
  fr.f[arg] = fr.f[--fr.sp];
  fr.f[fr.sp] = undefined;
}

/** `case Op.DELETE_FAST` (Interp.java:560-564). */
function deleteFast(_in: Interp, fr: Frame, arg: number): void {
  if (fr.f[arg] === undefined) throw unbound(fr.code, arg);
  fr.f[arg] = undefined;
}

/** `case Op.DELETE_FAST_Q` (Interp.java:565-567). */
function deleteFastQ(_in: Interp, fr: Frame, arg: number): void {
  fr.f[arg] = undefined;
}

/** `case Op.DELETE_CELL_Q` (Interp.java:568-570). */
function deleteCellQ(_in: Interp, fr: Frame, arg: number): void {
  (fr.f[arg] as Cell).value = undefined;
}

/** `case Op.DELETE_GLOBAL_Q` (Interp.java:571-573). */
function deleteGlobalQ(_in: Interp, fr: Frame, arg: number): void {
  fr.globals.delete(fr.code.names[arg] as string);
}

/** `case Op.LOAD_CELL` (Interp.java:574-580). */
function loadCell(_in: Interp, fr: Frame, arg: number): void {
  const v = (fr.f[arg] as Cell).value;
  if (v === undefined) throw unbound(fr.code, arg);
  fr.f[fr.sp++] = v;
}

/** `case Op.STORE_CELL` (Interp.java:581-584). */
function storeCell(_in: Interp, fr: Frame, arg: number): void {
  (fr.f[arg] as Cell).value = fr.f[--fr.sp];
  fr.f[fr.sp] = undefined;
}

/** `case Op.DELETE_CELL` (Interp.java:585-591). */
function deleteCell(_in: Interp, fr: Frame, arg: number): void {
  const cell = fr.f[arg] as Cell;
  if (cell.value === undefined) throw unbound(fr.code, arg);
  cell.value = undefined;
}

/** `case Op.LOAD_CLOSURE` (Interp.java:592-594). */
function loadClosure(_in: Interp, fr: Frame, arg: number): void {
  fr.f[fr.sp++] = fr.f[arg];
}

/** `case Op.MAKE_CELL` (Interp.java:595-600). */
function makeCell(_in: Interp, fr: Frame, arg: number): void {
  const cell = new CellClass();
  cell.value = fr.f[arg];
  fr.f[arg] = cell;
}

/** `case Op.LOAD_GLOBAL` (Interp.java:601-611). */
function loadGlobal(interp: Interp, fr: Frame, arg: number): void {
  const name = fr.code.names[arg] as string;
  let v = fr.globals.get(name);
  if (v === undefined) {
    v = interp.builtins.get(name);
    if (v === undefined) throw PyOps.err(Types.NAME_ERROR, `name '${name}' is not defined`);
  }
  fr.f[fr.sp++] = v;
}

/** `case Op.STORE_GLOBAL` (Interp.java:612-615). */
function storeGlobal(_in: Interp, fr: Frame, arg: number): void {
  fr.globals.set(fr.code.names[arg] as string, fr.f[--fr.sp]);
  fr.f[fr.sp] = undefined;
}

/**
 * `case Op.DELETE_GLOBAL` (Interp.java:616-619). Java tests `remove(...) == null`;
 * a global never holds `null`, so "was not there" is `delete` answering false.
 */
function deleteGlobal(_in: Interp, fr: Frame, arg: number): void {
  const name = fr.code.names[arg] as string;
  if (!fr.globals.delete(name)) throw PyOps.err(Types.NAME_ERROR, `name '${name}' is not defined`);
}

/** The handlers of this file, by opcode. */
export const STACK_HANDLERS: readonly (readonly [number, Handler])[] = [
  [Op.NOP, nop],
  [Op.POP, pop],
  [Op.DUP, dup],
  [Op.DUP2, dup2],
  [Op.ROT2, rot2],
  [Op.ROT3, rot3],
  [Op.LOAD_CONST, loadConst],
  [Op.LOAD_FAST, loadFast],
  [Op.STORE_FAST, storeFast],
  [Op.DELETE_FAST, deleteFast],
  [Op.DELETE_FAST_Q, deleteFastQ],
  [Op.DELETE_CELL_Q, deleteCellQ],
  [Op.DELETE_GLOBAL_Q, deleteGlobalQ],
  [Op.LOAD_CELL, loadCell],
  [Op.STORE_CELL, storeCell],
  [Op.DELETE_CELL, deleteCell],
  [Op.LOAD_CLOSURE, loadClosure],
  [Op.MAKE_CELL, makeCell],
  [Op.LOAD_GLOBAL, loadGlobal],
  [Op.STORE_GLOBAL, storeGlobal],
  [Op.DELETE_GLOBAL, deleteGlobal],
];
