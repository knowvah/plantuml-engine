/**
 * ssd T10: which nodes draw through `UHidden` is read off core's passes (`state-hidden.ts`): a node whose
 * `SvekNode#isHidden` holds (`SvekResult.java:84`, `AbstractEntityImage.java:64-66`), a cluster whose group is hidden
 * (`Cluster.java:300-301` at the pin), and never a composite's own image (`InnerStateAutonom#isHidden` is its
 * `SvekResult`'s, `SvekResult.java:144-146`).
 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { parseAst } from '../../helpers/parse-ast.js';

const measurer = new DeterministicMeasurer();

function hiddenIds(lines: readonly string[]): string[] {
  const block: UmlSource = { lines: [...lines], type: 'state' };
  const geo = layoutState(parseAst(statePlugin, block), defaultTheme, measurer);
  const out: string[] = [];
  const visit = (n: StateNodeGeo): void => {
    if (n.hidden === true) out.push(n.id);
    n.children.forEach(visit);
    for (const r of n.concurrentRegions ?? []) r.children.forEach(visit);
  };
  geo.states.forEach(visit);
  return out.sort();
}

describe('state-hidden: core passes decide what is hidden', () => {
  it('hides a hidden leaf of a flat diagram', () => {
    expect(hiddenIds(['A --> B', 'hide B'])).toEqual(['B']);
  });

  it('keeps a hidden autarkic composite`s own box and hides its members', () => {
    expect(hiddenIds(['X --> C', 'state C {', 'a --> b', '}', 'hide C'])).toEqual(['a', 'b']);
  });

  it('hides a hidden cluster composite and its members', () => {
    // An entry point makes `C` a cluster of the root pass (`Entity#isAutarkic`, `Entity.java:690-715`).
    const lines = ['state C {', 'state e <<entryPoint>>', 'e --> b', '}', 'X --> e', 'hide C'];
    expect(hiddenIds(lines)).toEqual(['C', 'b', 'e']);
  });
});
