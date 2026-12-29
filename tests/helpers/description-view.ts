/**
 * What the core model holds behind a description record. A link record keeps its ends, labels and length; the style,
 * decors, colours and note of the line live on its core `Link`, an entity's creation order in its uid, and the
 * diagram's directives on the `DescriptionDiagram`. Tests assert on those through here.
 */
import { ColorType } from '../../src/core/abel/ColorType.js';
import { EntityPortion } from '../../src/core/abel/EntityPortion.js';
import type { Link } from '../../src/core/abel/Link.js';
import { LinkDecor } from '../../src/core/decoration/LinkDecor.js';
import type { DescriptionDiagramAST, DescriptiveLink, DescriptiveNode } from '../../src/diagrams/description/ast.js';
import { hexOf } from './colour-hex.js';

const LINK_UID_PREFIX = 'lnk';
const ENTITY_UID_PREFIX = 'ent';

/** `LinkStyle#toString` is `TYPE(thickness)`. */
const STYLE_TEXT = /^([A-Z]+)\((.*)\)$/;

const STYLE_OF_TYPE: Readonly<Record<string, string>> = {
  NORMAL: 'solid',
  DASHED: 'dashed',
  DOTTED: 'dotted',
  BOLD: 'bold',
  INVISIBLE: 'invisible',
};

/** `open` for `LinkDecor.ARROW`, `filled` for `ARROW_TRIANGLE`, `none` for every other decor. */
function arrowKind(decor: LinkDecor): 'open' | 'filled' | 'none' {
  if (decor === LinkDecor.ARROW_TRIANGLE) return 'filled';
  return decor === LinkDecor.ARROW ? 'open' : 'none';
}

export interface DescriptionLinkView {
  /** The link's `LinkStyle`: `solid` is `NORMAL`. */
  readonly style: string;
  /** The thickness `-[thickness=N]-` set on the style. */
  readonly thicknessOverride: number | undefined;
  /** The arrow of either end, `getDecor1()` first. */
  readonly arrowHead: 'open' | 'filled' | 'none';
  /** `LinkType#getDecor1` and `#getDecor2`, as the link holds them (`getInv` swaps them with the ends). */
  readonly decor1: LinkDecor;
  readonly decor2: LinkDecor;
  /** The colour `applyStyle` set on the line, as `#RRGGBB`. */
  readonly colorOverride: string | undefined;
  /** `#text:colour`, as `#RRGGBB`. */
  readonly textColor: string | undefined;
  readonly hidden: true | undefined;
  readonly single: true | undefined;
  readonly inverted: true | undefined;
  /** The text of the `note on link`, one display line per `\n`. */
  readonly linkNote: string | undefined;
  /** Its `Position`, lower-cased. */
  readonly linkNotePosition: string | undefined;
  /** The uid tick: `lnk12` is 12. */
  readonly creationIndex: number;
}

function viewOfLink(link: Link): DescriptionLinkView {
  const type = link.getType();
  const [, styleType, thickness] = STYLE_TEXT.exec(type.getStyle().toString())!;
  const [decor1, decor2] = [type.getDecor1(), type.getDecor2()];
  const note = link.getNote();
  return {
    style: STYLE_OF_TYPE[styleType!]!,
    thicknessOverride: thickness === 'null' ? undefined : Number(thickness),
    arrowHead: arrowKind(decor1) === 'none' ? arrowKind(decor2) : arrowKind(decor1),
    decor1,
    decor2,
    colorOverride: hexOf(link.getSpecificColor()),
    textColor: hexOf(link.getColors().getColor(ColorType.TEXT)),
    hidden: link.isHidden() ? true : undefined,
    single: link.isSingle() ? true : undefined,
    inverted: link.isInverted() ? true : undefined,
    linkNote: note === undefined ? undefined : [...note.getDisplay()].map(String).join('\n'),
    linkNotePosition: note?.getPosition().toLowerCase(),
    creationIndex: Number(link.getUid().slice(LINK_UID_PREFIX.length)),
  };
}

/** The core link of `l`; `undefined` for no link. */
export function linkView(l: DescriptiveLink): DescriptionLinkView;
export function linkView(l: DescriptiveLink | undefined): DescriptionLinkView | undefined;
export function linkView(l: DescriptiveLink | undefined): DescriptionLinkView | undefined {
  if (l === undefined) return undefined;
  if (l.link === undefined) throw new Error(`no core link behind ${l.from} -> ${l.to}`);
  return viewOfLink(l.link);
}

export interface DescriptionNodeView {
  /** The uid tick: `ent0012` is 12. */
  readonly creationIndex: number;
}

/** The core entity of `n`; `undefined` for no node. */
export function nodeView(n: DescriptiveNode): DescriptionNodeView;
export function nodeView(n: DescriptiveNode | undefined): DescriptionNodeView | undefined;
export function nodeView(n: DescriptiveNode | undefined): DescriptionNodeView | undefined {
  if (n === undefined) return undefined;
  if (n.entity === undefined) throw new Error(`no core entity behind ${n.id}`);
  return { creationIndex: Number(n.entity.getUid().slice(ENTITY_UID_PREFIX.length)) };
}

/** `HideOrShow#toString` is `what (show)`. */
const HIDE_TEXT = /^(.*) \((true|false)\)$/s;

export interface DescriptionDirectives {
  /** `set separator`: `undefined` when never set, and for `none`. */
  readonly namespaceSeparator: string | undefined;
  /** The `hide`/`show`/ entity rules the diagram holds (`CucaDiagram#hideOrShow2`), in order; `undefined` for none. */
  readonly hideShowRules: { what: string; show: boolean }[] | undefined;
  /** The `hide`/`show` `[<<label>>] stereotype` rules the diagram holds (`CucaDiagram#hideOrShow`), in order; no
   *  `pattern` is every label. `undefined` for none. */
  readonly stereotypeRules: { pattern?: string; show: boolean }[] | undefined;
}

/** The directives the `DescriptionDiagram` of `ast` holds. */
export function directivesOf(ast: DescriptionDiagramAST): DescriptionDirectives {
  const diagram = ast.diagram;
  if (diagram === undefined) throw new Error('no core diagram behind the AST');
  const rules = diagram['hides2'].map((rule) => {
    const [, what, show] = HIDE_TEXT.exec(rule.toString())!;
    return { what: what!, show: show === 'true' };
  });
  const stereotypeRules = diagram['hideOrShows']
    .filter((cmd) => cmd.portion === EntityPortion.STEREOTYPE)
    .map((cmd) => {
      const gender = cmd.gender.getGender();
      return gender === undefined ? { show: cmd.show } : { pattern: gender.slice(2, -2), show: cmd.show };
    });
  return {
    namespaceSeparator: diagram.getNamespaceSeparator(),
    hideShowRules: rules.length === 0 ? undefined : rules,
    stereotypeRules: stereotypeRules.length === 0 ? undefined : stereotypeRules,
  };
}

/**
 * The stereotype labels core shows on the entity named `name` (`CucaDiagram#getVisibleStereotypeLabels`), without
 * their guillemets; `undefined` when it shows none.
 */
export function shownStereotypesOf(ast: Pick<DescriptionDiagramAST, 'diagram'>, name: string): string[] | undefined {
  const diagram = ast.diagram;
  if (diagram === undefined) throw new Error('no core diagram behind the AST');
  const entity = [...diagram.leafs(), ...diagram.groups()].find((e) => e.getName() === name);
  if (entity === undefined) throw new Error(`no entity named ${name}`);
  const labels = diagram.getVisibleStereotypeLabels(entity);
  return labels === undefined || labels.length === 0 ? undefined : labels.map((label) => label.slice(2, -2));
}
