/**
 * The core model behind a hand-built `DescriptionDiagramAST`. The layout runs on the parsed `DescriptionDiagram`
 * (dsd T12), so an AST a test writes by hand needs the diagram the parser would have built: each node is created by the
 * parse's own `createLeafEntity`/`enterGroupEntity`, each link by its `executeLinkLine`, and the AST's directives are
 * given to the diagram as the directive commands give them. `finalizePage` then ends the page.
 *
 * Mutates and returns `ast`, as the parser's projection does.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { CucaNote } from '../../src/core/abel/CucaNote.js';
import { Colors } from '../../src/core/abel/Colors.js';
import { ColorType } from '../../src/core/abel/ColorType.js';
import { all, byStereotype } from '../../src/core/abel/EntityGenderUtils.js';
import { EntityPortion } from '../../src/core/abel/EntityPortion.js';
import { HColorSet } from '../../src/core/klimt/color/HColorSet.js';
import { Display } from '../../src/core/klimt/creole/Display.js';
import { Rankdir } from '../../src/core/klimt/geom/Rankdir.js';
import { createStyleDispatch } from '../../src/core/style/style-dispatch.js';
import { fromString as positionOf } from '../../src/core/abel/Position.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import type {
  DescriptionDiagramAST,
  DescriptiveLink,
  DescriptiveLinkStyle,
  DescriptiveNode,
} from '../../src/diagrams/description/ast.js';
import { createDescriptionDiagram } from '../../src/diagrams/description/DescriptionDiagram.js';
import { executeLinkLine } from '../../src/diagrams/description/link-entities.js';
import { Labels } from '../../src/core/descdiagram/command/Labels.js';
import { finalizePage, type ParseState } from '../../src/diagrams/description/parse-state.js';
import { createLeafEntity, enterGroupEntity } from '../../src/diagrams/description/parse-state-entities.js';

/**
 * A hand-written link: the record, plus what a parsed one keeps only on its core `Link`. The link is built from these
 * as the line `CommandLinkElement` would have matched.
 */
export interface WrittenLink extends DescriptiveLink {
  /** The queue character of the body; `solid` when absent. */
  style?: DescriptiveLinkStyle;
  arrowHead?: 'open' | 'filled' | 'none';
  /** The raw decor token of each end, in the record's `from`/`to` order. */
  tailDecor?: string;
  headDecor?: string;
  hidden?: true;
  norank?: true;
  single?: true;
  /** The `[...]` bracket as written; the flags above make one when it is absent. */
  rawStyle?: string;
  thicknessOverride?: number;
  colorOverride?: string;
  textColor?: string;
  /** The line was written the other way round (`-left->`, `-up->`). */
  inverted?: true;
  linkNote?: string;
  linkNotePosition?: 'left' | 'right' | 'top' | 'bottom';
}

/** A hand-written AST: its links as {@link WrittenLink}, and the directives a parsed one keeps on its diagram. */
export interface WrittenDescriptionAST extends Omit<DescriptionDiagramAST, 'links'> {
  links: WrittenLink[];
  linetype?: string;
  namespaceSeparator?: string | null;
  hideShowRules?: { what: string; show: boolean }[];
  /** `hide|show [<<label>>] stereotype`, in order; no `pattern` is every label (`CommandHideShowByGender.java:223`). */
  stereotypeVisibilityRules?: { pattern?: string; show: boolean }[];
}

/** The queue character `getLinkType` reads each record style from (`CommandLinkElement.java:152-158`). */
const QUEUE_OF_STYLE: Readonly<Record<DescriptiveLinkStyle, string>> = {
  solid: '-',
  dashed: '.',
  dotted: '~',
  bold: '=',
};

/** The HEAD2 token of a record that says only how its head is filled (`LinkDecor.ARROW`, `ARROW_TRIANGLE`). */
const HEAD_OF_ARROW: Readonly<Record<NonNullable<WrittenLink['arrowHead']>, string>> = {
  open: '>',
  filled: '>>',
  none: '',
};

/** A fresh parse state over `ast`, its `linetype` given as the `skinparam` it records. */
function newState(ast: WrittenDescriptionAST): ParseState {
  const skinparam = new Map<string, string>(ast.linetype === undefined ? [] : [['linetype', ast.linetype]]);
  const newDiagram = () =>
    createDescriptionDiagram(
      {},
      new PreprocessingArtifact(),
      undefined,
      createStyleDispatch({ styleSource: { skin: undefined, skinparam, styles: [] } }),
      ast.sprites,
    );
  return {
    ast,
    styleGeneration: 0,
    pendingElement: undefined,
    diagram: newDiagram(),
    newDiagram,
    pendingNote: undefined,
    line: 0,
    pages: [],
    executionError: undefined,
  };
}

/** The directives a diagram must know before its first entity. */
function applyDirectives(state: ParseState, ast: WrittenDescriptionAST): void {
  const { diagram } = state;
  if (ast.namespaceSeparator !== undefined) diagram.setNamespaceSeparator(ast.namespaceSeparator ?? undefined);
  if (ast.rankdir === 'LR') diagram.getSkinParam().setRankdir(Rankdir.LEFT_TO_RIGHT);
  for (const { pattern, show } of ast.stereotypeVisibilityRules ?? [])
    diagram.hideOrShow(pattern === undefined ? all() : byStereotype(`<<${pattern}>>`), EntityPortion.STEREOTYPE, show);
}

function backColors(color: string | undefined): Colors {
  return color === undefined ? Colors.empty() : Colors.parse(color, HColorSet.instance(), ColorType.BACK);
}

function build(state: ParseState, nodes: readonly DescriptiveNode[], byId: Map<string, Entity>): void {
  for (const node of nodes) {
    const isGroup = node.children.length > 0 || node.declaredAsGroup === true;
    const { children } = node;
    // The projection refiles each child under the group it is declared in.
    node.children = [];
    if (isGroup) node.declaredAsGroup = true;
    const entity = isGroup ? enterGroupEntity(state, node, { display: node.display }) : createLeafEntity(state, node);
    if (entity === undefined) throw new Error(state.executionError);
    byId.set(node.id, entity);
    if (!isGroup) continue;
    build(state, children, byId);
    state.diagram.endGroup();
  }
}

/** The `[...]` a record's bracket fields were read from, when it does not keep the written one. */
function bracketOf(record: WrittenLink): string | undefined {
  if (record.rawStyle !== undefined) return record.rawStyle;
  const tokens = [
    ...(record.hidden === true ? ['hidden'] : []),
    ...(record.norank === true ? ['norank'] : []),
    ...(record.single === true ? ['single'] : []),
    ...(record.thicknessOverride === undefined ? [] : [`thickness=${String(record.thicknessOverride)}`]),
    ...(record.colorOverride === undefined ? [] : [`#${record.colorOverride}`]),
  ];
  return tokens.length === 0 ? undefined : tokens.join(',');
}

/** The regex groups `CommandLinkElement` would have matched for `record`. */
function groupsOf(record: WrittenLink) {
  const style1 = bracketOf(record);
  const color = record.textColor === undefined ? undefined : `#text:${record.textColor}`;
  // `getInv()` swaps the ends again, so an inverted record's decors go back to the written side.
  const head = record.headDecor ?? (record.tailDecor === undefined ? HEAD_OF_ARROW[record.arrowHead ?? 'none'] : '');
  const [head1, head2] = record.inverted === true ? [head, record.tailDecor] : [record.tailDecor, head];
  return {
    body1: QUEUE_OF_STYLE[record.style ?? 'solid'].repeat(record.length),
    ...(head1 === undefined ? {} : { head1 }),
    ...(head2 === undefined ? {} : { head2 }),
    ...(style1 === undefined ? {} : { style1 }),
    ...(color === undefined ? {} : { color }),
  };
}

/** `: <<label>> text`, as the written label of a record whose stereotype is its label. */
function writtenLabel(record: DescriptiveLink): string | undefined {
  if (record.stereotypeIsLinkLabel !== true || record.stereotype === undefined) return record.label;
  return `<<${record.stereotype}>>${record.label === undefined ? '' : ` ${record.label}`}`;
}

function link(state: ParseState, record: WrittenLink, byId: ReadonlyMap<string, Entity>): void {
  const from = byId.get(record.from);
  const to = byId.get(record.to);
  if (from === undefined || to === undefined) return;
  const inverted = record.inverted === true;
  const [firstLabel, secondLabel] = inverted
    ? [record.secondLabel, record.firstLabel]
    : [record.firstLabel, record.secondLabel];
  const labels = new Labels({ firstLabel, secondLabel, label: writtenLabel(record) });
  if (record.stereotype !== undefined && record.stereotypeIsLinkLabel !== true)
    record.stereotypeRun ??= `<<${record.stereotype}>>`;
  const ends = {
    from: { id: record.from, symbol: 'component' as const, entity: from },
    to: { id: record.to, symbol: 'component' as const, entity: to },
  };
  executeLinkLine(state, groupsOf(record), { ...ends, link: record, labels, inverted }, ends.from, ends.to);
  if (record.linkNote !== undefined) {
    const display = Display.getWithNewlines(state.diagram.getPragma(), record.linkNote);
    const position = positionOf(record.linkNotePosition ?? 'bottom');
    record.link?.addNote(CucaNote.build(display, position, backColors(record.linkNoteColor)));
  }
  if (record.removed === true && record.stereotype !== undefined)
    state.diagram.removeOrRestore(`<<${record.stereotype}>>`, false);
}

function removeRecords(state: ParseState, nodes: readonly DescriptiveNode[]): void {
  for (const node of nodes) {
    if (node.removed === true) state.diagram.removeOrRestore(node.id, false);
    removeRecords(state, node.children);
  }
}

/** Builds the core model for `ast` and binds it; see the module comment. */
export function withDescriptionModel(ast: WrittenDescriptionAST): DescriptionDiagramAST {
  const state = newState(ast);
  const byId = new Map<string, Entity>();
  const { links, nodes } = ast;
  ast.links = [];
  applyDirectives(state, ast);
  build(state, nodes, byId);
  for (const record of links) link(state, record, byId);
  finalizePage(state);
  // Directives an entity answers when asked: their place among the declarations does not matter.
  removeRecords(state, ast.nodes);
  if (ast.removeUnlinked === true) state.diagram.removeOrRestore('@unlinked', false);
  for (const rule of ast.hideShowRules ?? []) state.diagram.hideOrShow2(rule.what, rule.show);
  return ast;
}
