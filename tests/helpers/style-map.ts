import type { StyleMap } from '../../src/core/skinparam.js';

/** Build a StyleMap from a plain object of selector → declarations. */
export function styleMap(spec: Record<string, Record<string, string>>): StyleMap {
  return new Map(Object.entries(spec).map(([selector, decls]) => [selector, new Map(Object.entries(decls))]));
}
