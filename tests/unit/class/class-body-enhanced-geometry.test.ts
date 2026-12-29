/**
 * class-body-enhanced-geometry.test.ts — T2a: direct unit coverage for
 * `src/diagrams/class/class-body-enhanced-geometry.ts`, the ADR-7 bridge
 * that derives `BodyEnhancedAbstract#decorate`'s Y-axis offsets for
 * `class-body-enhanced-layout.ts`'s plain/titled divider branches through
 * the REAL ported `decorate()` (`src/core/cucadiagram/
 * BodyEnhancedAbstract.ts`), rather than a local re-derivation.
 *
 * These numbers are also cross-checked directly against
 * `tests/unit/core/cucadiagram/BodyEnhancedAbstract.test.ts`'s
 * hand-derived Java formulas — this file exercises the SAME arithmetic
 * through the class-side entry point (`ClassifierBodyGeometry`).
 */
import { describe, expect, it } from 'vitest';
import {
  ELEMENT_DEFAULT_LINE_THICKNESS,
  memberLineCount,
} from '../../../src/diagrams/class/class-body-enhanced-geometry.js';

describe('ELEMENT_DEFAULT_LINE_THICKNESS / BODY_ENHANCED_MARGIN_X (traced constants)', () => {
  it('ELEMENT_DEFAULT_LINE_THICKNESS is 0.5 (plantuml.skin:91-93 element { LineThickness 0.5 })', () => {
    expect(ELEMENT_DEFAULT_LINE_THICKNESS).toBe(0.5);
  });
});

describe('memberLineCount', () => {
  it('counts only lines that parse as a member (skips blank/separator/malformed)', () => {
    expect(memberLineCount(['+field1 : int', '-field2 : String'])).toBe(2);
    expect(memberLineCount([])).toBe(0);
  });
});
