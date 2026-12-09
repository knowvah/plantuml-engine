/**
 * CucaDiagramSimplifierState: turns every autarkic state group into a leaf, deepest first. Each one is laid out on its
 * own ({@link GroupMakerState}, a nested svek pass that lays out before its parent's) and becomes a `STATE` leaf, or a
 * `STATE_CONCURRENT` leaf for a concurrent region, whose image is that result. It repeats until no group is autarkic,
 * since overriding a group removes its inner links and can make its parent autarkic.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/CucaDiagramSimplifierState.java:53-108
 */
import type { Entity } from '../abel/Entity.js';
import { GroupType } from '../abel/GroupType.js';
import { LeafType } from '../abel/LeafType.js';
import type { DotMode } from '../svek/DotMode.js';
import { GroupMakerState } from '../svek/GroupMakerState.js';
import type { SvekDiagram, SvekDriverSeams } from '../svek/svek-driver-seams.js';

/** @see CucaDiagramSimplifierState.java:53 */
export class CucaDiagramSimplifierState {
  /** @see CucaDiagramSimplifierState.java:55-72 */
  simplify(diagram: SvekDiagram, seams: SvekDriverSeams, dotMode: DotMode): void {
    let changed: boolean;
    do {
      changed = false;
      const groups = getOrdered(diagram.getRootGroup());
      for (const g of groups)
        if (g.isAutarkic()) {
          const maker = new GroupMakerState(diagram, g, seams, dotMode);
          const img = maker.getImage();
          g.overrideImage(
            img,
            g.getGroupType() === GroupType.CONCURRENT_STATE ? LeafType.STATE_CONCURRENT : LeafType.STATE,
          );

          changed = true;
        }
    } while (changed);
  }
}

/**
 * Every group under `root`, level by level (each level's children reversed), then the whole reversed: the deepest,
 * last-declared group first. @see CucaDiagramSimplifierState.java:74-91, 100-106
 */
export function getOrdered(root: Entity): Entity[] {
  const ordered = new Set<Entity>([root]);
  for (;;) {
    const size = ordered.size;
    addOneLevel(ordered);
    if (size === ordered.size) break;
  }
  const result: Entity[] = [];
  for (const g of ordered) if (g.isRoot() === false) result.unshift(g);

  return result;
}

/** @see CucaDiagramSimplifierState.java:93-98 */
function addOneLevel(currents: Set<Entity>): void {
  for (const g of [...currents]) for (const child of [...g.groups()].reverse()) currents.add(child);
}
