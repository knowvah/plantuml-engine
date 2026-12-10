/**
 * JavaLinkedHashMap.ts — port-only (decision D3): the `LinkedHashMap<Object,
 * ...>` that `PyDict.map` and `PySet.map` are (`PyDict.java:21`,
 * `PySet.java:18`), with the key's Java `equals`/`hashCode` supplied as
 * functions because a TS value has neither.
 *
 * Contract, as `java.util.HashMap.putVal`/`getNode` (`p.hash == hash &&
 * ((k = p.key) == key || key.equals(k))`):
 *  - `equals` is called only between two keys whose `hash` values are
 *    equal, and never for the identical key (`===`). `equals` may therefore
 *    run user code (`PyHashKey.equals` calls `PyOps.eq`,
 *    `PyHashKey.java:26-29`), and does so exactly when Java would.
 *  - `hash` is called at most once per operation on the probe key, never on
 *    stored keys; a stored key's hash is the one it had when it was put.
 *  - The hash is read as a Java `int` (`| 0`); keys of equal hash share a
 *    chain, in insertion order, like a bucket.
 *  - Iteration is insertion order (`LinkedHashMap` default, not access
 *    order); re-putting an existing key keeps its position and its first key.
 *  - Mutating the map while iterating is unspecified here (Java throws
 *    `ConcurrentModificationException`); `PyDict.modCount` guards callers.
 *
 * Key kinds (see {@link KeyKind}). A key whose Java `equals` is exactly `===`
 * (a `String`, `Integer`, `Boolean`, or an `Object` with no `equals`) can
 * only ever equal itself, so such a key is found through a native `Map`
 * index in O(1) instead of by scanning its chain, and its probe makes no
 * `equals` call: in Java `String/Integer/Boolean/Object.equals` against any
 * other key is false unless `==`. A VALUE key is also chained by its hash,
 * so a custom probe of the same hash (a `PyTuple`, `PyHashKey`) reaches it
 * as `getNode` would; VALUE keys are chained lazily, by one pass over the
 * insertion-ordered list on the first CUSTOM operation, so a map that only
 * ever holds VALUE and IDENTITY keys (most dicts) builds no chain at all. An
 * IDENTITY key's Java hash is arbitrary and no output depends on it, so it is
 * indexed only. Without a classifier every key is CUSTOM: chains only.
 *
 * A CUSTOM key may also have a structural key (`structuralKeyOf`, a string two
 * keys share exactly when `equals` holds and whose `equals` runs no user code:
 * value-only tuples and floats). Such a key is found through a second native
 * index, by that string, and its probe makes no `equals` call (unobservable,
 * as no user code would run); it is chained all the same, so a probe with
 * user `equals` of the same hash still reaches it in insertion order. Upstream
 * scans the chain: a run of crafted keys of one hash is quadratic there
 * (review S8).
 *
 * @see java.util.LinkedHashMap
 * @see sanskrit/PyDict.java:21 at b066ee08c
 */

/** How a key is looked up. */
export const KeyKind = {
  /** `equals` is `===` and `hashCode` is deterministic (string, number, boolean): index and chain. */
  VALUE: 0,
  /** `equals` is `===` and the hash is arbitrary (plain object): index only. */
  IDENTITY: 1,
  /** Own `equals`/`hashCode`: chain only. */
  CUSTOM: 2,
} as const;
export type KeyKind = (typeof KeyKind)[keyof typeof KeyKind];

const ALL_CUSTOM = (): KeyKind => KeyKind.CUSTOM;
const NO_STRUCTURE = (): string | undefined => undefined;

/** A chain: its only node, or (on a collision) its nodes in insertion order, so that `unlink` stays O(1). */
type Chain<K, V> = Node<K, V> | Set<Node<K, V>>;

/** What a key is looked up by. */
interface Probe {
  readonly kind: KeyKind;
  readonly structure: string | undefined;
}

interface Node<K, V> {
  readonly key: K;
  readonly kind: KeyKind;
  /** The Java hash; a VALUE key's is computed when the map starts chaining VALUE keys. */
  hash: number | undefined;
  /** A CUSTOM key's structural key, when it has one: its entry in {@link JavaLinkedHashMap.structural}. */
  readonly structure: string | undefined;
  value: V;
  prev: Node<K, V> | undefined;
  next: Node<K, V> | undefined;
}

/**
 * An insertion-ordered hash map over caller-supplied Java `hashCode` and
 * `equals`.
 *
 * @see java.util.LinkedHashMap
 */
export class JavaLinkedHashMap<K, V> {
  /**
   * Nodes by hash; each chain is in insertion order. Never holds an empty chain. Holds the CUSTOM nodes, and the
   * VALUE nodes once {@link chainsValues} is set.
   */
  private readonly chains = new Map<number, Chain<K, V>>();
  /** The VALUE and IDENTITY nodes by key (`===`). */
  private readonly index = new Map<unknown, Node<K, V>>();
  /** The CUSTOM nodes that have a structural key, by that key. */
  private readonly structural = new Map<string, Node<K, V>>();
  private head: Node<K, V> | undefined;
  private tail: Node<K, V> | undefined;
  private count = 0;
  /** Whether VALUE nodes are in {@link chains}: set by the first CUSTOM operation, cleared by `clear`. */
  private chainsValues = false;

  /**
   * @param hash the key's `hashCode()`.
   * @param equals the key's `equals(Object)`; see the class contract.
   * @param kindOf the {@link KeyKind} of a key; every key is CUSTOM by default.
   * @param structuralKeyOf a CUSTOM key's structural key (see the class comment); none by default.
   */
  constructor(
    private readonly hash: (k: K) => number,
    private readonly equals: (a: K, b: K) => boolean,
    private readonly kindOf: (k: K) => KeyKind = ALL_CUSTOM,
    private readonly structuralKeyOf: (k: K) => string | undefined = NO_STRUCTURE,
  ) {}

  /** `LinkedHashMap.size()`. */
  get size(): number {
    return this.count;
  }

  /** `HashMap.get`: the value, or `undefined` when absent. */
  get(key: K): V | undefined {
    return this.find(key, this.probe(key))?.value;
  }

  /** `HashMap.containsKey`. */
  containsKey(key: K): boolean {
    return this.find(key, this.probe(key)) !== undefined;
  }

  /**
   * `HashMap.put`: returns the previous value or `undefined`. An existing
   * key keeps its position and its original key object.
   */
  put(key: K, value: V): V | undefined {
    const probe = this.probe(key);
    const hash = this.chained(probe.kind) ? this.hash(key) | 0 : undefined;
    const found = this.find(key, probe, hash);
    if (found !== undefined) {
      const old = found.value;
      found.value = value;
      return old;
    }
    this.append({ key, ...probe, hash, value, prev: this.tail, next: undefined });
    return undefined;
  }

  /** `HashMap.remove`: returns the removed value or `undefined`. */
  remove(key: K): V | undefined {
    const found = this.find(key, this.probe(key));
    if (found === undefined) return undefined;
    this.unlink(found);
    return found.value;
  }

  /** `LinkedHashMap`'s tail entry (`tail`, Java 21 `lastEntry()`), or `undefined` when empty. */
  lastEntry(): [K, V] | undefined {
    return this.tail === undefined ? undefined : [this.tail.key, this.tail.value];
  }

  /** `HashMap.clear`. */
  clear(): void {
    this.chains.clear();
    this.index.clear();
    this.structural.clear();
    this.chainsValues = false;
    this.head = undefined;
    this.tail = undefined;
    this.count = 0;
  }

  /** `LinkedHashMap.keySet()` in insertion order. */
  *keys(): IterableIterator<K> {
    for (let n = this.head; n !== undefined; n = n.next) yield n.key;
  }

  /** `LinkedHashMap.values()` in insertion order. */
  *values(): IterableIterator<V> {
    for (let n = this.head; n !== undefined; n = n.next) yield n.value;
  }

  /** `LinkedHashMap.entrySet()` in insertion order. */
  *entries(): IterableIterator<[K, V]> {
    for (let n = this.head; n !== undefined; n = n.next) yield [n.key, n.value];
  }

  /** A key's kind, and its structural key when it is CUSTOM and has one. */
  private probe(key: K): Probe {
    const kind = this.kindOf(key);
    return { kind, structure: kind === KeyKind.CUSTOM ? this.structuralKeyOf(key) : undefined };
  }

  /**
   * `getNode`: same hash, then `==`, then `equals(stored)` on the probe; `===` keys go through the index, keys
   * with a structural key through the structural index.
   */
  private find(key: K, probe: Probe, hash?: number): Node<K, V> | undefined {
    if (probe.kind !== KeyKind.CUSTOM) return this.index.get(key);
    if (probe.structure !== undefined) return this.structural.get(probe.structure);
    if (!this.chainsValues) this.chainValues();
    const chain = this.chains.get(hash ?? this.hash(key) | 0);
    if (chain === undefined) return undefined;
    if (!(chain instanceof Set)) return chain.key === key || this.equals(key, chain.key) ? chain : undefined;
    for (const n of chain) if (n.key === key || this.equals(key, n.key)) return n;
    return undefined;
  }

  private append(node: Node<K, V>): void {
    if (this.tail === undefined) this.head = node;
    else this.tail.next = node;
    this.tail = node;
    if (node.kind !== KeyKind.CUSTOM) this.index.set(node.key, node);
    if (node.structure !== undefined) this.structural.set(node.structure, node);
    if (this.chained(node.kind)) this.chain(node);
    this.count++;
  }

  /** Whether a node of this kind belongs in {@link chains} now. */
  private chained(kind: KeyKind): boolean {
    return kind === KeyKind.CUSTOM || (kind === KeyKind.VALUE && this.chainsValues);
  }

  private chain(node: Node<K, V>): void {
    node.hash ??= this.hash(node.key) | 0;
    const chain = this.chains.get(node.hash);
    if (chain === undefined) this.chains.set(node.hash, node);
    else if (chain instanceof Set) chain.add(node);
    else this.chains.set(node.hash, new Set([chain, node]));
  }

  /**
   * The first CUSTOM operation: rebuild the chains from the insertion-ordered list, so that every chain keeps the
   * insertion order of its CUSTOM and VALUE nodes, then keep chaining VALUE nodes.
   */
  private chainValues(): void {
    this.chainsValues = true;
    this.chains.clear();
    for (let n = this.head; n !== undefined; n = n.next) if (n.kind !== KeyKind.IDENTITY) this.chain(n);
  }

  private unlink(node: Node<K, V>): void {
    if (node.prev === undefined) this.head = node.next;
    else node.prev.next = node.next;
    if (node.next === undefined) this.tail = node.prev;
    else node.next.prev = node.prev;
    if (node.kind !== KeyKind.CUSTOM) this.index.delete(node.key);
    if (node.structure !== undefined) this.structural.delete(node.structure);
    if (this.chained(node.kind)) {
      const chain = this.chains.get(node.hash!)!;
      if (chain instanceof Set) chain.delete(node);
      // A Set chain starts with two nodes and is never collapsed back to a node, so removals take it to one
      // node and then to none: the size test is what drops an emptied Set.
      if (!(chain instanceof Set) || chain.size === 0) this.chains.delete(node.hash!);
    }
    this.count--;
  }
}
