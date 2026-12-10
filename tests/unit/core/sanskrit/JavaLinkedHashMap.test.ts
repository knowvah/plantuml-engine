import { describe, expect, it } from 'vitest';
import {
  javaArraysHashCode,
  javaIntegerHashCode,
  javaStringHashCode,
} from '../../../../src/core/sanskrit/java-hash.js';
import { JavaLinkedHashMap } from '../../../../src/core/sanskrit/JavaLinkedHashMap.js';

// Expected orders and return values come from a JDK 21 LinkedHashMap run.
const stringMap = (): JavaLinkedHashMap<string, number> =>
  new JavaLinkedHashMap<string, number>(javaStringHashCode, (a, b) => a === b);

const tupleMap = (): JavaLinkedHashMap<readonly number[], string> =>
  new JavaLinkedHashMap<readonly number[], string>(
    (k) => javaArraysHashCode(k, javaIntegerHashCode),
    (a, b) => a.length === b.length && a.every((v, i) => v === b[i]),
  );

describe('JavaLinkedHashMap', () => {
  it('put returns the previous value and a re-put keeps the position', () => {
    const m = stringMap();
    expect(m.put('a', 1)).toBeUndefined();
    m.put('b', 2);
    m.put('c', 3);
    expect(m.put('a', 9)).toBe(1);
    expect([...m.keys()]).toEqual(['a', 'b', 'c']);
    expect([...m.values()]).toEqual([9, 2, 3]);
  });

  it('remove returns the value, or undefined when absent', () => {
    const m = stringMap();
    m.put('a', 1);
    m.put('b', 2);
    expect(m.remove('b')).toBe(2);
    expect(m.remove('zz')).toBeUndefined();
    expect(m.size).toBe(1);
  });

  it('keeps insertion order across removals and re-insertions', () => {
    const m = stringMap();
    m.put('a', 1);
    m.put('b', 2);
    m.put('c', 3);
    m.put('a', 9);
    m.remove('b');
    m.put('b', 4);
    m.put('d', 5);
    m.remove('a');
    m.put('a', 6);
    expect([...m.keys()]).toEqual(['c', 'b', 'd', 'a']);
    expect([...m.values()]).toEqual([3, 4, 5, 6]);
    expect([...m.entries()]).toEqual([
      ['c', 3],
      ['b', 4],
      ['d', 5],
      ['a', 6],
    ]);
    expect(m.size).toBe(4);
    expect(m.containsKey('a')).toBe(true);
    expect(m.containsKey('q')).toBe(false);
  });

  it('removes the head, the tail and the only entry', () => {
    const m = stringMap();
    m.put('a', 1);
    m.put('b', 2);
    m.put('c', 3);
    m.remove('a');
    m.remove('c');
    expect([...m.keys()]).toEqual(['b']);
    m.remove('b');
    expect([...m.keys()]).toEqual([]);
    m.put('z', 0);
    expect([...m.entries()]).toEqual([['z', 0]]);
  });

  it('clear empties the map and it is reusable', () => {
    const m = stringMap();
    m.put('a', 1);
    m.clear();
    expect(m.size).toBe(0);
    expect([...m.keys()]).toEqual([]);
    expect(m.get('a')).toBeUndefined();
    m.put('b', 2);
    expect([...m.keys()]).toEqual(['b']);
  });

  it('get returns the value, or undefined when absent', () => {
    const m = stringMap();
    m.put('a', 1);
    expect(m.get('a')).toBe(1);
    expect(m.get('b')).toBeUndefined();
  });

  it('treats structurally equal tuple keys as one and keeps the first key', () => {
    const m = tupleMap();
    const first = [1, 2];
    expect(m.put(first, 'first')).toBeUndefined();
    expect(m.put([1, 2], 'second')).toBe('first');
    expect(m.size).toBe(1);
    expect(m.get([1, 2])).toBe('second');
    expect([...m.keys()][0]).toBe(first);
  });

  it('calls equals only between keys of the same hash, and not for the identical key', () => {
    const calls: [string, string][] = [];
    const m = new JavaLinkedHashMap<string, number>(
      (k) => (k === 'x' || k === 'y' ? 7 : javaStringHashCode(k)),
      (a, b) => {
        calls.push([a, b]);
        return a === b;
      },
    );
    m.put('x', 1);
    m.put('q', 2);
    expect(calls).toEqual([]);
    m.put('y', 3);
    expect(calls).toEqual([['y', 'x']]);
    expect(m.get('x')).toBe(1);
    expect(calls).toEqual([['y', 'x']]);
    expect(m.get('y')).toBe(3);
    expect(calls).toEqual([
      ['y', 'x'],
      ['y', 'x'],
    ]);
    expect([...m.keys()]).toEqual(['x', 'q', 'y']);
  });

  it('keeps colliding keys distinct when equals says so, and removes the right one', () => {
    const m = new JavaLinkedHashMap<string, number>(
      () => 1,
      (a, b) => a === b,
    );
    m.put('a', 1);
    m.put('b', 2);
    m.put('c', 3);
    expect(m.remove('b')).toBe(2);
    expect(m.remove('b')).toBeUndefined();
    expect([...m.entries()]).toEqual([
      ['a', 1],
      ['c', 3],
    ]);
    expect(m.get('c')).toBe(3);
  });

  it('normalises a hash outside int32 as Java would see an int', () => {
    const m = new JavaLinkedHashMap<number, string>(
      (k) => k,
      (a, b) => a === b,
    );
    m.put(2 ** 32 + 5, 'x');
    expect(m.containsKey(2 ** 32 + 5)).toBe(true);
    expect(m.get(5)).toBeUndefined();
  });
});
