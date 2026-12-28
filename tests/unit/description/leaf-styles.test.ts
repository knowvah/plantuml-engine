/**
 * dsq T5: the sizer inputs of a description note, the one leaf description still sizes itself (#304). Every other
 * leaf is core's `EntityImageDescription`, which reads its three styles (`EntityImageDescription.java:149-191`); that
 * is gated on jar rows in `description-entity-images.authored.test.ts` (`styled-leaf*`).
 */
import { describe, expect, it } from 'vitest';

import { leafSizingOpts } from '../../../src/diagrams/description/leaf-sizing-opts.js';
import { descriptionNode, parseDescriptionLines } from '../../helpers/description-parse.js';

/** The theme tiers a stub LeafSizingCtx answers, each distinct. */
const CTX = {
  minimumWidthFor: (): number => 77,
  wrapWidth: 300,
  fontSizeFor: (): number => 11,
  stereotypeFontSizeFor: (): number => 12,
  lineThicknessFor: (): number => 3,
};

describe('leafSizingOpts (dsq T5)', () => {
  it("a note sizes off the theme's per-symbol tiers", () => {
    const note = descriptionNode(parseDescriptionLines('note "n" as N'), 'N');
    expect(leafSizingOpts(CTX, note, note.stereotype)).toEqual({
      minimumWidth: 77,
      lineThickness: 3,
      wrapWidth: 300,
      fontSize: 11,
      stereotypeFontSize: 12,
    });
  });
});
