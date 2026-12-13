/**
 * dsd: the `GuideLine` of an edge text no test draws. A label with a magic arrow reads its direction only when drawn.
 */
import type { GuideLine } from '../../src/core/svek/GuideLine.js';

/** Throws when read: a label under test that reaches it was expected to carry no magic arrow. */
export const NO_GUIDE: GuideLine = {
  getArrowDirectionInRadian: () => {
    throw new Error('this label was expected to draw no magic arrow');
  },
};
