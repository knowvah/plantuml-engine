/**
 * `DescriptionDiagram`: the description diagram (component, use case, deployment, archimate, C4), an
 * `AbstractEntityDiagram` whose commands build its model through core's quark namespace, entity factory, group stack
 * and link list (cmde D2).
 *
 * The skin param is built by the factory (the state precedent, `StateDiagram.ts#createStateDiagram`); upstream builds
 * it in `TitledDiagram`'s constructor. It also answers the symbol styles the commands read (D3,
 * `description-skin-param.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/DescriptionDiagram.java:50-100
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { Together } from '../../core/abel/Together.js';
import type { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { AbstractEntityDiagram } from '../../core/classdiagram/AbstractEntityDiagram.js';
import type { USymbol } from '../../core/decoration/symbol/USymbol.js';
import { actorStyleToUSymbol, INTERFACE } from '../../core/decoration/symbol/USymbols.js';
import { PragmaKey } from '../../core/skin/PragmaKey.js';
import { SkinParamFresh } from '../../core/skin/SkinParamFresh.js';
import { trin } from '../../core/string-utils-trim.js';
import { createStyleDispatch, type StyleDispatch } from '../../core/style/style-dispatch.js';
import type { Previous, UmlSource } from '../../core/TitledDiagram.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import type { DescriptiveNode } from './ast.js';
import type { DescriptiveLink } from './ast-link.js';
import { DescriptionSkinParam } from './description-skin-param.js';

/** `cleanId`'s use-case prefix. @see DescriptionDiagram.java:60 */
const USECASE_PREFIX = '()';

/** @see DescriptionDiagram.java:50 */
export class DescriptionDiagram extends AbstractEntityDiagram {
  private readonly skinParam: DescriptionSkinParam;

  /**
   * Transitional (cmde D6), removed with D4's projection: the `DescriptiveNode` record each entity was created with,
   * holding the fields layout reads that the entity does not (the written id and display text, raw colour specs, …).
   * Insertion order is creation order.
   */
  private readonly nodeOf = new Map<Entity, DescriptiveNode>();

  /**
   * Transitional (cmde D6): the group current when each entity was created. Upstream's entity carries only its quark
   * parent; the projection files a node under the group it was declared in, because a dotted id's quark parent is a
   * phantom quark the layout rebuilds from the dotted id (`namespace-groups.ts#buildNamespaceGroups`).
   */
  private readonly scopeOf = new Map<Entity, Entity>();

  /** Transitional (cmde D6): the children a one-line `node X { [a] [b] }` record carries without entities. */
  private readonly inlineChildrenOf = new Map<Entity, DescriptiveNode[]>();

  /** Transitional (cmde D6): the `DescriptiveLink` record each kept link was built from. */
  private readonly linkRecordOf = new Map<Link, DescriptiveLink>();

  /** Transitional (cmde D6): every `together` block opened, in order, so the projection lists the empty ones too. */
  private readonly togetherBlocks: Together[] = [];

  /** @see DescriptionDiagram.java:52-54 */
  constructor(
    source: UmlSource,
    previous: Previous | undefined,
    preprocessing: PreprocessingArtifact,
    skinParam: DescriptionSkinParam,
  ) {
    super(source, 'DESCRIPTION', previous, preprocessing);
    this.skinParam = skinParam;
  }

  override getSkinParam(): DescriptionSkinParam {
    return this.skinParam;
  }

  /** Binds `entity` to its record, declared in `scope` (D6). */
  bindNode(entity: Entity, node: DescriptiveNode, scope: Entity): void {
    this.nodeOf.set(entity, node);
    this.scopeOf.set(entity, scope);
    if (node.children.length > 0) this.inlineChildrenOf.set(entity, [...node.children]);
  }

  /** The record `entity` was created with (D6). */
  getNode(entity: Entity): DescriptiveNode | undefined {
    return this.nodeOf.get(entity);
  }

  /** Every bound entity, in creation order (D6). */
  boundEntities(): readonly Entity[] {
    return [...this.nodeOf.keys()];
  }

  /** The group current when `entity` was created (D6). */
  getScope(entity: Entity): Entity | undefined {
    return this.scopeOf.get(entity);
  }

  /** The record children of a one-line container (D6). */
  getInlineChildren(entity: Entity): readonly DescriptiveNode[] {
    return this.inlineChildrenOf.get(entity) ?? [];
  }

  /** Binds a kept link to its record (D6). */
  bindLink(link: Link, record: DescriptiveLink): void {
    this.linkRecordOf.set(link, record);
  }

  /** The record a kept link was built from (D6). */
  getLinkRecord(link: Link): DescriptiveLink | undefined {
    return this.linkRecordOf.get(link);
  }

  /** Every `together` block opened, in order (D6). */
  getTogetherBlocks(): readonly Together[] {
    return this.togetherBlocks;
  }

  /** Core `gotoTogether`, then the D6 record of the block. @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:339-342 */
  override gotoTogether(): CommandExecutionResult {
    const result = super.gotoTogether();
    const together = this.currentTogether();
    if (together !== undefined) this.togetherBlocks.push(together);
    return result;
  }

  /**
   * Trims a leading `()`, unwraps the business forms `:x:/` and `(x)/`, else core's quote stripping.
   * @see DescriptionDiagram.java:56-67
   */
  override cleanId(id: string | undefined): string | undefined {
    if (id === undefined) return undefined;
    if (id.startsWith(USECASE_PREFIX)) id = trin(id.substring(2));
    if (id.startsWith(':') && id.endsWith(':/')) return id.substring(1, id.length - 2);
    if (id.startsWith('(') && id.endsWith(')/')) return id.substring(1, id.length - 2);
    return super.cleanId(id);
  }

  /** @see DescriptionDiagram.java:69-78 */
  private isUsecase(): boolean {
    for (const leaf of this.leafs()) {
      const type = leaf.getLeafType();
      const usymbol = leaf.getUSymbol();
      if (type === LeafType.USECASE || usymbol === actorStyleToUSymbol(this.getSkinParam().actorStyle())) return true;
    }
    return false;
  }

  /**
   * Mutes every still-unknown leaf to a `DESCRIPTION`: the actor style's symbol when the diagram is a use-case one,
   * else `INTERFACE`. `super.makeDiagramReady()` is `AbstractDiagram`'s no-op (`AbstractDiagram.java:166-167`);
   * neither `AbstractEntityDiagram` nor `CucaDiagram` overrides it.
   * @see DescriptionDiagram.java:80-88
   */
  makeDiagramReady(): void {
    const defaultType = LeafType.DESCRIPTION;
    const defaultSymbol: USymbol = this.isUsecase() ? actorStyleToUSymbol(this.getSkinParam().actorStyle()) : INTERFACE;
    for (const leaf of this.leafs())
      if (leaf.getLeafType() === LeafType.STILL_UNKNOWN) leaf.muteToType(defaultType, defaultSymbol);
  }

  /**
   * Packs the intermediate packages under `!pragma useIntermediatePackages false`, then applies the single strategy.
   * `super.checkFinalError()` is `AbstractDiagram`'s `null` (`AbstractDiagram.java:162-164`).
   * @see DescriptionDiagram.java:90-98
   */
  checkFinalError(): string | undefined {
    if (this.getPragma().isFalse(PragmaKey.USE_INTERMEDIATE_PACKAGES)) this.packSomePackage();

    this.applySingleStrategy();
    return undefined;
  }
}

/**
 * One diagram per call, never module-scoped: a `{{ }}` embed of the same engine re-enters the parser (D7). The skin
 * param answers `getCurrentStyleBuilder()` with `dispatch`'s builder, as state's does.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/DescriptionDiagramFactory.java:80-83
 */
export function createDescriptionDiagram(
  source: UmlSource,
  preprocessing: PreprocessingArtifact,
  previous?: Previous,
  dispatch: StyleDispatch = createStyleDispatch({}),
): DescriptionDiagram {
  const skinParam = new DescriptionSkinParam(new SkinParamFresh(undefined, preprocessing.getOptions()), dispatch);
  return new DescriptionDiagram(source, previous, preprocessing, skinParam);
}
