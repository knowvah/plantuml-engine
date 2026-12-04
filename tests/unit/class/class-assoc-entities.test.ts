/**
 * cmc T5: association classes through core `associationClass`, each case against its jar oracle in
 * `tests/fixtures/class-assoc-entities/` (`scripts/oracle-render.sh`).
 *
 * - `double-couple-twice`: the four-entity overload never records its associations
 *   (`AbstractClassOrObjectDiagram.java:114-141` pushes nothing to `associations`), so a second identical
 *   `(A,B) .. (C,D)` is not refused.
 * - `double-couple-self-inverted`: `(A,B) .. (A,B)` after `A -up- B`: the first `insertPointBetween` removes the
 *   inverted link, the second finds none and burns a default link's tick (`:143-150`).
 * - `couple-undeclared-member`: `(A,B) .. C` with no `A` refuses "No class A" (`CommandLinkClass.java:404-405`), so the
 *   class parse fails and the jar falls through to description.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';
import { parseClass as parseClassRaw } from '../../../src/diagrams/class/parser.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';

const DIR = new URL('../../fixtures/class-assoc-entities/', import.meta.url);

const read = (name: string, ext: string): string => readFileSync(new URL(`${name}.${ext}`, DIR), 'utf8');

describe('association classes through associationClass (cmc T5)', () => {
  for (const name of ['double-couple-twice', 'double-couple-self-inverted', 'couple-undeclared-member']) {
    it(`${name} equals the jar oracle`, () => {
      const ours = renderSync(read(name, 'puml'), { measurer: new DeterministicMeasurer() });
      expect(compareSvg(ours, read(name, 'svg'), 'deterministic').diffs).toEqual([]);
    });
  }

  it('refuses a couple whose member does not exist (executeArgSpecial1)', () => {
    const refusal = parseRefusalOf(parseClassRaw({ lines: ['(A,B) .. C'], type: 'class' }));
    expect(refusal?.message).toBe('No class A');
    expect(refusal?.kind).toBe('execution');
  });

  it('refuses a third association on the same couple (associationClass3)', () => {
    const lines = ['class A', 'class B', '(A,B) .. C1', '(A,B) .. C2', '(A,B) .. C3'];
    const refusal = parseRefusalOf(parseClassRaw({ lines, type: 'class', linePositions: lines.map((_, i) => i) }));
    expect(refusal?.message).toBe('Cannot have more than 2 assocications');
    expect(refusal?.line).toBe(4);
  });
});
