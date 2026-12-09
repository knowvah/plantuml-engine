/**
 * CucaDiagramFileMakerSvek: the svek file maker. `getTextBlock` simplifies the diagram (an activity's autarkic groups
 * become leaves, D5), then runs the root pass: `DotData` over the ordered links, `GraphvizImageBuilder#buildImage`
 * with the diagram's `getDotStringSkek()`.
 *
 * Port-only: the measuring seams replace `FileFormatOption` (`svek-driver-seams.ts`); the svek debug `basefile` is
 * never opened (`GraphvizImageBuilder.ts`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:53-114
 */
import type { Link } from '../abel/Link.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import { CucaDiagramSimplifierActivity } from '../dot/CucaDiagramSimplifierActivity.js';
import { CucaDiagramSimplifierState } from '../dot/CucaDiagramSimplifierState.js';
import { DotData } from '../dot/DotData.js';
import { CucaDiagramFileMaker } from './CucaDiagramFileMaker.js';
import { DotMode } from './DotMode.js';
import { DotStringFactory } from './DotStringFactory.js';
import { GraphvizImageBuilder, type GraphvizImage } from './GraphvizImageBuilder.js';
import { engineSeamsOf, type SvekDriverSeams } from './svek-driver-seams.js';

/** @see CucaDiagramFileMakerSvek.java:53 */
export class CucaDiagramFileMakerSvek extends CucaDiagramFileMaker {
  /** @see CucaDiagramFileMakerSvek.java:59-88 */
  getTextBlock(seams: SvekDriverSeams): GraphvizImage {
    const diagramType = this.diagram.getDiagramType();
    if (diagramType === UpstreamDiagramType.ACTIVITY)
      new CucaDiagramSimplifierActivity().simplify(this.diagram, seams, DotMode.NORMAL);
    else if (diagramType === UpstreamDiagramType.STATE)
      new CucaDiagramSimplifierState().simplify(this.diagram, seams, DotMode.NORMAL);

    return this.imageBuilder(seams).buildImage(seams.stringBounder, this.diagram.getDotStringSkek());
  }

  /** The root pass's `DotStringFactory`, `DotData` and builder. @see CucaDiagramFileMakerSvek.java:71-78 */
  private imageBuilder(seams: SvekDriverSeams): GraphvizImageBuilder {
    const { diagram } = this;
    const diagramType = diagram.getDiagramType();
    const skinParam = diagram.getSkinParam();
    const root = this.clusterManager.getCurrent();
    const dotStringFactory = new DotStringFactory(this.bibliotekon, root, diagramType, skinParam);
    const links = this.getOrderedLinks();
    const dotData = new DotData({
      entityFactory: diagram,
      topParent: diagram.getRootGroup(),
      links,
      leafs: diagram.leafs(),
      groupHierarchy: diagram,
      portionShower: diagram,
    });
    return new GraphvizImageBuilder({
      dotData,
      dotMode: DotMode.NORMAL,
      dotStringFactory,
      clusterManager: this.clusterManager,
      edgeContext: { diagramType, skinParam, stringBounder: seams.stringBounder },
      inkWalk: seams.inkWalk,
      ...engineSeamsOf(seams),
    });
  }

  /** @see CucaDiagramFileMakerSvek.java:90-96 */
  private getOrderedLinks(): Link[] {
    const result: Link[] = [];
    for (const l of this.diagram.getLinks()) addLinkNew(result, l);

    return result;
  }
}

/** A link goes after the last one with the same connections, else at the end. @see CucaDiagramFileMakerSvek.java:98-114 */
export function addLinkNew(result: Link[], link: Link): void {
  for (let i = 0; i < result.length; i++) {
    const other = result[i]!;
    if (other.sameConnections(link)) {
      while (i < result.length && result[i]!.sameConnections(link)) i++;

      if (i === result.length) result.push(link);
      else result.splice(i, 0, link);

      return;
    }
  }
  result.push(link);
}
