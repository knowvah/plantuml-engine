/**
 * The `together { }` blocks of one svek pass, as the seam takes them: an id per `Together`, its parent's id, and the
 * block each node and each cluster is in. The seam prints the subgraphs (`svek-dot-together.ts`, the
 * `printCluster2`/`printTogether` walk), so only the membership is written here.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:531-596
 */
import type { Together } from '../abel/Together.js';
import type { DotInputTogether } from '../graph-layout.types.js';
import type { ClusterLayout } from './cluster-layout.js';

/** The id prefix of a block. Port-only: upstream names the subgraph `<cluster id>t<togetherCounter>`. */
const TOGETHER_PREFIX = '__together_';

/** Mutable by contract: each `idOf` registers the block and its parents the first time it is met. */
export class SvekTogethers {
  private readonly entries = new Map<Together, DotInputTogether>();

  /**
   * The id of `together`, its parents registered first (`addTogetherWithParents`). `enclosing` is the block of the
   * packed group the member is printed in ({@link togetherOfCluster}): a block with no parent nests there.
   * @see Cluster.java:590-596
   */
  idOf(together: Together, enclosing?: Together): string {
    const known = this.entries.get(together);
    if (known !== undefined) return known.id;

    const parent = together.getParent() ?? enclosing;
    const parentId = parent === undefined ? undefined : this.idOf(parent, parent === enclosing ? undefined : enclosing);
    const entry = {
      id: `${TOGETHER_PREFIX}${this.entries.size}`,
      ...(parentId === undefined ? {} : { parentId }),
    };
    this.entries.set(together, entry);
    return entry.id;
  }

  /** The block of `cluster`'s group as `together`, for its `DotInputCluster`. */
  ofCluster(cluster: ClusterLayout): { together?: string } {
    const own = cluster.getGroup().getTogether();
    const enclosing = enclosingTogether(cluster);
    const together = own ?? enclosing;
    if (together === undefined) return {};
    return { together: this.idOf(together, together === enclosing ? undefined : enclosing) };
  }

  /** The block of a node's leaf as `together`, for its `DotInputNode`. */
  ofNode(node: { getTogether(): Together | undefined }): { together?: string } {
    // Code review: no enclosing block is looked up here, unlike `ofCluster`: a packed group has no leaf
    // (`Entity#canBePacked`). Revisit if one can.
    const together = node.getTogether();
    return together === undefined ? {} : { together: this.idOf(together) };
  }

  /** Every registered block, parents before children. */
  all(): readonly DotInputTogether[] {
    return [...this.entries.values()];
  }
}

/**
 * The block of the packed groups `cluster` is printed in: `ClusterDotString#printInternal` prints a packed group's body
 * with no subgraph around it, so the subgraph `printTogether` opened for the packed group holds its child.
 * @see ClusterDotString.java:82-88
 */
function enclosingTogether(cluster: ClusterLayout): Together | undefined {
  for (let p = cluster.getParentCluster(); p !== undefined && p.getGroup().isPacked(); p = p.getParentCluster()) {
    const together = p.getGroup().getTogether();
    if (together !== undefined) return together;
  }
  return undefined;
}
