import { describe, expect, it } from 'vitest';
import { GroupType } from '../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { Link } from '../../../src/core/abel/Link.js';
import { LinkArg } from '../../../src/core/abel/LinkArg.js';
import { LinkDecor } from '../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../src/core/decoration/LinkType.js';
import { ParserPass } from '../../../src/core/command/ParserPass.js';
import { Display } from '../../../src/core/klimt/creole/Display.js';
import { PreprocessingArtifact } from '../../../src/core/tim/PreprocessingArtifact.js';
import { createStateDiagram, type StateDiagram } from '../../../src/diagrams/state/StateDiagram.js';

function fresh(): StateDiagram {
  return createStateDiagram({ lines: [] }, new PreprocessingArtifact());
}

function leaf(diagram: StateDiagram, name: string) {
  const quark = diagram.quarkInContext(true, name);
  return diagram.reallyCreateLeaf(undefined, quark, Display.create(name), LeafType.STATE, undefined);
}

function enter(diagram: StateDiagram, name: string) {
  diagram.gotoGroup(undefined, diagram.quarkInContext(true, name), Display.create(name), GroupType.STATE);
  return diagram.getCurrentGroup();
}

function link(diagram: StateDiagram, a: ReturnType<typeof leaf>, b: ReturnType<typeof leaf>): Link {
  const type = new LinkType(LinkDecor.ARROW, LinkDecor.NONE);
  const result = new Link(
    undefined,
    diagram,
    diagram.getSkinParam().getCurrentStyleBuilder(),
    a,
    b,
    type,
    LinkArg.build(Display.NULL, 2),
  );
  diagram.addLink(result);
  return result;
}

describe('StateDiagram', () => {
  it('prints STATE, uses "." as its namespace separator and needs three passes', () => {
    const diagram = fresh();

    expect(diagram.getDiagramType()).toBe('STATE');
    expect(diagram.getNamespaceSeparator()).toBe('.');
    expect([...diagram.getRequiredPass()]).toEqual([ParserPass.ONE, ParserPass.TWO, ParserPass.THREE]);
  });

  it('creates leaves in order with consecutive uids from the shared counter', () => {
    const diagram = fresh();
    const a = leaf(diagram, 'A');
    const b = leaf(diagram, 'B');

    expect(diagram.leafs()).toEqual([a, b]);
    expect([a.getUid(), b.getUid()]).toEqual(['ent0001', 'ent0002']);
  });

  it('names the start pseudostate *start* at root and *start*<group> inside a group', () => {
    const diagram = fresh();
    const rootStart = diagram.getStart(undefined);
    const c = enter(diagram, 'C');
    const inner = diagram.getStart(undefined);

    expect(rootStart.getName()).toBe('*start*');
    expect(rootStart.getParentContainer()).toBe(diagram.getRootGroup());
    expect(inner.getName()).toBe('*start*C');
    expect(inner.getLeafType()).toBe(LeafType.CIRCLE_START);
    expect(inner.getParentContainer()).toBe(c);
    expect(diagram.getStart(undefined)).toBe(inner);
  });

  it('names end, historical and deep-history pseudostates after the current group', () => {
    const diagram = fresh();
    enter(diagram, 'C');

    expect(diagram.getEnd(undefined).getName()).toBe('*end*C');
    expect(diagram.getHistorical(undefined).getLeafType()).toBe(LeafType.PSEUDO_STATE);
    expect(diagram.getDeepHistory(undefined).getName()).toBe('*deephistory*C');
  });

  it("creates a named state's history inside it and returns to the current group", () => {
    const diagram = fresh();
    const h = diagram.getHistorical(undefined, 'S');
    const dh = diagram.getDeepHistory(undefined, 'S');

    expect(h.getName()).toBe('*historical*S');
    expect(h.getParentContainer()?.getName()).toBe('S');
    expect(h.getParentContainer()?.getGroupType()).toBe(GroupType.STATE);
    expect(dh.getName()).toBe('*deephistory*S');
    expect(dh.getLeafType()).toBe(LeafType.DEEP_HISTORY);
    expect(diagram.getCurrentGroup()).toBe(diagram.getRootGroup());
    expect(diagram.getHistorical(undefined, 'S')).toBe(h);
  });

  it('opens one CONCURRENT_STATE group per separator, and endGroup closes both levels', () => {
    const diagram = fresh();
    const c = enter(diagram, 'C');

    diagram.concurrentState(undefined, '-', ParserPass.ONE);
    const first = diagram.getCurrentGroup();
    diagram.concurrentState(undefined, '-', ParserPass.ONE);
    const second = diagram.getCurrentGroup();

    expect(c.groups().map((g) => [g.getName(), g.getGroupType()])).toEqual([
      ['CONC1', GroupType.CONCURRENT_STATE],
      ['CONC2', GroupType.CONCURRENT_STATE],
    ]);
    expect(first.getParentContainer()).toBe(c);
    expect(second.getParentContainer()).toBe(c);
    expect(c.getConcurrentSeparator()).toBe('-');
    expect(diagram.endGroup()).toBe(true);
    expect(diagram.getCurrentGroup()).toBe(diagram.getRootGroup());
  });

  it('rejects a link out of a concurrent region in checkFinalError', () => {
    const diagram = fresh();
    enter(diagram, 'C');
    diagram.concurrentState(undefined, '-', ParserPass.ONE);
    const x = leaf(diagram, 'X');
    diagram.endGroup();
    const y = leaf(diagram, 'Y');

    expect(diagram.checkFinalError()).toBeUndefined();
    link(diagram, x, y);

    expect(diagram.checkFinalError()).toBe(
      'State within concurrent state cannot be linked out of this concurrent state (between X and Y)',
    );
  });

  it('accepts a link inside one concurrent region', () => {
    const diagram = fresh();
    enter(diagram, 'C');
    diagram.concurrentState(undefined, '-', ParserPass.ONE);
    link(diagram, leaf(diagram, 'X'), leaf(diagram, 'Y'));

    expect(diagram.checkFinalError()).toBeUndefined();
  });

  it('builds the missing parents of a dotted name as STATE groups named by their quark', () => {
    const diagram = fresh();
    const quark = diagram.quarkInContext(true, 'A.B.C');
    diagram.ensureParentState(undefined, quark);

    const a = quark.getParent()?.getParent()?.getData();
    const ab = quark.getParent()?.getData();
    expect(a?.getGroupType()).toBe(GroupType.STATE);
    expect(ab?.getGroupType()).toBe(GroupType.STATE);
    expect(a?.getDisplay().asList().map(String)).toEqual(['A']);
    expect(ab?.getDisplay().asList().map(String)).toEqual(['B']);
    expect(ab?.getParentContainer()).toBe(a);
  });

  it('checkConcurrentStateOk refuses a state owned by another concurrent region', () => {
    const diagram = fresh();
    enter(diagram, 'C');
    diagram.concurrentState(undefined, '-', ParserPass.ONE);
    const x = leaf(diagram, 'X');
    diagram.concurrentState(undefined, '-', ParserPass.ONE);

    expect(diagram.checkConcurrentStateOk(x.getQuark())).toBe(false);
    expect(diagram.checkConcurrentStateOk(diagram.quarkInContext(true, 'New'))).toBe(true);
    diagram.endGroup();
    expect(diagram.checkConcurrentStateOk(x.getQuark())).toBe(false);
  });

  it('keeps hide-empty-description on the diagram', () => {
    const diagram = fresh();

    expect(diagram.isHideEmptyDescriptionForState()).toBe(false);
    diagram.setHideEmptyDescription(true);
    expect(diagram.isHideEmptyDescriptionForState()).toBe(true);
  });
});
