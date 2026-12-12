import { describe, expect, it } from 'vitest';
import { javaStringHashCode } from '../../../../src/core/sanskrit/java-hash.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';

// The `describe` blocks named after PyStrObjectTest port its cases one for
// one (b066ee08c, src/test/java/sanskrit/PyStrObjectTest.java); the others
// check the static helpers against values measured on JDK 21 by running the
// upstream sanskrit.PyStr (compiled from b066ee08c).

/** a, an emoji (two units), b (PyStrObjectTest.java:19) */
const S = 'a\u{1F600}b';
const EMOJI = '\u{1F600}';

describe('PyStrObjectTest.sharedStrs', () => {
  it('shares the empty str and the one-character ASCII strs', () => {
    expect(PyStr.of('')).toBe(PyStr.EMPTY);
    expect(PyStr.of('a')).toBe(PyStr.of('a'));
    expect(PyStr.of('é').toString()).toBe('é');
  });

  it('does not share a non-ASCII or longer str', () => {
    expect(PyStr.of('é')).not.toBe(PyStr.of('é'));
    expect(PyStr.of('ab')).not.toBe(PyStr.of('ab'));
  });
});

describe('PyStrObjectTest.equalityIsThatOfTheCharacters', () => {
  it('compares the characters and hashes like String.hashCode', () => {
    expect(PyStr.of('abc').equals(PyStr.of('abc'))).toBe(true);
    expect(PyStr.of('abc').hashCode()).toBe(javaStringHashCode('abc'));
    expect(PyStr.of('abc').hashCode()).toBe(96354);
    expect(PyStr.of('abc').equals(PyStr.of('abd'))).toBe(false);
    expect(PyStr.of('abc').equals('abc')).toBe(false);
  });
});

describe('PyStrObjectTest.lengthCountsCodePoints', () => {
  it('counts code points, not units', () => {
    expect(PyStr.of('').length()).toBe(0);
    expect(PyStr.of(S).length()).toBe(3);
    expect(PyStr.of(EMOJI.repeat(40)).length()).toBe(40);
    expect(PyStr.of('abcé中').isBmp()).toBe(true);
    expect(PyStr.of(S).isBmp()).toBe(false);
  });
});

describe('PyStrObjectTest.aLoneSurrogateIsACharacterOfItsOwn', () => {
  it('is one character, stored as two high surrogates, and handed back as itself', () => {
    expect(PyStr.of('\ud83d').length()).toBe(1);
    expect(PyStr.of('\ud83d').charAt(0).length()).toBe(1);
    expect(PyStr.external(PyStr.of('\ud83dx').charAt(0).toString())).toBe('\ud83d');
    const both = PyStr.of(PyStr.ofCp(0xd83d) + PyStr.ofCp(0xde00));
    expect(both.length()).toBe(2);
    expect(both.equals(PyStr.of('😀'))).toBe(false);
    expect(both.charAt(1).toString()).toBe(PyStr.ofCp(0xde00));
    expect(PyStr.cpAt(both.toString(), both.offset(1))).toBe(0xde00);
    expect(PyStr.external(both.toString())).toBe('😀');
  });
});

describe('PyStrObjectTest.charAtAndSubstring', () => {
  it('cuts at the limits of characters', () => {
    const s = PyStr.of(S);
    expect(s.charAt(0).toString()).toBe('a');
    expect(s.charAt(1).toString()).toBe(EMOJI);
    expect(s.charAt(2).toString()).toBe('b');
    expect(s.substring(1, 2).toString()).toBe(`${EMOJI}b`);
    expect(s.substring(0, 2).toString()).toBe(`a${EMOJI}`);
    expect(s.substring(3, 0)).toBe(PyStr.EMPTY);
    expect(s.substring(0, 3)).toBe(s);
    expect(PyStr.of('abcd').substring(1, 2).toString()).toBe('bc');
  });
});

describe('PyStrObjectTest.sameAnswersAsTheCodePointsOfTheString', () => {
  const samples = ['', 'abc', S, EMOJI.repeat(3), `x${EMOJI}y${EMOJI}z${EMOJI}`, `é中${EMOJI}`];

  it.each(samples)('length, charAt and every substring of %j agree with its code points', (str) => {
    const p = PyStr.of(str);
    const cps = [...str];
    expect(p.length()).toBe(cps.length);
    for (let i = 0; i < cps.length; i++) expect(p.charAt(i).toString()).toBe(cps[i]);
    for (let from = 0; from <= cps.length; from++) {
      for (let count = 0; from + count <= cps.length; count++) {
        expect(p.substring(from, count).toString()).toBe(cps.slice(from, from + count).join(''));
      }
    }
  });
});

describe('PyStrObjectTest.offsetsAndIndices', () => {
  it('maps between code point indices and unit offsets', () => {
    const s = PyStr.of(S);
    expect([s.offset(0), s.offset(1), s.offset(2), s.offset(3)]).toEqual([0, 1, 3, 4]);
    expect(s.cpIndexOf(3)).toBe(2);
    expect(s.cpIndexOf(1)).toBe(1);
    expect(s.cpIndexOf(4)).toBe(3);
    expect(PyStr.of('abc').offset(2)).toBe(2);
    expect(PyStr.of('abc').cpIndexOf(2)).toBe(2);
  });
});

describe('PyStrObjectTest dict keys', () => {
  it('aStrAndAStringAreTheSameKey', () => {
    const d = new PyDict();
    d.put(PyStr.of('k'), 1);
    expect(d.get('k')).toBe(1);
    expect(d.get(PyStr.of('k'))).toBe(1);
    d.put('k', 2);
    expect(d.size()).toBe(1);
    expect(d.get(PyStr.of('k'))).toBe(2);
    expect(d.containsKey('k')).toBe(true);
    expect(d.remove(PyStr.of('k'))).toBe(2);
    expect(d.get('k')).toBeUndefined();
  });

  it('theEntryKeepsTheKeyAsItWasGiven', () => {
    const d = new PyDict();
    const key = PyStr.of(S);
    d.put(key, 1);
    expect([...d.map.values()][0]?.key).toBe(key);
  });

  it('aStrInsideATupleIsNormalised', () => {
    const d = new PyDict();
    d.put(new PyTuple([PyStr.of('a'), 1]), 'x');
    expect(d.get(new PyTuple(['a', 1]))).toBe('x');
  });
});

describe('PyStr code point helpers', () => {
  const LONE_D83D = '\ud800\ud93d';
  const LONE_DE00 = '\ud818\ud900';
  const LONE_DFFF = '\ud81f\ud93f';

  it('ofCp stores a lone surrogate as two high surrogates', () => {
    expect(PyStr.ofCp(0xd83d)).toBe(LONE_D83D);
    expect(PyStr.ofCp(0xde00)).toBe(LONE_DE00);
    expect(PyStr.ofCp(0xdfff)).toBe(LONE_DFFF);
    expect(PyStr.ofCp(0x41)).toBe('A');
    expect(PyStr.ofCp(0x1f600)).toBe(EMOJI);
    expect(PyStr.ofCp(0x10ffff)).toBe('􏿿');
  });

  it('ofCp refuses a value above U+10FFFF', () => {
    expect(() => PyStr.ofCp(0x110000)).toThrow(RangeError);
  });

  it('cpAt reads a pair as one code point and a stored lone surrogate as the surrogate', () => {
    expect(PyStr.cpAt(S, 0)).toBe(97);
    expect(PyStr.cpAt(S, 1)).toBe(128512);
    expect(PyStr.cpAt(S, 2)).toBe(56832);
    expect(PyStr.cpAt(LONE_D83D, 0)).toBe(55357);
    expect(PyStr.cpAt(LONE_DE00, 0)).toBe(56832);
    expect(PyStr.cpAt(LONE_DFFF, 0)).toBe(57343);
    expect(PyStr.cpAt('\ud83d', 0)).toBe(55357);
    expect(PyStr.cpAt('\ud83dx', 0)).toBe(55357);
  });

  it('loneAt recognises the stored form only', () => {
    expect(PyStr.loneAt(LONE_D83D, 0)).toBe(true);
    expect(PyStr.loneAt(S, 1)).toBe(false);
    expect(PyStr.loneAt('a', 0)).toBe(false);
  });

  it('cpBefore reads the code point that ends at an offset', () => {
    expect(PyStr.cpBefore(S, 4)).toBe(98);
    expect(PyStr.cpBefore(S, 1)).toBe(97);
    expect(PyStr.cpBefore(S, 3)).toBe(128512);
    expect(PyStr.cpBefore(LONE_D83D, 2)).toBe(55357);
    expect(PyStr.cpBefore(`${LONE_D83D}a`, 3)).toBe(97);
    expect(PyStr.cpBefore(LONE_D83D, 1)).toBe(55296);
    expect(PyStr.cpBefore(`a${LONE_D83D}`, 3)).toBe(55357);
  });

  it('cpSize is 2 outside the BMP and for a surrogate', () => {
    expect([0x41, 0xd800, 0xdfff, 0xffff, 0x10000].map((cp) => PyStr.cpSize(cp))).toEqual([1, 2, 2, 1, 2]);
  });

  it('cpCount and offsetOf walk the string by code point', () => {
    expect(PyStr.cpCount(S)).toBe(3);
    expect(PyStr.cpCount(LONE_D83D + LONE_DE00)).toBe(2);
    expect(PyStr.offsetOf(S, 2)).toBe(3);
    expect(PyStr.offsetOf(S, 3)).toBe(4);
  });

  it('containsCp finds BMP, astral and lone-surrogate code points', () => {
    expect(PyStr.containsCp(S, 0x1f600)).toBe(true);
    expect(PyStr.containsCp(S, 'b'.charCodeAt(0))).toBe(true);
    expect(PyStr.containsCp(S, 'c'.charCodeAt(0))).toBe(false);
    expect(PyStr.containsCp(`x${LONE_D83D}y`, 0xd83d)).toBe(true);
    expect(PyStr.containsCp(S, 0xd83d)).toBe(false);
  });

  it('appendCp pushes the code points onto the chunks and returns them', () => {
    const sb: string[] = [];
    expect(PyStr.appendCp(PyStr.appendCp(PyStr.appendCp(sb, 0x41), 0xd83d), 0x1f600)).toBe(sb);
    expect(sb.join('')).toBe(`A${LONE_D83D}${EMOJI}`);
  });

  it('external gives a lone surrogate back as the unit it is', () => {
    expect(PyStr.external(S)).toBe(S);
    expect(PyStr.external(LONE_D83D)).toBe('\ud83d');
    expect(PyStr.external(LONE_D83D + LONE_DE00)).toBe('😀');
    expect(PyStr.external('abc')).toBe('abc');
  });

  it('a str that starts with a lone surrogate counts it as one character', () => {
    const p = PyStr.of(`${LONE_D83D}b`);
    expect(p.length()).toBe(2);
    expect(p.charAt(0).toString()).toBe(LONE_D83D);
    expect(p.charAt(1).toString()).toBe('b');
    expect(
      PyStr.of(LONE_D83D + LONE_DE00)
        .substring(1, 1)
        .toString(),
    ).toBe(LONE_DE00);
  });
});

describe('PyStr forms', () => {
  it('is, text and from accept both forms', () => {
    expect([PyStr.is('a'), PyStr.is(PyStr.of('a')), PyStr.is(1)]).toEqual([true, true, false]);
    expect(PyStr.text(PyStr.of('q')) + PyStr.text('r')).toBe('qr');
    expect(PyStr.from('a')).toBeInstanceOf(PyStr);
    const p = PyStr.of('abc');
    expect(PyStr.from(p)).toBe(p);
  });

  it('like answers the kind of the model', () => {
    expect(PyStr.like(PyStr.of('a'), 'b')).toBeInstanceOf(PyStr);
    expect(PyStr.like('a', 'b')).toBe('b');
    expect(PyStr.like(5, 'b')).toBe('b');
  });

  it('unwrapArgs answers the same array when nothing is a PyStr', () => {
    const a = [1, 's'];
    expect(PyStr.unwrapArgs(a)).toBe(a);
  });

  it('unwrapArgs copies and unwraps, leaving the original alone', () => {
    const a = [PyStr.of('p'), 's', PyStr.of('q')];
    const r = PyStr.unwrapArgs(a);
    expect(r).not.toBe(a);
    expect(r).toEqual(['p', 's', 'q']);
    expect(a[0]).toBeInstanceOf(PyStr);
  });

  it('unwrapArgs leaves the arguments before `from` as they are', () => {
    const a = [PyStr.of('p'), PyStr.of('q')];
    const r = PyStr.unwrapArgs(a, 1);
    expect(r[0]).toBe(a[0]);
    expect(r[1]).toBe('q');
  });

  it('wrap makes a PyStr of a string and rewrites the strings of a list or tuple in place', () => {
    expect(PyStr.wrap('a')).toBeInstanceOf(PyStr);
    const list = new PyList(['a', 5, PyStr.of('c')]);
    expect(PyStr.wrap(list)).toBe(list);
    expect(list.items[0]).toBe(PyStr.of('a'));
    expect(list.items[1]).toBe(5);
    expect(list.items[2]).toBe(PyStr.of('c'));
    const tuple = new PyTuple(['a', 5]);
    expect(PyStr.wrap(tuple)).toBe(tuple);
    expect(tuple.items[0]).toBeInstanceOf(PyStr);
    expect(PyStr.wrap(7)).toBe(7);
  });

  it('toString is the characters', () => {
    expect(PyStr.of('é').toString()).toBe('é');
  });
});

describe('PyStr.getitem (with PyOps.sliceRange and normIndex)', () => {
  it('an index counts code points, a negative one from the end', () => {
    expect(PyStr.of('a\u{1f600}c').getitem(1)).toEqual(PyStr.of('\u{1f600}'));
    expect(PyStr.of('abc').getitem(-1)).toEqual(PyStr.of('c'));
  });

  it('an index out of range is the IndexError of upstream', () => {
    expect(() => PyStr.of('abc').getitem(3)).toThrow(PyError);
  });
});
