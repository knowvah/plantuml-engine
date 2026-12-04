/**
 * The generic-clause grammar for class diagrams. Split out of
 * `class-namespace.ts` (line cap); re-exported from it so existing `from './class-namespace.js'` import sites are
 * unchanged. cmc T10: the reference resolution this file carried (`resolveReference`, `countByName`,
 * `firstWithName`, `eventuallyBuildPhantomGroups`, `ensureNamespaceChain`, `qualifiedId`) had no caller since the
 * class parser resolves through `ClassDiagram#quarkInContext` (T4a/T4b) and was deleted. cmc T11: `splitOnSeparator`
 * lost its last caller (`idLeaf`, T10) and was deleted too.
 */

/**
 * Bounded (4-level) nested `<...>` generic-body regex — mirrors upstream
 * `GenericRegexProducer.getGenericRegex(level)`; used for a classifier's own
 * generic clause and for a discarded trailing generic on an
 * extends/implements parent (`extends BaseChat<A>`). Bounding at 4 is
 * upstream's own choice, not an approximation.
 * @see ~/git/plantuml/.../classdiagram/command/GenericRegexProducer.java
 */
function nestedGenericBodyRegex(level: number): string {
  const inner = level <= 0 ? '' : nestedGenericBodyRegex(level - 1);
  return `(?:[^<>/]|<${inner}>)*`;
}
export const GENERIC_BODY_PATTERN = '[^<>/]' + nestedGenericBodyRegex(4);
export const GENERIC_CLAUSE_RE = new RegExp(`^<(${GENERIC_BODY_PATTERN})>$`);

/** Split on top-level commas only — a comma nested in a param's own
 *  `<...>` (`Map<K, V>`) does not split. */
export function splitTopLevelCommas(raw: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '<') depth++;
    else if (raw[i] === '>') depth--;
    else if (raw[i] === ',' && depth === 0) {
      parts.push(raw.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(raw.slice(start));
  return parts.map((p) => p.trim()).filter((p) => p !== '');
}
