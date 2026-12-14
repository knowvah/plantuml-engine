/**
 * T1e (opale note port, tefeco-12-rato895 mechanism (b)): a note with one link to a non-note folds the link into its
 * own outline (`GraphvizImageBuilder.java:133-146` `isOpalisable`), and the line itself is not drawn.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { layOut, type LaidOutDescription } from '../../helpers/description-layout.js';
import { descriptionAst } from './parse-description-ast.js';

function laidOut(...lines: string[]): LaidOutDescription {
  const ast = descriptionAst(parseDescription({ lines, type: 'description' }));
  return layOut(ast, defaultTheme, new DeterministicMeasurer());
}

const opaleOf = (geo: LaidOutDescription, id: string) => geo.nodes.find((n) => n.id === id)!.opale;

describe('Opale note attachment (T1e)', () => {
  it('a note with exactly one link to a non-note entity carries the connector, which stands for the link', () => {
    const geo = laidOut('component A', 'note "n" as N', 'N .. A');
    expect(geo.edges.map((e) => e.opale)).toEqual([true]);
    const note = geo.nodes.find((n) => n.id === 'N')!;
    const a = geo.nodes.find((n) => n.id === 'A')!;
    // A is declared first and the link leaves N, so N is above A and its bottom side is the nearest to the spline.
    const opale = opaleOf(geo, 'N')!;
    expect(opale.direction).toBe('down');
    expect(opale.pp1.y).toBeGreaterThanOrEqual(note.height);
    expect(note.y + opale.pp2.y).toBeCloseTo(a.y, 0);
    expect(opaleOf(geo, 'A')).toBeUndefined();
  });

  it('a note linked to ANOTHER note does not opalise (isOpalisable: other end not NOTE)', () => {
    const geo = laidOut('note "a" as N1', 'note "b" as N2', 'N1 .. N2');
    expect(geo.edges.map((e) => e.opale)).toEqual([undefined]);
    expect([opaleOf(geo, 'N1'), opaleOf(geo, 'N2')]).toEqual([undefined, undefined]);
  });

  it('a note touched by TWO links does not opalise (isOpalisable: onlyOneLink)', () => {
    const geo = laidOut('note "n" as N', 'component A', 'component B', 'N .. A', 'B .. N');
    expect(geo.edges.map((e) => e.opale)).toEqual([undefined, undefined]);
    expect(opaleOf(geo, 'N')).toBeUndefined();
  });

  it('an ordinary entity-to-entity link (no note endpoint) is untouched', () => {
    const geo = laidOut('component A', 'component B', 'A -- B');
    expect(geo.edges.map((e) => e.opale)).toEqual([undefined]);
  });
});
