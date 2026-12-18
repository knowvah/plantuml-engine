/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandAddField.java:58-118 */
import { describe, expect, it } from 'vitest';

import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { CommandAddField } from '../../../../src/diagrams/state/command/CommandAddField.js';
import { CommandCreatePackageState } from '../../../../src/diagrams/state/command/CommandCreatePackageState.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, entityOf, OK, runLine } from '../../../helpers/state-commands.js';

function bodyOf(diagram: StateDiagram, name: string): string[] {
  return [...entityOf(diagram, name).getBodier().getRawBody()].map(String);
}

describe('CommandAddField', () => {
  it('adds a line to a state, in order, and records it', () => {
    const diagram = diagramWith(['été']);
    expect(runLine(new CommandAddField(), diagram, 'été : texte')).toBe(OK);
    expect(runLine(new CommandAddField(), diagram, '"été" : more')).toBe(OK);
    expect(bodyOf(diagram, 'été')).toEqual(['texte', 'more']);
    expect(diagram.records.stateOf.get(entityOf(diagram, 'été'))!.description).toEqual(['texte', 'more']);
  });

  it('makes the state when there is none', () => {
    const diagram = diagramWith();
    expect(runLine(new CommandAddField(), diagram, 'B : x')).toBe(OK);
    expect([entityOf(diagram, 'B').getLeafType(), bodyOf(diagram, 'B')]).toEqual([LeafType.STATE, ['x']]);
  });

  it('names the open composite, not a state inside it', () => {
    const diagram = diagramWith();
    runLine(new CommandCreatePackageState(), diagram, 'state S {');
    expect(runLine(new CommandAddField(), diagram, 'S : x')).toBe(OK);
    expect(diagram.getCurrentGroup().leafs()).toEqual([]);
    expect([...diagram.getCurrentGroup().getBodier().getRawBody()].map(String)).toEqual(['x']);
  });

  it('runs on pass ONE only', () => {
    const passes = [ParserPass.ONE, ParserPass.TWO, ParserPass.THREE];
    expect(passes.map((p) => new CommandAddField().isEligibleFor(p))).toEqual([true, false, false]);
  });

  it('explains itself', () => {
    expect(new CommandAddField().explain(new StringLocated('A : x', undefined))).toBe(
      `Adding the description line "x" to the state 'A' (created if it does not exist yet)`,
    );
  });
});
