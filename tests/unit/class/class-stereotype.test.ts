/**
 * G2 N24: the classifier header stereotype row(s) mechanism --
 * `class-stereotype.ts` (label splitting/measurement/positioning) plus the
 * `hide|show [<<pattern>>] stereotype(s)` directive that filters which
 * labels are visible.
 */
import { describe, it, expect } from 'vitest';
import { splitStereotypeLabels } from '../../../src/core/stereotype-decoration.js';

// ---------------------------------------------------------------------------
// splitStereotypeLabels
// ---------------------------------------------------------------------------

describe('splitStereotypeLabels', () => {
  it('a single label', () => {
    expect(splitStereotypeLabels('Test')).toEqual(['Test']);
  });

  it('recovers STACKED labels from the greedy declaration-parser capture', () => {
    // Mirrors `class-declaration-parser.ts#extractDecorations`'s own doc
    // comment: `<<A>><<B>><<C>>` captures as "A>><<B>><<C" (one blob).
    expect(splitStereotypeLabels('Singleton >>  << Startup >>  << Stateless Session Bean')).toEqual([
      'Singleton',
      'Startup',
      'Stateless Session Bean',
    ]);
  });

  it('strips a circled-char decoration prefix, keeping only residual text', () => {
    expect(splitStereotypeLabels('(S,#FF7700)Stereotype')).toEqual(['Stereotype']);
    expect(splitStereotypeLabels('(S) Stereotype')).toEqual(['Stereotype']);
  });

  it('drops a label entirely when the decoration prefix has no residual text', () => {
    expect(splitStereotypeLabels('(?, red)')).toEqual([]);
    expect(splitStereotypeLabels('(A, #FF00DD)')).toEqual([]);
  });
});
