/**
 * `PyStrObjectTest` (11 `@Test`s, `src/test/java/sanskrit/PyStrObjectTest.java` at b066ee08c). Ten cases were
 * ported with `PyStr` in `PyStr.test.ts` (sharedStrs, equalityIsThatOfTheCharacters, lengthCountsCodePoints,
 * aLoneSurrogateIsACharacterOfItsOwn, charAtAndSubstring, sameAnswersAsTheCodePointsOfTheString minus its
 * reversed-slice arm, offsetsAndIndices, aStrAndAStringAreTheSameKey, theEntryKeepsTheKeyAsItWasGiven,
 * aStrInsideATupleIsNormalised). This file holds the rest (journal row 14): `subscripts` and the reversed-slice
 * arm of `sameAnswersAsTheCodePointsOfTheString`.
 */
import { describe, expect, it } from 'vitest';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PySlice } from '../../../../src/core/sanskrit/PySlice.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';

/** a, an emoji (two chars), b (:19) */
const S = 'a😀b';

const slice = (lower: unknown, upper: unknown, step: unknown): PySlice => new PySlice(lower, upper, step);

describe('PyStrObjectTest', () => {
  it('subscripts (:78-84)', () => {
    const s = PyStr.of(S);
    expect(String(s.getitem(-2))).toBe('😀');
    expect(String(s.getitem(slice(PyNone.NONE, PyNone.NONE, -1)))).toBe('b😀a');
    expect(String(s.getitem(slice(PyNone.NONE, PyNone.NONE, 2)))).toBe('ab');
    expect(String(s.getitem(slice(1, PyNone.NONE, PyNone.NONE)))).toBe('😀b');
  });

  it.each(['', 'abc', S, '😀😀😀', 'x😀y😀z😀', 'é中😀'])(
    'sameAnswersAsTheCodePointsOfTheString, reversed slice of %j (:98-102)',
    (str) => {
      const reversed = [...str].reverse().join('');
      expect(String(PyStr.of(str).getitem(slice(PyNone.NONE, PyNone.NONE, -1)))).toBe(reversed);
    },
  );
});
