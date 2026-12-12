/**
 * The handlers of the opcodes that build containers and strings or add to
 * them, and `UNPACK`: the `case`s of `Interp.run` from `Op.BUILD_LIST` to
 * `Op.UNPACK` (D4).
 *
 * @see sanskrit/Interp.java:739-875 at b066ee08c
 */
import type { Frame, Handler } from './Interp-frame.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { Op } from './Op.js';
import { PyDict } from './PyDict.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { STRING_TOO_LARGE, multipleValuesForKeyword } from './limit-messages.js';

/** `case Op.BUILD_LIST` (Interp.java:739-749). */
function buildList(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  const l: unknown[] = [];
  for (let i = sp - arg; i < sp; i++) {
    l.push(f[i]);
    f[i] = undefined;
  }
  sp -= arg;
  interp.allocated(Memory.OBJECT + Memory.SLOT * arg);
  f[sp++] = new PyList(l);
  fr.sp = sp;
}

/** `case Op.BUILD_TUPLE` (Interp.java:750-759). */
function buildTuple(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  const t = f.slice(sp - arg, sp);
  for (let i = sp - arg; i < sp; i++) f[i] = undefined;
  sp -= arg;
  interp.allocated(Memory.OBJECT + Memory.SLOT * arg);
  f[sp++] = new PyTuple(t);
  fr.sp = sp;
}

/** `case Op.BUILD_DICT` (Interp.java:760-771). */
function buildDict(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  const d = new PyDict();
  const base = sp - 2 * arg;
  for (let i = base; i < sp; i += 2) {
    d.put(f[i], f[i + 1]);
    f[i] = f[i + 1] = undefined;
  }
  sp = base;
  interp.allocated(Memory.OBJECT + Memory.ENTRY * arg);
  f[sp++] = d;
  fr.sp = sp;
}

/** `case Op.BUILD_SET` (Interp.java:772-782). */
function buildSet(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  interp.allocated(Memory.OBJECT + Memory.ENTRY * arg);
  const s = new PySet();
  for (let i = sp - arg; i < sp; i++) {
    s.add(f[i]);
    f[i] = undefined;
  }
  sp -= arg;
  f[sp++] = s;
  fr.sp = sp;
}

/** `case Op.SET_ADD` (Interp.java:783-792). */
function setAdd(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const v = f[--fr.sp];
  f[fr.sp] = undefined;
  const s = f[fr.sp - arg] as PySet;
  if (!s.contains(v)) {
    interp.allocated(Memory.ENTRY);
    s.add(v);
  }
}

/**
 * `case Op.BUILD_STRING` (Interp.java:793-804). Java's `StringBuilder` is a JS
 * string here: it is only appended to and measured, which `+=` and `length`
 * do.
 */
function buildString(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  let sb = '';
  for (let i = sp - arg; i < sp; i++) {
    sb += PyStr.text(f[i]);
    f[i] = undefined;
    if (sb.length > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
  }
  sp -= arg;
  f[sp++] = interp.made(PyStr.of(sb));
  fr.sp = sp;
}

/** `case Op.LIST_APPEND` (Interp.java:805-813). */
function listAppend(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const v = f[--fr.sp];
  f[fr.sp] = undefined;
  const items = (f[fr.sp - arg] as PyList).items;
  PyOps.checkList(items.length + 1);
  interp.allocated(Memory.SLOT);
  items.push(v);
}

/** `case Op.LIST_EXTEND` (Interp.java:814-822). */
function listExtend(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const v = f[--fr.sp];
  f[fr.sp] = undefined;
  if (!PyOps.isIterable(v)) {
    throw PyOps.err(Types.TYPE_ERROR, `argument after * must be an iterable, not ${PyOps.typeName(v)}`);
  }
  PyOps.extend(interp, (f[fr.sp - arg] as PyList).items, v);
}

/** `case Op.MAP_ADD` (Interp.java:823-830). */
function mapAdd(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const v = f[--fr.sp];
  const k = f[--fr.sp];
  f[fr.sp] = f[fr.sp + 1] = undefined;
  interp.allocated(Memory.ENTRY);
  (f[fr.sp - arg] as PyDict).put(k, v);
}

/** `case Op.DICT_ADD_KW` (Interp.java:831-840). */
function dictAddKw(_in: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const v = f[--fr.sp];
  const k = f[--fr.sp];
  f[fr.sp] = f[fr.sp + 1] = undefined;
  const d = f[fr.sp - arg] as PyDict;
  if (d.containsKey(k)) {
    throw PyOps.err(Types.TYPE_ERROR, multipleValuesForKeyword(String(k)));
  }
  d.put(k, v);
}

/** `case Op.DICT_MERGE_KW` (Interp.java:841-857). */
function dictMergeKw(_in: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const m = f[--fr.sp];
  f[fr.sp] = undefined;
  if (!(m instanceof PyDict)) {
    throw PyOps.err(Types.TYPE_ERROR, `argument after ** must be a mapping, not ${PyOps.typeName(m)}`);
  }
  const d = f[fr.sp - arg] as PyDict;
  for (const e of m.map.values()) {
    if (!PyStr.is(e.key)) throw PyOps.err(Types.TYPE_ERROR, 'keywords must be strings');
    if (d.containsKey(e.key)) {
      throw PyOps.err(Types.TYPE_ERROR, multipleValuesForKeyword(PyStr.text(e.key)));
    }
    d.put(e.key, e.value);
  }
}

/** `case Op.UNPACK` (Interp.java:858-875). */
function unpack(_in: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const seq = f[--fr.sp];
  let items: unknown[];
  if (seq instanceof PyTuple) items = seq.items;
  else if (seq instanceof PyList) items = seq.items.slice();
  else items = PyOps.toArrayList(seq);
  if (items.length < arg) {
    throw PyOps.err(Types.VALUE_ERROR, `not enough values to unpack (expected ${arg}, got ${items.length})`);
  }
  if (items.length > arg) throw PyOps.err(Types.VALUE_ERROR, `too many values to unpack (expected ${arg})`);
  for (let i = arg - 1; i >= 0; i--) f[fr.sp++] = items[i];
}

/** The handlers of this file, by opcode. */
export const BUILD_HANDLERS: readonly (readonly [number, Handler])[] = [
  [Op.BUILD_LIST, buildList],
  [Op.BUILD_TUPLE, buildTuple],
  [Op.BUILD_DICT, buildDict],
  [Op.BUILD_SET, buildSet],
  [Op.SET_ADD, setAdd],
  [Op.BUILD_STRING, buildString],
  [Op.LIST_APPEND, listAppend],
  [Op.LIST_EXTEND, listExtend],
  [Op.MAP_ADD, mapAdd],
  [Op.DICT_ADD_KW, dictAddKw],
  [Op.DICT_MERGE_KW, dictMergeKw],
  [Op.UNPACK, unpack],
];
