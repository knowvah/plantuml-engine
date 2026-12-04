/**
 * cmc T7 (D9): `ClassDiagram#checkFinalError` runs on the model, and the projection copies what it changed onto the
 * records layout reads (D6): a link it shortened to length 1 shortens its record, and a group `packSomePackage`
 * packed marks its record `packed` while the child group's record display takes the same prefix the child entity's
 * display took (`AbstractEntityDiagram.java:94-98`). The groups are walked in `groups()` order, the order the packing
 * pass ran, so a chain accumulates its prefixes as it did there. The packed group's uid stays burned.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:73-89
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/AbstractEntityDiagram.java:85-106
 */
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import type { ClassDiagramAST } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';

/** `packSomePackage`'s separator when the diagram has none. @see AbstractEntityDiagram.java:87-88 */
const DEFAULT_SEPARATOR = '.';

/** A record's length when its arrow set none (`class-dot-graph.ts`'s `rel.length ?? 2`). */
const DEFAULT_LENGTH = 2;

/** `Display#get(0)` of a raw display, re-escaped so prepending it to another raw display re-parses to the same text. */
function firstDisplayLine(display: string): string {
  return (splitDisplayLines(display).lines[0] ?? '').replace(/\\/g, '\\\\');
}

/** Each link `checkFinalError` set to length 1 sets its record's length to 1. */
function copyLengths(diagram: ClassDiagram): void {
  for (const link of diagram.getLinks()) {
    const record = diagram.relationshipOf(link);
    if (record !== undefined && link.getLength() === 1 && (record.length ?? DEFAULT_LENGTH) !== 1) record.length = 1;
  }
}

/**
 * Each packed group's record is `packed`, and its child group's record display takes the group's first line. A record
 * already `packed` (only this pass sets it) was copied by an earlier call, so a second call changes nothing.
 */
function copyPacking(diagram: ClassDiagram): void {
  const separator = diagram.getNamespaceSeparator() ?? DEFAULT_SEPARATOR;
  for (const group of diagram.groups()) {
    if (!group.isPacked()) continue;
    const record = diagram.namespaceOrClaimPhantom(group);
    const child = group.groups()[0];
    const childRecord = child === undefined ? undefined : diagram.namespaceOrClaimPhantom(child);
    if (record === undefined || childRecord === undefined || record.packed === true) continue;
    record.packed = true;
    childRecord.display = firstDisplayLine(record.display) + separator + childRecord.display;
  }
}

/** `checkFinalError`'s link lengths and packing, copied onto the records. Run after the diagram's own call. */
export function copyFinalErrorToRecords(diagram: ClassDiagram): void {
  copyLengths(diagram);
  copyPacking(diagram);
}

/**
 * `ClassGeometry.packedGroupRanks` for a page AST, as a spreadable field
 * (absent when nothing is packed): each packed group's burned uid tick.
 */
export function packedGroupRanksField(ast: ClassDiagramAST): { packedGroupRanks?: readonly number[] } {
  const ranks = ast.namespaces.flatMap((n) =>
    n.packed === true && n.creationIndex !== undefined ? [n.creationIndex] : [],
  );
  return ranks.length > 0 ? { packedGroupRanks: ranks } : {};
}
