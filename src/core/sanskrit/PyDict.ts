/**
 * A Python dict, in insertion order. Keys are normalised before they reach the
 * map (True is 1, 2.0 is 2, tuples are normalised inside), and each entry
 * remembers the key as it was first given.
 *
 * `map` is a `JavaLinkedHashMap` (D3) over `javaHashCode`/`javaEquals` of the
 * normalised key.
 *
 * @see sanskrit/PyDict.java:10-115 at b066ee08c
 */
import { javaEquals, javaHashCode, javaKeyKind, javaStructuralKey } from './java-object.js';
import { JavaLinkedHashMap } from './JavaLinkedHashMap.js';
import { PyFloat } from './PyFloat.js';
import { PyHashKey } from './PyHashKey.js';
import { PyInt } from './PyInt.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PySet } from './PySet.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { RECURSION_EXCEEDED } from './limit-messages.js';

/**
 * The deepest tuple accepted as a key: the map hashes and compares it
 * recursively.
 *
 * @see sanskrit/PyDict.java:33-34 at b066ee08c
 */
const MAX_KEY_DEPTH = 1000;

/**
 * Java `PyDict.Entry`: the key as first given, and the value.
 *
 * @see sanskrit/PyDict.java:11-19 at b066ee08c
 */
export class Entry {
  constructor(
    readonly key: unknown,
    public value: unknown,
  ) {}
}

export class PyDict {
  /** @see sanskrit/PyDict.java:21 at b066ee08c */
  readonly map = new JavaLinkedHashMap<unknown, Entry>(javaHashCode, javaEquals, javaKeyKind, javaStructuralKey);

  /**
   * Incremented each time a key is added or removed: an iterator that sees
   * another value than the one it started with knows the dict changed under it.
   *
   * @see sanskrit/PyDict.java:23-27 at b066ee08c
   */
  modCount = 0;

  /** @see sanskrit/PyDict.java:29-31 at b066ee08c */
  static norm(k: unknown): unknown {
    return PyDict.normAt(k, 0);
  }

  /**
   * Tuples are normalised inside, and then hashed and compared recursively by
   * the map: the depth of a key is limited, so that neither recursion can
   * overflow the stack. (Java's `norm(Object, int)`; the overload is
   * `normAt` here.)
   *
   * A PyStr and a string of the same characters are the same key: the map
   * holds the string, the entry keeps the key as it was given.
   *
   * @see sanskrit/PyDict.java:36-76 at b066ee08c
   */
  private static normAt(k: unknown, depth: number): unknown {
    if (k instanceof PyStr) return k.s;
    if (typeof k === 'string' || typeof k === 'number' || k === PyNone.NONE) return k;
    if (typeof k === 'boolean') return k ? 1 : 0;
    if (k instanceof PyFloat) return PyInt.isWholeInt(k.v) ? Math.trunc(k.v) | 0 : k;
    return PyDict.normAt_object(k, depth);
  }

  /** The object tail of `normAt` (PyDict.java:56-75): tuples, unhashable containers, host hashes. */
  private static normAt_object(k: unknown, depth: number): unknown {
    if (k instanceof PyTuple) return PyDict.normTuple(k, depth);
    if (k instanceof PyList || k instanceof PyDict || k instanceof PySet) {
      throw PyOps.err(Types.TYPE_ERROR, `unhashable type: '${PyOps.typeName(k)}'`);
    }
    if (PyOps.isNative(k) && k.type.lookup('__hash__') !== undefined) return new PyHashKey(k);
    return k;
  }

  /** The tuple part of `norm` (PyDict.java:56-70). */
  private static normTuple(k: PyTuple, depth: number): PyTuple {
    if (depth > MAX_KEY_DEPTH) throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED);
    const items = k.items;
    let out: unknown[] | undefined;
    for (let i = 0; i < items.length; i++) {
      const n = PyDict.normAt(items[i], depth + 1);
      if (n !== items[i]) {
        out ??= items.slice();
        out[i] = n;
      }
    }
    return out === undefined ? k : new PyTuple(out);
  }

  /** @see sanskrit/PyDict.java:78-80 at b066ee08c */
  size(): number {
    return this.map.size;
  }

  /** The value, or `undefined` (Java `null`) when the key is absent. @see sanskrit/PyDict.java:82-85 at b066ee08c */
  get(key: unknown): unknown {
    return this.map.get(PyDict.norm(key))?.value;
  }

  /** @see sanskrit/PyDict.java:87-95 at b066ee08c */
  put(key: unknown, value: unknown): void {
    const n = PyDict.norm(key);
    const e = this.map.get(n);
    if (e === undefined) {
      this.map.put(n, new Entry(key, value));
      this.modCount++;
    } else e.value = value;
  }

  /** The removed value, or `undefined` when absent. @see sanskrit/PyDict.java:97-103 at b066ee08c */
  remove(key: unknown): unknown {
    const e = this.map.remove(PyDict.norm(key));
    if (e === undefined) return undefined;
    this.modCount++;
    return e.value;
  }

  /** @see sanskrit/PyDict.java:105-110 at b066ee08c */
  clear(): void {
    if (this.map.size === 0) return;
    this.map.clear();
    this.modCount++;
  }

  /** @see sanskrit/PyDict.java:112-114 at b066ee08c */
  containsKey(key: unknown): boolean {
    return this.map.containsKey(PyDict.norm(key));
  }
}
