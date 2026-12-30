/**
 * `state-svek-composite.ts`: the DOT-id to state-id map read before the core driver runs (`entityNamesOf`), and the
 * composite lines folded onto the geometry (`withCompositeLines`).
 */
import { describe, expect, it } from 'vitest';

import type { Entity } from '../../../src/core/abel/Entity.js';
import { entityNamesOf } from '../../helpers/state-layout-capture.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

/** A root `[*]`, a composite with its own `[*]` pair, a note, and a concurrent composite. */
const SOURCE = [
  '@startuml',
  '[*] --> A',
  'state P {',
  '  [*] --> B',
  '  B --> [*]',
  '}',
  'A --> P',
  'note right of A : n',
  'state Q {',
  '  state R',
  '  --',
  '  state S',
  '}',
  '@enduml',
].join('\n');

function entitiesOf(source: string) {
  const cap = captureStateLayout(source)!;
  const diagram = cap.ast.diagram!;
  const entities = [...diagram.quarks()].map((q) => q.getData()).filter((e): e is Entity => e !== undefined);
  return { cap, names: entityNamesOf(diagram, cap.ast), entities };
}

describe('entityNamesOf', () => {
  it('names every state, region, scoped [*], note and group special point by its state id', () => {
    expect([...entitiesOf(SOURCE).names.values()].sort()).toEqual([
      'A',
      'B',
      'P',
      'Q',
      'Q::CONC1',
      'R',
      'S',
      '__final_P',
      '__init_P',
      '__initial__',
      '__note_0',
      '__zaent_P',
      '__zaent_Q',
      '__zaent_Q::CONC1',
    ]);
  });

  it('keys a leaf by its uid, a [*] by its scope and leaves the root unnamed', () => {
    const { names, entities } = entitiesOf(SOURCE);
    const byName = (name: string): string | undefined =>
      names.get(entities.find((e) => e.getName() === name)!.getUid());
    expect([byName('A'), byName('*start*'), byName('*start*P'), byName('*end*P'), byName('')]).toEqual([
      'A',
      '__initial__',
      '__init_P',
      '__final_P',
      undefined,
    ]);
  });
});
