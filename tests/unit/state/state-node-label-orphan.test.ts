/**
 * snl T6 (#235, D5): `CucaDiagram#isOrphanedTransitionLabel` (`net/atmp/CucaDiagram.java:815-831`). A transition label
 * leaf is hidden and removed once the other end of one of its links is hidden or removed (`:790-791`, `:808-809`), or
 * sits in a hidden or removed parent (`abel/Entity.java:434-460`).
 */
import { describe, expect, it } from 'vitest';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { hiddenStateIds } from '../../helpers/state-model.js';
import { NODE_SKINPARAM, parseStyledState } from '../../helpers/state-style-source.js';

const LABEL = 'transition_A_B__go__0';

function parse(lines: readonly string[]): StateDiagramAST {
  return parseStyledState(['@startuml', NODE_SKINPARAM, ...lines, '@enduml'].join('\n'));
}

// cms T5: the orphan rule is core `CucaDiagram#isOrphanedTransitionLabel` (`CucaDiagram.java:814-833`), reached
// through `Entity#isHidden`/`isRemoved`; these cases drive it with `hide`/`remove` lines instead of hand-made sets.
describe('snl T6: CucaDiagram#isOrphanedTransitionLabel', () => {
  it('holds when the other end sits in a hidden parent (Entity#isHidden)', () => {
    const ast = parse(['state P {', 'state B', '}', 'A --> B : go', 'hide P']);
    expect([...hiddenStateIds(ast)].sort()).toEqual(['B', 'P', LABEL]);
  });
});
