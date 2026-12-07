/**
 * CucaDiagramFileMaker: the base of the cuca file makers. It owns the root pass's `Bibliotekon` (over every link of
 * the diagram) and its `ClusterManager`, opened on the root cluster.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMaker.java:46-71
 */
import type { Entity } from '../abel/Entity.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { Bibliotekon } from './Bibliotekon.js';
import { ClusterLayout } from './cluster-layout.js';
import { ClusterManager } from './ClusterManager.js';
import type { SvekDiagram, SvekDriverSeams } from './svek-driver-seams.js';

/** @see CucaDiagramFileMaker.java:46 */
export abstract class CucaDiagramFileMaker {
  protected readonly diagram: SvekDiagram;
  protected readonly bibliotekon: Bibliotekon;
  protected readonly clusterManager: ClusterManager;

  /** `this(diagram, diagram.getRootGroup())` when `root` is absent. @see CucaDiagramFileMaker.java:52-61 */
  constructor(diagram: SvekDiagram, root: Entity = diagram.getRootGroup()) {
    this.diagram = diagram;
    this.bibliotekon = new Bibliotekon(diagram.getLinks());
    const rootCluster = ClusterLayout.root(undefined, diagram, this.bibliotekon.getColorSequence(), root);
    this.clusterManager = new ClusterManager(this.bibliotekon, rootCluster);
  }

  /** @see CucaDiagramFileMaker.java:63-65 */
  protected getBibliotekon(): Bibliotekon {
    return this.bibliotekon;
  }

  /** @see CucaDiagramFileMaker.java:67-68 */
  abstract getTextBlock(seams: SvekDriverSeams): TextBlock;
}
