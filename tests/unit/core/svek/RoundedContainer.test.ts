/**
 * ssd T4: `RoundedContainer` with `RoundedNorth`/`RoundedSouth`, the frame `InnerStateAutonom#drawU` draws.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedContainer.java:78-111
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedNorth.java:65-85
 */
import { describe, expect, it } from 'vitest';
import { IllegalArgumentException } from '../../../../src/core/real/AbstractReal.js';
import { HColors } from '../../../../src/core/klimt/color/HColors.js';
import { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { UStroke } from '../../../../src/core/klimt/UStroke.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { RoundedContainer, type RoundedContainerArgs } from '../../../../src/core/svek/RoundedContainer.js';
import { RoundedNorth } from '../../../../src/core/svek/RoundedNorth.js';
import { RoundedSouth } from '../../../../src/core/svek/RoundedSouth.js';
import { record } from '../../../helpers/recording-ugraphic.js';

const MEASURER = new DeterministicMeasurer();
const RED = HColorSimple.create({ r: 255, g: 0, b: 0, a: 255 });
const BLUE = HColorSimple.create({ r: 0, g: 0, b: 255, a: 255 });

function args(over: Partial<RoundedContainerArgs> = {}): RoundedContainerArgs {
  return {
    borderColor: HColors.BLACK,
    dim: new XDimension2D(100, 80),
    nameHeight: 20,
    descriptionHeight: 15,
    northBackcolor: RED,
    centerBackcolor: BLUE,
    southBackcolor: RED,
    stroke: UStroke.withThickness(1.5),
    rounded: 12.5,
    shadowing: 0,
    ...over,
  };
}

const draws = (log: ReturnType<typeof record>) =>
  log.filter((e): e is { draw: string; chain: readonly string[] } => 'draw' in e);

describe('RoundedContainer', () => {
  it('draws north, the description band, south, the outline, then both dividers', () => {
    const log = draws(record(MEASURER, (ug) => new RoundedContainer(args()).drawU(ug)));
    expect(log.map((e) => e.draw)).toEqual([
      'UPath',
      'URectangle(100,15)',
      'UPath',
      'URectangle(100,80)',
      'ULine(100,0)',
      'ULine(100,0)',
    ]);
    expect(log[1]!.chain.at(-1)).toBe('translate(0,20)');
    expect(log[2]!.chain).toContain('translate(0,35)');
    expect(log[3]!.chain.at(-1)).toBe('back(#00000000)');
    expect([log[4]!.chain.at(-1), log[5]!.chain.at(-1)]).toEqual(['translate(0,20)', 'translate(0,35)']);
  });

  it('draws the shadow rect first when shadowing, and no description band or second divider without one', () => {
    const log = draws(
      record(MEASURER, (ug) => new RoundedContainer(args({ shadowing: 3, descriptionHeight: 0 })).drawU(ug)),
    );
    expect(log.map((e) => e.draw)).toEqual([
      'URectangle(100,80)',
      'UPath',
      'UPath',
      'URectangle(100,80)',
      'ULine(100,0)',
    ]);
  });

  it('rejects a zero width', () => {
    const zeroWide = (): RoundedContainer => new RoundedContainer(args({ dim: new XDimension2D(0, 10) }));
    expect(zeroWide).toThrow(IllegalArgumentException);
    expect(zeroWide).toThrow('RoundedContainer width 0');
  });
});

describe('RoundedNorth and RoundedSouth', () => {
  it('draw a rectangle when the corner is 0, and nothing for a transparent colour', () => {
    const square = draws(record(MEASURER, (ug) => new RoundedNorth(30, 10, RED, 0).drawU(ug)));
    expect(square.map((e) => e.draw)).toEqual(['URectangle(30,10)']);
    expect(square[0]!.chain).toEqual(['stroke(0,0,1)', 'fore(#FF0000)', 'back(#FF0000)']);
    expect(draws(record(MEASURER, (ug) => new RoundedSouth(30, 10, RED, 0).drawU(ug))).map((e) => e.draw)).toEqual([
      'URectangle(30,10)',
    ]);
    expect(record(MEASURER, (ug) => new RoundedNorth(30, 10, HColors.transparent(), 4).drawU(ug))).toEqual([]);
    expect(record(MEASURER, (ug) => new RoundedSouth(30, 10, HColors.transparent(), 4).drawU(ug))).toEqual([]);
  });

  it('reject a zero width or height', () => {
    expect(() => new RoundedNorth(0, 1, RED, 0)).toThrow(IllegalArgumentException);
    expect(() => new RoundedNorth(1, 0, RED, 0)).toThrow(IllegalArgumentException);
    expect(() => new RoundedSouth(0, 1, RED, 0)).toThrow(IllegalArgumentException);
    expect(() => new RoundedSouth(1, 0, RED, 0)).toThrow(IllegalArgumentException);
  });
});
