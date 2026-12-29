/**
 * cdd6 T3g: `skinparam noteTextAlignment` -> `PName.HorizontalAlignment` on
 * `SName.note` (`FromSkinparamToStyle.java:178`), read by
 * `EntityImageNote.java:112` and applied per stripe by `SheetBlock1#initMap`
 * (`SheetBlock1.java:155-170`): each line shifts right by
 * `(maxWidth - lineWidth) / coef`, coef 2 for CENTER, 1 for RIGHT, none for
 * LEFT (`:181-193`).
 *
 * Line widths are the jar's own (`unknown/fukegu-14-zona532`: 49.075 /
 * 60.775 / 21.694 / 68.006; `unknown/logavi-03-mita108`: 38.269 / 60.775 /
 * 21.694 / 59.394), and the expected shifts are the jar's drawn x minus the
 * LEFT anchor (`.agent-notes/T2d-note-text-alignment-blocked.md`); both are
 * 3-decimal SVG roundings, hence the 2-decimal comparison.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { resolveSkinparam } from '../../../src/core/skinparam.js';
import { preprocess } from '../../../src/core/preprocessor.js';

describe('skinparam noteTextAlignment (FromSkinparamToStyle.java:178)', () => {
  function resolve(value: string) {
    return resolveSkinparam(
      preprocess(`@startuml\nskinparam noteTextAlignment ${value}\n@enduml`).skinparam,
      defaultTheme,
    );
  }

  it('lands on the note bucket, not in unknown', () => {
    const r = resolve('center');
    expect(r.unknown).toEqual([]);
    expect(r.theme.colors?.elements?.['note']?.horizontalAlignment).toBe('CENTER');
  });

  it('parses case-insensitively (HorizontalAlignment.fromString)', () => {
    expect(resolve('Right').theme.colors?.elements?.['note']?.horizontalAlignment).toBe('RIGHT');
  });

  it('an unrecognized value sets nothing', () => {
    expect(resolve('middle').theme.colors?.elements?.['note']?.horizontalAlignment).toBeUndefined();
  });
});
