/**
 * A `<$name>` the sprite container holds adds an atom whatever its size, and one it does not hold adds none
 * (`StripeSimple.java:228-236`: only `sprite != null` is tested). Both `AtomOps` bundles share the predicate.
 */
import { describe, expect, it } from 'vitest';
import type { AtomImageResolver } from '../../../src/core/creole-atoms.js';
import { isDrawableAtom } from '../../../src/core/creole-atoms-drawable.js';
import type { CreoleAtom } from '../../../src/core/klimt/creole/atom/Atom.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { descAtomOps } from '../../../src/core/svek/image/EntityImageDescriptionDelegates.js';

const BOUNDER = new MeasurerStringBounder(new DeterministicMeasurer());
const FONT = { family: 'sans-serif', size: 14, color: '#000000', styles: new Set<never>() };
const SPRITE: CreoleAtom = { kind: 'inline', atom: { kind: 'sprite', name: 's', scale: 1 } };
const TEXT: CreoleAtom = { kind: 'text', text: 'x', font: FONT };

const resolving =
  (width: number, height: number): AtomImageResolver =>
  () => ({ kind: 'drawable', primitives: [], width, height });
const unresolved: AtomImageResolver = () => undefined;

describe('isDrawableAtom', () => {
  it('draws a sprite of no size, as the jar adds it', () => {
    expect(isDrawableAtom(SPRITE, resolving(0, 0), BOUNDER)).toBe(true);
    expect(isDrawableAtom(SPRITE, resolving(5, 0), BOUNDER)).toBe(true);
  });

  it('skips a sprite nothing holds, with or without a resolver', () => {
    expect(isDrawableAtom(SPRITE, unresolved, BOUNDER)).toBe(false);
    expect(isDrawableAtom(SPRITE, undefined, BOUNDER)).toBe(false);
  });

  it('draws every other atom', () => {
    expect(isDrawableAtom(TEXT, undefined, BOUNDER)).toBe(true);
  });
});

describe('descAtomOps#isDrawable', () => {
  it('is the shared predicate', () => {
    expect(descAtomOps(resolving(0, 0), undefined).isDrawable!(SPRITE, BOUNDER)).toBe(true);
    expect(descAtomOps(unresolved, undefined).isDrawable!(SPRITE, BOUNDER)).toBe(false);
  });
});
