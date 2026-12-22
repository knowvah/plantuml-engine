/**
 * `map[key]` for a key the document writes, such as a stereotype label: an own entry only. A plain object also answers
 * `constructor` or `toString` with a function off its prototype, where upstream's `HashMap` holds nothing.
 */
export function ownEntry<V>(map: Readonly<Record<string, V>> | undefined, key: string): V | undefined {
  return map !== undefined && Object.hasOwn(map, key) ? map[key] : undefined;
}
