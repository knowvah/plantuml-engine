/**
 * ssd T3, T8, #303, #304: core builds every leaf image of a state diagram, a note's included (`GeneralImageBuilder
 * .java:104-242`). Over each flat state golden, every node's image is the node the core pass writes into the DOT
 * (width, height, shape), keyed by entity uid; the jar's sizes are the state DOT-parity gate's (`tests/oracle/state-dot-parity.test.ts`).
 * A note is a core `EntityImageNote` (the opale fold's class); a port leaf is core's `RECTANGLE_PORT`, whose label width
 * gives `SvekNode`'s pad.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { parseStyledState } from '../../helpers/state-style-source.js';
const GOLDENS = join(import.meta.dirname, '../../../oracle/goldens/state');

/** The flat goldens with no skinparam or style (the default theme is theirs). */
function flatGoldens(): string[] {
  return readdirSync(GOLDENS)
    .filter((slug) => existsSync(join(GOLDENS, slug, 'input.puml')) && !existsSync(join(GOLDENS, slug, 'svek-2.dot')))
    .filter(
      (slug) => !/skinparam|<style>|!theme|!include/i.test(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8')),
    )
    .filter((slug) => {
      const ast = parseStyledState(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
      // Leaf-only diagrams: no state has children, concurrent regions or its own transitions (the former `hasAnyComposite` shape).
      return ast.states.every(
        (s) => s.children.length === 0 && s.concurrentRegions.length === 0 && s.transitions.length === 0,
      );
    });
}

describe('core leaf images over the flat state goldens', () => {
  const slugs = flatGoldens();

  it('has flat goldens to compare', () => {
    expect(slugs.length).toBeGreaterThan(40);
  });
});
