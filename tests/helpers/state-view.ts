/**
 * What the core model holds behind a state record. A record keeps only what the commands and layout read back; the
 * label, length, decors, style and stereotype of a transition live on its `Link`, a note's text on its entity, a json
 * leaf's value on its bodier. Tests assert on those through here.
 */
import { ColorType } from '../../src/core/abel/ColorType.js';
import { GroupType } from '../../src/core/abel/GroupType.js';
import type { Link } from '../../src/core/abel/Link.js';
import { BodierJSon } from '../../src/core/cucadiagram/BodierJSon.js';
import { LinkDecor } from '../../src/core/decoration/LinkDecor.js';
import type { Display } from '../../src/core/klimt/creole/Display.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../src/core/stereo/StereotypeDecoration.js';
import { hexOf } from './colour-hex.js';
import type { JsonNode, State, StateDiagramAST, StateNote, Transition } from '../../src/diagrams/state/ast.js';

const LINK_UID_PREFIX = 'lnk';

const textOf = (display: Display): string | undefined => {
  const text = [...display].map(String).join('\n');
  return text === '' ? undefined : text;
};

/** `<<a>> <<b>>` as its inner texts. */
const stereotypeLabels = (label: string | undefined): string[] =>
  label === undefined ? [] : [...label.matchAll(/<<(.*?)>>/g)].map((m) => m[1]!);

export interface TransitionView {
  /** The link's label, one display line per `\n`. */
  readonly label: string | undefined;
  readonly length: number;
  /** `x-->`: `LinkDecor.CIRCLE_CROSS` on the tail (`CommandLinkStateCommon.java:182-185`). */
  readonly crossStart: true | undefined;
  /** `-->o`: `LinkDecor.ARROW_AND_CIRCLE` on the head. */
  readonly circleEnd: true | undefined;
  /** `new LinkType(NONE, NONE)`, the first link of a node-style transition (`CommandLinkStateCommon.java:344`). */
  readonly decorsNone: true | undefined;
  /** The first `<<label>>` of the link's stereotype, without the guillemets. */
  readonly stereotype: string | undefined;
  /** The uid tick: `lnk12` is 12. */
  readonly creationIndex: number;
  /** `LinkStyle#toString`: `NORMAL(null)`, `DASHED(null)`, `DOTTED(null)`, `BOLD(null)`. */
  readonly lineStyle: string;
  /** The colour `applyStyle` set on the line, as `HColor#asString`. */
  readonly lineColor: string | undefined;
}

function viewOfLink(link: Link): TransitionView {
  // `getInv` swaps the decors with the ends, so read them back in the written order.
  const type = link.isInverted() ? link.getType().getInversed() : link.getType();
  const [head, tail] = [type.getDecor1(), type.getDecor2()];
  return {
    label: textOf(link.getLabel()),
    length: link.getLength(),
    crossStart: tail === LinkDecor.CIRCLE_CROSS ? true : undefined,
    circleEnd: head === LinkDecor.ARROW_AND_CIRCLE ? true : undefined,
    decorsNone: head === LinkDecor.NONE && tail === LinkDecor.NONE ? true : undefined,
    stereotype: stereotypeLabels(link.getStereotype()?.getLabel(GUILLEMET_DOUBLE_COMPARATOR))[0],
    creationIndex: Number(link.getUid().slice(LINK_UID_PREFIX.length)),
    lineStyle: type.getStyle().toString(),
    lineColor: hexOf(link.getSpecificColor()),
  };
}

/** The core link of `t`; `undefined` for no transition. */
export function transitionView(t: Transition): TransitionView;
export function transitionView(t: Transition | undefined): TransitionView | undefined;
export function transitionView(t: Transition | undefined): TransitionView | undefined {
  if (t === undefined) return undefined;
  if (t.link === undefined) throw new Error(`no core link behind ${t.from} -> ${t.to}`);
  return viewOfLink(t.link);
}

export interface StateView {
  /** A group the dotted id of a child made (`GroupType.PACKAGE`), not one a `state X {` line opened. */
  readonly autoPhantom: true | undefined;
  /** The value a json leaf's `BodierJSon` holds. */
  readonly jsonValue: JsonNode | undefined;
  /** Every `<<label>>` of the entity's stereotype, as written. */
  readonly stereogroup: string | undefined;
}

/** The core entity of `s`; `undefined` for no state. */
export function stateView(s: State): StateView;
export function stateView(s: State | undefined): StateView | undefined;
export function stateView(s: State | undefined): StateView | undefined {
  if (s === undefined) return undefined;
  const entity = s.entity;
  if (entity === undefined) throw new Error(`no core entity behind ${s.id}`);
  const bodier = entity.getBodier();
  return {
    autoPhantom: entity.isGroup() && entity.getGroupType() === GroupType.PACKAGE ? true : undefined,
    jsonValue: bodier instanceof BodierJSon ? bodier.getJson() : undefined,
    stereogroup: entity.getStereotype()?.getLabel(GUILLEMET_DOUBLE_COMPARATOR),
  };
}

/** The back colour of the note's core entity, as `HColor#asString`. */
export function noteBackColor(n: StateNote | undefined): string | undefined {
  return hexOf(n?.entity?.getColors().getColor(ColorType.BACK));
}

/** The text of the note's core entity, one display line per `\n`. */
export function noteText(n: StateNote | undefined): string | undefined {
  const entity = n?.entity;
  return entity === undefined ? undefined : [...entity.getDisplay()].map(String).join('\n');
}

/**
 * Each concurrent region group of the parsed diagram as `<owner>/<name>`, in creation order. The name is `CONC<n>`,
 * `n` off the diagram's one counter (`StateDiagram#concurrentState`, `StateDiagram.java:196-210`).
 */
export function regionGroupNames(ast: StateDiagramAST): string[] {
  return [...ast.diagram!.groups()]
    .filter((g) => g.getGroupType() === GroupType.CONCURRENT_STATE)
    .map((g) => `${g.getParentContainer()!.getName()}/${g.getName()}`);
}
