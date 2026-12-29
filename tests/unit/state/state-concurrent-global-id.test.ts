import { describe, it, expect } from 'vitest';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { parseAst } from '../../helpers/parse-ast.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { regionGroupNames as regionNames } from '../../helpers/state-view.js';

/**
 * Mission G4 S14 (CONC-region bare-name global numbering) -- jar's real
 * `net.atmp.CucaDiagram#cpt2` is ONE diagram-wide counter, ticked once per
 * `--`/`||` concurrent-region separator in DOCUMENT (parse) order,
 * regardless of which composite state owns it
 * (`StateDiagram#concurrentState`'s own `getUniqueSequence2(CONCURRENT_
 * PREFIX)`, StateDiagram.java:196-210). The number is the name of the region's
 * own `CONCURRENT_STATE` group, which core draws the `*start*CONC<n>-to-X`
 * path ids from.
 * @see plans/g4-state-svg/ledger.md (S14)
 */

function parse(source: string) {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'state' };
  return parseAst(statePlugin, block);
}

describe('CONC-region global numbering (mission G4 S14)', () => {
  it('a single composite with one `--` gets global number 1', () => {
    const ast = parse(`
      state State1 {
        [*] -> State1a
        State1a --> [*]
        --
        [*] -> State1b
        State1b --> [*]
      }
    `);
    expect(regionNames(ast)).toEqual(['State1/CONC1']);
  });

  it('second composite (own local region 1) continues the GLOBAL counter, not restarting at 1', () => {
    // lalava-26-zosi801's own shape: two sibling composites, each with
    // exactly one `--` (so exactly one concurrentRegions[0] each). Owner-
    // local numbering would give BOTH composites region "1" -- jar's real
    // diagram-global counter gives State1's region "1" and State2's "2".
    const ast = parse(`
      state State1 {
        [*] -> State1a
        State1a --> [*]
        --
        [*] -> State1b
        State1b --> [*]
      }

      state State2 {
        [*] -> State2a
        State2a --> [*]
        --
        [*] -> State2b
        State2b --> [*]
      }
    `);
    expect(regionNames(ast)).toEqual(['State1/CONC1', 'State2/CONC2']);
  });

  it('a composite with two `--` separators (three regions) ticks the global counter twice', () => {
    const ast = parse(`
      state Comp {
        [*] -> A
        --
        [*] -> B
        --
        [*] -> C
      }
    `);
    expect(regionNames(ast)).toEqual(['Comp/CONC1', 'Comp/CONC2']);
  });

  it('pass TWO replay does not double-tick the global counter', () => {
    // A forward reference forces a second parser pass over the same `--`
    // line -- the global counter must still land on 1, not 2.
    const ast = parse(`
      state State1 {
        [*] -> State1a
        --
        [*] -> State1b
      }
      State1a --> Later
      state Later
    `);
    expect(regionNames(ast)).toEqual(['State1/CONC1']);
  });

  it('a diagram with no `--` separators has no region group', () => {
    const ast = parse(`
      [*] --> Idle
      Idle --> Running
    `);
    expect(regionNames(ast)).toEqual([]);
  });
});
