/**
 * The solved root pass of a core svek text block (`CucaDiagramFileMakerSvek#getTextBlock`'s `SvekResult`), read
 * through `SvekResult#getDotStringFactory` before `calculateDimension` moves it: what the engine tests on the core
 * driver (legacy activity, Chen EER) assert on.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { Link } from '../../src/core/abel/Link.js';
import type { DotInputGraph } from '../../src/core/graph-layout.js';
import type { TextBlock } from '../../src/core/klimt/shape/TextBlock.js';
import type { ClusterLayout } from '../../src/core/svek/cluster-layout.js';
import type { SvekEdgeLine } from '../../src/core/svek/svek-edge-line.js';
import type { SvekNodeImage } from '../../src/core/svek/SvekNode.js';
import { SvekResult } from '../../src/core/svek/SvekResult.js';

/** One node of the root pass: its DOT id (the entity uid), the leaf, the image, its size and its solved corner. */
export interface RootPassNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly entity: Entity;
  readonly image: SvekNodeImage;
  readonly width: number;
  readonly height: number;
}

/** The root svek pass of a diagram: the graph `layoutGraph` was handed, and the nodes, lines and clusters it solved. */
export interface RootPass {
  readonly graph: DotInputGraph;
  readonly nodes: readonly RootPassNode[];
  readonly edges: readonly { readonly link: Link; readonly line: SvekEdgeLine }[];
  readonly clusters: readonly ClusterLayout[];
}

/** The solved root pass of a maker's text block; anything but a `SvekResult` throws. */
export function rootPassOf(block: TextBlock): RootPass {
  if (!(block instanceof SvekResult)) throw new Error('a degenerated diagram has no svek pass');
  const factory = block.getDotStringFactory();
  const bibliotekon = factory.getBibliotekon();
  return {
    graph: factory.getDotInput()!,
    nodes: bibliotekon.allNodes().map((node) => ({
      id: node.getUid(),
      x: node.getMinX(),
      y: node.getMinY(),
      entity: bibliotekon.getLeaf(node),
      image: node.getImage(),
      width: node.getWidth(),
      height: node.getHeight(),
    })),
    edges: bibliotekon.allLines().map((line) => ({ link: line.getLink(), line })),
    clusters: bibliotekon.allCluster(),
  };
}
