/**
 * ClusterManager: the cursor `GraphvizImageBuilder` prints into. `openCluster` makes a child of the current cluster
 * (four `ColorSequence` values) and registers it, `addNode` files a node under the current cluster, `closeCluster`
 * returns to the parent. One per maker or nested group pass.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterManager.java:40-74
 */
import type { Entity } from '../abel/Entity.js';
import { IllegalStateException } from '../real/AbstractReal.js';
import type { Bibliotekon } from './Bibliotekon.js';
import type { ClusterHeaderResult } from './ClusterHeader.js';
import type { ClusterLayout, ClusterLayoutNode } from './cluster-layout.js';

/** @see ClusterManager.java:40 */
export class ClusterManager {
  private readonly bibliotekon: Bibliotekon;
  private current: ClusterLayout;

  /** @see ClusterManager.java:45-48 */
  constructor(bibliotekon: Bibliotekon, root: ClusterLayout) {
    this.bibliotekon = bibliotekon;
    this.current = root;
  }

  /** @see ClusterManager.java:50-52 */
  addNode(node: ClusterLayoutNode): void {
    this.current.addNode(node);
  }

  /** @see ClusterManager.java:54-57 */
  openCluster(g: Entity, clusterHeader: ClusterHeaderResult): void {
    this.current = this.current.createChild(g.getLocation(), clusterHeader, this.bibliotekon.getColorSequence(), g);
    this.bibliotekon.addCluster(this.current);
  }

  /** @see ClusterManager.java:59-64 */
  closeCluster(): void {
    const parent = this.current.getParentCluster();
    if (parent === undefined) throw new IllegalStateException('closeCluster on the root cluster');

    this.current = parent;
  }

  /** @see ClusterManager.java:66-68 */
  getBibliotekon(): Bibliotekon {
    return this.bibliotekon;
  }

  /** @see ClusterManager.java:70-72 */
  getCurrent(): ClusterLayout {
    return this.current;
  }
}
