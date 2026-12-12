# T5: containers

**Read** (pin, whole): `PyDict` (115), `PySet` (372), `PyHashKey` (30), `PyView` (41), `PyIter` (109),
`Memory` (167). D3, and T3's journal list of HashMap iteration sites.

## Steps

1. `PyDict.map` and `PySet.map` are T3's `JavaLinkedHashMap`, keyed by `PyDict.norm` (`PyDict.java:29-75`), entries
   keep the key as given. Keep `modCount` and the iterator's change detection (`PyDict.java:23-27`, `PyIter`).
2. `PySet`'s method table (`PySet.java:240-372`) is a plain `HashMap<String, Builtin>`: lookup only, so a TS `Map`
   (comment why).
3. `Memory` accounts allocations against the limits (`Memory.java`); its iteration over `in.modules.values()` and
   maps sums sizes: order unobservable (comment).
4. Tests: `norm` cases (`True` ↔ `1`, `1.0` ↔ `1`, `1.5` stays a float key, nested tuples, unhashable list/dict/set
   → `TypeError: unhashable type: 'list'`, depth > 1000 → `RecursionError`), set algebra keeps insertion order,
   dict change during iteration raises as upstream.

## Acceptance
- Given `d[1] = 'a'; d[True] = 'b'; d[1.0] = 'c'`, then one entry, key `1` (as first given), value `'c'`.
- Given a list as a key, then `PyError` `unhashable type: 'list'`.
- Given a set built from `3, 1, 2`, when iterated, then `3, 1, 2` (insertion order, `PySet.java:12` doc).
- Given a key tuple nested 1001 deep, then `RecursionError: maximum recursion depth exceeded`.

Observability: N/A. Rollback: Reversible.
