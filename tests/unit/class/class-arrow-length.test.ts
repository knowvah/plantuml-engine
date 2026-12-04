/**
 * Cross-relationship arrow-length normalization (mission A2, class-dot-sync
 * Group 10): a single-dash arrow (`<|-`, `-*`, ...) between two entities has
 * arrow length 1 (`arrowLength` in class-relationship-parser.ts, already
 * correct). Upstream additionally forces every OTHER relationship
 * connecting that SAME (unordered) pair of classifiers to length 1 too, in
 * one post-parse pass over the complete link list — even when that other
 * relationship's own arrow body would normally default to length 2 (minlen
 * 1). Confirmed against the oracle jar: `A ..> B` alone emits `minlen=1`,
 * but `A ..> B` + `A -* B` together (same pair, oracle jar probe) emits
 * `minlen=0` on BOTH edges.
 *
 * plantuml-engine had no equivalent pass, so a second relationship between an
 * already-length-1 pair kept its own default length
 * (givoli-70-rade072, nadepi-13-mufu566, tedeba-19-lisi250).
 *
 * cmc T7: core `ClassDiagram#checkFinalError` runs the pass on the links;
 * `class-final-error.ts` copies each shortened link's length to its record.
 *
 * @see ~/git/plantuml/.../classdiagram/ClassDiagram.java:74-82 (checkFinalError)
 * @see ~/git/plantuml/.../abel/Link.java:462-470 (sameConnections)
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';

/** Each relationship's length after `checkFinalError` (cmc T7: on the core links, copied to the records). */
function lengthsOf(lines: string[]): number[] {
  return parseClass({ lines, type: 'class' }).relationships.map((r) => r.length ?? 2);
}

describe('checkFinalError same-connection lengths (ClassDiagram.java:74-82)', () => {
  it('forces a same-pair relationship (length 2) to length 1', () => {
    expect(lengthsOf(['Potential <|- CompositePotential', 'Potential o-- CompositePotential'])).toEqual([1, 1]);
  });

  it('matches the pair regardless of direction (reversed from/to)', () => {
    expect(lengthsOf(['Graphic -> GraphicDecorator', 'GraphicDecorator --> Graphic'])).toEqual([1, 1]);
  });

  it('leaves an unrelated pair untouched', () => {
    expect(lengthsOf(['A -> B', 'C --> D'])).toEqual([1, 2]);
  });

  it('forces every relationship in a >2-way same-pair group', () => {
    expect(lengthsOf(['A --> B', 'A -> B', 'B --> A', 'A ---> B'])).toEqual([1, 1, 1, 1]);
  });

  it('is a no-op when no relationship in a pair has length 1', () => {
    expect(lengthsOf(['A --> B', 'A ---> B'])).toEqual([2, 3]);
  });

  it('does not touch a relationship whose length is already 1', () => {
    expect(lengthsOf(['A -> B', 'A -> B'])).toEqual([1, 1]);
  });
});
