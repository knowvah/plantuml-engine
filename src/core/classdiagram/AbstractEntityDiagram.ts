/**
 * `AbstractEntityDiagram`: the shared base of the entity diagrams (class, description, state, chen), a `CucaDiagram`
 * that adds the svek DOT defaults, the CLI description and the package-packing pass (cmde D2).
 *
 * `getDescription` returns the description's text: core has no `DiagramDescription` class, and the `ListSpriteDiagram`
 * precedent (`ListSpriteDiagram.ts:57-60`) returns the string. Upstream only reads it from the Java API and CLI
 * (`Pipe.java:175`, `SourceStringReader.java:197`), never a rendering path. The source id (`UmlSource#getId`, the
 * `@startuml <id>` word) is not on core's `UmlSource` brand (`TitledDiagram.ts:73-81`), so the `, id` suffix is never
 * appended; it lands with the diagram-stack port.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/AbstractEntityDiagram.java:53-108
 */
import { CucaDiagram } from '../cucadiagram/CucaDiagram.js';
import { PragmaKey } from '../skin/PragmaKey.js';

/**
 * The four fixed DOT lines every entity diagram starts its graph with.
 * @see AbstractEntityDiagram.java:61-62
 */
const DOT_STRINGS: readonly string[] = [
  'nodesep=.35;',
  'ranksep=0.8;',
  'edge [fontsize=11,labelfontsize=11];',
  'node [fontsize=11,height=.35,width=.55];',
];

/** `packSomePackage`'s separator when the diagram has none. @see AbstractEntityDiagram.java:87-88 */
const DEFAULT_PACK_SEPARATOR = '.';

/** @see AbstractEntityDiagram.java:53 */
export abstract class AbstractEntityDiagram extends CucaDiagram {
  /**
   * The fixed lines, then the `GRAPH_ATTRIBUTES` pragma's value when it is defined.
   * @see AbstractEntityDiagram.java:60-70
   */
  protected override getDotStrings(): readonly string[] {
    if (!this.getPragma().isDefine(PragmaKey.GRAPH_ATTRIBUTES)) return DOT_STRINGS;

    const attribute = this.getPragma().getValue(PragmaKey.GRAPH_ATTRIBUTES) as string;
    return [...DOT_STRINGS, attribute];
  }

  /**
   * `(<n> entities)`, counting the leaves (see the class comment for the omitted source id).
   * @see AbstractEntityDiagram.java:72-83
   */
  getDescription(): string {
    return `(${this.leafs().length} entities)`;
  }

  /**
   * Packs every group that holds exactly one group and nothing else, with no link touching it
   * (`Entity#canBePacked`): its child's first display line gains the group's first line and the separator, and the
   * group is marked packed. Rescans until a pass packs nothing. Mutates the entities in place, as upstream does.
   * @see AbstractEntityDiagram.java:85-106
   */
  protected packSomePackage(): void {
    const separator = this.getNamespaceSeparator() ?? DEFAULT_PACK_SEPARATOR;

    for (;;) {
      let changed = false;
      for (const group of this.groups())
        if (group.canBePacked()) {
          const child = group.groups()[0];
          // Java `groups().iterator().next()`; `canBePacked` has proven exactly one child group.
          if (child === undefined) throw new Error('NoSuchElementException');
          const appended = `${String(group.getDisplay().get(0))}${separator}`;
          child.setDisplay(child.getDisplay().appendFirstLine(appended));
          group.setPacked(true);
          changed = true;
        }

      if (!changed) return;
    }
  }
}
