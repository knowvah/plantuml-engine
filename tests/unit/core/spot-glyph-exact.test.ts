/**
 * The letter in a spot is the jar's outline, number for number.
 *
 * `DriverCenteredCharacterSvg#draw` hands `SvgGraphics#drawPathIterator` the glyph's own coordinates and the spot's
 * place (`coord[0] + x`, `SvgGraphics.java:1004-1028`); the graphic multiplies each sum by the export scale and rounds
 * it once (`format`, `SvgGraphics.java:540-542`). The port has no AWT, so it replays outlines captured from jar
 * renders (`core/spot-glyph-data.ts`). Two things must hold for the bytes to be the jar's:
 *
 *  - the capture holds every digit of the jar's coordinate. A capture cut at four decimals puts `20.1865234375` on
 *    the tie `20.1865`, and the third decimal then falls either way with the place of the spot;
 *  - the driver hands the graphic the unrounded sum. A sum rounded to three decimals before the scale is rounded
 *    twice.
 *
 * Oracles: `scripts/oracle-render.sh` over `tests/fixtures/spot-glyph-exact/*.puml`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/spot-glyph-exact');

/** The `d` of every filled outline that directly follows a spot's `<ellipse>`: the letters, in document order. */
function spotLetters(svg: string): string[] {
  return [...svg.matchAll(/<ellipse[^>]*\/><path d="([^"]*)" fill=/g)].map((match) => match[1]!);
}

const ROWS: readonly (readonly [name: string, letters: number])[] = [
  ['scaled', 4],
  ['max-width', 1],
  ['titled', 6],
];

describe('spot letters, against the jar', () => {
  it.each(ROWS)('%s: every letter is the jar outline, byte for byte', (name, letters) => {
    const jar = spotLetters(readFileSync(join(FIXTURES, `${name}.svg`), 'utf8'));
    const ours = spotLetters(
      renderSync(readFileSync(join(FIXTURES, `${name}.puml`), 'utf8'), { measurer: new DeterministicMeasurer() }),
    );
    expect(jar).toHaveLength(letters);
    expect(ours).toEqual(jar);
  });
});
