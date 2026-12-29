/**
 * T1e (opale note port, tefeco-12-rato895 mechanism (b)): a note with one link to a non-note folds the link into its
 * own outline (`GraphvizImageBuilder.java:133-146` `isOpalisable`), and the line itself is not drawn.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { layOut, type LaidOutDescription } from '../../helpers/description-layout.js';
import { noteNotches } from '../../helpers/svg-note-notch.js';
import { descriptionAst } from './parse-description-ast.js';

function laidOut(...lines: string[]): LaidOutDescription {
  const ast = descriptionAst(parseDescription({ lines, type: 'description' }));
  return layOut(ast, defaultTheme, new DeterministicMeasurer());
}

/** The side each drawn note is notched on (`undefined`: the plain box), as core's `EntityImageNote` drew it. */
function notches(...lines: string[]): Record<string, string | undefined> {
  return Object.fromEntries(noteNotches(renderSync(['@startuml', ...lines, '@enduml'].join('\n'))));
}

describe('Opale note attachment (T1e)', () => {
  it('a note with exactly one link to a non-note entity carries the connector, which stands for the link', () => {
    const lines = ['component A', 'note "n" as N', 'N .. A'];
    expect(laidOut(...lines).edges.map((e) => e.opale)).toEqual([true]);
    // A is declared first and the link leaves N, so N is above A and its bottom side is the nearest to the spline.
    expect(notches(...lines)).toEqual({ N: 'down' });
  });

  it('a note linked to ANOTHER note does not opalise (isOpalisable: other end not NOTE)', () => {
    const lines = ['note "a" as N1', 'note "b" as N2', 'N1 .. N2'];
    expect(laidOut(...lines).edges.map((e) => e.opale)).toEqual([undefined]);
    expect(notches(...lines)).toEqual({ N1: undefined, N2: undefined });
  });

  it('a note touched by TWO links does not opalise (isOpalisable: onlyOneLink)', () => {
    const lines = ['note "n" as N', 'component A', 'component B', 'N .. A', 'B .. N'];
    expect(laidOut(...lines).edges.map((e) => e.opale)).toEqual([undefined, undefined]);
    expect(notches(...lines)).toEqual({ N: undefined });
  });

  it('an ordinary entity-to-entity link (no note endpoint) is untouched', () => {
    const geo = laidOut('component A', 'component B', 'A -- B');
    expect(geo.edges.map((e) => e.opale)).toEqual([undefined]);
  });
});
