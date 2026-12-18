/** The creation ticks read off the uids (`StringUtils.java:444-446`), and the group an entity is in. */
import { describe, expect, it } from 'vitest';

import { ParserPass } from '../../../src/core/command/ParserPass.js';
import { CommandLinkState } from '../../../src/diagrams/state/command/CommandLinkState.js';
import { entityTick, linkTick, parentOf } from '../../../src/diagrams/state/state-scopes.js';
import { diagramWith, entityOf, OK, runLine } from '../../helpers/state-commands.js';

describe('creation ticks', () => {
  it('are the numbers of the uids, in creation order', () => {
    const diagram = diagramWith(['A', 'B']);
    diagram.startingPass(ParserPass.TWO);
    expect(runLine(new CommandLinkState(), diagram, 'A --> B', ParserPass.TWO)).toBe(OK);
    const [a, b] = [entityOf(diagram, 'A'), entityOf(diagram, 'B')];
    const link = diagram.getLinks()[0]!;
    expect([a.getUid(), b.getUid(), link.getUid()]).toEqual([
      `ent${String(entityTick(a)).padStart(4, '0')}`,
      `ent${String(entityTick(b)).padStart(4, '0')}`,
      `lnk${linkTick(link)}`,
    ]);
    expect(entityTick(b)).toBe(entityTick(a) + 1);
    expect(linkTick(link)).toBeGreaterThan(entityTick(b));
  });

  it('are refused for root, whose uid has no number', () => {
    const root = diagramWith().getRootGroup();
    expect(() => entityTick(root)).toThrow(new Error(`The uid ${root.getUid()} is not ent and a number`));
  });
});

describe('parentOf', () => {
  it('is the group an entity is in, and an error for root', () => {
    const diagram = diagramWith(['A']);
    const root = diagram.getRootGroup();
    expect(parentOf(entityOf(diagram, 'A'))).toBe(root);
    expect(() => parentOf(root)).toThrow(new Error(`${root.getName()} is in no group`));
  });
});
