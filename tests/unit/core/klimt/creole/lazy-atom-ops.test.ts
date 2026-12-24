/**
 * `lazyAtomOps`: every `AtomOps` member reaches the wrapped one, which is built once.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/creole/legacy/StripeSimple.java:122-127, 228-236
 */
import { describe, expect, it } from 'vitest';
import type { CreoleAtom } from '../../../../../src/core/klimt/creole/atom/Atom.js';
import { lazyAtomOps } from '../../../../../src/core/klimt/creole/lazy-atom-ops.js';
import type { AtomOps } from '../../../../../src/core/klimt/creole/Sea.js';
import type { UGraphic } from '../../../../../src/core/klimt/UGraphic.js';
import { XDimension2D } from '../../../../../src/core/klimt/geom/XDimension2D.js';
import type { StringBounder } from '../../../../../src/core/klimt/font/StringBounder.js';

const atom = { kind: 'text', text: 'a' } as unknown as CreoleAtom;
const bounder = {} as StringBounder;
const ug = {} as UGraphic;

/** An `AtomOps` with known answers that records what it draws. */
function opsOf(drawn: unknown[], isDrawable?: AtomOps['isDrawable']): AtomOps {
  return {
    ...(isDrawable === undefined ? {} : { isDrawable }),
    calculateDimension: () => new XDimension2D(7, 11),
    getStartingAltitude: () => 3,
    drawU: (a, g) => void drawn.push([a, g]),
  };
}

describe('lazyAtomOps', () => {
  it('forwards isDrawable: false stays false', () => {
    const asked: unknown[] = [];
    const ops = lazyAtomOps(() =>
      opsOf([], (a, b) => {
        asked.push([a, b]);
        return false;
      }),
    );
    expect(ops.isDrawable?.(atom, bounder)).toBe(false);
    expect(asked).toEqual([[atom, bounder]]);
  });

  it('answers true for isDrawable when the wrapped ops have none', () => {
    expect(lazyAtomOps(() => opsOf([])).isDrawable?.(atom, bounder)).toBe(true);
  });

  it('forwards the dimension, the altitude and the drawing', () => {
    const drawn: unknown[] = [];
    const ops = lazyAtomOps(() => opsOf(drawn));
    const dim = ops.calculateDimension(atom, bounder);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([7, 11]);
    expect(ops.getStartingAltitude(atom, bounder)).toBe(3);
    ops.drawU(atom, ug);
    expect(drawn).toEqual([[atom, ug]]);
  });

  it('runs the factory on first use, and once', () => {
    let built = 0;
    const ops = lazyAtomOps(() => {
      built++;
      return opsOf([]);
    });
    expect(built).toBe(0);
    ops.getStartingAltitude(atom, bounder);
    ops.calculateDimension(atom, bounder);
    ops.isDrawable?.(atom, bounder);
    expect(built).toBe(1);
  });
});
