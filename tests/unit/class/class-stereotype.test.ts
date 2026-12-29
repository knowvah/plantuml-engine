/**
 * G2 N24: the classifier header stereotype row(s) mechanism --
 * `class-stereotype.ts` (label splitting/measurement/positioning) plus the
 * `hide|show [<<pattern>>] stereotype(s)` directive that filters which
 * labels are visible.
 */
import { describe, it, expect } from 'vitest';
import { splitStereotypeLabels, splitStereotypeStyleTags } from '../../../src/core/stereotype-decoration.js';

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

// ---------------------------------------------------------------------------
// TRIPLE-bracket invisible-but-style-active stereotype (G2 N37) --
// `class AliceMyStyle <<<mystyle>>>` (parses to `Classifier.stereotype ===
// "<mystyle>"`, `class-declaration-parser.ts`'s non-greedy-vs-source
// capture quirk) draws NO visible stereotype text row but STILL matches a
// `.mystyle { ... }` style-cascade selector -- jar-verified
// `dozude-05-jeve029`.
// ---------------------------------------------------------------------------
describe('splitStereotypeLabels / splitStereotypeStyleTags -- 2-vs-3-bracket split (G2 N37)', () => {
  it('a 2-bracket label is visible AND a style tag', () => {
    expect(splitStereotypeLabels('mystyle')).toEqual(['mystyle']);
    expect(splitStereotypeStyleTags('mystyle')).toEqual(['mystyle']);
  });

  it('a 3-bracket label (`<mystyle>` after grammar capture) is a style tag but NOT visible', () => {
    expect(splitStereotypeLabels('<mystyle>')).toEqual([]);
    expect(splitStereotypeStyleTags('<mystyle>')).toEqual(['mystyle']);
  });

  it('a mix of 2-and-3-bracket stacked labels splits independently per label', () => {
    // Reconstructs to `<<A>><<<B>>>` -- "A" visible+style, "B" style-only.
    expect(splitStereotypeLabels('A>><<<B')).toEqual(['A']);
    expect(splitStereotypeStyleTags('A>><<<B')).toEqual(['A', 'B']);
  });
});
