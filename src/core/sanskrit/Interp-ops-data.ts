/**
 * The handlers of the attribute, operator, comparison, subscript and slice
 * opcodes: the `case`s of `Interp.run` from `Op.LOAD_ATTR` to `Op.BUILD_SLICE`,
 * and `Op.STORE_ATTR`/`Op.DELETE_ATTR` (D4). `BINARY_OP` is split at its
 * statement boundaries into `binaryOp_<part>`.
 *
 * @see sanskrit/Interp.java:620-738 at b066ee08c
 */
import type { Frame, Handler } from './Interp-frame.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { Op, OPERATOR_MASK } from './Op.js';
import { PyDict } from './PyDict.js';
import { PyFloat } from './PyFloat.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { PySlice } from './PySlice.js';
import { PyStr } from './PyStr.js';

/** `case Op.LOAD_ATTR` (Interp.java:620-622). */
function loadAttr(_in: Interp, fr: Frame, arg: number): void {
  fr.f[fr.sp - 1] = PyOps.getattr(fr.f[fr.sp - 1], fr.code.names[arg] as string);
}

/** `case Op.STORE_ATTR` (Interp.java:623-628). */
function storeAttr(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  interp.allocated(Memory.ATTR);
  PyOps.setattr(f[fr.sp - 1], fr.code.names[arg] as string, f[fr.sp - 2]);
  f[--fr.sp] = undefined;
  f[--fr.sp] = undefined;
}

/** `case Op.DELETE_ATTR` (Interp.java:629-632). */
function deleteAttr(_in: Interp, fr: Frame, arg: number): void {
  PyOps.delattr(fr.f[fr.sp - 1], fr.code.names[arg] as string);
  fr.f[--fr.sp] = undefined;
}

/**
 * The size of the list or set `a` before the operation (Interp.java:637-638):
 * what `BINARY_OP` compares the size after it with.
 */
function binaryOp_before(a: unknown): number {
  return a instanceof PyList ? a.items.length : a instanceof PySet ? a.size() : 0;
}

/** The work of an operator on two sets (Interp.java:639-645). */
function binaryOp_setWork(interp: Interp, arg: number, a: PySet, b: unknown): void {
  if ((arg & Op.INPLACE) === 0) {
    interp.work(PyOps.size(a) + PyOps.size(b)); // a | b... reads both sets
  } else {
    // s |= o, s -= o, s ^= o read o; s &= o reads s
    interp.work((arg & OPERATOR_MASK) === Op.BIN_AND ? PyOps.size(a) : PyOps.size(b));
  }
}

/** The accounting of the result `r` of a `BINARY_OP` that is not a number (Interp.java:646-659). */
function binaryOp_account(interp: Interp, r: unknown, a: unknown, before: number): void {
  if (r !== a) {
    interp.made(r);
  } else if (a instanceof PyList) {
    // l += x, l *= n: what was added
    const added = Math.max(0, a.items.length - before);
    interp.work(added);
    interp.allocated(Memory.SLOT * added);
  } else if (a instanceof PySet) {
    // s |= o...: what was added
    interp.allocated(Memory.ENTRY * Math.max(0, a.size() - before));
  }
}

/** `case Op.BINARY_OP` (Interp.java:633-661). */
function binaryOp(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const b = f[--fr.sp];
  f[fr.sp] = undefined;
  const a = f[fr.sp - 1];
  const before = binaryOp_before(a);
  if (a instanceof PySet) binaryOp_setWork(interp, arg, a, b);
  const r = (arg & Op.INPLACE) !== 0 ? PyOps.inplace(arg & OPERATOR_MASK, a, b) : PyOps.binary(arg, a, b);
  if (!(typeof r === 'number' || r instanceof PyFloat)) binaryOp_account(interp, r, a, before);
  f[fr.sp - 1] = r;
}

/** `case Op.UNARY_NEG` (Interp.java:662-664). */
function unaryNeg(_in: Interp, fr: Frame): void {
  fr.f[fr.sp - 1] = PyOps.negate(fr.f[fr.sp - 1]);
}

/** `case Op.UNARY_POS` (Interp.java:665-667). */
function unaryPos(_in: Interp, fr: Frame): void {
  fr.f[fr.sp - 1] = PyOps.plus(fr.f[fr.sp - 1]);
}

/** `case Op.UNARY_INVERT` (Interp.java:668-670). */
function unaryInvert(_in: Interp, fr: Frame): void {
  fr.f[fr.sp - 1] = PyOps.invert(fr.f[fr.sp - 1]);
}

/** `case Op.UNARY_NOT` (Interp.java:671-673). */
function unaryNot(_in: Interp, fr: Frame): void {
  fr.f[fr.sp - 1] = PyOps.isTrue(fr.f[fr.sp - 1]) ? false : true;
}

/** `case Op.COMPARE_OP` (Interp.java:674-681). */
function compareOp(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const b = f[--fr.sp];
  f[fr.sp] = undefined;
  if (!(typeof b === 'number' || b instanceof PyFloat)) {
    interp.work(Math.min(PyOps.size(f[fr.sp - 1]), PyOps.size(b)));
  }
  f[fr.sp - 1] = PyOps.compare(arg, f[fr.sp - 1], b);
}

/** `case Op.IS_OP` (Interp.java:682-688). */
function isOp(_in: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const b = f[--fr.sp];
  f[fr.sp] = undefined;
  const same = PyOps.sameObject(f[fr.sp - 1], b);
  f[fr.sp - 1] = arg === 0 ? same : !same;
}

/** `case Op.CONTAINS_OP` (Interp.java:689-699). */
function containsOp(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const container = f[--fr.sp];
  f[fr.sp] = undefined;
  if (!(container instanceof PyDict) && !(container instanceof PySet)) interp.work(PyOps.size(container));
  else if (PyStr.is(f[fr.sp - 1])) interp.work(PyOps.size(f[fr.sp - 1]));
  const inside = PyOps.contains(container, f[fr.sp - 1]);
  f[fr.sp - 1] = arg === 0 ? inside : !inside;
}

/** `case Op.GETITEM` (Interp.java:700-709). */
function getItem(interp: Interp, fr: Frame): void {
  const f = fr.f;
  const idx = f[--fr.sp];
  f[fr.sp] = undefined;
  f[fr.sp - 1] = PyOps.getitem(f[fr.sp - 1], idx);
  if (idx instanceof PySlice) interp.made(f[fr.sp - 1]);
  else if (PyStr.is(idx)) interp.work(PyOps.size(idx)); // a key is hashed and compared
}

/** `case Op.SETITEM` (Interp.java:710-724). */
function setItem(interp: Interp, fr: Frame): void {
  const f = fr.f;
  const idx = f[--fr.sp];
  const obj = f[--fr.sp];
  const v = f[--fr.sp];
  f[fr.sp] = f[fr.sp + 1] = f[fr.sp + 2] = undefined;
  if (idx instanceof PySlice) {
    interp.work(PyOps.size(v) + PyOps.size(obj));
    interp.allocated(Memory.SLOT * PyOps.size(v));
  } else if (obj instanceof PyDict) {
    interp.work(PyOps.size(idx));
    interp.allocated(Memory.ENTRY);
  }
  PyOps.setitem(obj, idx, v);
}

/** `case Op.DELITEM` (Interp.java:725-731). */
function delItem(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const idx = f[--fr.sp];
  const obj = f[--fr.sp];
  f[fr.sp] = f[fr.sp + 1] = undefined;
  PyOps.delitem(obj, idx);
}

/** `case Op.BUILD_SLICE` (Interp.java:732-738). */
function buildSlice(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const step = f[--fr.sp];
  const upper = f[--fr.sp];
  f[fr.sp - 1] = new PySlice(f[fr.sp - 1], upper, step);
  f[fr.sp] = f[fr.sp + 1] = undefined;
}

/** The handlers of this file, by opcode. */
export const DATA_HANDLERS: readonly (readonly [number, Handler])[] = [
  [Op.LOAD_ATTR, loadAttr],
  [Op.STORE_ATTR, storeAttr],
  [Op.DELETE_ATTR, deleteAttr],
  [Op.BINARY_OP, binaryOp],
  [Op.UNARY_NEG, unaryNeg],
  [Op.UNARY_POS, unaryPos],
  [Op.UNARY_INVERT, unaryInvert],
  [Op.UNARY_NOT, unaryNot],
  [Op.COMPARE_OP, compareOp],
  [Op.IS_OP, isOp],
  [Op.CONTAINS_OP, containsOp],
  [Op.GETITEM, getItem],
  [Op.SETITEM, setItem],
  [Op.DELITEM, delItem],
  [Op.BUILD_SLICE, buildSlice],
];
