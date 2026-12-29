/**
 * A2s R2j (sovuxo-25-tepi226): `skinparam classAttributeFontSize<<Stereo>> N`
 * — a STEREOTYPE-QUALIFIED skinparam key resolved by DIRECT VALUE LOOKUP,
 * `SkinParam#getFontSize(stereotype, FontParam...)`'s
 * `getFirstValueNonNullWithSuffix("fontsize" + stereotype.getLabel(...))`
 * tier ABOVE the plain per-param value (@see ~/git/plantuml/.../skin/
 * SkinParam.java:433-448) — the SAME mechanism (and Theme-field shape) as
 * the pre-existing `classBorderThickness<<X>>` bucket
 * (`theme-graph-colors-a.ts#classBorderThicknessByStereo`), NOT the
 * `<style>`/`.tagname` cascade.
 *
 * Jar-verified probe numbers (R2c scratchpad ps/p1|p3|p4 — deterministic
 * text; `class foo<<Foo>> { example2 }` + bare `class other`):
 *  - p1 `classAttributeFontSize<<Foo>> 18`: foo 1.251042x1.027778in
 *    (90.075x74 px); other UNAFFECTED at 0.886806x0.666667 (63.85x48);
 *  - p4 plain `classAttributeFontSize 18`: foo IDENTICAL to p1
 *    (stereotyped ≡ plain for matching classes); other bumped (1.013194in);
 *  - p3 no skinparam: foo 1.010069x0.916667 (72.725x66).
 * sovuxo-25 itself combines plain 8 + <<Foo>> 18: dummy { example1 } →
 * 0.808333x0.805556 (58.2x58); foo → the p1 sizes.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { resolveSkinparam } from '../../../src/core/skinparam.js';

describe('R2j: classAttributeFontSize<<Stereo>> skinparam plumbing', () => {
  it('maps classattributefontsize<<foo>> to colors.graph.classAttributeFontSizeByStereo', () => {
    const { theme, unknown } = resolveSkinparam(new Map([['classattributefontsize<<foo>>', '18']]), defaultTheme);
    expect(theme.colors.graph.classAttributeFontSizeByStereo).toEqual({ foo: 18 });
    expect(unknown).toEqual([]);
  });

  it('drops a non-numeric value silently', () => {
    const { theme } = resolveSkinparam(new Map([['classattributefontsize<<foo>>', 'not-a-number']]), defaultTheme);
    expect(theme.colors.graph.classAttributeFontSizeByStereo).toBeUndefined();
  });

  it('coexists with the plain classAttributeFontSize value', () => {
    const { theme } = resolveSkinparam(
      new Map([
        ['classattributefontsize', '8'],
        ['classattributefontsize<<foo>>', '18'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.graph.classAttributeFontSize).toBe(8);
    expect(theme.colors.graph.classAttributeFontSizeByStereo).toEqual({ foo: 18 });
  });
});
