/**
 * `parseRelationshipWithArrow` against a fresh class diagram, for unit tests that parse one relationship line with
 * no diagram of their own: the diagram carries `nsSep` and names no quark yet (cmc T10, review 2).
 */
import type { UmlSource } from '../../src/core/block-extractor.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import type { Relationship } from '../../src/diagrams/class/ast.js';
import { createClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import { parseRelationshipWithArrow } from '../../src/diagrams/class/class-relationship-parser.js';

const NO_SOURCE: UmlSource = { lines: [], type: 'class' };

/** The relationship `line` parses to, or null when it is not a relationship line. */
export function parseRelationshipLine(line: string, nsSep: string | null = null): Relationship | null {
  const diagram = createClassDiagram(NO_SOURCE, new PreprocessingArtifact());
  diagram.setNamespaceSeparator(nsSep ?? undefined);
  return parseRelationshipWithArrow(line, diagram)?.rel ?? null;
}
