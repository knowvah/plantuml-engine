/**
 * The description commands' entity creation through `DescriptionDiagram` (cmde T4a/T4b, D4/D6): every element and
 * group a command declares resolves its quark with core `quarkInContextSafe` and is created with `reallyCreateLeaf` or
 * `gotoGroup`, in the order the Java does. The `DescriptiveNode` record the command built is bound to the entity
 * (`DescriptionDiagram#bindNode`) for the fields layout reads that the entity does not hold yet.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementFull.java:309-358
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandPackageWithUSymbol.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandLinkElement.java:472-514
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { USymbol as UpstreamUSymbol } from '../../core/decoration/symbol/USymbol.js';
import { ARCHIMATE, fromString, USECASE, USECASE_BUSINESS } from '../../core/decoration/symbol/USymbols.js';
import { upstreamKeyword } from '../../core/decoration/symbol/usymbol-resolve.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { DescriptiveNode } from './ast.js';
import { applyGroupAttributes, applyLeafAttributes } from './description-entity-attributes.js';
import type { DescriptionSkinParam } from './description-skin-param.js';
import type { EndpointShape } from './link-grammar.js';
import { scopedKey, splitNamespacePath } from './namespace-groups.js';
import { makeNode, resolveNewlineEscapes } from './parse-helpers.js';
import type { ParseState } from './parse-state.js';

/** `CommandCreateElementFull`'s refusal of a redeclaration. @see CommandCreateElementFull.java:312,320 */
function alreadyDefined(name: string): string {
  return `This element (${name}) is already defined`;
}

/** An entity's or link's `cpt1` tick: `ent0012` and `lnk12` are 12 (the uid each constructor draws). @see abel/Entity.java:171 */
export function tickOf(element: { getUid(): string }): number {
  return Number(element.getUid().slice(3));
}

interface Typed<T> {
  readonly type: T;
  readonly usymbol: UpstreamUSymbol | undefined;
}

/** A `leafType` record field's upstream `LeafType`. */
const LEAF_TYPE_OF_RECORD: Readonly<Record<NonNullable<DescriptiveNode['leafType']>, LeafType>> = {
  json: LeafType.JSON,
  map: LeafType.MAP,
  domain: LeafType.DOMAIN,
  requirement: LeafType.REQUIREMENT,
  transitionLabel: LeafType.STATE_TRANSITION_LABEL,
};

/** A keyword symbol with its own `LeafType` and no `USymbol`. @see CommandCreateElementFull.java:285-299 */
const LEAF_TYPE_OF_SYMBOL: Readonly<Partial<Record<DescriptiveNode['symbol'], LeafType>>> = {
  usecase: LeafType.USECASE,
  'usecase-business': LeafType.USECASE_BUSINESS,
  circle: LeafType.CIRCLE,
  note: LeafType.NOTE,
};

/**
 * The `LeafType` and `USymbol` the creating command passes to `reallyCreateLeaf`, from the record's keyword (D3).
 * @see CommandCreateElementFull.java:278-307
 * @see CommandLinkElement.java:494-513 (`getDummy`'s STILL_UNKNOWN)
 */
export function leafTypeOf(node: DescriptiveNode, skinParam: DescriptionSkinParam): Typed<LeafType> {
  if (node.leafType !== undefined) return { type: LEAF_TYPE_OF_RECORD[node.leafType], usymbol: undefined };
  if (node.stillUnknown === true) return { type: LeafType.STILL_UNKNOWN, usymbol: undefined };
  if (node.symbol === 'port')
    return { type: node.position === 'portout' ? LeafType.PORTOUT : LeafType.PORTIN, usymbol: undefined };
  const own = LEAF_TYPE_OF_SYMBOL[node.symbol];
  if (own !== undefined) return { type: own, usymbol: undefined };
  // CommandArchimate.java:148-149: an archimate element is a DESCRIPTION drawn with `USymbols.ARCHIMATE`.
  if (node.archimate === true) return { type: LeafType.DESCRIPTION, usymbol: ARCHIMATE };
  return { type: LeafType.DESCRIPTION, usymbol: fromString(upstreamKeyword(node.symbol), skinParam) ?? undefined };
}

/**
 * The `GroupType` and `USymbol` `gotoGroup` receives. `USymbols.fromString` knows none of the
 * `domain` command's keywords (`USymbols.java:122-181`), so its groups have no symbol.
 * @see CommandPackageWithUSymbol.java:200-206
 * @see CommandCreateDomain.java:142, 162
 */
function groupTypeOf(node: DescriptiveNode, skinParam: DescriptionSkinParam): Typed<GroupType> {
  if (node.groupType === 'domain') return { type: GroupType.DOMAIN, usymbol: undefined };
  if (node.groupType === 'requirement') return { type: GroupType.REQUIREMENT, usymbol: undefined };
  const usymbol = fromString(
    upstreamKeyword(node.symbol),
    skinParam.actorStyle(),
    skinParam.componentStyle(),
    skinParam.packageStyle(),
  );
  return { type: GroupType.PACKAGE, usymbol: usymbol ?? undefined };
}

/** @see CommandCreateElementFull.java:359-371 */
export function existsWithBadType3(code: Quark<Entity>, type: LeafType, usymbol: UpstreamUSymbol | undefined): boolean {
  const other = code.getData();
  if (other === undefined) return false;
  if (other.getLeafType() !== type) return true;
  if (usymbol !== undefined && other.getUSymbol() !== usymbol) return true;
  return false;
}

/** The quark `id` names, or the command's execution error (`Failable` refusal, score kept). */
export function quarkOf(state: ParseState, reuse: boolean, id: string): Quark<Entity> | undefined {
  const safe = state.diagram.quarkInContextSafe(reuse, id);
  if (!safe.isFail()) return safe.get();
  state.executionError = safe.getError();
  state.executionErrorScore = safe.getScore();
  return undefined;
}

/** Binds a freshly created entity to its record, declared in `scope`. */
function bind(state: ParseState, entity: Entity, node: DescriptiveNode, scope: Entity): void {
  state.diagram.bindNode(entity, node, scope);
  node.entity = entity;
  node.creationIndex = tickOf(entity);
  node.line = state.line;
  node.styleGeneration = state.styleGeneration;
}

/**
 * A redeclared leaf is the same entity (`CommandCreateElementFull.java:324-347`): no new uid, no new `lastEntity`;
 * the record takes the new display, a given stereotype, and the colours (an absent colour clears).
 */
function reuseRecord(existing: DescriptiveNode | undefined, node: DescriptiveNode): void {
  if (existing === undefined) return;
  existing.display = node.display;
  if (node.stereotype !== undefined) existing.stereotype = node.stereotype;
  if (node.color !== undefined) existing.color = node.color;
  else delete existing.color;
}

export interface LeafOptions {
  /** `quarkInContext`'s `reuseExistingChild` for this command. */
  readonly reuse?: boolean;
  /** The quark when the command resolved it already (to check existence first). */
  readonly quark?: Quark<Entity>;
  /** Any existing entity refuses with this message prefix and the quark name (`CommandFactoryNote.java:208-209`). */
  readonly existsError?: string;
  /** The `USymbol` the command passes when it is not the declaration's (`getDummy`'s use cases). */
  readonly usymbol?: UpstreamUSymbol;
  /**
   * The string a group opener gives `Display.getWithNewlines`, escapes unresolved: null for a container with no CODE.
   * Absent, the quark's name. @see CommandPackageWithUSymbol.java:193-198
   */
  readonly display?: string | null;
  /**
   * The `Display` the command built already, for a leaf whose record holds its text as written: a node-style link's
   * label. @see CommandLinkElement.java:341, 462
   */
  readonly leafDisplay?: Display;
}

/**
 * A leaf's `Display`. Upstream hands `Display.getWithNewlines` the string as written
 * (`CommandCreateElementFull.java:328, 331`); the record's `display` has that loop's escapes resolved already
 * (`parse-helpers-strings.ts#resolveNewlineEscapes`, description's own copy of it), so its lines are the split at each
 * newline. The alignment `\l` and `\r` give the display is lost in that copy. `built` is the display of a command that
 * built its own (`LeafOptions.leafDisplay`).
 */
function leafDisplayOf(node: DescriptiveNode, built: Display | undefined): Display {
  return built ?? Display.create(node.display.split('\n'));
}

/**
 * A leaf declaration: the existing entity of the same type, else `reallyCreateLeaf`. Undefined (with
 * `state.executionError` set) when the quark holds a group or a leaf of another type.
 * @see CommandCreateElementFull.java:309-330
 */
export function createLeafEntity(
  state: ParseState,
  node: DescriptiveNode,
  options: LeafOptions = {},
): Entity | undefined {
  const d = state.diagram;
  const scope = d.getCurrentGroup();
  const quark = options.quark ?? quarkOf(state, options.reuse === true, node.id);
  if (quark === undefined) return undefined;
  const existing = quark.getData();
  if (existing !== undefined && options.existsError !== undefined) {
    state.executionError = options.existsError + quark.getName();
    return undefined;
  }
  const typed = leafTypeOf(node, d.getSkinParam());
  const type = typed.type;
  const usymbol = options.usymbol ?? typed.usymbol;
  if (existing !== undefined) {
    if (existing.isGroup() || existsWithBadType3(quark, type, usymbol)) {
      state.executionError = alreadyDefined(quark.getName());
      return undefined;
    }
    reuseRecord(d.getNode(existing), node);
    existing.setDisplay(leafDisplayOf(node, options.leafDisplay));
    return applyLeafAttributes(state, existing, node) ? existing : undefined;
  }
  const entity = d.reallyCreateLeaf(undefined, quark, leafDisplayOf(node, options.leafDisplay), type, usymbol);
  bind(state, entity, node, scope);
  return applyLeafAttributes(state, entity, node) ? entity : undefined;
}

/**
 * `gotoGroup` with a quark that already holds a leaf mutes it (`CucaDiagram.java:351-359`): the record follows, and
 * the command then sets the stereotype and the colours (`CommandPackageWithUSymbol.java:204-216`).
 */
function muteRecordToGroup(existing: DescriptiveNode | undefined, group: DescriptiveNode): void {
  if (existing === undefined) return;
  existing.declaredAsGroup = true;
  existing.symbol = group.symbol;
  delete existing.stillUnknown;
  if (group.stereotype !== undefined) existing.stereotype = group.stereotype;
  if (group.stereotypeSprite !== undefined) existing.stereotypeSprite = group.stereotypeSprite;
  if (group.color === undefined) delete existing.color;
  else existing.color = group.color;
}

/**
 * A group opener: `quarkInContext(false, id)` then `gotoGroup`, which creates the group, enters an existing one, or
 * mutes an existing leaf. A reopened group's record is left as it was (transitional: T6 moves the attributes).
 * Core `gotoGroup` is `net/atmp/CucaDiagram.java:344-365`.
 * @see CommandPackageWithUSymbol.java:149-216
 */
export function enterGroupEntity(
  state: ParseState,
  node: DescriptiveNode,
  options: Pick<LeafOptions, 'quark' | 'display'> = {},
): Entity | undefined {
  const d = state.diagram;
  const scope = d.getCurrentGroup();
  const target = options.quark ?? quarkOf(state, false, node.id);
  if (target === undefined) return undefined;
  const existing = target.getData();
  const { type, usymbol } = groupTypeOf(node, d.getSkinParam());
  const display = options.display === undefined ? target.getName() : options.display;
  d.gotoGroup(undefined, target, Display.getWithNewlines(d.getPragma(), display), type, usymbol);
  const entity = d.getCurrentGroup();
  if (existing === undefined) bind(state, entity, node, scope);
  else if (d.getNode(existing)?.declaredAsGroup !== true) muteRecordToGroup(d.getNode(existing), node);
  return applyGroupAttributes(state, entity, node) ? entity : undefined;
}

/**
 * `CommandLinkElement#getDummy`: an endpoint already resolved to a qualified node, or whose quark holds an entity
 * (a group included, `:488-491`), is that entity; otherwise a leaf is created in the current group with the type
 * and symbol its notation gives (`:494-513`). The display resolves `\n` escapes while the id stays
 * raw (fepuvo-06-rugi981, S1L-e).
 * @see CommandLinkElement.java:472-514
 */
export function getDummy(state: ParseState, ep: ResolvedEndpoint): Entity | undefined {
  if (ep.entity !== undefined) return ep.entity;
  const quark = quarkOf(state, true, ep.id);
  if (quark === undefined) return undefined;
  const existing = quark.getData();
  if (existing !== undefined) return existing;
  const node = makeNode(ep.id, resolveNewlineEscapes(ep.id), ep.symbol);
  if (ep.stillUnknown === true) node.stillUnknown = true;
  return createLeafEntity(state, node, { quark, ...dummyUsymbol(ep) });
}

/** `getDummy` gives a use case its `USymbol`, which the declaring commands leave null. @see CommandLinkElement.java:494-499 */
function dummyUsymbol(ep: EndpointShape): { usymbol?: UpstreamUSymbol } {
  if (ep.symbol === 'usecase') return { usymbol: USECASE };
  if (ep.symbol === 'usecase-business') return { usymbol: USECASE_BUSINESS };
  return {};
}

/** An endpoint, with the entity `resolveEndpointNamespace` found for a qualified path. */
export interface ResolvedEndpoint extends EndpointShape {
  readonly entity?: Entity;
}

/**
 * A dotted endpoint naming an existing node by its full path from the root: its scoped key, so layout reaches that
 * instance (I1b, `node srv1 { portin br0 }` / `node srv2 { portin br0 }`). Undefined when a segment has no entity.
 */
export function resolveEndpointNamespace(state: ParseState, ep: EndpointShape): ResolvedEndpoint {
  const d = state.diagram;
  const segments = splitNamespacePath(ep.id, d.getNamespaceSeparator());
  if (segments === null) return ep;
  let quark: Quark<Entity> = d.getRootGroup().getQuark();
  for (const segment of segments) {
    const next = quark.childIfExists(segment);
    if (next?.getData() === undefined) return ep;
    quark = next;
  }
  const entity = quark.getData() as Entity;
  const record = d.getNode(entity);
  return record === undefined ? ep : { id: scopedKey(segments), symbol: record.symbol, entity };
}

/** Each record id's last-bound record, in first-bound order: the by-name view `remove` reads until T8. */
export function recordsByName(state: ParseState): Map<string, DescriptiveNode> {
  const result = new Map<string, DescriptiveNode>();
  for (const entity of state.diagram.boundEntities()) {
    const node = state.diagram.getNode(entity);
    if (node !== undefined) result.set(node.id, node);
  }
  return result;
}
