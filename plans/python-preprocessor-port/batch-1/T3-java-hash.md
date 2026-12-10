# T3: Java hash semantics and `JavaLinkedHashMap`

**Read:** `PyDict.java` and `PySet.java` whole at the pin, `PyHashKey.java`, `PyTuple.java:15-22`; grep `hashCode`
across `sanskrit` (what `hash()` returns: `Builtins.java`). D3. The existing HashMap replay:
`src/core/java-hash-set.ts:1-22`.

## Steps

1. `src/core/sanskrit/java-hash.ts`: `String.hashCode` (int32, `s[0]*31^(n-1) + ...` with `Math.imul`),
   `Integer.hashCode`, `Boolean.hashCode` if used, `Double.hashCode` (`bits ^ (bits >>> 32)` over
   `doubleToLongBits`, NaN canonicalised), `Arrays.hashCode(Object[])`. Each `@see` the JDK line.
2. `src/core/sanskrit/JavaLinkedHashMap.ts` (port-only, D3): buckets by `hash(k)`, `equals` within a bucket,
   insertion order kept by a doubly linked list or an ordered `Map` of entries; re-`put` of an existing key keeps its
   position (`LinkedHashMap` default access order = insertion).
3. Grep each plain `HashMap` iteration site listed in D3 and journal, per site, whether its order is observable
   (output or error text) — T4-T15 consume that list.

## Acceptance
- Given `javaStringHashCode('hello')`, then `99162322`; given `''`, then `0`; given `'polygenelubricants'`, then
  `-2147483648`.
- Given `javaDoubleHashCode(1.5)`, then `1073217536`; given `-0.0` and `0.0`, then different values.
- Given a map with tuple-like keys under structural equals, when two equal keys are put, then size is 1 and the first
  key's position is kept.
- Given removals and re-insertions, then `keys()` returns insertion order.

Observability: N/A. Rollback: Reversible.
