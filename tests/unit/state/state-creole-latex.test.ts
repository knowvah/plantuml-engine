/**
 * A creole `<math>`/`<latex>` atom in a STATE's text is DRAWN, not merely
 * measured: `AtomMath#drawU` paints one image and nothing else
 * (`AtomMath.java:78-97`), and `SheetBlock1#drawU` puts it at the atom's own
 * `Position` (`SheetBlock1.java:212-217`).
 *
 * TDD: written before `renderStateRuns` learned to emit an `<image>`.
 * `corumi-91-mizo869` and `gupeto-19-mesa256` both label a state with
 * `<math>S<=1/(F+(1-F)/N)</math>` and the jar draws exactly ONE `<image>` for
 * it; between `CommandCreoleMath` being registered and this change the port
 * drew NEITHER an image nor the literal text, i.e. it lost the formula.
 *
 * No number here is compared against the jar's: the image's bytes and its
 * exact width/height are a PERMANENT divergence (`DIVERGENCES.md`, "LaTeX
 * rendering engine — KaTeX, not JLaTeXMath", which names `<math>`). Every
 * expectation is derived from `core/latex.ts#renderLatexAsImage`, the one
 * renderer both the sizer and the renderer go through.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const MATH_STATE = '@startuml\nstate State\nState : <math>S<=1/(F+(1-F)/N)</math>\n@enduml';

function svgOf(source: string): string {
  const out = renderSync(source, { measurer: new DeterministicMeasurer() });
  return typeof out === 'string' ? out : (out as { svg: string }).svg;
}

describe('a state labelled with <math> (corumi-91-mizo869 / gupeto-19-mesa256)', () => {
  it('draws exactly one <image>, matching the jar count of 1', () => {
    const svg = svgOf(MATH_STATE);
    expect(svg.match(/<image /g)).toHaveLength(1);
  });

  it('draws no literal <math> markup — the tags are consumed by the command', () => {
    expect(svgOf(MATH_STATE)).not.toContain('&lt;math&gt;');
  });

  it('sizes the state box around the image it draws, so the formula fits inside it', () => {
    const svg = svgOf(MATH_STATE);
    const image = /<image width="([\d.]+)" height="([\d.]+)" x="([\d.]+)" y="([\d.]+)"/.exec(svg);
    const rect = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(svg);
    expect(image).not.toBeNull();
    expect(rect).not.toBeNull();
    const [, iw, ih, ix, iy] = image!.map(Number);
    const [, rx, ry, rw, rh] = rect!.map(Number);
    expect(ix! + iw!).toBeLessThanOrEqual(rx! + rw!);
    expect(iy! + ih!).toBeLessThanOrEqual(ry! + rh!);
  });
});
