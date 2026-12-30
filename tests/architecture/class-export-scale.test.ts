/**
 * Fitness test: the class engine draws at 1x. Upstream resolves a document's factor once, at export, over the block, its
 * chrome and its margin (`core/TextBlockExporter.java:171-178, 310-320`), and `SvgGraphics#format` multiplies each number
 * by it (`klimt/drawing/svg/SvgGraphics.java:540-542`). Core `TextBlockExporter.ts#exportTo` is that step (#344).
 *
 * `matchScaleCommand`, `ScaleSpec` and `isExportScaled` stay legal: they read the directive and hand it on.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CLASS_SRC = join('src', 'diagrams', 'class');

/** What a second scale path is made of: a factor in the theme, core's factor and its passes, a klimt draw at a factor
 *  (`SvgOption.scale`), a shadow filter at one, a dpi turned into one, and an affine transform of a path or a segment. */
const SCALES_IN_CLASS: Readonly<Record<string, RegExp>> = {
  'a factor carried through the draw': /\bscaleK\b/,
  'the export factor': /\bresolveScaleFactor\b/,
  'the export passes': /\b(?:scaleActivityBody|scaleFragmentBody|formatScaledFragmentBody)\b/,
  'an affine transform': /\.affine\(/,
  'a draw at a factor': /\brenderDrawableToFragment\([^;]*\bscale\b/,
  'a shadow filter at a factor': /\bscaleShadowFilterDefs\b|\bsvg-defs-scale\b/,
  // Code, not prose: `core/spot-glyph-sized-data.ts` quotes upstream's `dpi / 96` in a comment.
  'a dpi read as a factor': /\bdpi\s*\/\s*96\b(?!`)/,
};

function scalesIn(source: string): string[] {
  return Object.keys(SCALES_IN_CLASS).filter((name) => SCALES_IN_CLASS[name]!.test(source));
}

describe('class scales once, at export (#344)', () => {
  it('no class module holds a scale of its own', () => {
    const files = readdirSync(CLASS_SRC, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.ts'));
    expect(files).toContain('class-text-block.ts');
    const offenders = files.flatMap((name) =>
      scalesIn(readFileSync(join(CLASS_SRC, name), 'utf8')).map((what) => `${name}: ${what}`),
    );
    expect(offenders).toEqual([]);
  });

  it.each([
    ['const r = RADIUS * theme.scaleK;', 'a factor carried through the draw'],
    ['const k = resolveScaleFactor(spec, dim, dpi);', 'the export factor'],
    ['return scaleActivityBody(body, 2);', 'the export passes'],
    ['segment.affine(AffineTransform.getScaleInstance(k, k));', 'an affine transform'],
    ['renderDrawableToFragment(drawable, { scale: k });', 'a draw at a factor'],
    ['renderDrawableToFragment(drawable, {\n  measurer,\n  scale,\n});', 'a draw at a factor'],
    ['renderDrawableToFragment(drawable, { scale: geo.factor });', 'a draw at a factor'],
    ['return scaleShadowFilterDefs(defs, factor);', 'a shadow filter at a factor'],
    ["import { scaled } from '../../core/svg-defs-scale.js';", 'a shadow filter at a factor'],
    ['const factor = theme.dpi / 96;', 'a dpi read as a factor'],
  ])('finds %s', (source, what) => {
    expect(scalesIn(source)).toEqual([what]);
  });

  it('allows a class to read the directive and to hand it on', () => {
    expect(scalesIn('const deferred = isExportScaled(geo.scale, theme.dpi);')).toEqual([]);
    expect(scalesIn('return { ...drawn, scaleSpec: geo.scale, dpi: theme.dpi };')).toEqual([]);
  });
});
