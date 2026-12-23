/**
 * Unit tests for state-render-colors.ts's color resolution for a record with no entity: the element bucket, then the
 * skin default. A stereotype reaches a state through its merged style only (stf D2, #313):
 * `state-skinparam-cascade.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import {
  resolveStateBorder,
  resolveStateFillBucketed,
  resolveStateFontColor,
  stateBucketLineThickness,
  STATE_BORDER_STROKE_WIDTH,
} from '../../../src/diagrams/state/state-render-colors.js';
import { defaultTheme, deepMergeTheme } from '../../../src/core/theme.js';

describe('resolveStateBorder', () => {
  it('falls back to theme.colors.border', () => {
    expect(resolveStateBorder({}, defaultTheme)).toBe(defaultTheme.colors.border);
  });

  it("the state's own line colour wins over the bucket (EntityImageStateCommon.java:152-157)", () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { border: 'green' } } } });
    expect(resolveStateBorder({ stateColors: { lineColor: '#123456' } }, theme)).toBe('#123456');
  });
});

// mission G4 S10: `theme.colors.elements['state'].background` -- the
// generic ELEMENT_BUCKET_SNAMES bucket (core/skinparam.ts's own 'state'
// entry doc comment), plain-`skinparam stateBackgroundColor` form.
describe('resolveStateFillBucketed', () => {
  it('falls back to the hardcoded default when no override/bucket applies', () => {
    expect(resolveStateFillBucketed({}, defaultTheme, '#F1F1F1')).toBe('#F1F1F1');
  });

  it('an inline #color override wins over the bucket', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { background: 'yellow' } } } });
    expect(resolveStateFillBucketed({ color: '#red' }, theme, '#F1F1F1')).toBe('#FF0000');
  });

  it('the state-element bucket wins over the hardcoded default', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { background: 'yellow' } } } });
    expect(resolveStateFillBucketed({}, theme, '#F1F1F1')).toBe('#FFFF00');
  });

  it('a gradient bucket value stays whole, for the shape whose driver draws it (DriverRectangleSvg.java:82-96)', () => {
    const gradient = { color1: '#FF0000', color2: '#FFFF00', policy: '/' } as const;
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { background: gradient } } } });
    expect(resolveStateFillBucketed({}, theme, '#F1F1F1')).toEqual(gradient);
  });

  it('an inline gradient is parsed, as HColorSet.java:109-116 parses every token', () => {
    expect(resolveStateFillBucketed({ color: '#red-green' }, defaultTheme, '#F1F1F1')).toEqual({
      color1: '#red',
      color2: 'green',
      policy: '-',
    });
  });
});

describe('resolveStateFontColor', () => {
  it('falls back to the given default', () => {
    expect(resolveStateFontColor({}, defaultTheme, '#000000')).toBe('#000000');
  });
});

describe('stateBucketLineThickness', () => {
  it('is the state bucket thickness, else the skin 0.5', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { lineThickness: 3 } } } });
    expect(stateBucketLineThickness(theme)).toBe(3);
    expect(stateBucketLineThickness(defaultTheme)).toBe(STATE_BORDER_STROKE_WIDTH);
  });
});

// mission G6 T4: `theme.colors.elements['state'].border`/`.font` -- the SAME
// generic ELEMENT_BUCKET_SNAMES bucket `resolveStateFillBucketed` already
// reuses for `.background`, now also consulted by `resolveStateBorder`/
// `resolveStateFontColor` for LineColor/FontColor. Populated either by a
// bare `<style> state { LineColor/FontColor ... } }` selector directly, or
// (this mission) by `core/skinparam.ts#parseStyleBlock`'s own bare
// `stateDiagram { ... }` cascade alias -- jar-verified `decede-10-buvu414`.
describe('resolveStateBorder — state-element bucket tier (mission G6 T4)', () => {
  it('the state-element bucket border wins over the theme.colors.border default', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { border: 'green' } } } });
    expect(resolveStateBorder({}, theme)).toBe('#008000');
  });

  it('a gradient bucket value stays whole (DriverRectangleSvg.java:97-111)', () => {
    const gradient = { color1: '#FF0000', color2: '#FFFF00', policy: '/' } as const;
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { border: gradient } } } });
    expect(resolveStateBorder({}, theme)).toEqual(gradient);
  });
});

describe('resolveStateFontColor — state-element bucket tier (mission G6 T4)', () => {
  it('the state-element bucket font color wins over the given default', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { elements: { state: { font: 'red' } } } });
    expect(resolveStateFontColor({}, theme, '#000000')).toBe('#FF0000');
  });

  it('a non-string bucket value (unsupported gradient) falls through to the given default', () => {
    const theme = deepMergeTheme(defaultTheme, {
      colors: { elements: { state: { font: { color1: '#FF0000', color2: '#FFFF00', policy: '/' } } } },
    });
    expect(resolveStateFontColor({}, theme, '#000000')).toBe('#000000');
  });
});
