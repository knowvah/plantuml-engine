/**
 * Port of `PyStrOpsTest` (11 `@Test`s, `src/test/java/sanskrit/PyStrOpsTest.java:42-160` at b066ee08c): a str is
 * a PyStr or a bare string, and the operations take both. `assertEquals(PyStr, x)` is `PyStr.equals`, which is false
 * for a bare string, so `isStr` checks the kind as well.
 */
import { describe, expect, it } from 'vitest';
import { Methods } from '../../../../src/core/sanskrit/Methods.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';
import { silent, thrown } from '../../../helpers/sanskrit-run.js';

const p = (s: string): PyStr => PyStr.of(s);

/** The methods count their work in the interpreter that calls them (:27-29). */
const INTERP = silent();

/** `call` of :35-40: `Methods.lookup(receiver, method).call(INTERP, [receiver, ...a])`. */
function call(receiver: unknown, method: string, ...a: unknown[]): unknown {
  return Methods.lookup(receiver, method)!.call(INTERP, [receiver, ...a]);
}

/** `assertEquals(p(expected), actual)`: a PyStr with the characters of `expected`. */
function isStr(actual: unknown, expected: string): void {
  expect(actual).toBeInstanceOf(PyStr);
  expect((actual as PyStr).equals(p(expected))).toBe(true);
}

describe('PyStrOpsTest', () => {
  it('typeTruthAndLength (:43-50)', () => {
    expect(PyOps.typeOf(p('a'))).toBe(Types.STR);
    expect(PyOps.typeOf('a')).toBe(Types.STR);
    expect(PyOps.isTrue(PyStr.EMPTY)).toBe(false);
    expect(PyOps.isTrue(p('a'))).toBe(true);
    expect(PyOps.len(p('a😀b'))).toBe(3);
    expect(PyOps.len('a😀b')).toBe(3);
  });

  it('concatenationAndRepetition (:53-62)', () => {
    isStr(PyOps.binary(Op.BIN_ADD, p('a'), p('b')), 'ab');
    isStr(PyOps.binary(Op.BIN_ADD, 'a', p('b')), 'ab');
    isStr(PyOps.binary(Op.BIN_ADD, p('a'), 'b'), 'ab');
    expect(PyOps.binary(Op.BIN_ADD, 'a', 'b')).toBe('ab');
    isStr(PyOps.binary(Op.BIN_MUL, p('😀'), 2), '😀😀');
    isStr(PyOps.binary(Op.BIN_MUL, 2, p('x')), 'xx');
    expect(PyOps.binary(Op.BIN_MUL, 'x', 2)).toBe('xx');
    isStr(PyOps.binary(Op.BIN_MOD, p('<%d>'), 5), '<5>');
  });

  it('equalityAndOrder (:65-76)', () => {
    expect(PyOps.eq(p('a'), 'a')).toBe(true);
    expect(PyOps.eq('a', p('a'))).toBe(true);
    expect(PyOps.eq(p('a'), p('a'))).toBe(true);
    expect(PyOps.eq(p('a'), p('b'))).toBe(false);
    expect(PyOps.eq(p('1'), 1)).toBe(false);
    expect(PyOps.compare(Op.CMP_LT, p('a'), 'b')).toBe(true);
    expect(PyOps.compare(Op.CMP_LT, 'b', p('a'))).toBe(false);
    expect(PyOps.order(p('a'), 'b')).toBeLessThan(0);
    expect(PyOps.order('b', p('a'))).toBeGreaterThan(0);
    expect(PyOps.order(p('a'), p('a'))).toBe(0);
  });

  it('containment (:79-85)', () => {
    expect(PyOps.contains(p('a😀b'), p('😀'))).toBe(true);
    expect(PyOps.contains('abc', p('b'))).toBe(true);
    expect(PyOps.contains(p('abc'), 'c')).toBe(true);
    expect(PyOps.contains(p('abc'), p('d'))).toBe(false);
    expect(thrown(() => PyOps.contains(p('abc'), 1))).toBeInstanceOf(PyError);
  });

  it('subscriptsGiveStrs (:88-96)', () => {
    const a = PyOps.getitem(p('a😀b'), 1);
    expect(a).toBeInstanceOf(PyStr);
    expect(String(a)).toBe('😀');
    // a bare String is read through a PyStr, so it gives one too
    const b = PyOps.getitem('a😀b', 1);
    expect(b).toBeInstanceOf(PyStr);
    expect(String(b)).toBe('😀');
  });

  it('iterationGivesTheKindOfTheReceiver (:99-107)', () => {
    const it = PyOps.getIter(p('a😀'));
    const first = it.next();
    const second = it.next();
    expect(first).toBeInstanceOf(PyStr);
    isStr(second, '😀');
    expect(it.next()).toBeUndefined();
    expect(typeof PyOps.getIter('a').next()).toBe('string');
  });

  it('reprAndStr (:110-113)', () => {
    expect(PyOps.repr(p("it's"))).toBe(PyOps.repr("it's"));
    expect(PyOps.str(p('abc'))).toBe('abc');
  });

  it('methodsOfAPyStrGiveStrs (:116-131)', () => {
    isStr(call(p('abc'), 'upper'), 'ABC');
    // what a function gives goes to the program as a PyStr, whatever the receiver was
    isStr(call('abc', 'upper'), 'ABC');
    const parts = call(p('a,b'), 'split', p(',')) as PyList;
    expect(parts.items).toHaveLength(2);
    isStr(parts.items[0], 'a');
    isStr(parts.items[1], 'b');
    expect(call(p('abc'), 'startswith', new PyTuple([p('x'), p('ab')]))).toBe(true);
    expect(call('abc', 'startswith', p('ab'))).toBe(true);
    const items = [p('x'), 'y'];
    isStr(call(p('-'), 'join', new PyList(items)), 'x-y');
    isStr(call('-', 'join', new PyList(items)), 'x-y');
  });

  it('aPyStrArgumentOfAStringMethodIsAccepted (:134-137)', () => {
    isStr(call('abc', 'replace', p('b'), p('x')), 'axc');
    expect(call('abc', 'find', p('b'))).toBe(1);
  });

  it('aKeywordArgumentThatIsAPyStr (:140-145)', () => {
    const kw = new Map<string, unknown>([['sep', p(',')]]);
    const r = Methods.lookup(p('a,b'), 'split')!.callKw(INTERP, [p('a,b')], kw) as PyList;
    isStr(r.items[1], 'b');
  });

  it('methodsCountInCodePoints (:148-160)', () => {
    for (const recv of [p('a😀b😀'), 'a😀b😀']) {
      expect(call(recv, 'find', 'b')).toBe(2);
      expect(call(recv, 'rfind', '😀')).toBe(3);
      expect(call(recv, 'count', '😀')).toBe(2);
      expect(call(recv, 'index', '😀')).toBe(1);
      expect(call(recv, 'startswith', '😀', 1)).toBe(true);
      expect(call(recv, 'endswith', 'b😀')).toBe(true);
    }
    isStr(call(p('😀'), 'ljust', 3, '*'), '😀**');
    isStr(call(p('😀b'), 'zfill', 4), '00😀b');
    isStr(call(p('😀'), 'center', 3, '*'), '*😀*');
  });
});
