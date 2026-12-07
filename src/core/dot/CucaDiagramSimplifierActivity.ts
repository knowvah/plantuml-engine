/**
 * CucaDiagramSimplifierActivity: turns every autarkic group into a leaf. Each one is laid out on its own
 * ({@link GroupMakerActivity}, a nested svek pass that lays out before the parent's) and becomes an `ACTIVITY` leaf
 * whose image is that result. It repeats until no group is autarkic, since overriding a group changes what
 * `diagram.groups()` answers.
 *
 * Moved from `activity-legacy/CucaDiagramSimplifierActivity.ts` (sdc T8, D5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/CucaDiagramSimplifierActivity.java:50-68
 */
import { LeafType } from '../abel/LeafType.js';
import type { DotMode } from '../svek/DotMode.js';
import { GroupMakerActivity } from '../svek/GroupMakerActivity.js';
import type { SvekDiagram, SvekDriverSeams } from '../svek/svek-driver-seams.js';

/** @see CucaDiagramSimplifierActivity.java:50 */
export class CucaDiagramSimplifierActivity {
  /** @see CucaDiagramSimplifierActivity.java:52-68 */
  simplify(diagram: SvekDiagram, seams: SvekDriverSeams, dotMode: DotMode): void {
    let changed: boolean;
    do {
      changed = false;
      const groups = [...diagram.groups()];
      for (const g of groups)
        if (g.isAutarkic()) {
          const maker = new GroupMakerActivity(diagram, g, seams, dotMode);
          const img = maker.getImage();
          g.overrideImage(img, LeafType.ACTIVITY);

          changed = true;
        }
    } while (changed);
  }
}
