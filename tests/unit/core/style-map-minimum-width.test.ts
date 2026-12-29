/**
 * S1L-b T5 — scoped `<style> <sname> { MinimumWidth N }` floors leaf boxes
 * per element type, cascading over the global `skinparam minClassWidth`
 * (ADR-3). `zotiru-33`'s `<style> package { MinimumWidth 300 }` floors package
 * boxes at 300 while a sibling `card` is unfloored.
 *
 * See `src/core/theme-element-resolve.ts#resolveElementMinimumWidth`,
 * `src/core/style-map-element.ts`, and the leaf-sizing floor in
 * `src/core/svek/image/leaf-sizing.ts#measureBox`.
 */

import { describe, it, expect } from 'vitest';
import { collectElementStyleBuckets } from '../../../src/core/style-map-element.js';
import { applyStyleMap } from '../../../src/core/style-map-theme.js';
import { defaultTheme, resolveElementMinimumWidth } from '../../../src/core/theme.js';
import type { StyleMap } from '../../../src/core/skinparam.js';

function styleMap(spec: Record<string, Record<string, string>>): StyleMap {
  const m: StyleMap = new Map();
  for (const [sel, decls] of Object.entries(spec)) m.set(sel, new Map(Object.entries(decls)));
  return m;
}

describe('scoped <style> MinimumWidth (S1L-b T5)', () => {
  it('parses MinimumWidth into the element bucket', () => {
    const buckets = collectElementStyleBuckets(styleMap({ package: { minimumwidth: '300' } }), 'description');
    expect(buckets.package?.minimumWidth).toBe(300);
  });

  it('resolveElementMinimumWidth returns the scoped floor for the styled element only', () => {
    const theme = applyStyleMap(styleMap({ package: { minimumwidth: '300' } }), defaultTheme, 'description');
    expect(resolveElementMinimumWidth(theme, 'package')).toBe(300);
    // A sibling with no scoped override and no global floor is unfloored.
    expect(resolveElementMinimumWidth(theme, 'card')).toBeUndefined();
  });

  it('the global skinparam minClassWidth still applies where no scoped value exists', () => {
    const theme = { ...defaultTheme, minimumWidth: 200 };
    // No elements bucket → falls through to the global.
    expect(resolveElementMinimumWidth(theme, 'card')).toBe(200);
    // A scoped value wins over the global for its own element.
    const scoped = applyStyleMap(styleMap({ package: { minimumwidth: '300' } }), theme, 'description');
    expect(resolveElementMinimumWidth(scoped, 'package')).toBe(300);
    expect(resolveElementMinimumWidth(scoped, 'card')).toBe(200);
  });
});
