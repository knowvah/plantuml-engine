/**
 * The handlers of the control-flow, call, exception, import and formatting
 * opcodes: the `case`s of `Interp.run` from `Op.JUMP` to `Op.FORMAT_VALUE`
 * (D4). Backward jumps count a step exactly where the Java arm does
 * (`arg < pc && ++steps > maxSteps`).
 *
 * @see sanskrit/Interp.java:876-1078 at b066ee08c
 */
import { BoundMethod } from './BoundMethod.js';
import type { Cell } from './Cell.js';
import type { Code } from './Code.js';
import { ExecutionLimitError } from './ExecutionLimitError.js';
import type { KwArgs } from './Interp-bind.js';
import type { Frame, Handler } from './Interp-frame.js';
import { excMatches } from './Interp-frame.js';
import type { Interp } from './Interp.js';
import { Fmt } from './Fmt.js';
import {
  CALL_EX_KWARGS,
  FORMAT_ASCII,
  FORMAT_CONVERSION_MASK,
  FORMAT_REPR,
  FORMAT_SPEC,
  FORMAT_STR,
  MAKE_FUNCTION_CLOSURE,
  MAKE_FUNCTION_DEFAULTS,
  MAKE_FUNCTION_KWDEFAULTS,
  Op,
} from './Op.js';
import type { PyDict } from './PyDict.js';
import { PyError } from './PyError.js';
import type { PyException } from './PyException.js';
import { PyFunction } from './PyFunction.js';
import type { PyIter } from './PyIter.js';
import type { PyList } from './PyList.js';
import type { PyModule } from './PyModule.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import type { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { INSTRUCTION_LIMIT_EXCEEDED } from './limit-messages.js';

/** The error of a backward jump past the step limit (Interp.java:878-879). */
function backwardJump(interp: Interp): void {
  if (++interp.steps > interp.maxSteps) throw new ExecutionLimitError(INSTRUCTION_LIMIT_EXCEEDED);
}

/** `case Op.JUMP` (Interp.java:876-880). */
function jump(interp: Interp, fr: Frame, arg: number): void {
  if (arg < fr.pc) backwardJump(interp);
  fr.pc = arg;
}

/** `case Op.JUMP_IF_FALSE` (Interp.java:881-890). */
function jumpIfFalse(interp: Interp, fr: Frame, arg: number): void {
  const v = fr.f[--fr.sp];
  fr.f[fr.sp] = undefined;
  if (!(v === true || (v !== false && PyOps.isTrue(v)))) {
    if (arg < fr.pc) backwardJump(interp);
    fr.pc = arg;
  }
}

/** `case Op.JUMP_IF_TRUE` (Interp.java:891-900). */
function jumpIfTrue(interp: Interp, fr: Frame, arg: number): void {
  const v = fr.f[--fr.sp];
  fr.f[fr.sp] = undefined;
  if (v === true || (v !== false && PyOps.isTrue(v))) {
    if (arg < fr.pc) backwardJump(interp);
    fr.pc = arg;
  }
}

/** `case Op.JUMP_IF_FALSE_KEEP` (Interp.java:901-906). */
function jumpIfFalseKeep(_in: Interp, fr: Frame, arg: number): void {
  if (!PyOps.isTrue(fr.f[fr.sp - 1])) fr.pc = arg;
  else fr.f[--fr.sp] = undefined;
}

/** `case Op.JUMP_IF_TRUE_KEEP` (Interp.java:907-912). */
function jumpIfTrueKeep(_in: Interp, fr: Frame, arg: number): void {
  if (PyOps.isTrue(fr.f[fr.sp - 1])) fr.pc = arg;
  else fr.f[--fr.sp] = undefined;
}

/** `case Op.GET_ITER` (Interp.java:913-915). */
function getIter(_in: Interp, fr: Frame): void {
  fr.f[fr.sp - 1] = PyOps.getIter(fr.f[fr.sp - 1]);
}

/** `case Op.FOR_ITER` (Interp.java:916-925). */
function forIter(_in: Interp, fr: Frame, arg: number): void {
  const v = (fr.f[fr.sp - 1] as PyIter).next();
  if (v === undefined) {
    fr.f[--fr.sp] = undefined;
    fr.pc = arg;
  } else {
    fr.f[fr.sp++] = v;
  }
}

/** `case Op.CALL` (Interp.java:926-944). */
function call(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const sp = fr.sp;
  const base = sp - arg;
  const fn = f[base - 1];
  let r: unknown;
  if (fn instanceof PyFunction) {
    r = interp.invoke(fn, f, base, arg, undefined);
  } else if (fn instanceof BoundMethod && fn.function !== undefined) {
    // the slot of the callee receives self: no copy of the arguments
    f[base - 1] = fn.self;
    r = interp.invoke(fn.function, f, base - 1, arg + 1, undefined);
  } else {
    r = interp.callGeneric(fn, f, base, arg, undefined);
  }
  for (let i = base - 1; i < sp; i++) f[i] = undefined;
  fr.sp = base;
  f[base - 1] = r;
}

/** `case Op.CALL_KW` (Interp.java:945-963). */
function callKw(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  const names2 = f[--sp] as PyTuple;
  f[sp] = undefined;
  const k = names2.items.length;
  const npos = arg - k;
  const base = sp - arg;
  const kwn: string[] = new Array<string>(k);
  const kwv: unknown[] = new Array<unknown>(k);
  for (let i = 0; i < k; i++) {
    kwn[i] = PyStr.text(names2.items[i]);
    kwv[i] = f[base + npos + i];
  }
  const r = interp.callGeneric(f[base - 1], f, base, npos, { names: kwn, values: kwv });
  for (let i = base - 1; i < sp; i++) f[i] = undefined;
  sp = base;
  f[sp - 1] = r;
  fr.sp = sp;
}

/** The names and values of the dict `kwd` of a `CALL_EX` (Interp.java:976-985), or `undefined` for none. */
function callEx_kwargs(kwd: PyDict | undefined): KwArgs | undefined {
  if (kwd === undefined || kwd.size() <= 0) return undefined;
  const kwn: string[] = new Array<string>(kwd.size());
  const kwv: unknown[] = new Array<unknown>(kwd.size());
  let i = 0;
  for (const e of kwd.map.values()) {
    kwn[i] = PyStr.text(e.key);
    kwv[i++] = e.value;
  }
  return { names: kwn, values: kwv };
}

/** `case Op.CALL_EX` (Interp.java:964-987). */
function callEx(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let sp = fr.sp;
  let kwd: PyDict | undefined;
  if ((arg & CALL_EX_KWARGS) !== 0) {
    kwd = f[--sp] as PyDict;
    f[sp] = undefined;
  }
  const pos = f[--sp] as PyList;
  f[sp] = undefined;
  const fn = f[sp - 1];
  const args = pos.items.slice();
  f[sp - 1] = interp.callGeneric(fn, args, 0, args.length, callEx_kwargs(kwd));
  fr.sp = sp;
}

/** The keyword-only defaults of a `MAKE_FUNCTION` (Interp.java:1003-1010), popped from the stack. */
function makeFunction_kwdef(fr: Frame): Map<string, unknown> {
  const d = fr.f[--fr.sp] as PyDict;
  fr.f[fr.sp] = undefined;
  const kwdef = new Map<string, unknown>();
  for (const e of d.map.values()) kwdef.set(PyStr.text(e.key), e.value);
  return kwdef;
}

/** `case Op.MAKE_FUNCTION` (Interp.java:988-1014). */
function makeFunction(_in: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  const fcode = f[--fr.sp] as Code;
  f[fr.sp] = undefined;
  let closure: Cell[] | undefined;
  let kwdef: Map<string, unknown> | undefined;
  let defaults: unknown[] | undefined;
  if ((arg & MAKE_FUNCTION_CLOSURE) !== 0) {
    const items = (f[--fr.sp] as PyTuple).items;
    f[fr.sp] = undefined;
    closure = items.map((item) => item as Cell);
  }
  if ((arg & MAKE_FUNCTION_KWDEFAULTS) !== 0) kwdef = makeFunction_kwdef(fr);
  if ((arg & MAKE_FUNCTION_DEFAULTS) !== 0) {
    defaults = (f[--fr.sp] as PyTuple).items;
    f[fr.sp] = undefined;
  }
  f[fr.sp++] = new PyFunction(fcode, fr.globals, defaults, kwdef, closure);
}

/** `case Op.RETURN` (Interp.java:1015-1016): the value ends the loop. */
function returnOp(_in: Interp, fr: Frame): unknown {
  return fr.f[--fr.sp];
}

/** `case Op.RAISE` (Interp.java:1017-1023). */
function raise(interp: Interp, fr: Frame, arg: number): void {
  if (arg === 0) {
    if (interp.handled.length === 0) throw PyOps.err(Types.RUNTIME_ERROR, 'No active exception to reraise');
    throw PyError.reraise(interp.handled[interp.handled.length - 1] as PyException);
  }
  throw interp.toRaise(fr.f[--fr.sp]);
}

/** `case Op.HANDLER_ENTER` (Interp.java:1024-1028). */
function handlerEnter(interp: Interp, fr: Frame, arg: number): void {
  interp.truncateHandled((interp.hbase[fr.level] as number) + arg);
  interp.handled.push(fr.f[--fr.sp] as PyException);
  fr.f[fr.sp] = undefined;
}

/** `case Op.HANDLER_EXIT` (Interp.java:1029-1031). */
function handlerExit(interp: Interp, fr: Frame, arg: number): void {
  interp.truncateHandled((interp.hbase[fr.level] as number) + arg);
}

/** `case Op.RERAISE` (Interp.java:1032-1033). */
function reraise(_in: Interp, fr: Frame): void {
  throw PyError.reraise(fr.f[--fr.sp] as PyException);
}

/** `case Op.EXC_MATCH` (Interp.java:1034-1039). */
function excMatch(_in: Interp, fr: Frame): void {
  const f = fr.f;
  const t = f[--fr.sp];
  f[fr.sp] = undefined;
  f[fr.sp - 1] = excMatches(f[fr.sp - 1] as PyException, t);
}

/** `case Op.IMPORT` (Interp.java:1040-1046). */
function importOp(interp: Interp, fr: Frame, arg: number): void {
  const name = fr.code.names[arg] as string;
  const m = interp.modules.get(name);
  if (m === undefined) throw PyOps.err(Types.MODULE_NOT_FOUND, `No module named '${name}'`);
  fr.f[fr.sp++] = m;
}

/** `case Op.IMPORT_FROM` (Interp.java:1047-1055). */
function importFrom(_in: Interp, fr: Frame, arg: number): void {
  const name = fr.code.names[arg] as string;
  const m = fr.f[fr.sp - 1] as PyModule;
  const v = m.members.get(name);
  if (v === undefined)
    throw PyOps.err(Types.IMPORT_ERROR, `cannot import name '${name}' from '${m.name}' (unknown location)`);
  fr.f[fr.sp++] = v;
}

/** The conversion of a `FORMAT_VALUE` (`switch (arg & 3)`, Interp.java:1063-1072). */
function formatValue_convert(v: unknown, arg: number): unknown {
  switch (arg & FORMAT_CONVERSION_MASK) {
    case FORMAT_STR:
      return PyOps.str(v);
    case FORMAT_REPR:
      return PyOps.repr(v);
    case FORMAT_ASCII:
      return Fmt.asciiStr(PyOps.repr(v));
    default:
      return v;
  }
}

/** `case Op.FORMAT_VALUE` (Interp.java:1056-1078). */
function formatValue(interp: Interp, fr: Frame, arg: number): void {
  const f = fr.f;
  let spec = '';
  if ((arg & FORMAT_SPEC) !== 0) {
    spec = PyStr.text(f[--fr.sp]);
    f[fr.sp] = undefined;
  }
  const v = formatValue_convert(f[fr.sp - 1], arg);
  f[fr.sp - 1] = interp.made(PyStr.of(spec.length === 0 ? PyOps.str(v) : Fmt.format(v, spec)));
}

/** The handlers of this file, by opcode. */
export const FLOW_HANDLERS: readonly (readonly [number, Handler])[] = [
  [Op.JUMP, jump],
  [Op.JUMP_IF_FALSE, jumpIfFalse],
  [Op.JUMP_IF_TRUE, jumpIfTrue],
  [Op.JUMP_IF_FALSE_KEEP, jumpIfFalseKeep],
  [Op.JUMP_IF_TRUE_KEEP, jumpIfTrueKeep],
  [Op.GET_ITER, getIter],
  [Op.FOR_ITER, forIter],
  [Op.CALL, call],
  [Op.CALL_KW, callKw],
  [Op.CALL_EX, callEx],
  [Op.MAKE_FUNCTION, makeFunction],
  [Op.RETURN, returnOp],
  [Op.RAISE, raise],
  [Op.HANDLER_ENTER, handlerEnter],
  [Op.HANDLER_EXIT, handlerExit],
  [Op.RERAISE, reraise],
  [Op.EXC_MATCH, excMatch],
  [Op.IMPORT, importOp],
  [Op.IMPORT_FROM, importFrom],
  [Op.FORMAT_VALUE, formatValue],
];
