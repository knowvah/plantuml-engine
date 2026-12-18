import { Direction } from '../../../core/abel/Direction.js';
import type { Entity } from '../../../core/abel/Entity.js';
import { LeafType } from '../../../core/abel/LeafType.js';
import { Link } from '../../../core/abel/Link.js';
import { LinkArg } from '../../../core/abel/LinkArg.js';
import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import { LinkDecor } from '../../../core/decoration/LinkDecor.js';
import { LinkType } from '../../../core/decoration/LinkType.js';
import { Display } from '../../../core/klimt/creole/Display.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { Stereotype } from '../../../core/stereo/Stereotype.js';
import { optional } from '../../../core/stereo/StereotypePattern.js';
import { getQueueDirection } from '../../../core/string-utils-arrow.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import type { Transition, TransitionDirection } from '../ast.js';
import type { StateDiagram } from '../StateDiagram.js';
import { parseLabel } from '../state-transition-label.js';
import { stateRecordOf } from '../state-records.js';
import { linkTick, PSEUDOSTATE } from '../state-scopes.js';
import { containsStyleKeyword, filterNodeKeyword, NODE, shouldUseNodeStyle } from './state-link-style-keywords.js';

const HISTORY = '[H]';
const DEEP_HISTORY = '[H*]';
/** Both links of a node-style transition: minlen 1. @see CommandLinkStateCommon.java:345, 356 */
const NODE_LINK_LENGTH = 2;
/** @see CommandLinkStateCommon.java:350, 361 */
const NODE_LINK_WEIGHT = 10;
/** @see CommandLinkStateCommon.java:339 */
const TRANSITION_STEREOTYPE = 'transition';

/** What the line resolved to before its link is built. */
interface TransitionParts {
  readonly cl1: Entity;
  readonly cl2: Entity;
  readonly label: Display;
  /** The `LABEL` group {@link label} was made from. */
  readonly labelText: string | undefined;
  readonly linkType: LinkType;
  readonly length: number;
  readonly dir: Direction | undefined;
}

/**
 * What `CommandLinkState` and `CommandLinkStateReverse` share: the endpoints, the arrow, and the node-style label.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java:62-397
 */
export abstract class CommandLinkStateCommon extends SingleLineCommand2<StateDiagram> {
  /** @see CommandLinkStateCommon.java:67-70 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.TWO;
  }

  /** @see CommandLinkStateCommon.java:72-75 */
  protected static getStatePattern(name: string): RegexLeaf {
    return new RegexLeaf(
      1,
      name,
      '([%pLN_.:]+|[%pLN_.:]+\\[H\\*?\\]|\\[\\*\\]|\\[H\\*?\\]|(?:==+)(?:[%pLN_.:]+)(?:==+))',
    );
  }

  /** @see CommandLinkStateCommon.java:77-79 */
  protected static getLinkStereotypePattern(): IRegex {
    return optional('STEREOTYPE');
  }

  /** @see CommandLinkStateCommon.java:81-121 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const label = arg.get('LABEL', 0);
    const direction = arg.get('ARROW_DIRECTION', 0);
    const stereotype = arg.get('STEREOTYPE', 0);
    return [
      `Drawing a transition from ${describeEndpoint(arg.get('ENT1', 0)!, true)}`,
      ` to ${describeEndpoint(arg.get('ENT2', 0)!, false)}`,
      label === undefined ? '' : `, labelled "${label}"`,
      arg.get('ARROW_CROSS_START', 0) === undefined ? '' : ', with a circled cross at the start',
      arg.get('ARROW_CIRCLE_END', 0) === undefined ? '' : ', with a circle decoration at the end',
      direction === undefined || direction === '' ? '' : `, oriented ${describeDirection(direction)}`,
      describeStyle(arg.getLazzy('ARROW_STYLE', 0)),
      stereotype === undefined ? '' : `, stereotype ${stereotype}`,
    ].join('');
  }

  /** An unknown arrow colour is white, never an error (`WithLinkType.java:166-168`). @see CommandLinkStateCommon.java:158-215 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const ent1 = arg.get('ENT1', 0)!;
    const ent2 = arg.get('ENT2', 0)!;

    const cl1 = getEntityStart(location, diagram, ent1);
    if (cl1 === undefined) return CommandExecutionResult.error(`The state ${ent1} cannot be used here.`);

    const cl2 = getEntityEnd(location, diagram, ent2);
    if (cl2 === undefined) return CommandExecutionResult.error(`The state ${ent2} cannot be used here.`);

    const dir = this.getDirection(arg);
    const labelText = arg.get('LABEL', 0);
    const parts: TransitionParts = {
      cl1,
      cl2,
      label: Display.getWithNewlines(diagram.getPragma(), labelText ?? null),
      labelText,
      linkType: linkTypeOf(arg),
      length: lengthOf(arg, dir),
      dir,
    };

    if (useNodeStyle(diagram, arg) && labelText !== undefined && hasText(parts.label))
      createTransitionWithIntermediateNode(diagram, location, { ...parts, labelText }, arg);
    else createDirectLink(diagram, location, parts, arg);

    return CommandExecutionResult.ok();
  }

  /** @see CommandLinkStateCommon.java:217-223 */
  private getDirection(arg: RegexResult): Direction | undefined {
    const arrowDirection = arg.get('ARROW_DIRECTION', 0);
    if (arrowDirection !== undefined) return getQueueDirection(arrowDirection);

    return this.getDefaultDirection();
  }

  /** @see CommandLinkStateCommon.java:225-227 */
  protected getDefaultDirection(): Direction | undefined {
    return undefined;
  }
}

/** @see CommandLinkStateCommon.java:123-143 */
function describeEndpoint(code: string, start: boolean): string {
  if (code.startsWith(PSEUDOSTATE)) return start ? 'the initial pseudo-state' : 'the final pseudo-state';

  if (code.toUpperCase() === HISTORY) return 'the shallow history of the current state';

  if (code.endsWith(HISTORY)) return `the shallow history of '${code.slice(0, -HISTORY.length)}'`;

  if (code.toUpperCase() === DEEP_HISTORY) return 'the deep history of the current state';

  if (code.endsWith(DEEP_HISTORY)) return `the deep history of '${code.slice(0, -DEEP_HISTORY.length)}'`;

  if (code.startsWith('=') && code.endsWith('=')) return `the synchronization bar '${removeEquals(code)}'`;

  return `'${code}'`;
}

/** @see CommandLinkStateCommon.java:145-156 */
function describeDirection(direction: string): string {
  switch (direction.charAt(0).toLowerCase()) {
    case 'l':
      return 'to the left';
    case 'r':
      return 'to the right';
    case 'u':
      return 'upwards';
    default:
      return 'downwards';
  }
}

/** @see CommandLinkStateCommon.java:110-115 */
function describeStyle(style: string | undefined): string {
  if (style === undefined) return '';
  const node = containsStyleKeyword(style, NODE) ? ' (the label is drawn as an intermediate transition node)' : '';
  return `, with style '${style}'${node}`;
}

/** @see CommandLinkStateCommon.java:229-234 */
function getEntityStart(location: LineLocation | undefined, diagram: StateDiagram, code: string): Entity | undefined {
  if (code.startsWith(PSEUDOSTATE)) return diagram.getStart(location);

  return getEntity(location, diagram, code);
}

/** @see CommandLinkStateCommon.java:236-241 */
function getEntityEnd(location: LineLocation | undefined, diagram: StateDiagram, code: string): Entity | undefined {
  if (code.startsWith(PSEUDOSTATE)) return diagram.getEnd(location);

  return getEntity(location, diagram, code);
}

/** The history forms, `[H]` and `[H*]` in either case alone, and only upper-case after a name. @see CommandLinkStateCommon.java:244-254 */
function getHistory(location: LineLocation | undefined, diagram: StateDiagram, code: string): Entity | undefined {
  if (code.toUpperCase() === HISTORY) return diagram.getHistorical(location);

  if (code.endsWith(HISTORY)) return diagram.getHistorical(location, code.slice(0, -HISTORY.length));

  if (code.toUpperCase() === DEEP_HISTORY) return diagram.getDeepHistory(location);

  if (code.endsWith(DEEP_HISTORY)) return diagram.getDeepHistory(location, code.slice(0, -DEEP_HISTORY.length));

  return undefined;
}

/** @see CommandLinkStateCommon.java:243-280 */
function getEntity(location: LineLocation | undefined, diagram: StateDiagram, code: string): Entity | undefined {
  const history = getHistory(location, diagram, code);
  if (history !== undefined) return history;

  if (code.startsWith('=') && code.endsWith('=')) {
    const bar = diagram.quarkInContext(true, diagram.cleanId(removeEquals(code)) as string);
    return (
      bar.getData() ??
      diagram.reallyCreateLeaf(location, bar, Display.getWithNewlines(bar), LeafType.SYNCHRO_BAR, undefined)
    );
  }

  if (diagram.getCurrentGroup().getName() === code) return diagram.getCurrentGroup();

  const quark = diagram.quarkInContext(true, diagram.cleanId(code) as string);
  if (!diagram.checkConcurrentStateOk(quark)) return undefined;

  const existing = quark.getData();
  if (existing !== undefined) return existing;

  if (quark.getParent()!.getData() === undefined) return undefined;

  const display = Display.getWithNewlines(diagram.getPragma(), quark.getName());
  return diagram.reallyCreateLeaf(location, quark, display, LeafType.STATE, undefined);
}

/** @see CommandLinkStateCommon.java:282-290 */
function removeEquals(code: string): string {
  return code.replace(/^=+/, '').replace(/=+$/, '');
}

/** The dashes of both bodies, or one for a sideways arrow. @see CommandLinkStateCommon.java:174-180 */
function lengthOf(arg: RegexResult, dir: Direction | undefined): number {
  if (dir === Direction.LEFT || dir === Direction.RIGHT) return 1;
  return arg.get('ARROW_BODY1', 0)!.length + arg.get('ARROW_BODY2', 0)!.length;
}

/** @see CommandLinkStateCommon.java:182-185 */
function linkTypeOf(arg: RegexResult): LinkType {
  return new LinkType(
    arg.get('ARROW_CIRCLE_END', 0) === undefined ? LinkDecor.ARROW : LinkDecor.ARROW_AND_CIRCLE,
    arg.get('ARROW_CROSS_START', 0) === undefined ? LinkDecor.NONE : LinkDecor.CIRCLE_CROSS,
  );
}

/** The diagram's side of `shouldUseNodeStyle`. @see CommandLinkStateCommon.java:292-313 */
function useNodeStyle(diagram: StateDiagram, arg: RegexResult): boolean {
  return shouldUseNodeStyle(
    arg.getLazzy('ARROW_STYLE', 0),
    diagram.getSkinParam().getValue('statediagramedgelabelstyle') ?? undefined,
  );
}

/** Whether a label is there to draw as a node. @see CommandLinkStateCommon.java:194 */
function hasText(label: Display): boolean {
  return !Display.isNull(label) && label.toString().trim() !== '';
}

/** @see CommandLinkStateCommon.java:203, 364 */
function isInverted(dir: Direction | undefined): boolean {
  return dir === Direction.LEFT || dir === Direction.UP;
}

/** `new Link(location, diagram, currentStyleBuilder, cl1, cl2, linkType, LinkArg.build(label, length, icons))`. */
function buildLink(
  diagram: StateDiagram,
  location: LineLocation | undefined,
  parts: Pick<TransitionParts, 'cl1' | 'cl2' | 'label' | 'linkType' | 'length'>,
): Link {
  const skinParam = diagram.getSkinParam();
  const linkArg = LinkArg.build(parts.label, parts.length, skinParam.classAttributeIconSize() > 0);
  return new Link(location, diagram, skinParam.getCurrentStyleBuilder(), parts.cl1, parts.cl2, parts.linkType, linkArg);
}

/** The `else` branch. @see CommandLinkStateCommon.java:197-214 */
function createDirectLink(
  diagram: StateDiagram,
  location: LineLocation | undefined,
  parts: TransitionParts,
  arg: RegexResult,
): void {
  let link = buildLink(diagram, location, parts);
  if (isInverted(parts.dir)) link = link.getInv();

  link.applyStyle(arg.getLazzy('ARROW_STYLE', 0));
  const stereotype = arg.get('STEREOTYPE', 0);
  if (stereotype !== undefined) link.setStereotype(Stereotype.build(stereotype));
  addLink(diagram, link, {
    from: endpointId(arg.get('ENT1', 0)!, parts.cl1),
    to: endpointId(arg.get('ENT2', 0)!, parts.cl2),
    length: parts.length,
    ...decorsOf(arg),
    ...styleOf(arg.getLazzy('ARROW_STYLE', 0)),
    ...directionOf(parts.dir),
    ...(stereotype === undefined ? {} : { stereotype: stereotype.slice(2, -2) }),
    ...parseLabel(parts.labelText ?? ''),
  });
}

/** {@link TransitionParts} of a node-style transition, which always has a label. */
interface NodeTransitionParts extends TransitionParts {
  readonly labelText: string;
}

/** The style of both links of a node-style transition: the arrow's without its `node` word, `''` for none. */
function nodeLinkStyle(arg: RegexResult): string {
  return filterNodeKeyword(arg.getLazzy('ARROW_STYLE', 0) ?? '');
}

/**
 * Node style: the label becomes a leaf between two unlabelled links.
 * @see CommandLinkStateCommon.java:326-386
 */
function createTransitionWithIntermediateNode(
  diagram: StateDiagram,
  location: LineLocation | undefined,
  parts: NodeTransitionParts,
  arg: RegexResult,
): void {
  const transitionNode = createTransitionNode(diagram, location, parts);
  const [firstLink, secondLink] = createNodeLinks(diagram, location, parts, transitionNode);

  const filteredStyle = nodeLinkStyle(arg);
  if (filteredStyle !== '') {
    firstLink.applyStyle(filteredStyle);
    secondLink.applyStyle(filteredStyle);
  }

  const id = transitionNode.getName();
  const record = {
    length: NODE_LINK_LENGTH,
    ...directionOf(parts.dir),
    ...styleOf(filteredStyle === '' ? undefined : filteredStyle),
  };
  const from = endpointId(arg.get('ENT1', 0)!, parts.cl1);
  addLink(diagram, firstLink, { from, to: id, decorsNone: true, ...record });
  const to = endpointId(arg.get('ENT2', 0)!, parts.cl2);
  addLink(diagram, secondLink, { from: id, to, ...record, ...decorsOf(arg) });
}

/** The undecorated link into the label's leaf and the arrow out of it. @see CommandLinkStateCommon.java:341-368 */
function createNodeLinks(
  diagram: StateDiagram,
  location: LineLocation | undefined,
  parts: TransitionParts,
  transitionNode: Entity,
): [Link, Link] {
  const { cl1: source, cl2: target, linkType, dir } = parts;
  const shared = { label: Display.NULL, length: NODE_LINK_LENGTH };
  const firstLinkType = new LinkType(LinkDecor.NONE, LinkDecor.NONE);
  const firstEnds = { cl1: source, cl2: transitionNode };
  const firstLink = buildLink(diagram, location, { ...shared, ...firstEnds, linkType: firstLinkType });
  firstLink.setWeight(NODE_LINK_WEIGHT);
  const secondLink = buildLink(diagram, location, { ...shared, cl1: transitionNode, cl2: target, linkType });
  secondLink.setWeight(NODE_LINK_WEIGHT);

  return isInverted(dir) ? [firstLink.getInv(), secondLink.getInv()] : [firstLink, secondLink];
}

/** The label's leaf and its record. @see CommandLinkStateCommon.java:330-339 */
function createTransitionNode(
  diagram: StateDiagram,
  location: LineLocation | undefined,
  parts: NodeTransitionParts,
): Entity {
  const records = diagram.records;
  const millis = records.clock.nowMillis() + records.transitionLabels++;
  const transitionNodeId = generateTransitionNodeId(parts.cl1, parts.cl2, parts.label, millis);
  const quark = diagram.quarkInContext(true, diagram.cleanId(transitionNodeId) as string);
  const node = diagram.reallyCreateLeaf(location, quark, parts.label, LeafType.STATE_TRANSITION_LABEL, undefined);
  node.setStereotype(Stereotype.build(`<<${TRANSITION_STEREOTYPE}>>`));

  const record = stateRecordOf(records, node);
  record.display = parts.labelText;
  record.stereotype = TRANSITION_STEREOTYPE;
  return node;
}

/**
 * `System.currentTimeMillis()` is the injected clock plus the number of labels so far (snl D1), because two labels of
 * one parse would share it. @see CommandLinkStateCommon.java:388-395
 */
export function generateTransitionNodeId(
  source: { getName(): string },
  target: { getName(): string },
  label: Display,
  millis: number,
): string {
  const labelText = label.toString().replaceAll(/[^a-zA-Z0-9_]/g, '_');
  return `transition_${source.getName()}_${target.getName()}_${labelText}_${millis}`;
}

/** `diagram.addLink(link)`, then (PORT-ONLY, D4) the record of a link it kept. @see CommandLinkStateCommon.java:211, 382-383 */
function addLink(diagram: StateDiagram, link: Link, record: Transition): void {
  const before = diagram.getLinks().length;
  diagram.addLink(link);
  if (diagram.getLinks().length === before) return;
  record.creationIndex = linkTick(link);
  record.link = link;
  diagram.records.transitionOf.set(link, record);
}

/** The record's name of each direction. */
const DIRECTION_NAMES: Readonly<Record<Direction, TransitionDirection>> = {
  [Direction.RIGHT]: 'right',
  [Direction.LEFT]: 'left',
  [Direction.DOWN]: 'down',
  [Direction.UP]: 'up',
};

/** An endpoint as the record names it: `[*]` as written, else the entity's name. */
function endpointId(code: string, entity: Entity): string {
  return code.startsWith(PSEUDOSTATE) ? PSEUDOSTATE : entity.getName();
}

function decorsOf(arg: RegexResult): Pick<Transition, 'crossStart' | 'circleEnd'> {
  return {
    ...(arg.get('ARROW_CROSS_START', 0) === undefined ? {} : { crossStart: true }),
    ...(arg.get('ARROW_CIRCLE_END', 0) === undefined ? {} : { circleEnd: true }),
  };
}

function styleOf(arrowStyle: string | undefined): Pick<Transition, 'arrowStyle'> {
  return arrowStyle === undefined ? {} : { arrowStyle };
}

function directionOf(dir: Direction | undefined): Pick<Transition, 'direction'> {
  return dir === undefined ? {} : { direction: DIRECTION_NAMES[dir] };
}
