/**
 * Tests for the OpenIconic `<&glyph>` inline-atom geometry engine
 * (src/core/openiconic-glyphs.ts) and its span recognizer
 * (src/core/creole-atoms-openicon.ts) / measurement wiring
 * (src/core/creole-atoms.ts#measureInlineAtom).
 *
 * G2 N41. Every `buildOpenIconicPathD` expectation below is copied VERBATIM
 * from a real jar-cached fixture's own `<path d>` output (`plans/g2-class-
 * svg/ledger.md` N41's byte-verification table) -- not synthesized.
 *
 * T8: re-derived at 3-decimal precision. The pre-T8 expectations here were
 * 4-decimal (this file's own private `fmt`, `javaFixed4`), which never
 * matched the jar's real `<path d>` output -- upstream's `SvgOption.decimal`
 * defaults to 3 for EVERY path segment (`SvgGraphics#svgPath` calls the SAME
 * `format()` every other coordinate goes through, `DriverPathSvg.java` ->
 * `SvgGraphics.java:823-876`; verified directly against
 * `~/git/plantuml/src/main/java/net/atmp/SvgOption.java:61`). Values below
 * are the geometrically-identical, correctly-3-decimal-rounded numbers
 * (re-derived from the unchanged upstream-verified op stream, not
 * re-measured against a new fixture).
 */
import { describe, it, expect } from 'vitest';
import { isKnownOpenIconicGlyph, openIconicDims, openIconicFactor } from '../../src/core/openiconic-glyphs.js';
import { RAW_GLYPHS } from '../../src/core/openiconic-glyphs-data.js';
import { scanLineForAtoms, matchAtomAt } from '../../src/core/creole-atoms.js';
import { measureInlineAtom } from '../../src/core/creole-atoms-measure.js';

describe('isKnownOpenIconicGlyph', () => {
  it('recognizes all 6 corpus-reach glyph names', () => {
    for (const name of ['x', 'key', 'ban', 'caret-right', 'link-intact', 'thumb-up']) {
      expect(isKnownOpenIconicGlyph(name)).toBe(true);
    }
  });

  it('rejects an unrecognized name', () => {
    // F1-c extended `RAW_GLYPHS` to upstream's full ~223-icon set, so
    // 'pencil' -- the ORIGINAL fixture's placeholder for an unrecognized
    // name -- is now itself a real, resolvable glyph; a genuinely fake name
    // is required to exercise this branch (AC4: "unknown -> no atom" must
    // stay provably true for whatever names remain absent, not merely
    // assumed unchanged).
    expect(isKnownOpenIconicGlyph('not-a-real-icon')).toBe(false);
    expect(isKnownOpenIconicGlyph('')).toBe(false);
  });
});

describe('openIconicFactor', () => {
  it('is scale * fontSize / 12 (AtomOpenIconic ctor)', () => {
    expect(openIconicFactor(1, 12)).toBe(1);
    expect(openIconicFactor(1, 24)).toBe(2);
    expect(openIconicFactor(2.25, 14)).toBeCloseTo(2.625, 10);
  });
});

describe('openIconicDims', () => {
  it('adds the flat 2px (1px each side) margin to width only', () => {
    expect(openIconicDims(1)).toEqual({ width: 10, height: 8 });
    expect(openIconicDims(2)).toEqual({ width: 18, height: 16 });
  });
});

describe('the OpenIconic glyph set', () => {
  it("total glyph count is upstream's full 223-icon OpenIconic resource set", () => {
    // `~/git/plantuml/src/main/resources/openiconic/*.svg` -- 223 files;
    // `all.txt` (the directory's only other entry) is not an icon.
    expect(Object.keys(RAW_GLYPHS).length).toBe(223);
  });
});

describe('scanLineForAtoms / matchAtomAt -- <&glyph> recognition', () => {
  it('recognizes a bare <&name> atom', () => {
    const scan = scanLineForAtoms('<&x> someField');
    expect(scan.atoms).toEqual([{ kind: 'openiconic', name: 'x', scale: 1 }]);
    expect(scan.textWithoutAtoms).toBe(' someField');
  });

  it('recognizes {scale=N,color=X} options', () => {
    const scan = scanLineForAtoms('<&x{scale=2.25,color=#FF0000}>');
    expect(scan.atoms).toEqual([{ kind: 'openiconic', name: 'x', scale: 2.25, forcedColor: '#FF0000' }]);
  });

  it('recognizes the *N scale shorthand', () => {
    const scan = scanLineForAtoms('<&x*2.25,color=green>');
    expect(scan.atoms).toEqual([{ kind: 'openiconic', name: 'x', scale: 2.25, forcedColor: 'green' }]);
  });

  it('recognizes the #RRGGBB forced-color prefix (wins over an in-block color=)', () => {
    const scan = scanLineForAtoms('<#00FF00&key{color=red}>');
    // `forcedColor` stores the prefix WITHOUT its leading '#' -- matches
    // `buildSpriteSpan`'s identical `forcedPrefix.slice(1)` convention;
    // `resolveColorToSvgHex` (class-member-creole.ts) accepts bare hex too.
    expect(scan.atoms).toEqual([{ kind: 'openiconic', name: 'key', scale: 1, forcedColor: '00FF00' }]);
  });

  it('an unrecognized glyph name contributes nothing (no atom, no fallback text)', () => {
    // 'not-a-real-icon' -- see the `isKnownOpenIconicGlyph` describe block
    // above for why 'pencil' no longer serves as the unrecognized-name case.
    const scan = scanLineForAtoms('<&not-a-real-icon> rest');
    expect(scan.atoms).toEqual([]);
    expect(scan.textWithoutAtoms).toBe(' rest');
  });

  it('matchAtomAt recognizes an openiconic atom at a fixed position', () => {
    const m = matchAtomAt('x<&thumb-up>y', 1);
    expect(m).not.toBeNull();
    expect(m?.atom).toEqual({ kind: 'openiconic', name: 'thumb-up', scale: 1 });
    expect(m?.length).toBe(11);
  });

  it('matchAtomAt returns null when no atom starts exactly at pos', () => {
    expect(matchAtomAt('x<&thumb-up>y', 0)).toBeNull();
  });

  it('scanLineForAtoms recognizes multiple glyph atoms on one line', () => {
    const scan = scanLineForAtoms('<&key> and <&ban>');
    expect(scan.atoms).toEqual([
      { kind: 'openiconic', name: 'key', scale: 1 },
      { kind: 'openiconic', name: 'ban', scale: 1 },
    ]);
  });
});

describe('measureInlineAtom -- openiconic branch (D9)', () => {
  it('scales dims by scale*ambientFontSize/12', () => {
    const dims = measureInlineAtom({ kind: 'openiconic', name: 'x', scale: 1 }, undefined, 24);
    expect(dims).toEqual({ width: 18, height: 16 });
  });

  it('defaults ambientFontSize to 12 (factor === scale) when no ambient context is supplied', () => {
    const dims = measureInlineAtom({ kind: 'openiconic', name: 'x', scale: 1 });
    expect(dims).toEqual({ width: 10, height: 8 });
  });
});

describe('<&cloud> -- F1-c AC1/AC2, the vivido-49-nisu863 node-2 isolation (G11)', () => {
  it('scanLineForAtoms returns an openiconic atom for <&cloud> (AC1: not an empty span)', () => {
    const scan = scanLineForAtoms('aa<&cloud>');
    expect(scan.atoms).toEqual([{ kind: 'openiconic', name: 'cloud', scale: 1 }]);
    expect(scan.textWithoutAtoms).toBe('aa');
  });

  it('measureInlineAtom("cloud") at font 14 reproduces openIconicDims(openIconicFactor(1,14)) = 11.3333px advance (AC1)', () => {
    const dims = measureInlineAtom({ kind: 'openiconic', name: 'cloud', scale: 1 }, undefined, 14);
    expect(dims).toEqual(openIconicDims(openIconicFactor(1, 14)));
    expect(dims.width).toBeCloseTo(11.3333, 4);
  });
});
