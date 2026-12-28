/**
 * dss T3c: the bucket readers (`state-bucket-colors.ts`) a note still takes its theme element colours through.
 */
import { describe, it, expect } from 'vitest';
import { stateBucketColor } from '../../../src/diagrams/state/state-bucket-colors.js';
import { defaultTheme, deepMergeTheme } from '../../../src/core/theme.js';
import type { Theme } from '../../../src/core/theme.js';

// Code review: no render test for `state { BackgroundColor }` or an inline colour filling every composite zone. Revisit
// if composite zone painting changes.
function withElements(elements: NonNullable<Theme['colors']['elements']>): Theme {
  return deepMergeTheme(defaultTheme, { colors: { elements } });
}

describe('stateBucketColor', () => {
  it('is undefined for an absent bucket or role', () => {
    expect(stateBucketColor(defaultTheme, 'circle.start', 'background')).toBeUndefined();
    expect(stateBucketColor(withElements({ note: { border: '#BB0000' } }), 'note', 'background')).toBeUndefined();
  });
  it('resolves a colour name to its SVG hex', () => {
    expect(stateBucketColor(withElements({ note: { background: 'red' } }), 'note', 'background')).toBe('#FF0000');
  });
  it('ignores a gradient value', () => {
    const gradient = { kind: 'gradient', from: '#000000', to: '#FFFFFF', policy: '|' } as never;
    expect(stateBucketColor(withElements({ note: { background: gradient } }), 'note', 'background')).toBeUndefined();
  });
});
