/**
 * PORT-ONLY. `EnumMap` iteration order for a JS `Map`: Java's `EnumMap`
 * iterates its keys in enum ordinal order whatever order they were put in.
 * The style engine's merged trees (`MergedStyleNode`, `Style`) are
 * `EnumMap`s keyed by `PName`/`SName`, and that order fixes the order styles
 * are flattened and loaded in.
 */

/**
 * `EnumMap.put`: sets `key`, keeping `map` (the SAME object, mutated in
 * place) in the ordinal order given by `order`.
 */
export function enumMapPut<K, V>(map: Map<K, V>, order: readonly K[], key: K, value: V): void {
  if (map.has(key)) {
    map.set(key, value);
    return;
  }
  map.set(key, value);
  const ordered = order.filter((k) => map.has(k)).map((k) => [k, map.get(k) as V] as const);
  map.clear();
  for (const [k, v] of ordered) map.set(k, v);
}
