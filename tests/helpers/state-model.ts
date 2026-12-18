/**
 * cms T9: the core model a parse would have built for a hand-built `StateDiagramAST`. Layout helpers read the
 * core `Entity`/`Link` through `State.entity`/`Transition.link` (`isAutarkic`, `getEntityPosition`, `isInverted`), and
 * a test that builds its AST by hand carries neither. `withStateModel` builds a `StateDiagram` with one entity per
 * state (a group for a composite, a leaf otherwise, a `CONCURRENT_STATE` region per `concurrentRegions` entry), one
 * link per transition (`[*]` as the scope's start/end leaf, `left`/`up` inverted), one NOTE leaf and link per attached
 * note, binds them, and returns the same AST object.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { GroupType } from '../../src/core/abel/GroupType.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import { Link } from '../../src/core/abel/Link.js';
import { LinkArg } from '../../src/core/abel/LinkArg.js';
import { ParserPass } from '../../src/core/command/ParserPass.js';
import { LinkDecor } from '../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../src/core/decoration/LinkType.js';
import { FRAME } from '../../src/core/decoration/symbol/USymbols.js';
import { Display } from '../../src/core/klimt/creole/Display.js';
import { Stereotype } from '../../src/core/stereo/Stereotype.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import type { State, StateDiagramAST, StateKind, Transition } from '../../src/diagrams/state/ast.js';
import { createStateDiagram, type StateDiagram } from '../../src/diagrams/state/StateDiagram.js';

const LEAF_TYPE: Readonly<Record<StateKind, LeafType>> = {
  normal: LeafType.STATE,
  initial: LeafType.CIRCLE_START,
  final: LeafType.CIRCLE_END,
  junction: LeafType.JUNCTION,
  history: LeafType.PSEUDO_STATE,
  deepHistory: LeafType.DEEP_HISTORY,
  fork: LeafType.STATE_FORK_JOIN,
  join: LeafType.STATE_FORK_JOIN,
  choice: LeafType.STATE_CHOICE,
  syncBar: LeafType.SYNCHRO_BAR,
  map: LeafType.MAP,
  json: LeafType.JSON,
  transitionLabel: LeafType.STATE_TRANSITION_LABEL,
};

const PSEUDOSTATE = '[*]';

function isComposite(s: State): boolean {
  return s.children.length > 0 || s.concurrentRegions.length > 0 || s.explicitComposite === true;
}

function groupTypeOf(s: State): GroupType {
  return s.container === 'frame' || s.autoPhantom === true ? GroupType.PACKAGE : GroupType.STATE;
}

class Builder {
  readonly byId = new Map<string, Entity>();

  constructor(readonly diagram: StateDiagram) {}

  addStates(states: readonly State[]): void {
    for (const s of states) this.addState(s);
  }

  private addState(s: State): void {
    const quark = this.diagram.getCurrentGroup().getQuark().child(s.id);
    if (!isComposite(s)) {
      const entity = this.diagram.reallyCreateLeaf(
        undefined,
        quark,
        Display.create(s.display),
        LEAF_TYPE[s.kind],
        undefined,
      );
      this.bind(s, entity);
      return;
    }
    const symbol = s.container === 'frame' ? FRAME : undefined;
    this.diagram.gotoGroup(undefined, quark, Display.create(s.display), groupTypeOf(s), symbol);
    this.bind(s, this.diagram.getCurrentGroup());
    this.addStates(s.children);
    for (const region of s.concurrentRegions) {
      this.diagram.concurrentState(undefined, '-', ParserPass.ONE);
      this.addStates(region);
    }
    this.diagram.endGroup();
  }

  private bind(s: State, entity: Entity): void {
    if (s.stereotype !== undefined) entity.setStereotype(Stereotype.build(`<<${s.stereotype}>>`));
    s.entity = entity;
    if (!this.byId.has(s.id)) this.byId.set(s.id, entity);
  }

  /** Runs `body` with `scope` as the current group. */
  inScope(scope: Entity | undefined, body: () => void): void {
    if (scope === undefined) {
      body();
      return;
    }
    this.diagram.gotoGroup(undefined, scope.getQuark(), scope.getDisplay(), scope.getGroupType() as GroupType);
    body();
    this.diagram.endGroup();
  }

  private end(id: string, isFrom: boolean): Entity | undefined {
    if (id !== PSEUDOSTATE) return this.byId.get(id);
    return isFrom ? this.diagram.getStart(undefined) : this.diagram.getEnd(undefined);
  }

  addTransitions(transitions: readonly Transition[]): void {
    for (const t of transitions) {
      const cl1 = this.end(t.from, true);
      const cl2 = this.end(t.to, false);
      if (cl1 === undefined || cl2 === undefined) continue;
      const type = new LinkType(LinkDecor.ARROW, LinkDecor.NONE);
      let link = new Link(
        undefined,
        this.diagram,
        this.diagram.getSkinParam().getCurrentStyleBuilder(),
        cl1,
        cl2,
        type,
        // The parse's raw label (`newLink`, `CommandLinkStateCommon.java:186`): a hand-built AST carries its parts.
        LinkArg.build(labelOf(t), t.length ?? 2),
      );
      if (t.direction === 'left' || t.direction === 'up') link = link.getInv();
      this.diagram.addLink(link);
      t.link = link;
    }
  }

  addScopedTransitions(states: readonly State[]): void {
    for (const s of states) {
      if (s.entity?.isGroup() === true && s.transitions.length > 0)
        this.inScope(s.entity, () => this.addTransitions(s.transitions));
      this.addScopedTransitions(s.children);
      for (const region of s.concurrentRegions) this.addScopedTransitions(region);
    }
  }
}

/** The link label, one display line per text line, `Display.NULL` when the transition has none. */
function labelOf(t: Transition): Display {
  const text = transitionLabelText(t);
  return text === undefined ? Display.NULL : Display.create(text.split('\n'));
}

/** Builds and binds the core model of a hand-built AST (see the file doc), and sets `ast.diagram`. Returns `ast`. */
export function withStateModel(ast: StateDiagramAST): StateDiagramAST {
  const builder = new Builder(createStateDiagram({ lines: [] }, new PreprocessingArtifact()));
  ast.diagram = builder.diagram;
  builder.addStates(ast.states);
  builder.addTransitions(ast.transitions);
  builder.addScopedTransitions(ast.states);
  for (const note of ast.notes ?? []) {
    const host = note.target === undefined ? undefined : builder.byId.get(note.target);
    const scope = builder.byId.get(note.scopeId.split('::CONC')[0]!) ?? builder.diagram.getRootGroup();
    const quark = scope.getQuark().child(note.id);
    const entity = builder.diagram.reallyCreateLeaf(
      undefined,
      quark,
      Display.create(note.text),
      LeafType.NOTE,
      undefined,
    );
    note.entity = entity;
    if (host !== undefined) {
      const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).goDashed();
      const link = new Link(
        undefined,
        builder.diagram,
        builder.diagram.getSkinParam().getCurrentStyleBuilder(),
        host,
        entity,
        type,
        LinkArg.noDisplay(1),
      );
      builder.diagram.addLink(link);
    }
  }
  return ast;
}

/** An ink walk's lines when the geometry under test draws none (`layout-ink-transition.ts#InkLines`). */
export const NO_LINES = { linesInk: undefined } as const;

/** The text of the core `CucaNote` a `note on link` put on `t.link` (`CommandFactoryNoteOnLink.java:217-218`),
 *  one display line per `\n`. */
export function linkNoteText(t: Transition | undefined): string | undefined {
  const note = t?.link?.getNote();
  return note?.getDisplay().asList().map(String).join('\n');
}

/** The `Position` of that note, lower-cased as the parser's `NotePosition` names it. */
export function linkNotePositionOf(t: Transition | undefined): string | undefined {
  return t?.link?.getNote()?.getPosition().toLowerCase();
}

/** The AST ids of every state (any depth, regions included) and note whose core entity is hidden (`Entity#isHidden`,
 *  `Entity.java:434-446`: `HideOrShow`, a single-link note's host, the parent chain). */
export function hiddenStateIds(ast: StateDiagramAST): Set<string> {
  const out = new Set<string>();
  const walk = (states: readonly State[]): void => {
    for (const s of states) {
      if (s.entity?.isHidden() === true) out.add(s.id);
      walk(s.children);
      for (const region of s.concurrentRegions) walk(region);
    }
  };
  walk(ast.states);
  for (const n of ast.notes ?? []) if (n.entity?.isHidden() === true) out.add(n.id);
  return out;
}

/** Guard/action/plain label text for a transition, as the parser builds a link's label (the AST's `label`, else
 *  `[guard] / action`). Moved here from `src/diagrams/state/state-endpoint-ids.ts`: no production code reads it
 *  since state's link labels come from the core link (#334). */
function transitionLabelText(t: Transition): string | undefined {
  if (t.label !== undefined) return t.label;
  if (t.guard !== undefined && t.action !== undefined) return `[${t.guard}] / ${t.action}`;
  if (t.guard !== undefined) return `[${t.guard}]`;
  if (t.action !== undefined) return `/ ${t.action}`;
  return undefined;
}
