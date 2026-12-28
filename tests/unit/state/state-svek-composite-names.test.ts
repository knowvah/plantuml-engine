/**
 * `state-svek-composite.ts`: the DOT-id to state-id map read before the core driver runs (`entityNamesOf`), and the
 * composite lines folded onto the geometry (`withCompositeLines`).
 */
import { describe, expect, it } from 'vitest';

import type { Entity } from '../../../src/core/abel/Entity.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { SvekNodeImage } from '../../../src/core/svek/SvekNode.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import type { StateGeometry, StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { entityNamesOf, withCompositeLines } from '../../../src/diagrams/state/state-svek-composite.js';
import type { FlatSvekLines } from '../../../src/diagrams/state/state-svek-lines.js';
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

/** A stand-in pass: the fold only places it, so its identity is what is asserted. */
function passNamed(label: string): FlatSvekLines {
  return { label } as unknown as FlatSvekLines;
}

function nodeById(nodes: readonly StateNodeGeo[], id: string): StateNodeGeo | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    const inner = nodeById(n.children, id);
    if (inner !== undefined) return inner;
  }
  return undefined;
}

describe('withCompositeLines', () => {
  function geometry(): StateGeometry {
    const cap = captureStateLayout(SOURCE)!;
    return layoutState(cap.ast, cap.theme, new DeterministicMeasurer());
  }

  it('places the root pass, each node pass and each region pass, and leaves other nodes as they were', () => {
    const geo = geometry();
    const root = passNamed('root');
    const ownP = passNamed('P');
    const regions = [passNamed('Q0'), passNamed('Q1')];
    const out = withCompositeLines(geo, {
      root,
      byNode: new Map([['P', ownP]]),
      byRegion: new Map([['Q', regions]]),
      regionImages: new Map(),
    });
    expect(out.flatLines).toBe(root);
    expect(nodeById(out.states, 'P')!.svekLines).toBe(ownP);
    const q = nodeById(out.states, 'Q')!;
    expect(q.concurrentRegions!.map((r) => r.svekLines)).toEqual(regions.slice(0, q.concurrentRegions!.length));
    expect(nodeById(out.states, 'A')).toEqual(nodeById(geo.states, 'A'));
  });

  it('keeps the geometry its own root lines without a root pass', () => {
    const geo = geometry();
    const out = withCompositeLines(geo, {
      root: undefined,
      byNode: new Map(),
      byRegion: new Map(),
      regionImages: new Map(),
    });
    expect(out.flatLines).toBe(geo.flatLines);
  });

  // `GroupMakerState.java:113-114`: a region of no leaf is given a plain `EntityImageState`, which its node draws.
  it('gives a childless region the image core made for its group', () => {
    const geo = geometry();
    const image = { label: 'image' } as unknown as SvekNodeImage;
    const out = withCompositeLines(geo, {
      root: undefined,
      byNode: new Map(),
      byRegion: new Map(),
      regionImages: new Map([['B', image]]),
    });
    expect(nodeById(out.states, 'B')!.leafImage).toBe(image);
    expect(nodeById(out.states, 'A')!.leafImage).toBeUndefined();
  });
});
