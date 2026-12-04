/**
 * Bibliotekon: the registry of one svek pass. It owns the pass's `ColorSequence`, maps each entity to the `SvekNode`
 * printed for it, and keeps every `SvekEdge` (split into `lines0`, the length-1 links written before the clusters,
 * and `lines1`) and every opened cluster. One per maker invocation and one per nested group pass
 * (`CucaDiagramFileMaker.java:56-62`, `GroupMakerActivity.java:118`), never shared.
 *
 * Mutable by contract, as upstream: `createNode`, `addLine` and `addCluster` append during `GraphvizImageBuilder`'s
 * print phase; everything after reads.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Bibliotekon.java:51-221
 */
import type { Entity } from '../abel/Entity.js';
import type { Link } from '../abel/Link.js';
import { IllegalArgumentException, IllegalStateException } from '../real/AbstractReal.js';
import { getSpecialPointId } from './Cluster.js';
import { ColorSequence } from './ColorSequence.js';
import type { ClusterLayout } from './cluster-layout.js';
import { SvekNode, type SvekNodeImage } from './SvekNode.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';

/** What the registry reads of a `SvekEdge`. @see SvekEdge.java:410-412, 1306-1308, 1336-1338, 1356-1358, 1374-1376 */
export interface BibliotekonLine {
  getLength(): number;
  hasNoteLabelText(): boolean;
  sameConnections(other: BibliotekonLine): boolean;
  isLinkFromOrTo(entity: Entity): boolean;
  isLink(link: Link): boolean;
}

/**
 * Port-only type parameter: the line type the registry holds, `SvekEdgeLine` in every driver pass (upstream's
 * `List<SvekEdge>`); a test may register a plain `BibliotekonLine`. It lets the readers of `allLines` and
 * `getAllLineConnectedTo` use `SvekEdgeLine` without a cast.
 * @see Bibliotekon.java:51
 */
export class Bibliotekon<L extends BibliotekonLine = SvekEdgeLine> {
  /** Insertion-ordered, as the `LinkedHashMap` upstream iterates. @see Bibliotekon.java:53 */
  private readonly nodeMap = new Map<Entity, SvekNode>();
  private readonly allClusterList: ClusterLayout[] = [];
  private readonly lines0List: L[] = [];
  private readonly lines1List: L[] = [];
  private readonly allLinesList: L[] = [];

  private readonly links: readonly Link[];
  private readonly colorSequence: ColorSequence;

  /** @see Bibliotekon.java:63-66 */
  constructor(links: readonly Link[]) {
    this.links = links;
    this.colorSequence = new ColorSequence();
  }

  /** @see Bibliotekon.java:68-70 */
  getColorSequence(): ColorSequence {
    return this.colorSequence;
  }

  /** @see Bibliotekon.java:72-77 */
  createNode(ent: Entity, image: SvekNodeImage, stringBounder: StringBounder): SvekNode {
    const node = new SvekNode(ent, image, this.colorSequence, stringBounder);
    this.nodeMap.set(ent, node);
    return node;
  }

  /** @see Bibliotekon.java:79-85 */
  getCluster(ent: Entity): ClusterLayout | undefined {
    return this.allClusterList.find((cl) => cl.getGroups().includes(ent));
  }

  /**
   * Every line goes to `allLines`; a length-1 line to `lines0` (one with a label before the first unlabelled line
   * of the same two entities), any other to `lines1`.
   * @see Bibliotekon.java:87-106
   */
  addLine(line: L): void {
    this.allLinesList.push(line);
    if (!Bibliotekon.first(line)) {
      this.lines1List.push(line);
      return;
    }
    if (line.hasNoteLabelText()) {
      for (let i = 0; i < this.lines0List.length; i++) {
        const other = this.lines0List[i]!;
        if (!other.hasNoteLabelText() && line.sameConnections(other)) {
          this.lines0List.splice(i, 0, line);
          return;
        }
      }
    }
    this.lines0List.push(line);
  }

  /** @see Bibliotekon.java:108-114 */
  private static first(line: BibliotekonLine): boolean {
    return line.getLength() === 1;
  }

  /** @see Bibliotekon.java:116-118 */
  addCluster(current: ClusterLayout): void {
    this.allClusterList.push(current);
  }

  /** @see Bibliotekon.java:120-122 */
  getNode(ent: Entity): SvekNode | undefined {
    return this.nodeMap.get(ent);
  }

  /**
   * The DOT id an edge names for `ent`: its node's uid (`:h` when shielded), else a group's special point.
   * @see Bibliotekon.java:124-138
   */
  getNodeUid(ent: Entity): string {
    const result = this.getNode(ent);
    if (result !== undefined) {
      let uid = result.getUid();
      if (result.isShielded()) uid = `${uid}:h`;

      return uid;
    }
    if (ent.isGroup()) return getSpecialPointId(ent);

    throw new IllegalStateException(`no svek node for ${ent.getName()}`);
  }

  /** @see Bibliotekon.java:140-153 */
  getWarningOrError(warningOrError: number): string {
    let sb = '';
    for (const [entity, sh] of this.nodeMap) {
      const maxX = sh.getMinX() + sh.getWidth();
      if (maxX > warningOrError) sb += `${entity.getName()} is overpassing the width limit.\n`;
    }
    return sb;
  }

  /** @see Bibliotekon.java:155-164 */
  getMaxX(): ReadonlyMap<string, number> {
    const result = new Map<string, number>();
    for (const [entity, sh] of this.nodeMap) result.set(entity.getName(), sh.getMinX() + sh.getWidth());

    return result;
  }

  /** @see Bibliotekon.java:166-168 */
  allLines(): readonly L[] {
    return this.allLinesList;
  }

  /** @see Bibliotekon.java:170-172 */
  lines0(): readonly L[] {
    return this.lines0List;
  }

  /** @see Bibliotekon.java:174-176 */
  lines1(): readonly L[] {
    return this.lines1List;
  }

  /** @see Bibliotekon.java:178-180 */
  allCluster(): readonly ClusterLayout[] {
    return this.allClusterList;
  }

  /** @see Bibliotekon.java:182-184 */
  allNodes(): readonly SvekNode[] {
    return [...this.nodeMap.values()];
  }

  /** @see Bibliotekon.java:186-193 */
  getAllLineConnectedTo(leaf: Entity): L[] {
    return this.allLinesList.filter((line) => line.isLinkFromOrTo(leaf));
  }

  /** @see Bibliotekon.java:195-201 */
  getLine(link: Link): L {
    const found = this.allLinesList.find((line) => line.isLink(link));
    if (found === undefined) throw new IllegalArgumentException(`no svek edge for link ${link.getUid()}`);
    return found;
  }

  /** @see Bibliotekon.java:203-212 */
  getOnlyOther(entity: Entity): Entity | undefined {
    // `if (other != null)`: core `Link#getOther` returns an end or throws, never null (Link.java:370-378).
    for (const link of this.links) if (link.contains(entity)) return link.getOther(entity);

    return undefined;
  }

  /** @see Bibliotekon.java:214-220 */
  getLeaf(node: SvekNode): Entity {
    for (const [entity, value] of this.nodeMap) if (value === node) return entity;

    throw new IllegalArgumentException('the node is not in this registry');
  }
}
