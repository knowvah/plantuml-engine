/**
 * `together { }` and `}` for the class parser, through `ClassDiagram` (cmc T4b).
 *
 * Upstream keeps ONE stack for groups and togethers (`CucaDiagram.stacks`): `CommandTogether` pushes a `Together`
 * (`gotoTogether`), `CommandEndPackage` pops whatever is on top (`endGroup`). `reallyCreateLeaf` stamps
 * `currentTogether()` on every leaf, and `gotoGroup` on a group it creates; the projection lists each block's members
 * from those stamps (`class-ast-from-diagram.ts`). Core runs it (`CucaDiagram.java:188-194,232,339-374`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandTogether.java:73-76
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandEndPackage.java
 */
import type { ParseState } from './parser.js';
import { closeContainer } from './class-container.js';
import { refuseExecution } from './class-parse-state.js';

/** `CommandEndPackage`'s error when `endGroup` finds nothing to close. @see CommandEndPackage.java:73-76 */
const NO_PACKAGE_DEFINED = 'No package or namespace defined';

/** `together {`: `diagram.gotoTogether()`. @see CommandTogether.java:73-76 */
export function openTogetherBlock(state: ParseState): void {
  state.diagram.gotoTogether();
}

/**
 * A `}` no open body claimed: `CommandEndPackage` pops whatever is on top (`endGroup`), a descriptive container's close
 * first applying its usymbol and its empty-leaf drawing (`closeContainer`). A `}` with only the root open pops the
 * root, as upstream does: the page still draws when nothing follows, a later command that reads the current group
 * throws `IllegalStateException` (`CucaDiagram.java:177-186`), and a second `}` finds nothing to close.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandEndPackage.java:71-78
 */
export function closeBraceScope(state: ParseState): void {
  if (state.pendingBodyId !== null) {
    state.pendingBodyId = null;
    return;
  }
  const d = state.diagram;
  if (!d.isStacksEmpty() && d.currentTogether() === undefined) {
    const group = d.getCurrentGroup();
    if (!group.getQuark().isRoot()) closeContainer(state, group);
  }
  if (!d.endGroup()) refuseExecution(state, NO_PACKAGE_DEFINED);
}
