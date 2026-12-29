/**
 * One relationship line through the class parser, for unit tests that parse a single line with no diagram of their
 * own: the record the line keeps, with the core `Link` it built (cmc T10, review 2).
 */
import type { Relationship } from '../../src/diagrams/class/ast.js';
import { parseClassLines } from './class-parse.js';

/** The relationship `line` parses to, or null when it is not a relationship line. */
export function parseRelationshipLine(line: string, nsSep: string | null = null): Relationship | null {
  const lines = nsSep === null ? [line] : [`set separator ${nsSep}`, line];
  try {
    return parseClassLines(...lines).relationships[0] ?? null;
  } catch {
    return null;
  }
}
