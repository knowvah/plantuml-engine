/**
 * Unit tests for `applyStyleMap`'s state-diagram `<style>` selector
 * handling (mission G4 S16) — the `activityBar { .fork {...} .join {...} }`
 * cascade sub-family. `stateDiagram { arrow { … } }` reaches a transition
 * through its own merged style (`state-arrow-style.test.ts`).
 *
 * Jar-verified:
 *   - `koguvo-74-kubo455` (`activityBar { .fork { BackGroundColor: green;
 *     } .join { BackGroundColor: orange; } } }`, `state f <<fork>>`/
 *     `state j <<join>>`): fork bar `fill="#008000"`, join bar
 *     `fill="#FFA500"`.
 *
 * @see plans/g4-state-svg/ledger.md (S16)
 */
import { describe, it, expect } from 'vitest';
import { applyStyleMap } from '../../../src/core/style-map-theme.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { StyleMap } from '../../../src/core/skinparam.js';

/** Build a StyleMap from a plain object of selector → declarations. */
function styleMap(spec: Record<string, Record<string, string>>): StyleMap {
  const m: StyleMap = new Map();
  for (const [sel, decls] of Object.entries(spec)) {
    m.set(sel, new Map(Object.entries(decls)));
  }
  return m;
}

describe('applyStyleMap — activitybar..fork/activitybar..join (mission G4 S16)', () => {
  it('maps activitybar..fork BackGroundColor to colors.graph.activityBarForkColor', () => {
    const theme = applyStyleMap(
      styleMap({ 'activitybar..fork': { backgroundcolor: 'green' } }),
      defaultTheme,
      'description',
    );
    expect(theme.colors.graph.activityBarForkColor).toBe('green');
  });

  it('maps activitybar..join BackGroundColor to colors.graph.activityBarJoinColor', () => {
    const theme = applyStyleMap(
      styleMap({ 'activitybar..join': { backgroundcolor: 'orange' } }),
      defaultTheme,
      'description',
    );
    expect(theme.colors.graph.activityBarJoinColor).toBe('orange');
  });

  it('maps both simultaneously (koguvo-74-kubo455)', () => {
    const theme = applyStyleMap(
      styleMap({
        'activitybar..fork': { backgroundcolor: 'green' },
        'activitybar..join': { backgroundcolor: 'orange' },
      }),
      defaultTheme,
      'description',
    );
    expect(theme.colors.graph.activityBarForkColor).toBe('green');
    expect(theme.colors.graph.activityBarJoinColor).toBe('orange');
  });
});
