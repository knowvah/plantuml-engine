/**
 * A creole `<math>`/`<latex>` atom in a CLASS diagram is DRAWN, not dropped:
 * `AtomMath#drawU` paints one image and nothing else (`AtomMath.java:78-97`)
 * and `#calculateDimensionSlow` is that same image's box
 * (`AtomMath.java:64-71`).
 *
 * TDD: written before `class-member-atom-resolve.ts` grew `resolveLatexAtom`.
 * Registering `CommandCreoleMath` (`CommandCreoleBuilder.java:111`) turned
 * `<math>expr</math>` into a `'latex'` atom in every family; the class engine
 * sized that atom at zero and drew nothing for it, so a formula that used to
 * render as its own literal markup disappeared from the page entirely. Both
 * of the class engine's creole consumers -- a classifier MEMBER row and a
 * NOTE body -- go through the one `resolveMemberAtoms` seam, so both are
 * pinned here.
 *
 * NO NUMBER here is compared against the jar's. The image's bytes and its
 * exact width/height are a PERMANENT divergence (`DIVERGENCES.md`, "LaTeX
 * rendering engine -- KaTeX, not JLaTeXMath", which names `<math>`), and
 * every latex oracle in this corpus is `ScientificEquationSafe#getRollback`'s
 * monospace fallback rather than typeset mathematics. Presence and ORDER are
 * the conformance targets; dimensions are not.
 */
import { describe, expect, test } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** The regression source: a member row AND a note, each carrying one
 *  `<math>` formula. Both formulas vanished between `CommandCreoleMath`
 *  being registered and this fix. */
const REPRO = [
  '@startuml',
  'class Foo {',
  '  +compute() : <math>ax^2+bx+c=0</math>',
  '}',
  'note right of Foo : formula <math>x=1/n</math> here',
  '@enduml',
].join('\n');

function svgOf(source: string): string {
  const out = renderSync(source, { measurer: new DeterministicMeasurer() });
  return typeof out === 'string' ? out : (out as { svg: string }).svg;
}

function textRuns(svg: string): readonly string[] {
  return [...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1] as string);
}

describe('class creole <math> — the atom draws its image', () => {
  test('the repro emits one <image> per formula and keeps every text run', () => {
    const svg = svgOf(REPRO);
    expect((svg.match(/<image /g) ?? []).length).toBe(2);
    expect(textRuns(svg)).toEqual(['Foo', 'compute() :', 'formula', 'here']);
  });

  test('the note image is emitted BETWEEN the two text runs that surround it', () => {
    const svg = svgOf(REPRO);
    const formulaAt = svg.indexOf('>formula<');
    const hereAt = svg.indexOf('>here<');
    // The one `<image>` that falls inside the note line's own run sequence.
    const imageAt = svg.indexOf('<image ', formulaAt);
    expect(formulaAt).toBeGreaterThan(-1);
    expect(imageAt).toBeGreaterThan(formulaAt);
    expect(hereAt).toBeGreaterThan(imageAt);
  });
});
