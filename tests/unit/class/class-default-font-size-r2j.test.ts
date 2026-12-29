/**
 * A2s R2j (mizupo-59-zala765): an EXPLICIT `skinparam defaultFontSize N` is
 * a DISTINCT resolution tier of `SkinParam#getFontSize` — per-param
 * skinparam → `defaultfontsize` value → each FontParam's own hardcoded
 * default (@see ~/git/plantuml/.../skin/SkinParam.java:441-448) — so an
 * explicit `defaultFontSize 14` differs from UNSET even though 14 equals
 * the port's ambient `theme.fontSize` default: `FontParam.CIRCLED_CHARACTER`
 * (default 17, FontParam.java:55) drops to the explicit value, shrinking
 * the badge radius via `getCircledCharacterRadius()` = fontSize/3 + 6
 * (@see SkinParam.java:548-551).
 *
 * Jar-verified probe numbers (R2c scratchpad pm/, pm14/ — deterministic
 * text): bare `class Alpha`/`class Beta` +
 *  - `skinparam defaultFontSize 12` → 0.843750x0.638889 / 0.759375x0.638889
 *    in (60.75x46 / 54.675x46 px);
 *  - `skinparam defaultFontSize 14` → 0.914931x0.638889 / 0.816493x0.638889
 *    in (65.875x46 / 58.7875x46 px) — height 46, NOT the unset 48
 *    (0.666667in), because radius = floor(14/3)+6 = 10, not floor(17/3)+6=11.
 *
 * The builtin `aws-orange` theme sets BOTH `skinparam defaultFontName
 * "Verdana"` and `skinparam defaultFontSize 12` (@see ~/git/plantuml/src/
 * main/resources/themes/puml-theme-aws-orange.puml:195-196). Since cdd4-T7b
 * the EXECUTED theme carries them (a `!theme` runs its lines), not a
 * compiled summary entry.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme, deepMergeTheme } from '../../../src/core/theme.js';
import { buildTheme } from '../../../src/core/build-theme.js';
import { preprocess } from '../../../src/core/preprocessor.js';
import { resolveSkinparam } from '../../../src/core/skinparam.js';

/** The theme `!theme aws-orange` produces, executed. */
function awsOrange(): ReturnType<typeof buildTheme>['theme'] {
  return buildTheme(preprocess('@startuml\n!theme aws-orange\n@enduml'), undefined, 'class').theme;
}

describe('R2j: skinparam defaultFontSize explicit-set marker plumbing', () => {
  it('maps defaultfontsize to BOTH fontSize and the defaultFontSize marker', () => {
    const { theme, unknown } = resolveSkinparam(new Map([['defaultfontsize', '12']]), defaultTheme);
    expect(theme.fontSize).toBe(12);
    expect(theme.defaultFontSize).toBe(12);
    expect(unknown).toEqual([]);
  });

  it('bare fontsize sets fontSize only — NOT the explicit marker', () => {
    // Upstream stores a bare `fontsize` key that getValue("defaultfontsize")
    // never sees (SkinParam.java:443 reads only the defaultfontsize key).
    const { theme } = resolveSkinparam(new Map([['fontsize', '12']]), defaultTheme);
    expect(theme.fontSize).toBe(12);
    expect(theme.defaultFontSize).toBeUndefined();
  });

  it('deepMergeTheme copies the marker (OPTIONAL_SCALAR_KEYS)', () => {
    const merged = deepMergeTheme(defaultTheme, { defaultFontSize: 12 });
    expect(merged.defaultFontSize).toBe(12);
    expect(defaultTheme.defaultFontSize).toBeUndefined();
  });

  it('executed aws-orange carries Verdana + explicit defaultFontSize 12', () => {
    const t = awsOrange();
    expect(t.fontFamily).toBe('"Verdana"');
    expect(t.fontSize).toBe(12);
    expect(t.defaultFontSize).toBe(12);
    // `skinparam class { AttributeFontSize 11 }`
    // (puml-theme-aws-orange.puml:446) — member rows AND (via the N32
    // attribute->header cascade) the class header render at 11pt.
    expect(t.colors.graph.classAttributeFontSize).toBe(11);
  });
});
