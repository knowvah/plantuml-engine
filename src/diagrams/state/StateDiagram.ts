/**
 * `StateDiagram`: the state diagram (`@startuml` routed to state), a `CucaDiagram` whose commands build its model
 * through the shared quark namespace, entity factory, group stack and link list (cms D2).
 *
 * Extends core `AbstractEntityDiagram` as upstream does (`StateDiagram.java:56`), which supplies `getDotStrings`
 * (`AbstractEntityDiagram.java:60-70`); state never calls `packSomePackage`.
 *
 * The skin param is the smallest one the model reaches while parsing (cms D2, journal T1): `createLeaf`/`createGroup`
 * store `getCurrentStyleBuilder()` on the entity unread, and `getPragma()` feeds `Display.getWithNewlines`, whose only
 * pragma read is the deprecation-warning switch (`DisplayNewlines.ts:81-85`). Neither changes output, so the factory
 * passes a `SkinParamFresh`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagram.java:56-285
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import type { Link } from '../../core/abel/Link.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { createAnnotations, type DiagramAnnotations } from '../../core/annotations/index.js';
import { AbstractEntityDiagram } from '../../core/classdiagram/AbstractEntityDiagram.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { ScaleSpec } from '../../core/scale-command.js';
import { SkinParam } from '../../core/skin/SkinParam.js';
import { createSpriteRegistry, type SpriteRegistry } from '../../core/sprite-registry.js';
import { createStyleDispatch, type StyleDispatch } from '../../core/style/style-dispatch.js';
import type { Previous, UmlSource } from '../../core/TitledDiagram.js';
import { OptionKey } from '../../core/tim/EaterOption.js';
import type { LineLocation } from '../../core/tim/LineLocation.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { type StateRecords, createStateRecords } from './state-records.js';

/** @see StateDiagram.java:58 */
const CONCURRENT_PREFIX = 'CONC';

/** @see StateDiagram.java:67 */
const REQUIRED_PASS: ReadonlySet<ParserPass> = new Set([ParserPass.ONE, ParserPass.TWO, ParserPass.THREE]);

/** @see StateDiagram.java:56 */
export class StateDiagram extends AbstractEntityDiagram {
  private readonly skinParam: SkinParam;

  /** @see StateDiagram.java:222 */
  private hideEmptyDescription = false;

  /**
   * Transitional (cms D5): the group current when each kept link was added. Upstream's `Link` carries no scope; the
   * AST projection files a transition under it until the svek umbrella (#301) retires the projection.
   */
  private readonly linkScopes = new Map<Link, Entity>();

  /** PORT-ONLY (clst D4), retires with the projection: what the commands wrote, for layout. */
  readonly records: StateRecords = createStateRecords();

  /** `TitledDiagram`'s title, caption, legend, header, footer and mainframe (`TitledDiagram.java:91-97`). */
  readonly annotations: DiagramAnnotations = createAnnotations();

  /** `AbstractDiagram#setScale` (`AbstractDiagram.java:195-197`), read by the exporter. */
  scale: ScaleSpec | undefined;

  /**
   * The skin param is built by the factory (the cheneer precedent, `ChenEerDiagram.ts:51-64`); upstream builds it in
   * `TitledDiagram`'s constructor.
   * @see StateDiagram.java:60-63
   */
  constructor(
    source: UmlSource,
    previous: Previous | undefined,
    preprocessing: PreprocessingArtifact,
    skinParam: SkinParam,
    /** `SkinParam#getSprite`'s table, which the sprite commands fill. */
    readonly sprites: SpriteRegistry = createSpriteRegistry(),
  ) {
    super(source, 'STATE', previous, preprocessing);
    this.skinParam = skinParam;
    this.setNamespaceSeparator('.');
  }

  override getSkinParam(): SkinParam {
    return this.skinParam;
  }

  /**
   * `skinParam.handwritten()`, else `!option handwritten` through the artifact.
   * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:113-118
   */
  isHandwritten(): boolean {
    if (this.skinParam.getValue('handwritten')?.toLowerCase() === 'true') return true;
    return this.preprocessing.getOptions().get(OptionKey.HANDWRITTEN)?.toLowerCase() === 'true';
  }

  /** @see StateDiagram.java:65-68 */
  getRequiredPass(): ReadonlySet<ParserPass> {
    return REQUIRED_PASS;
  }

  /** @see StateDiagram.java:70-73 */
  checkConcurrentStateOk(code: Quark<Entity>): boolean {
    const result = this.checkConcurrentStateOkInternal(code);
    return result;
  }

  /** @see StateDiagram.java:75-90 */
  private checkConcurrentStateOkInternal(code: Quark<Entity>): boolean {
    const existing = code.getData();
    if (existing === undefined) return true;

    // Inside a region, a state nested in a composite state of the same region is still in that region: compare with
    // the closest region, as checkFinalError does, not only with the direct parent (upstream c1a24b0cd, #3128).
    if (
      this.getCurrentGroup().getGroupType() === GroupType.CONCURRENT_STATE &&
      this.getCurrentGroup() !== getGroupParentIfItIsConcurrentState(existing)
    )
      return false;

    const parent = existing.getParentContainer();
    if (
      parent !== undefined &&
      parent.getGroupType() === GroupType.CONCURRENT_STATE &&
      this.getCurrentGroup() !== parent
    )
      return false;

    return true;
  }

  /**
   * The root and in-group branches of `getStart`/`getEnd`/both one-argument history getters differ only in the idShort,
   * so they share this body: `quarkInContext(true, cleanId(idShort))`, then `reallyCreateLeaf` when the quark is empty.
   * @see StateDiagram.java:95-110
   */
  private pseudoLeaf(location: LineLocation | undefined, prefix: string, type: LeafType): Entity {
    const g = this.getCurrentGroup();
    const idShort = g.isRoot() ? prefix : prefix + g.getName();
    const quark = this.quarkInContext(true, this.cleanId(idShort) as string);
    return (
      quark.getData() ??
      this.reallyCreateLeaf(location, quark, Display.getWithNewlines(this.getPragma(), ''), type, undefined)
    );
  }

  /** @see StateDiagram.java:95-110 */
  getStart(location: LineLocation | undefined): Entity {
    return this.pseudoLeaf(location, '*start*', LeafType.CIRCLE_START);
  }

  /** @see StateDiagram.java:112-126 */
  getEnd(location: LineLocation | undefined): Entity {
    return this.pseudoLeaf(location, '*end*', LeafType.CIRCLE_END);
  }

  /**
   * Both overloads: without `idShort` (`:128-143`), the current group's `*historical*`; with it (`:145-159`), the
   * named state's, entered as a `STATE` group for the lookup. The two-argument form's `tmp` is not `cleanId`'d
   * (`:147`), unlike `getDeepHistory`'s (`:183`).
   * @see StateDiagram.java:128-159
   */
  getHistorical(location: LineLocation | undefined, idShort?: string): Entity {
    if (idShort === undefined) return this.pseudoLeaf(location, '*historical*', LeafType.PSEUDO_STATE);
    return this.historyInside(location, idShort, '*historical*', LeafType.PSEUDO_STATE, false);
  }

  /** Both overloads, as {@link getHistorical}. @see StateDiagram.java:161-195 */
  getDeepHistory(location: LineLocation | undefined, idShort?: string): Entity {
    if (idShort === undefined) return this.pseudoLeaf(location, '*deephistory*', LeafType.DEEP_HISTORY);
    return this.historyInside(location, idShort, '*deephistory*', LeafType.DEEP_HISTORY, true);
  }

  /** @see StateDiagram.java:145-159 and :180-195 */
  private historyInside(
    location: LineLocation | undefined,
    idShort: string,
    prefix: string,
    type: LeafType,
    cleanTmp: boolean,
  ): Entity {
    const quark = this.quarkInContext(true, this.cleanId(idShort) as string);
    this.gotoGroup(location, quark, Display.getWithNewlines(quark), GroupType.STATE);
    const g = this.getCurrentGroup();
    const tmp = prefix + g.getName();
    const ident = this.quarkInContext(true, cleanTmp ? (this.cleanId(tmp) as string) : tmp);
    const existing = ident.getData();
    const result =
      existing ??
      this.reallyCreateLeaf(location, ident, Display.getWithNewlines(this.getPragma(), ''), type, undefined);
    this.endGroup();
    return result;
  }

  /**
   * `currentPass` is unused upstream too (`:194`).
   * @see StateDiagram.java:197-211
   */
  concurrentState(location: LineLocation | undefined, direction: string, currentPass: ParserPass): boolean {
    void currentPass;
    const cur = this.getCurrentGroup();
    this.getCurrentGroup().setConcurrentSeparator(direction);

    if (cur.getGroupType() === GroupType.CONCURRENT_STATE) super.endGroup();

    const tmp1 = this.getUniqueSequence2(CONCURRENT_PREFIX);
    const ident1 = this.quarkInContext(true, this.cleanId(tmp1) as string);

    this.gotoGroup(location, ident1, Display.create(''), GroupType.CONCURRENT_STATE);
    this.getCurrentGroup().setConcurrentSeparator(direction);

    return true;
  }

  /** @see StateDiagram.java:213-220 */
  override endGroup(): boolean {
    const cur = this.getCurrentGroup();
    if (cur.getGroupType() === GroupType.CONCURRENT_STATE) super.endGroup();

    return super.endGroup();
  }

  /** Overrides `TitledDiagram#setHideEmptyDescription`'s no-op (`TitledDiagram.java:465-466`). @see StateDiagram.java:224-227 */
  override setHideEmptyDescription(hideEmptyDescription: boolean): void {
    this.hideEmptyDescription = hideEmptyDescription;
  }

  /** @see StateDiagram.java:229-232 */
  override isHideEmptyDescriptionForState(): boolean {
    return this.hideEmptyDescription;
  }

  /**
   * `super.checkFinalError()` is `AbstractDiagram`'s `null` (`AbstractDiagram.java:161-164`): neither
   * `AbstractEntityDiagram` nor `CucaDiagram` overrides it.
   * @see StateDiagram.java:234-245
   */
  checkFinalError(): string | undefined {
    for (const link of this.getLinks()) {
      const parent1 = getGroupParentIfItIsConcurrentState(link.getEntity1());
      const parent2 = getGroupParentIfItIsConcurrentState(link.getEntity2());
      if (isCompatible(parent1, parent2) === false)
        return (
          'State within concurrent state cannot be linked out of this concurrent state (between ' +
          link.getEntity1().getName() +
          ' and ' +
          link.getEntity2().getName() +
          ')'
        );
    }
    return undefined;
  }

  /** Core `addLink`, then the D5 scope record of a link it kept. @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:896-901 */
  override addLink(link: Link): void {
    const before = this.getLinks().length;
    super.addLink(link);
    if (this.getLinks().length !== before) this.linkScopes.set(link, this.getCurrentGroup());
  }

  /** The group current when `link` was added (D5); root for a link this diagram did not keep. */
  getLinkScope(link: Link): Entity {
    return this.linkScopes.get(link) ?? this.getRootGroup();
  }

  /** @see StateDiagram.java:271-283 */
  ensureParentState(location: LineLocation | undefined, current: Quark<Entity> | undefined): void {
    while (current !== undefined) {
      const parent = current.getParent();

      if (parent === undefined || parent.getData() !== undefined) return;

      const parentGroup = this.createGroup(location, parent, GroupType.STATE);
      parentGroup.setDisplay(Display.getWithNewlines(parent));

      current = parent;
    }
  }
}

/** The `TeaVM.a()`-gated assert is dropped (the core precedent, `CucaDiagram.ts:208`). @see StateDiagram.java:247-257 */
function isCompatible(parent1: Entity | undefined, parent2: Entity | undefined): boolean {
  if (parent1 === undefined && parent2 === undefined) return true;

  if ((parent1 !== undefined) !== (parent2 !== undefined)) return false;

  return parent1 === parent2;
}

/** @see StateDiagram.java:259-269 */
function getGroupParentIfItIsConcurrentState(ent: Entity): Entity | undefined {
  let parent = ent.getParentContainer();
  while (parent !== undefined) {
    if (parent.getGroupType() === GroupType.CONCURRENT_STATE) return parent;

    parent = parent.getParentContainer();
  }
  return undefined;
}

/**
 * One diagram per call, never module-scoped: a `{{ }}` embed of the same engine re-enters the parser (cms D2).
 * The skin param (`SkinParam`, ssd T3) answers `getCurrentStyleBuilder()` with `dispatch`'s builder (the parser's;
 * a hand-built diagram's holds no declaration), which the parse mutes as upstream's `skinparam`/`<style>` commands do
 * (ssq D2, `CommonCommands.java:78-81`, `SkinParam.java:164-167`), and `getValue` over `dispatch`'s skinparams.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagramFactory.java:77-81
 */
export function createStateDiagram(
  source: UmlSource,
  preprocessing: PreprocessingArtifact,
  previous?: Previous,
  dispatch: StyleDispatch = createStyleDispatch({}),
  sprites: SpriteRegistry = createSpriteRegistry(),
): StateDiagram {
  const skinParam = new SkinParam({
    style: dispatch.style,
    skinparam: dispatch.skinparam,
    sprites,
    options: preprocessing.getOptions(),
  });
  return new StateDiagram(source, previous, preprocessing, skinParam, sprites);
}
