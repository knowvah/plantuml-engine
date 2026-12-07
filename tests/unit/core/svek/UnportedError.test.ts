import { describe, expect, it } from 'vitest';
import { UnportedError } from '../../../../src/core/svek/UnportedError.js';

describe('UnportedError', () => {
  it('keeps the `unported: <what> (<citation>)` message error pages print, and the citation apart', () => {
    const e = new UnportedError('Kal', 'SvekEdge.java:241-245');
    expect(e.message).toBe('unported: Kal (SvekEdge.java:241-245)');
    expect(e.name).toBe('UnportedError');
    expect(e.what).toBe('Kal');
    expect(e.citation).toBe('SvekEdge.java:241-245');
    expect(e).toBeInstanceOf(Error);
  });

  it('writes no parenthesis when there is no citation', () => {
    const e = new UnportedError('StringWithArrow#addMagicArrow');
    expect(e.message).toBe('unported: StringWithArrow#addMagicArrow');
    expect(e.citation).toBeUndefined();
  });
});
