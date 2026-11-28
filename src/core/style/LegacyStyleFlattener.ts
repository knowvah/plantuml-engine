/**
 * LegacyStyleFlattener — turns a {@link MergedStyleNode} tree into the flat `Style[]` every
 * loader (`StyleBuilder#loadInternal`, `StyleBuilder#muteStyle`) consumes. The walk accumulates a
 * {@link StyleQuery} along the path and emits one `Style` per node that has properties, in
 * tree order (named children, starred named, other, starred other).
 *
 * Two legacy behaviours are kept explicitly (LegacyStyleFlattener.java:62-74): a
 * stereotype-scoped node's values carry their `Specificity` stereotype count, and an
 * unrecognised selector word becomes a stereotype tag (as the old `Context#push` fallback).
 *
 * Translation notes: `EnumMap<PName, Value>` → a `Map` in PName ordinal order.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java:75-148
 */
import type { MergedStyleNode } from './parser/MergedStyleNode.js';
import type { PrioritizedValue } from './parser/PrioritizedValue.js';
import { PNAMES, type PName } from './PName.js';
import type { SName } from './SName.js';
import { Specificity } from './Specificity.js';
import { Style } from './Style.js';
import { StyleQuery } from './StyleQuery.js';
import type { Value } from './Value.js';
import { ValueImpl } from './ValueImpl.js';

/** `"depth(".length()`. @see LegacyStyleFlattener.java:144-146 */
const DEPTH_PREFIX_LENGTH = 'depth('.length;

/** Every declaration in `root`, as flat `Style`s. @see LegacyStyleFlattener.java:80-85 */
export function flatten(root: MergedStyleNode): Style[] {
  const result: Style[] = [];
  flattenNode(root, StyleQuery.empty(), result);
  return result;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java:87-100 */
function flattenNode(node: MergedStyleNode, pathSoFar: StyleQuery, result: Style[]): void {
  if (node.getProperties().size > 0)
    result.push(new Style(pathSoFar, toValueMap(node.getProperties(), pathSoFar.getStereotypes().size)));

  // A plain and a starred declaration of one selector live in two child slots (java:91-95).
  flattenNamedChildren(node.getNamedChildren(), pathSoFar, result);
  flattenNamedChildren(node.getStarredNamedChildren(), pathSoFar, result);
  flattenOtherChildren(node, node.getOtherChildren(), pathSoFar, result);
  flattenOtherChildren(node, node.getStarredOtherChildren(), pathSoFar, result);
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java:102-112 */
function flattenNamedChildren(
  children: ReadonlyMap<SName, MergedStyleNode>,
  pathSoFar: StyleQuery,
  result: Style[],
): void {
  for (const [name, child] of children) {
    let childSignature = pathSoFar.add(name);
    if (child.isStar()) childSignature = childSignature.addStar();
    flattenNode(child, childSignature, result);
  }
}

/**
 * `DEPTH` adds a level; `STEREOTYPE` and `UNKNOWN` both add a stereotype tag (java:122-127).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java:114-133
 */
function flattenOtherChildren(
  node: MergedStyleNode,
  children: ReadonlyMap<string, MergedStyleNode>,
  pathSoFar: StyleQuery,
  result: Style[],
): void {
  for (const [key, child] of children) {
    const kind = node.getOtherChildKind(key);
    let childSignature = kind === 'DEPTH' ? pathSoFar.addLevel(parseDepthKey(key)) : pathSoFar.withStereotype(key);
    if (child.isStar()) childSignature = childSignature.addStar();
    flattenNode(child, childSignature, result);
  }
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java:135-142 */
function toValueMap(properties: ReadonlyMap<PName, PrioritizedValue>, stereotypeCount: number): Map<PName, Value> {
  const result = new Map<PName, Value>();
  for (const name of PNAMES) {
    const pv = properties.get(name);
    if (pv === undefined) continue;
    const specificity = Specificity.atOrder(pv.getPriority()).withStereotypeCount(stereotypeCount);
    result.set(name, ValueImpl.of(pv.getLight(), pv.getDark(), specificity));
  }
  return result;
}

/** `Integer.parseInt(key.substring("depth(".length(), key.length() - 1))`. @see LegacyStyleFlattener.java:144-146 */
function parseDepthKey(key: string): number {
  return Number.parseInt(key.substring(DEPTH_PREFIX_LENGTH, key.length - 1), 10);
}
