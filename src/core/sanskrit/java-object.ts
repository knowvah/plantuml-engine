/**
 * java-object.ts — port-only (decision D3): Java's `Object.equals` and
 * `Object.hashCode` for the values a `PyDict`/`PySet` key can be, so that
 * `PyTuple.equals` (`Arrays.equals`) and `PyTuple.hashCode` (`Arrays.hashCode`)
 * mean what they mean in Java.
 *
 *  - `number` is an `Integer`; `string` a `String`; `boolean` a `Boolean`;
 *    `PyFloat` a `Double` (`Double.equals`: same bits, so NaN equals NaN and
 *    0.0 differs from -0.0, which is `Object.is`). The types never equal each
 *    other: `Integer(1)` is not `Boolean.TRUE` and not `Double(1.0)`.
 *  - an object with `equals`/`hashCode` methods ({@link JavaObject}: `PyTuple`,
 *    `PyStr`, `PyHashKey`) uses them.
 *  - anything else is compared by identity. Its `hashCode` is a per-object
 *    number handed out on first use, as Java's `System.identityHashCode` is:
 *    arbitrary, so no output depends on it (the maps iterate in insertion
 *    order, and no builtin returns it), but distinct objects spread over
 *    distinct hashes. A constant would put every tuple holding an instance,
 *    and every `Code` constant of `CodeGen`, in one linearly scanned chain
 *    (review round 2: 16000 `def`s compiled in 2 s, quadratic). Such a key
 *    equals only itself, so {@link javaKeyKind} classifies it IDENTITY and
 *    `JavaLinkedHashMap` finds it through a native index, keeping it out of
 *    the hash chains. Strings, numbers and booleans are VALUE keys (`===`
 *    equality, deterministic hash): indexed too, and kept in their chains so a
 *    probe with custom `equals` of the same hash still reaches them.
 *
 * @see sanskrit/PyTuple.java:15-23 at b066ee08c
 * @see sanskrit/PyDict.java:29-75 at b066ee08c
 */
import {
  javaArraysHashCode,
  javaBooleanHashCode,
  javaDoubleHashCode,
  javaIntegerHashCode,
  javaStringHashCode,
} from './java-hash.js';
import { KeyKind } from './JavaLinkedHashMap.js';
import { PyFloat } from './PyFloat.js';
import { PyNone } from './PyNone.js';
import { PyTuple } from './PyTuple.js';

/** A value that carries its own Java `equals` and `hashCode`. */
export interface JavaObject {
  equals(other: unknown): boolean;
  hashCode(): number;
}

/** The `hashCode` of a non-object identity value (`undefined`, a `bigint`), which a `WeakMap` cannot key. */
const IDENTITY_HASH = 0;

/**
 * The identity hash of each object hashed so far. Module-scoped mutable state: the numbers are arbitrary and
 * unobservable (see the file comment), so the order in which renders hand them out changes no output; JS runs
 * one caller at a time, and the `WeakMap` lets each object's entry go with the object.
 */
const IDENTITY_HASHES = new WeakMap<object, number>();
let nextIdentityHash = 0;

/** `System.identityHashCode(o)`: a stable per-object int32, handed out on first use. */
function identityHashCode(o: unknown): number {
  if ((typeof o !== 'object' && typeof o !== 'function') || o === null) return IDENTITY_HASH;
  let h = IDENTITY_HASHES.get(o);
  if (h === undefined) {
    nextIdentityHash = (nextIdentityHash + 1) | 0;
    h = nextIdentityHash;
    IDENTITY_HASHES.set(o, h);
  }
  return h;
}

function isJavaObject(o: unknown): o is JavaObject {
  return typeof o === 'object' && o !== null && 'equals' in o && 'hashCode' in o;
}

/** `Objects.equals(a, b)`: `a == b || (a != null && a.equals(b))`. */
export function javaEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a instanceof PyFloat) return b instanceof PyFloat && Object.is(a.v, b.v);
  return isJavaObject(a) && a.equals(b);
}

/** `Object.hashCode()` of a key value; see the file comment for identity objects. */
export function javaHashCode(o: unknown): number {
  if (typeof o === 'number') return javaIntegerHashCode(o);
  if (typeof o === 'string') return javaStringHashCode(o);
  if (typeof o === 'boolean') return javaBooleanHashCode(o);
  if (o instanceof PyFloat) return javaDoubleHashCode(o.v);
  if (isJavaObject(o)) return o.hashCode();
  return identityHashCode(o);
}

/** How `JavaLinkedHashMap` finds a key: by `===` (VALUE, IDENTITY) or through `javaEquals` (CUSTOM). */
export function javaKeyKind(o: unknown): KeyKind {
  if (typeof o === 'number' || typeof o === 'string' || typeof o === 'boolean') return KeyKind.VALUE;
  if (o instanceof PyFloat || isJavaObject(o)) return KeyKind.CUSTOM;
  return KeyKind.IDENTITY;
}

/**
 * A string that two keys share exactly when Java's `equals` holds between them, for the keys whose `equals`
 * runs no user code and whose content is all values: a `PyFloat` (`Double.equals`: NaN equals NaN, -0.0 is not
 * 0.0), and a `PyTuple` whose items are such keys, numbers (`Integer`), strings, booleans or `None`
 * (`Arrays.equals`). `undefined` for any other key, which stays found through its hash chain.
 * `JavaLinkedHashMap` finds a key that has one through a native index: a run of crafted keys of one Java hash
 * (`(i, 100000 - 31 * i)`) would otherwise scan one chain per probe, quadratic and outside the step limit
 * (review S8). Port-only, unobservable: such a probe's `equals` calls run no user code, and only a key with
 * the same structural string can equal it (a value is never `equals` to a `PyHashKey` or an identity object).
 */
export function javaStructuralKey(o: unknown): string | undefined {
  if (o instanceof PyFloat) return floatKey(o.v);
  if (o instanceof PyTuple) return tupleKey(o.items);
  return undefined;
}

/** `Double.equals` classes: `String(v)` is distinct per double, and every NaN is one class. */
function floatKey(v: number): string {
  if (Number.isNaN(v)) return 'fNaN';
  return Object.is(v, -0) ? 'f-0' : `f${v}`;
}

/** `t<length>(<items>)`, or `undefined` when an item has no structural key. Strings carry their length. */
function tupleKey(items: readonly unknown[]): string | undefined {
  let sb = `t${items.length}(`;
  for (const item of items) {
    const k = itemKey(item);
    if (k === undefined) return undefined;
    sb += k;
  }
  return `${sb})`;
}

function itemKey(item: unknown): string | undefined {
  if (typeof item === 'number') return `i${item};`;
  if (typeof item === 'string') return `s${item.length}:${item}`;
  if (typeof item === 'boolean') return item ? 'T' : 'F';
  if (item === PyNone.NONE) return 'N';
  return javaStructuralKey(item);
}

/** `Arrays.equals(Object[], Object[])`. */
export function javaArraysEquals(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!javaEquals(a[i], b[i])) return false;
  return true;
}

/** `Arrays.hashCode(Object[])` with {@link javaHashCode} per element. */
export function javaArraysHashCodeOf(items: readonly unknown[]): number {
  return javaArraysHashCode(items, javaHashCode);
}
